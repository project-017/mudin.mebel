import { handle, ok, body } from "@/lib/api";
import { HttpError, requireWorker } from "@/lib/auth";
import { db } from "@/lib/db";
import { notifyAdmin } from "@/lib/telegram";
import type { Order } from "@/lib/types";

export const PATCH = handle(async (req, ctx) => {
  const w = await requireWorker();
  const { id } = await ctx.params;
  const o = await db.get<Order>("orders", id);
  if (!o || !(o.worker_ids || []).includes(w.id)) throw new HttpError(404, "Buyurtma topilmadi");
  const b = await body<{ stage?: string; note?: string }>(req);
  const now = new Date().toISOString();
  const history = [...(o.history || [])];
  const patch: Partial<Order> = { updated_at: now };
  if (b.stage && b.stage !== o.stage) {
    patch.stage = String(b.stage).slice(0, 60);
    history.push({ at: now, status: "note", text: `Bosqich: ${patch.stage}`, by: w.full_name });
    if (o.status === "confirmed") {
      patch.status = "in_production";
      history.push({ at: now, status: "in_production", text: "Tayyorlanmoqda", by: w.full_name });
    }
  }
  if (b.note) history.push({ at: now, status: "note", text: String(b.note).slice(0, 500), by: w.full_name });
  patch.history = history;
  const u = await db.update("orders", id, patch as Record<string, unknown>);
  await notifyAdmin({ kind: "worker", title: `#${o.number}: ishchi yangiladi`, body: `${w.full_name}: ${b.stage || ""} ${b.note || ""}`.trim(), link: `/admin/orders/${o.id}` });
  return ok(u);
});
