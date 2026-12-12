import { handle, ok, body } from "@/lib/api";
import { requireAdmin, HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { esc, notifyClient } from "@/lib/telegram";
import type { Client, SupportMessage } from "@/lib/types";

export const GET = handle(async () => {
  await requireAdmin();
  const [msgs, clients] = await Promise.all([
    db.list<SupportMessage>("support_messages", { order: ["created_at", "desc"] }),
    db.list<Client>("clients"),
  ]);
  const threads = new Map<string, { client: Client | undefined; last: SupportMessage; unread: number }>();
  for (const m of msgs) {
    const t = threads.get(m.client_id);
    if (!t) threads.set(m.client_id, { client: clients.find((c) => c.id === m.client_id), last: m, unread: 0 });
    if (m.sender === "client" && !m.read) threads.get(m.client_id)!.unread++;
  }
  return ok([...threads.values()]);
});

export const POST = handle(async (req) => {
  await requireAdmin();
  const b = await body<{ client_id: string; text: string }>(req);
  const text = String(b.text || "").trim();
  if (!text) throw new HttpError(400, "Xabar bo'sh");
  const client = await db.get<Client>("clients", b.client_id);
  if (!client) throw new HttpError(404, "Mijoz topilmadi");
  const m = await db.insert("support_messages", { client_id: client.id, sender: "admin", text, read: true });
  const delivered = await notifyClient(client, `💬 <b>Qo'llab-quvvatlash:</b>\n\n${esc(text)}`, { text: "💬 Javob yozish", path: "/app/support" });
  return ok({ ...m, delivered });
});
