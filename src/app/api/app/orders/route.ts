import { handle, ok, body, requireClient } from "@/lib/api";
import { HttpError } from "@/lib/auth";
import { db, ORDER_LIST_COLUMNS } from "@/lib/db";
import { createFurnitureOrder, createRepairOrder, publicOrder } from "@/lib/orders";
import type { Order, Selection } from "@/lib/types";

export const GET = handle(async (req) => {
  const c = await requireClient(req);
  const list = await db.list<Order>("orders", { columns: ORDER_LIST_COLUMNS, eq: { client_id: c.id }, order: ["created_at", "desc"] });
  return ok(list.map((o) => publicOrder({ ...o, preview: null })));
});

const recent = new Map<string, number>();

export const POST = handle(async (req) => {
  const c = await requireClient(req);
  const last = recent.get(c.id) || 0;
  if (Date.now() - last < 5000) throw new HttpError(429, "Biroz kuting...");
  recent.set(c.id, Date.now());
  const b = await body<{ type: "furniture" | "repair"; template_id?: string; service_id?: string; selection?: Selection; phone?: string; address?: string; note?: string; payment_method?: string; preview?: string; visit_time?: string }>(req);
  if (!b.phone || String(b.phone).replace(/\D/g, "").length < 9) throw new HttpError(400, "Telefon raqamini kiriting");
  const o = b.type === "repair"
    ? await createRepairOrder(c, { service_id: b.service_id!, phone: b.phone, address: b.address, note: b.note, visit_time: b.visit_time, payment_method: b.payment_method })
    : await createFurnitureOrder(c, { template_id: b.template_id!, selection: b.selection!, phone: b.phone, address: b.address, note: b.note, payment_method: b.payment_method, preview: b.preview });
  return ok(publicOrder(o));
});
