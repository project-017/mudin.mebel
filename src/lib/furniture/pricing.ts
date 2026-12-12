import type { CheckLine, Product, PublicProduct, Selection, SlotType, Template } from "../types";
import { KINDS } from "./kinds";
import type { Model, Part } from "./generate";

type AnyProduct = Product | PublicProduct;

function partQty(p: Part, unit: string) {
  const [a, b, c] = p.size;
  if (unit === "dona") return 1;
  if (unit === "m") return p.length ?? Math.max(a, b, c);
  // m2
  if (p.area != null) return p.area;
  if (p.slot === "mato" || p.slot === "matras") return a * b + a * c + b * c; // qoplama — yarim sirt (ko'rinadigan)
  const s = [a, b, c].sort((x, y) => y - x);
  return s[0] * s[1];
}

export function resolveProduct(
  slot: SlotType,
  sel: Selection,
  tpl: Pick<Template, "config">,
  products: AnyProduct[],
): AnyProduct | undefined {
  const active = products.filter((p) => p.active && p.type === slot);
  const want = sel.materials[slot] || tpl.config.defaults?.[slot];
  return active.find((p) => p.id === want) || active[0];
}

export function priceModel(
  model: Model,
  sel: Selection,
  tpl: Pick<Template, "config" | "base_price" | "kind">,
  products: AnyProduct[],
): { lines: CheckLine[]; total: number; cost: number } {
  const bySlot = new Map<SlotType, Part[]>();
  for (const p of model.parts) {
    if (!p.slot) continue;
    if (!bySlot.has(p.slot)) bySlot.set(p.slot, []);
    bySlot.get(p.slot)!.push(p);
  }
  const lines: CheckLine[] = [];
  let cost = 0;
  const order: SlotType[] = ["korpus", "fasad", "stoleshnitsa", "oyna", "mato", "matras", "metall", "oyoq", "tutqich"];
  for (const slot of order) {
    const parts = bySlot.get(slot);
    if (!parts?.length) continue;
    const prod = resolveProduct(slot, sel, tpl, products);
    if (!prod) continue;
    let qty = parts.reduce((s, p) => s + partQty(p, prod.unit), 0);
    if (prod.unit === "m2") qty = qty * 1.12; // kesish chiqindisi ~12%
    qty = prod.unit === "dona" ? Math.round(qty) : Math.round(qty * 100) / 100;
    const total = Math.round(qty * prod.sale_price);
    const pc = (prod as Product).cost_price;
    if (pc != null) cost += Math.round(qty * pc);
    lines.push({ product_id: prod.id, name: prod.name, slot, qty, unit: prod.unit, price: prod.sale_price, total, cost: pc });
  }
  for (const [slot, qty] of [["petlya", model.hardware.petlya], ["rels", model.hardware.rels]] as [SlotType, number][]) {
    if (!qty) continue;
    const prod = resolveProduct(slot, sel, tpl, products);
    if (!prod) continue;
    const total = Math.round(qty * prod.sale_price);
    const pc = (prod as Product).cost_price;
    if (pc != null) cost += Math.round(qty * pc);
    lines.push({ product_id: prod.id, name: prod.name, slot, qty, unit: prod.unit, price: prod.sale_price, total, cost: pc });
  }
  const defW = KINDS[tpl.kind]?.dims.w[2] || sel.w;
  const factor = Math.max(0.6, Math.min(2.2, sel.w / defW));
  const service = Math.round((tpl.base_price * factor) / 1000) * 1000;
  if (service > 0)
    lines.push({ name: "Ishlab chiqarish, yetkazish va o'rnatish", slot: "service", qty: 1, unit: "xizmat", price: service, total: service });
  const total = lines.reduce((s, l) => s + l.total, 0);
  return { lines, total, cost };
}

export function stripCost(lines: CheckLine[]): CheckLine[] {
  return lines.map(({ cost: _c, ...l }) => l);
}
