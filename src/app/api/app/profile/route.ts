import { handle, ok, body, requireClient } from "@/lib/api";
import { db } from "@/lib/db";

export const POST = handle(async (req) => {
  const c = await requireClient(req);
  const b = await body<{ phone?: string; first_name?: string }>(req);
  const patch: Record<string, unknown> = {};
  if (b.phone != null) patch.phone = String(b.phone).slice(0, 40);
  if (b.first_name) patch.first_name = String(b.first_name).slice(0, 80);
  return ok(await db.update("clients", c.id, patch));
});
