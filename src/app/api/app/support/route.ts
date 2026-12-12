import { handle, ok, body, requireClient } from "@/lib/api";
import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { notifyAdmin } from "@/lib/telegram";
import type { SupportMessage } from "@/lib/types";

export const GET = handle(async (req) => {
  const c = await requireClient(req);
  return ok(await db.list<SupportMessage>("support_messages", { eq: { client_id: c.id }, order: ["created_at", "asc"] }));
});

export const POST = handle(async (req) => {
  const c = await requireClient(req);
  const b = await body<{ text: string }>(req);
  const text = String(b.text || "").trim().slice(0, 2000);
  if (!text) throw new HttpError(400, "Xabar bo'sh");
  const m = await db.insert("support_messages", { client_id: c.id, sender: "client", text, read: false });
  await notifyAdmin({ kind: "support", title: `Yangi xabar: ${c.first_name}`, body: text.slice(0, 300), link: `/admin/support?c=${c.id}` });
  return ok(m);
});
