import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db, ORDER_LIST_COLUMNS } from "@/lib/db";
import type { Client, Order } from "@/lib/types";

export const GET = handle(async () => {
  await requireAdmin();
  const [orders, clients] = await Promise.all([
    db.list<Order>("orders", { columns: ORDER_LIST_COLUMNS, order: ["created_at", "desc"] }),
    db.list<Client>("clients"),
  ]);
  const cm = new Map(clients.map((c) => [c.id, c]));
  return ok(orders.map(({ preview: _p, ...o }) => ({ ...o, client: cm.get(o.client_id) || null })));
});
