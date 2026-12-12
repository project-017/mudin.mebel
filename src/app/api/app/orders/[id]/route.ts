import { handle, ok, body, requireClient } from "@/lib/api";
import { HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { publicOrder } from "@/lib/orders";
import { notifyAdmin } from "@/lib/telegram";
import type { Order } from "@/lib/types";

export const GET = handle(async (req, ctx) => {
  const c = await requireClient(req);
  const { id } = await ctx.params;
  const o = await db.get<Order>("orders", id);
  if (!o || o.client_id !== c.id) throw new HttpError(404, "Buyurtma topilmadi");
  return ok(publicOrder(o));
});

export const POST = handle(async (req, ctx) => {
  const c = await requireClient(req);
  const { id } = await ctx.params;
  const b = await body<{ action: "cancel" }>(req);
  const o = await db.get<Order>("orders", id);
  if (!o || o.client_id !== c.id) throw new HttpError(404, "Buyurtma topilmadi");
  if (b.action === "cancel") {
    if (!["new", "confirmed"].includes(o.status)) throw new HttpError(400, "Bu bosqichda bekor qilib bo'lmaydi. Qo'llab-quvvatlashga yozing.");
    const now = new Date().toISOString();
    const u = await db.update<Order>("orders", id, { status: "cancelled", updated_at: now, history: [...o.history, { at: now, status: "cancelled", text: "Mijoz bekor qildi", by: "mijoz" }] });
    await notifyAdmin({ kind: "order", title: `#${o.number} bekor qilindi`, body: `Mijoz ${c.first_name} buyurtmani bekor qildi`, link: `/admin/orders/${o.id}` });
    return ok(publicOrder(u!));
  }
  throw new HttpError(400, "Noma'lum amal");
});
