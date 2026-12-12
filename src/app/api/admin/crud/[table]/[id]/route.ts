import { handle, ok, body } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { cleanRow, sanitizeWorker, TABLE_ORDER } from "@/lib/crud";
import { db, type Table } from "@/lib/db";
import type { Worker } from "@/lib/types";

export const PATCH = handle(async (req, ctx) => {
  await requireAdmin();
  const { table, id } = await ctx.params;
  const t = table as Table;
  if (!TABLE_ORDER[t]) return ok({ error: "Jadval topilmadi" }, 404);
  const row = await cleanRow(t, await body(req), false, id);
  const updated = await db.update(t, id, row);
  return ok(t === "workers" ? sanitizeWorker(updated as unknown as Worker) : updated);
});

export const DELETE = handle(async (_req, ctx) => {
  await requireAdmin();
  const { table, id } = await ctx.params;
  const t = table as Table;
  if (!TABLE_ORDER[t]) return ok({ error: "Jadval topilmadi" }, 404);
  if (t === "categories") {
    for (const tpl of await db.list<{ id: string }>("templates", { eq: { category_id: id } })) await db.remove("templates", tpl.id);
  }
  if (t === "workers") {
    for (const task of await db.list<{ id: string }>("tasks", { eq: { worker_id: id } })) await db.remove("tasks", task.id);
  }
  await db.remove(t, id);
  return ok();
});
