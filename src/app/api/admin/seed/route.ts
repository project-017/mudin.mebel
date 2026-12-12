import { handle, ok } from "@/lib/api";
import { requireAdmin, HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { seedCatalog } from "@/lib/seed";

export const POST = handle(async () => {
  await requireAdmin();
  if ((await db.count("products")) > 0 || (await db.count("templates")) > 0)
    throw new HttpError(400, "Katalog bo'sh emas. Avval bazani yangilang.");
  await seedCatalog();
  return ok();
});
