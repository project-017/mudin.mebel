import { generate } from "@/lib/furniture/generate";
import { priceModel } from "@/lib/furniture/pricing";
import { defaultOptions } from "@/lib/furniture/kinds";
import type { PublicProduct, Selection, Template } from "@/lib/types";

export function defaultSelection(t: Template): Selection {
  return {
    w: t.config.dims.w[2], h: t.config.dims.h[2], d: t.config.dims.d[2],
    materials: { ...t.config.defaults }, options: defaultOptions(t.kind, t.config.optionDefaults),
  };
}

const cache = new Map<string, number>();
export function startPrice(t: Template, products: PublicProduct[]) {
  const k = t.id + products.length;
  if (cache.has(k)) return cache.get(k)!;
  const s = defaultSelection(t);
  const v = priceModel(generate(t.kind, s), s, t, products).total;
  cache.set(k, v);
  return v;
}
