import { handle, ok, body } from "@/lib/api";
import { HttpError, requireWorker } from "@/lib/auth";
import { db } from "@/lib/db";
import { notifyAdmin } from "@/lib/telegram";
import type { Task } from "@/lib/types";

export const PATCH = handle(async (req, ctx) => {
  const w = await requireWorker();
  const { id } = await ctx.params;
  const t = await db.get<Task>("tasks", id);
  if (!t || t.worker_id !== w.id) throw new HttpError(404, "Vazifa topilmadi");
  const b = await body<{ status?: Task["status"]; note?: string }>(req);
  const patch: Partial<Task> = {};
  if (b.status && ["todo", "doing", "done"].includes(b.status)) patch.status = b.status;
  if (b.note != null) patch.note = String(b.note).slice(0, 1000);
  const u = await db.update("tasks", id, patch);
  if (patch.status === "done" && t.status !== "done")
    await notifyAdmin({ kind: "task", title: "Vazifa bajarildi", body: `${w.full_name}: ${t.title}`, link: t.order_id ? `/admin/orders/${t.order_id}` : "/admin/workers" });
  return ok(u);
});
