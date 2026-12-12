import { handle, ok } from "@/lib/api";
import { requireAdmin, HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { getBot } from "@/lib/settings";
import { esc, openAppMarkup, tg } from "@/lib/telegram";
import type { Broadcast, Client } from "@/lib/types";

export const GET = handle(async () => {
  await requireAdmin();
  const list = await db.list<Broadcast>("broadcasts", { order: ["created_at", "desc"] });
  const audience = (await db.list<Client>("clients")).filter((c) => c.tg_id > 0 && !c.blocked).length;
  return ok({ list, audience });
});

export const POST = handle(async (req) => {
  await requireAdmin();
  const f = await req.formData();
  const title = String(f.get("title") || "").trim();
  const text = String(f.get("text") || "").trim();
  if (!title && !text) throw new HttpError(400, "Sarlavha yoki matn kiriting");
  const kind = f.get("kind") === "ad" ? "ad" : "news";
  const button_text = String(f.get("button_text") || "").trim();
  const button_url = String(f.get("button_url") || "").trim();
  const image_url = String(f.get("image_url") || "").trim();
  const show_in_app = f.get("show_in_app") !== "false";
  const send = f.get("send") !== "false";
  const image = f.get("image") as File | null;

  const rec = await db.insert<Broadcast>("broadcasts", {
    kind, title, text, button_text: button_text || null, button_url: button_url || null, image_url: image_url || null,
    show_in_app, sent_count: 0, failed_count: 0, status: send ? "sending" : "draft",
  });
  if (!send) return ok(rec);

  const bot = await getBot();
  if (!bot.token) {
    await db.update("broadcasts", rec.id, { status: "draft" });
    throw new HttpError(400, "Avval 'Mijoz boti' bo'limida bot tokenini ulang. Yangilik ilovada ko'rsatiladi.");
  }
  const clients = (await db.list<Client>("clients")).filter((c) => c.tg_id > 0 && !c.blocked);
  const caption = `${kind === "ad" ? "📣" : "📰"} <b>${esc(title)}</b>\n\n${esc(text)}`;
  const markup = button_url && /^https?:\/\//.test(button_url)
    ? { inline_keyboard: [[{ text: button_text || "Batafsil", url: button_url }]] }
    : await openAppMarkup(button_text || "🛋 Ilovani ochish");
  let fileId: string | null = null;
  let sent = 0, failed = 0;
  const hasImage = image && image.size > 0;
  for (const c of clients) {
    try {
      if (hasImage || image_url) {
        let photo: string | Blob = fileId || image_url;
        let res: { photo: { file_id: string }[] };
        if (!fileId && hasImage) {
          const fd = new FormData();
          fd.append("chat_id", String(c.tg_id));
          fd.append("photo", image!, image!.name || "image.jpg");
          fd.append("caption", caption.slice(0, 1024));
          fd.append("parse_mode", "HTML");
          if (markup) fd.append("reply_markup", JSON.stringify(markup));
          res = await tg(bot.token, "sendPhoto", fd);
        } else {
          res = await tg(bot.token, "sendPhoto", { chat_id: c.tg_id, photo, caption: caption.slice(0, 1024), parse_mode: "HTML", reply_markup: markup });
        }
        if (!fileId && res?.photo?.length) {
          fileId = res.photo[res.photo.length - 1].file_id;
          photo = fileId;
        }
      } else {
        await tg(bot.token, "sendMessage", { chat_id: c.tg_id, text: caption, parse_mode: "HTML", reply_markup: markup });
      }
      sent++;
    } catch {
      failed++;
    }
    await new Promise((r) => setTimeout(r, 40));
  }
  const upd = await db.update("broadcasts", rec.id, { sent_count: sent, failed_count: failed, status: "sent", image_file_id: fileId });
  return ok(upd);
});

export async function DELETE(req: Request) {
  try {
    await requireAdmin();
    const id = new URL(req.url).searchParams.get("id");
    if (id) await db.remove("broadcasts", id);
    return ok();
  } catch (e) {
    return ok({ error: (e as Error).message }, 401);
  }
}
