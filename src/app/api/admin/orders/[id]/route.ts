import { handle, ok, body } from "@/lib/api";
import { requireAdmin, HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { adminUpdateOrder } from "@/lib/orders";
import type { Client, Order, Task } from "@/lib/types";

export const GET = handle(async (_req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  const o = await db.get<Order>("orders", id);
  if (!o) throw new HttpError(404, "Topilmadi");
  const client = await db.get<Client>("clients", o.client_id);
  const tasks = await db.list<Task>("tasks", { eq: { order_id: id } });
  return ok({ ...o, client, tasks });
});

export const PATCH = handle(async (req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  return ok(await adminUpdateOrder(id, await body(req)));
});

export const DELETE = handle(async (_req, ctx) => {
  await requireAdmin();
  const { id } = await ctx.params;
  for (const t of await db.list<Task>("tasks", { eq: { order_id: id } })) await db.remove("tasks", t.id);
  await db.remove("orders", id);
  return ok();
});
