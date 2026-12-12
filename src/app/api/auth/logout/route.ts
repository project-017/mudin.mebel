import { handle, ok, body } from "@/lib/api";
import { clearSession } from "@/lib/auth";

export const POST = handle(async (req) => {
  const b = await body<{ role: "admin" | "worker" }>(req);
  await clearSession(b.role === "worker" ? "worker" : "admin");
  return ok();
});
