import { handle, ok, body } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getMiniApp, getPayments } from "@/lib/settings";
import type { MiniAppSettings, PaymentMethod } from "@/lib/types";

export const GET = handle(async () => {
  await requireAdmin();
  return ok({ miniapp: await getMiniApp(), payments: await getPayments() });
});

export const PATCH = handle(async (req) => {
  await requireAdmin();
  const b = await body<{ miniapp?: Partial<MiniAppSettings>; payments?: PaymentMethod[] }>(req);
  if (b.miniapp) await db.setSetting("miniapp", { ...(await getMiniApp()), ...b.miniapp });
  if (b.payments) await db.setSetting("payments", b.payments);
  return ok({ miniapp: await getMiniApp(), payments: await getPayments() });
});
