import crypto from "node:crypto";
import { handle, ok } from "@/lib/api";
import { requireWorker } from "@/lib/auth";
import { sanitizeWorker } from "@/lib/crud";
import { db, ORDER_LIST_COLUMNS } from "@/lib/db";
import { getBot } from "@/lib/settings";
import type { Client, Order, Product, Task, Template } from "@/lib/types";

export const GET = handle(async () => {
  const w = await requireWorker();
  const [tasks, all, clients, allTpls, allProducts, bot] = await Promise.all([
    db.list<Task>("tasks", { eq: { worker_id: w.id }, order: ["created_at", "desc"] }),
    db.list<Order>("orders", { columns: ORDER_LIST_COLUMNS, order: ["created_at", "desc"] }),
    db.list<Client>("clients"),
    db.list<Template>("templates"),
    db.list<Product>("products"),
    getBot(),
  ]);
  const mine = all.filter((o) => (o.worker_ids || []).includes(w.id));
  const tplIds = new Set(mine.map((o) => o.template_id).filter(Boolean));
  const templates = allTpls.filter((t) => tplIds.has(t.id));
  const products = templates.length ? allProducts.map(({ cost_price: _c, ...p }) => p) : [];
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
