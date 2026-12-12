import { handle, ok } from "@/lib/api";
import { getAdminAccount, getSession } from "@/lib/auth";

export const GET = handle(async () => {
  const s = await getSession("admin");
  if (!s) return ok({ admin: null });
  const acc = await getAdminAccount();
  return ok({ admin: { login: acc.login } });
});
