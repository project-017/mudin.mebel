import crypto from "node:crypto";
import { db } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { getBot, getMiniApp, saveBot } from "@/lib/settings";
import { esc, fillTemplate, notifyAdmin, openAppMarkup, safeEq, tg, webhookSecret } from "@/lib/telegram";
import type { Client, SupportMessage, Worker } from "@/lib/types";

interface TgMessage {
  message_id: number;
  chat: { id: number; type: string };
  from?: { id: number; first_name: string; last_name?: string; username?: string; is_bot?: boolean };
  text?: string;
  contact?: { phone_number: string; user_id?: number };
}

export async function POST(req: Request) {
  const bot = await getBot();
  if (!bot.token || !safeEq(req.headers.get("x-telegram-bot-api-secret-token") || "", webhookSecret(bot.token))) {
    return new Response("forbidden", { status: 403 });
  }
  try {
    await ensureSeeded();
    const update = (await req.json()) as { message?: TgMessage };
    if (update.message) await onMessage(bot.token, update.message);
  } catch (e) {
    console.error("webhook", e);
  }
  return Response.json({ ok: true });
}

async function upsertClient(m: TgMessage): Promise<Client> {
  const f = m.from!;
  let c = await db.findOne<Client>("clients", { tg_id: f.id });
  if (!c) c = await db.insert<Client>("clients", { tg_id: f.id, first_name: f.first_name, last_name: f.last_name || null, username: f.username || null });
  return c;
}

async function onMessage(token: string, m: TgMessage) {
  if (!m.from || m.from.is_bot || m.chat.type !== "private") return;
  const chat = m.chat.id;
  const send = (text: string, extra: Record<string, unknown> = {}) =>
    tg(token, "sendMessage", { chat_id: chat, text, parse_mode: "HTML", ...extra });
  const text = (m.text || "").trim();

  if (text.startsWith("/start")) {
    const param = text.split(" ")[1] || "";
    const bot = await getBot();
    if (param && safeEq(param, `admin_${bot.link_code}`)) {
      if (!bot.admin_chat_ids.includes(chat)) await saveBot({ admin_chat_ids: [...bot.admin_chat_ids, chat] });
      await send("✅ <b>Siz mebelchi (admin) sifatida ulandingiz.</b>\n\nYangi buyurtmalar, xabarlar va bildirishnomalar shu yerga keladi.");
      return;
    }
    if (param.startsWith("w_")) {
      const [, raw, code] = param.split("_");
      const id = raw && raw.length === 32 ? `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20)}` : "";
      const expected = id ? crypto.createHmac("sha256", bot.link_code).update(id).digest("hex").slice(0, 10) : "x";
      const w = id && safeEq(code || "", expected) ? await db.get<Worker>("workers", id) : null;
      if (w) {
        await db.update("workers", w.id, { tg_chat_id: chat });
        await send(`✅ <b>${esc(w.full_name)}</b>, Telegram profilingiz ulandi.\n\nSizga biriktirilgan ishlar haqida xabarlar shu yerga keladi.`);
        return;
      }
    }
    const c = await upsertClient(m);
    const s = await getMiniApp();
    const markup = await openAppMarkup("🛋 Mebel tanlash");
    await send(fillTemplate(s.welcome_text, { name: esc(c.first_name) }), { reply_markup: markup });
    if (!c.phone) {
      await send("📞 Buyurtmalar bo'yicha bog'lanishimiz uchun telefon raqamingizni yuboring:", {
        reply_markup: { keyboard: [[{ text: "📞 Raqamni yuborish", request_contact: true }]], resize_keyboard: true, one_time_keyboard: true },
      });
    }
    return;
  }

  if (m.contact) {
    const c = await upsertClient(m);
    if (!m.contact.user_id || m.contact.user_id === m.from.id) {
      await db.update("clients", c.id, { phone: m.contact.phone_number });
      await send("✅ Rahmat! Raqamingiz saqlandi.", { reply_markup: { remove_keyboard: true } });
      await send("Ilovani ochish uchun tugmani bosing 👇", { reply_markup: await openAppMarkup("🛋 Mebel tanlash") });
    }
    return;
  }

  if (text === "/orders") {
    await send("📦 Buyurtmalaringiz:", { reply_markup: await openAppMarkup("📦 Buyurtmalarim", "/app/orders") });
    return;
  }
  if (text === "/help") {
    const s = await getMiniApp();
    await send(`ℹ️ <b>Yordam</b>\n\n📞 ${esc(s.phone)}\n📍 ${esc(s.address)}\n🕘 ${esc(s.working_hours)}\n\nSavolingizni shu yerga yozing — mebelchi javob beradi.`);
    return;
  }

  if (text) {
    const bot = await getBot();
    if (bot.admin_chat_ids.includes(chat)) {
      await send("ℹ️ Mijozlarga javob berish uchun saytdagi <b>Qo'llab-quvvatlash</b> bo'limidan foydalaning.");
      return;
    }
    const c = await upsertClient(m);
    const prev = await db.list<SupportMessage>("support_messages", { eq: { client_id: c.id, sender: "client" }, order: ["created_at", "desc"], limit: 1 });
    await db.insert("support_messages", { client_id: c.id, sender: "client", text: text.slice(0, 2000), read: false });
    await notifyAdmin({ kind: "support", title: `Yangi xabar: ${c.first_name}`, body: text.slice(0, 300), link: `/admin/support?c=${c.id}` });
    if (!prev[0] || Date.now() - new Date(prev[0].created_at).getTime() > 10 * 60_000) {
      await send("✉️ Xabaringiz qabul qilindi. Tez orada javob beramiz!");
    }
  }
}
