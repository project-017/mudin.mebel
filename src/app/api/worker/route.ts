import crypto from "node:crypto";
import { handle, ok } from "@/lib/api";
import { requireWorker } from "@/lib/auth";
import { sanitizeWorker } from "@/lib/crud";
import { db } from "@/lib/db";
import { getBot } from "@/lib/settings";
import type { Client, Order, Product, Task, Template } from "@/lib/types";

export const GET = handle(async () => {
  const w = await requireWorker();
  const tasks = await db.list<Task>("tasks", { eq: { worker_id: w.id }, order: ["created_at", "desc"] });
  const all = await db.list<Order>("orders", { order: ["created_at", "desc"] });
  const mine = all.filter((o) => (o.worker_ids || []).includes(w.id));
  const clients = await db.list<Client>("clients");
  const tplIds = new Set(mine.map((o) => o.template_id).filter(Boolean));
  const templates = tplIds.size ? (await db.list<Template>("templates")).filter((t) => tplIds.has(t.id)) : [];
  const products = templates.length ? (await db.list<Product>("products")).map(({ cost_price: _c, ...p }) => p) : [];
  const bot = await getBot();
  const code = crypto.createHmac("sha256", bot.link_code).update(w.id).digest("hex").slice(0, 10);
  return ok({
    me: sanitizeWorker(w),
    tasks,
    templates,
    products,
    orders: mine.map(({ cost_total: _c, ...o }) => {
      const c = clients.find((x) => x.id === o.client_id);
      return { ...o, items: (o.items || []).map(({ cost: _x, ...l }) => l), client: c ? { first_name: c.first_name, phone: c.phone } : null };
    }),
    tg_link: bot.username ? `https://t.me/${bot.username}?start=w_${w.id.replace(/-/g, "")}_${code}` : "",
  });
});
