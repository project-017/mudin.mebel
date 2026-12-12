import "server-only";
import { db } from "./db";
import { HttpError } from "./auth";
import { generate } from "./furniture/generate";
import { priceModel } from "./furniture/pricing";
import { defaultOptions, KINDS } from "./furniture/kinds";
import { getMiniApp, getPayments } from "./settings";
import { esc, fillTemplate, notifyAdmin, notifyClient, notifyWorker } from "./telegram";
import { fmtDate, money } from "./format";
import { STATUS_LABELS } from "./types";
import type { Client, Order, OrderStatus, Product, RepairService, Selection, Template, Worker } from "./types";

function clampSel(t: Template, s: Selection): Selection {
  const c = (v: number, r: [number, number, number]) => Math.max(r[0], Math.min(r[1], Math.round(Number(v) || r[2])));
  return {
    w: c(s.w, t.config.dims.w),
    h: c(s.h, t.config.dims.h),
    d: c(s.d, t.config.dims.d),
    materials: s.materials || {},
    options: { ...defaultOptions(t.kind, t.config.optionDefaults), ...(s.options || {}) },
  };
}

export async function createFurnitureOrder(client: Client, b: {
  template_id: string; selection: Selection; phone?: string; address?: string; note?: string; payment_method?: string; preview?: string;
}) {
  const t = await db.get<Template>("templates", b.template_id);
  if (!t || !t.visible) throw new HttpError(404, "Shablon topilmadi");
  const products = await db.list<Product>("products");
  const sel = clampSel(t, b.selection);
  const model = generate(t.kind, sel);
  const pr = priceModel(model, sel, t, products);
  const pays = await getPayments();
  const pm = pays.find((p) => p.key === b.payment_method && p.enabled)?.key || null;
  const number = await db.nextSeq("order");
  const now = new Date().toISOString();
  const preview = typeof b.preview === "string" && b.preview.startsWith("data:image/") && b.preview.length < 600_000 ? b.preview : null;
  const order = await db.insert<Order>("orders", {
    number, client_id: client.id, type: "furniture", template_id: t.id,
    title: `${t.name} — ${(sel.w / 1000).toFixed(1)}×${(sel.h / 1000).toFixed(1)}×${(sel.d / 1000).toFixed(2)} m`,
    config: sel, items: pr.lines, estimated_total: pr.total, cost_total: pr.cost,
    status: "new", payment_method: pm, payment_status: "unpaid", paid_amount: 0,
    phone: (b.phone || client.phone || "").slice(0, 40), address: (b.address || "").slice(0, 300), note: (b.note || "").slice(0, 1000),
    worker_ids: [], history: [{ at: now, status: "new", text: "Buyurtma yuborildi" }], preview, updated_at: now,
  });
  if (b.phone && !client.phone) await db.update("clients", client.id, { phone: b.phone });
  await notifyAdmin({
    kind: "order",
    title: `Yangi buyurtma #${number}`,
    body: `${t.name} (${KINDS[t.kind].label})\nMijoz: ${client.first_name}${client.phone || b.phone ? ", " + (b.phone || client.phone) : ""}\nTaxminiy narx: ${money(pr.total)}`,
    link: `/admin/orders/${order.id}`,
  });
  await notifyClient(client,
    `📝 <b>Buyurtmangiz #${number} qabul qilindi!</b>\n\n🪑 ${esc(t.name)}\n💰 Taxminiy narx: ${money(pr.total)}\n\nMebelchi ko'rib chiqib, narx va tayyor bo'lish muddatini tasdiqlaydi. Sizga xabar beramiz.`,
    { text: "📦 Buyurtmani ko'rish", path: `/app/orders/${order.id}` });
  return order;
}

export async function createRepairOrder(client: Client, b: {
  service_id: string; phone?: string; address?: string; note?: string; visit_time?: string; payment_method?: string;
}) {
  const s = await db.get<RepairService>("services", b.service_id);
  if (!s) throw new HttpError(404, "Xizmat topilmadi");
  const number = await db.nextSeq("order");
  const now = new Date().toISOString();
  const order = await db.insert<Order>("orders", {
    number, client_id: client.id, type: "repair", service_id: s.id, title: `Usta: ${s.name}`,
    items: [{ name: s.name, slot: "service", qty: 1, unit: "xizmat", price: s.price_from, total: s.price_from }],
    estimated_total: s.price_from, cost_total: 0, status: "new", payment_method: b.payment_method || "cash",
    payment_status: "unpaid", paid_amount: 0, phone: (b.phone || client.phone || "").slice(0, 40),
    address: (b.address || "").slice(0, 300), note: (b.note || "").slice(0, 1000), visit_time: (b.visit_time || "").slice(0, 100),
    worker_ids: [], history: [{ at: now, status: "new", text: "Usta chaqirish so'rovi yuborildi" }], updated_at: now,
  });
  if (b.phone && !client.phone) await db.update("clients", client.id, { phone: b.phone });
  await notifyAdmin({
    kind: "repair",
    title: `Usta chaqirish #${number}`,
    body: `${s.name}\nMijoz: ${client.first_name}, ${b.phone || client.phone || ""}\nManzil: ${b.address || "—"}\nVaqt: ${b.visit_time || "—"}`,
    link: `/admin/orders/${order.id}`,
  });
  await notifyClient(client,
    `🛠 <b>So'rovingiz #${number} qabul qilindi!</b>\n\n${esc(s.name)}\nTez orada usta tashrif vaqtini tasdiqlaydi.`,
    { text: "📦 So'rovni ko'rish", path: `/app/orders/${order.id}` });
  return order;
}

const STATUS_MSG: Partial<Record<OrderStatus, string>> = {
  in_production: "🔨 Buyurtmangiz #{number} tayyorlanmoqda!",
  ready: "🎉 Buyurtmangiz #{number} tayyor! Tez orada yetkazib beramiz.",
  delivered: "🏠 Buyurtmangiz #{number} topshirildi. Xaridingiz uchun rahmat!",
  cancelled: "❌ Buyurtmangiz #{number} bekor qilindi.",
  rejected: "😔 Afsuski, buyurtmangiz #{number} bo'yicha ishni bajara olmaymiz.",
};

export async function adminUpdateOrder(id: string, patch: Partial<Order> & { reason?: string }) {
  const o = await db.get<Order>("orders", id);
  if (!o) throw new HttpError(404, "Buyurtma topilmadi");
  const client = await db.get<Client>("clients", o.client_id);
  const now = new Date().toISOString();
  const upd: Partial<Order> = { updated_at: now };
  const history = [...(o.history || [])];
  const allowed: (keyof Order)[] = ["final_price", "deadline", "admin_note", "payment_status", "paid_amount", "stage", "visit_time"];
  for (const k of allowed) if (k in patch) (upd as Record<string, unknown>)[k] = patch[k] === "" ? null : patch[k];
  if (upd.final_price != null) upd.final_price = Math.round(Number(upd.final_price));
  if (upd.paid_amount != null) upd.paid_amount = Math.round(Number(upd.paid_amount));

  // ishchilarni biriktirish
  if (patch.worker_ids) {
    const added = patch.worker_ids.filter((w) => !(o.worker_ids || []).includes(w));
    upd.worker_ids = patch.worker_ids;
    for (const wid of added) {
      const w = await db.get<Worker>("workers", wid);
      if (!w) continue;
      await db.insert("tasks", { order_id: o.id, worker_id: wid, title: `#${o.number} — ${o.title}`, status: "todo", due: patch.deadline || o.deadline || null });
      history.push({ at: now, status: "note", text: `Ishchi biriktirildi: ${w.full_name}`, by: "admin" });
      await notifyWorker(w, `🧰 <b>Sizga yangi ish biriktirildi</b>\n\n#${o.number} — ${esc(o.title)}\nManzil: ${esc(o.address || "—")}\nTel: ${esc(o.phone || "—")}`);
    }
  }

  if (patch.status && patch.status !== o.status) {
    const st = patch.status;
    if (st === "confirmed") {
      const price = upd.final_price ?? o.final_price;
      const deadline = upd.deadline ?? o.deadline;
      if (!price || !deadline) throw new HttpError(400, "Tasdiqlash uchun narx va muddatni kiriting");
    }
    upd.status = st;
    history.push({ at: now, status: st, text: STATUS_LABELS[st] + (patch.reason ? `: ${patch.reason}` : ""), by: "admin" });
    const merged = { ...o, ...upd };
    if (st === "confirmed") {
      const s = await getMiniApp();
      const html = fillTemplate(s.confirm_text, {
        number: o.number, title: esc(o.title), price: money(merged.final_price), deadline: fmtDate(merged.deadline),
        name: esc(client?.first_name || ""),
      });
      await notifyClient(client, html, { text: "📱 Ilovada to'liq ko'rish", path: `/app/orders/${o.id}` });
    } else if (STATUS_MSG[st]) {
      let txt = fillTemplate(STATUS_MSG[st]!, { number: o.number });
      if (patch.reason) txt += `\n\nIzoh: ${esc(patch.reason)}`;
      await notifyClient(client, txt, { text: "📦 Buyurtmani ko'rish", path: `/app/orders/${o.id}` });
    }
  } else if (patch.stage && patch.stage !== o.stage) {
    history.push({ at: now, status: "note", text: `Bosqich: ${patch.stage}`, by: "admin" });
  }
  upd.history = history;
  return db.update<Order>("orders", id, upd as Record<string, unknown>);
}

export function publicOrder(o: Order) {
  const { cost_total: _c, admin_note: _a, ...rest } = o;
  return { ...rest, items: (o.items || []).map(({ cost: _x, ...l }) => l) };
}
