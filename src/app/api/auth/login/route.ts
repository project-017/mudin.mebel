import { handle, ok, body } from "@/lib/api";
import { getAdminAccount, HttpError, setSession, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";
import type { Worker } from "@/lib/types";

const attempts = new Map<string, { n: number; t: number }>();

export const POST = handle(async (req) => {
  const b = await body<{ role: "admin" | "worker"; login: string; password: string }>(req);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  const key = ip + ":" + b.role;
  const a = attempts.get(key);
  if (a && a.n >= 8 && Date.now() - a.t < 10 * 60_000) throw new HttpError(429, "Juda ko'p urinish. 10 daqiqadan so'ng qayta urinib ko'ring.");
  const fail = () => {
    const cur = attempts.get(key);
    attempts.set(key, { n: (cur && Date.now() - cur.t < 10 * 60_000 ? cur.n : 0) + 1, t: Date.now() });
    return new HttpError(401, "Login yoki parol noto'g'ri");
  };
  const login = String(b.login || "").trim().toLowerCase();
  if (b.role === "admin") {
    const acc = await getAdminAccount();
    if (login !== acc.login.toLowerCase() || !verifyPassword(String(b.password || ""), acc.password_hash)) throw fail();
    await setSession({ role: "admin", id: "admin" });
    attempts.delete(key);
    return ok({ ok: true });
  }
  const w = await db.findOne<Worker>("workers", { login });
  if (!w || !w.active || !verifyPassword(String(b.password || ""), w.password_hash)) throw fail();
  await setSession({ role: "worker", id: w.id });
  attempts.delete(key);
  return ok({ ok: true });
});
