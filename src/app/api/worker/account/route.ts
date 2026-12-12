import { handle, ok, body } from "@/lib/api";
import { hashPassword, HttpError, requireWorker, verifyPassword } from "@/lib/auth";
import { sanitizeWorker } from "@/lib/crud";
import { db } from "@/lib/db";
import type { Worker } from "@/lib/types";

export const PATCH = handle(async (req) => {
  const w = await requireWorker();
  const b = await body<{ phone?: string; bio?: string; current?: string; password?: string }>(req);
  const patch: Partial<Worker> = {};
  if (b.phone != null) patch.phone = String(b.phone).slice(0, 40);
  if (b.bio != null) patch.bio = String(b.bio).slice(0, 500);
  if (b.password) {
    if (!verifyPassword(String(b.current || ""), w.password_hash)) throw new HttpError(400, "Joriy parol noto'g'ri");
    if (b.password.length < 6) throw new HttpError(400, "Parol kamida 6 belgi");
    patch.password_hash = hashPassword(b.password);
  }
  const u = await db.update<Worker>("workers", w.id, patch);
  return ok(sanitizeWorker(u!));
});
