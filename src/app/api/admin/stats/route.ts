import { handle, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { db, ORDER_LIST_COLUMNS, usingSupabase } from "@/lib/db";
import { getBot } from "@/lib/settings";
import type { Client, Order, SupportMessage, Template, Product, Worker } from "@/lib/types";

export const GET = handle(async () => {
  await requireAdmin();
  const [orders, clients, support, templates, products, workers, bot] = await Promise.all([
    db.list<Order>("orders", { columns: ORDER_LIST_COLUMNS, order: ["created_at", "desc"] }),
    db.list<Client>("clients"),
    db.list<SupportMessage>("support_messages", { eq: { read: false, sender: "client" } }),
    db.list<Template>("templates"),
    db.list<Product>("products"),
    db.list<Worker>("workers"),
    getBot(),
  ]);
  const active = orders.filter((o) => !["cancelled", "rejected"].includes(o.status));
  const revenue = active.filter((o) => o.status !== "new").reduce((s, o) => s + Number(o.final_price || 0), 0);
  const cost = active.filter((o) => o.status !== "new").reduce((s, o) => s + Number(o.cost_total || 0), 0);
  const paid = orders.reduce((s, o) => s + Number(o.paid_amount || 0), 0);
  const days: { date: string; count: number; sum: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const list = orders.filter((o) => o.created_at.slice(0, 10) === d);
    days.push({ date: d, count: list.length, sum: list.reduce((s, o) => s + Number(o.final_price || o.estimated_total || 0), 0) });
  }
  const byStatus: Record<string, number> = {};
  for (const o of orders) byStatus[o.status] = (byStatus[o.status] || 0) + 1;
  const tplCount: Record<string, number> = {};
  for (const o of orders) if (o.template_id) tplCount[o.template_id] = (tplCount[o.template_id] || 0) + 1;
  const top = Object.entries(tplCount).sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([id, n]) => ({ name: templates.find((t) => t.id === id)?.name || "—", count: n }));
  return ok({
    orders: orders.length, newOrders: byStatus.new || 0, clients: clients.length, unreadSupport: support.length,
    revenue, profit: revenue - cost, paid, templates: templates.length, products: products.length, workers: workers.length,
    days, byStatus, top, recent: orders.slice(0, 6).map(({ preview: _p, ...o }) => ({ ...o, client: clients.find((c) => c.id === o.client_id) })),
    bot: { connected: !!bot.token, username: bot.username, webhook_ok: bot.webhook_ok },
    storage: usingSupabase ? "supabase" : "local",
  });
});
