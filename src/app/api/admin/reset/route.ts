import { handle, ok, body } from "@/lib/api";
import { getAdminAccount, HttpError, requireAdmin, verifyPassword } from "@/lib/auth";
import { resetDatabase } from "@/lib/seed";

export const POST = handle(async (req) => {
  await requireAdmin();
  const b = await body<{ confirm: string; password: string; orders?: boolean; clients?: boolean; workers?: boolean; news?: boolean }>(req);
  if (b.confirm !== "TASDIQLAYMAN") throw new HttpError(400, "Tasdiqlash so'zi noto'g'ri");
  const acc = await getAdminAccount();
  if (!verifyPassword(String(b.password || ""), acc.password_hash)) throw new HttpError(400, "Parol noto'g'ri");
  await resetDatabase(b);
  return ok();
});
