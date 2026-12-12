import { handle, ok, body } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { cleanRow, sanitizeWorker, TABLE_ORDER } from "@/lib/crud";
import { db, type Table } from "@/lib/db";
import type { Worker } from "@/lib/types";

export const GET = handle(async (_req, ctx) => {
  await requireAdmin();
  const { table } = await ctx.params;
  const t = table as Table;
  if (!TABLE_ORDER[t]) return ok({ error: "Jadval topilmadi" }, 404);
  const rows = await db.list(t, { order: TABLE_ORDER[t] });
  return ok(t === "workers" ? (rows as unknown as Worker[]).map(sanitizeWorker) : rows);
});

export const POST = handle(async (req, ctx) => {
  await requireAdmin();
  const { table } = await ctx.params;
  const t = table as Table;
  if (!TABLE_ORDER[t]) return ok({ error: "Jadval topilmadi" }, 404);
  const row = await cleanRow(t, await body(req), true);
  const created = await db.insert(t, row);
  return ok(t === "workers" ? sanitizeWorker(created as unknown as Worker) : created);
});
