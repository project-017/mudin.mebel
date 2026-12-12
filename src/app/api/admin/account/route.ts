import { handle, ok, body } from "@/lib/api";
import { getAdminAccount, hashPassword, HttpError, requireAdmin, verifyPassword } from "@/lib/auth";
import { db } from "@/lib/db";

export const PATCH = handle(async (req) => {
  await requireAdmin();
  const b = await body<{ current: string; login?: string; password?: string }>(req);
  const acc = await getAdminAccount();
  if (!verifyPassword(String(b.current || ""), acc.password_hash)) throw new HttpError(400, "Joriy parol noto'g'ri");
  const login = String(b.login || acc.login).trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,32}$/.test(login)) throw new HttpError(400, "Login 3–32 belgi: lotin harflari, raqam, _ . -");
  let hash = acc.password_hash;
  if (b.password) {
    if (b.password.length < 6) throw new HttpError(400, "Yangi parol kamida 6 belgi bo'lsin");
    hash = hashPassword(b.password);
  }
  await db.setSetting("admin_account", { login, password_hash: hash });
  return ok({ login });
});
