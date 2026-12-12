import { handle, ok, requireClient } from "@/lib/api";
import { db } from "@/lib/db";
import { getBot, getMiniApp, getPayments } from "@/lib/settings";
import type { Broadcast, Category, Product, RepairService, Template } from "@/lib/types";

export const GET = handle(async (req) => {
  const client = await requireClient(req);
  const [settings, payments, categories, templates, products, services, news, bot] = await Promise.all([
    getMiniApp(), getPayments(),
    db.list<Category>("categories", { order: ["sort", "asc"] }),
    db.list<Template>("templates", { order: ["sort", "asc"] }),
    db.list<Product>("products", { order: ["created_at", "asc"] }),
    db.list<RepairService>("services", { order: ["sort", "asc"] }),
    db.list<Broadcast>("broadcasts", { order: ["created_at", "desc"], limit: 10 }),
    getBot(),
  ]);
  return ok({
    client,
    settings: { ...settings, allow_browser_demo: undefined },
    payments: payments.filter((p) => p.enabled),
    categories: categories.filter((c) => c.visible),
    templates: templates.filter((t) => t.visible),
    products: products.filter((p) => p.active).map(({ cost_price: _c, ...p }) => p),
    services: services.filter((s) => s.visible),
    news: news.filter((n) => n.show_in_app).map((n) => ({
      id: n.id, kind: n.kind, title: n.title, text: n.text, created_at: n.created_at,
      button_text: n.button_text, button_url: n.button_url,
      image: n.image_file_id ? `/api/tg-file/${n.image_file_id}` : n.image_url || null,
    })),
    bot: { username: bot.username },
  });
});
