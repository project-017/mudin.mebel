import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import type { AdminNotification } from "@/lib/types";

export const GET = handle(async () => {
  await requireAdmin();
  const list = await db.list<AdminNotification>("notifications", { order: ["created_at", "desc"], limit: 40 });
  const unread = await db.count("notifications", { read: false });
  return ok({ list, unread });
});

export const POST = handle(async () => {
  await requireAdmin();
  await db.updateWhere("notifications", { read: false }, { read: true });
  return ok();
});
