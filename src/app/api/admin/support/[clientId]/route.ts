import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db, ORDER_LIST_COLUMNS } from "@/lib/db";
import type { Client, Order, SupportMessage } from "@/lib/types";

export const GET = handle(async (_req, ctx) => {
  await requireAdmin();
  const { clientId } = await ctx.params;
  const msgs = await db.list<SupportMessage>("support_messages", { eq: { client_id: clientId }, order: ["created_at", "asc"] });
  await db.updateWhere("support_messages", { client_id: clientId, sender: "client", read: false }, { read: true });
  const client = await db.get<Client>("clients", clientId);
  const orders = (await db.list<Order>("orders", { columns: ORDER_LIST_COLUMNS, eq: { client_id: clientId }, order: ["created_at", "desc"] }))
    .map((o) => ({ id: o.id, number: o.number, title: o.title, status: o.status }));
  return ok({ messages: msgs, client, orders });
});
