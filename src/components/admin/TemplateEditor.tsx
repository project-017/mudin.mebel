"use client";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { DoorOpen, Ruler } from "lucide-react";
import { generate } from "@/lib/furniture/generate";
import { priceModel } from "@/lib/furniture/pricing";
import { defaultOptions, KIND_LIST, KINDS } from "@/lib/furniture/kinds";
import { money } from "@/lib/format";
import { SLOT_LABELS, type Category, type FurnitureKind, type Product, type SlotType, type Template } from "@/lib/types";
import { Button, Field, Input, Modal, Select, Textarea, Toggle, cx } from "./ui";

const Scene = dynamic(() => import("@/components/three/Scene"), { ssr: false, loading: () => <div className="skeleton-dark h-full w-full" /> });

export type Draft = Omit<Template, "id"> & { id?: string };

export function emptyTemplate(category_id: string, kind: FurnitureKind = "kitchen"): Draft {
  const m = KINDS[kind];
  return {
    category_id, name: "", kind, description: "", base_price: 500000, popular: false, visible: true, sort: 99,
    config: { dims: { ...m.dims }, slots: m.slots, defaults: {}, optionDefaults: {} },
  };
}

export default function TemplateEditor({
  draft, categories, products, onClose, onSave, saving,
}: { draft: Draft; categories: Category[]; products: Product[]; onClose: () => void; onSave: (d: Draft) => void; saving: boolean }) {
  const [d, setD] = useState<Draft>(draft);
  const [open, setOpen] = useState(false);
  const meta = KINDS[d.kind];
  const dims = d.config.dims;
  const options = useMemo(() => defaultOptions(d.kind, d.config.optionDefaults), [d.kind, d.config.optionDefaults]);
  const selection = useMemo(() => ({ w: dims.w[2], h: dims.h[2], d: dims.d[2], materials: d.config.defaults, options }), [dims, d.config.defaults, options]);
  const price = useMemo(() => priceModel(generate(d.kind, selection), selection, d, products), [d, selection, products]);

  const setKind = (kind: FurnitureKind) => {
    const m = KINDS[kind];
    setD({ ...d, kind, config: { dims: { ...m.dims }, slots: m.slots, defaults: d.config.defaults, optionDefaults: {} } });
  };
  const setDim = (k: "w" | "h" | "d", i: number, v: number) => {
    const arr = [...dims[k]] as [number, number, number];
    arr[i] = v;
    setD({ ...d, config: { ...d.config, dims: { ...dims, [k]: arr } } });
  };
  const setDefault = (slot: SlotType, id: string) => setD({ ...d, config: { ...d.config, defaults: { ...d.config.defaults, [slot]: id } } });
  const setOpt = (k: string, v: string | boolean) => setD({ ...d, config: { ...d.config, optionDefaults: { ...(d.config.optionDefaults || {}), [k]: v } } });

  return (
    <Modal open onClose={onClose} wide="xl" title={d.id ? "Shablonni tahrirlash" : "Yangi mebel shabloni"}
      footer={<>
        <span className="mr-auto self-center text-sm text-mute">Taxminiy narx (standart o&apos;lchamda): <b className="text-cream">{money(price.total)}</b> · kelish: {money(price.cost)}</span>
        <Button variant="ghost" onClick={onClose}>Bekor qilish</Button>
        <Button loading={saving} onClick={() => onSave({ ...d, config: { ...d.config, slots: meta.slots } })} disabled={!d.name}>Saqlash</Button>
      </>}>
      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <div className="lg:sticky lg:top-0 lg:self-start">
          <div className="relative h-[300px] overflow-hidden rounded-2xl border border-line sm:h-[440px]">
            <Scene kind={d.kind} selection={selection} config={d.config} products={products} open={open} showDims className="h-full w-full" />
            <div className="absolute right-3 top-3 flex gap-2">
              <button onClick={() => setOpen(!open)} className="flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs backdrop-blur"><DoorOpen className="h-3.5 w-3.5" /> {open ? "Yopish" : "Ochish"}</button>
            </div>
          </div>
          <p className="mt-3 text-xs text-mute">💡 Bu ko&apos;rinish mijozga mini appda qanday chiqishini ko&apos;rsatadi. Material va o&apos;lchamlarni o&apos;zgartirsangiz darhol yangilanadi.</p>
        </div>

        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nomi" className="sm:col-span-2"><Input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="Masalan: Modern oshxona" /></Field>
            <Field label="Bo'lim">
              <Select value={d.category_id} onChange={(e) => setD({ ...d, category_id: e.target.value })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Mebel turi (3D model)">
              <Select value={d.kind} onChange={(e) => setKind(e.target.value as FurnitureKind)}>
                {KIND_LIST.map((k) => <option key={k.kind} value={k.kind}>{k.label}</option>)}
              </Select>
            </Field>
            <Field label="Tavsif" className="sm:col-span-2"><Textarea value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} className="min-h-[70px]" /></Field>
            <Field label="Ish haqi (ishlab chiqarish + o'rnatish)" hint="O'lchamga qarab avtomatik moslashadi"><Input type="number" value={d.base_price} onChange={(e) => setD({ ...d, base_price: Number(e.target.value) })} /></Field>
            <div className="flex flex-col justify-end gap-3 pb-1">
              <Toggle checked={d.visible} onChange={(v) => setD({ ...d, visible: v })} label="Mini appda ko'rinsin" />
              <Toggle checked={d.popular} onChange={(v) => setD({ ...d, popular: v })} label="⭐ Mashhur (bosh sahifada)" />
            </div>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-mute"><Ruler className="h-3.5 w-3.5" /> O&apos;lchamlar (mm): min · max · standart</p>
            <div className="space-y-2">
              {(["w", "h", "d"] as const).map((k) => (
                <div key={k} className="grid grid-cols-[110px_1fr_1fr_1fr] items-center gap-2">
                  <span className="text-sm text-cream/80">{meta.dimLabels[k]}</span>
                  {[0, 1, 2].map((i) => <Input key={i} type="number" step={10} value={dims[k][i]} onChange={(e) => setDim(k, i, Number(e.target.value))} className={cx(i === 2 && "border-brass/30")} />)}
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-mute">Standart materiallar (mijoz o&apos;zgartira oladi)</p>
            <div className="space-y-2">
              {[...meta.slots, "petlya" as SlotType, "rels" as SlotType].map((slot) => {
                const list = products.filter((p) => p.type === slot && p.active);
                const cur = list.find((p) => p.id === d.config.defaults[slot]) || list[0];
                return (
                  <div key={slot} className="grid grid-cols-[110px_1fr] items-center gap-2">
                    <span className="text-sm text-cream/80">{SLOT_LABELS[slot].split(" (")[0]}</span>
                    <div className="flex items-center gap-2">
                      <span className="h-9 w-9 shrink-0 rounded-lg border border-line" style={{ background: cur?.color || "#333" }} />
                      <Select value={cur?.id || ""} onChange={(e) => setDefault(slot, e.target.value)}>
                        {list.length === 0 && <option value="">— mahsulot yo&apos;q —</option>}
                        {list.map((p) => <option key={p.id} value={p.id}>{p.name} · {money(p.sale_price)}</option>)}
                      </Select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {meta.options.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-mute">Standart variantlar</p>
              <div className="space-y-3">
                {meta.options.map((o) =>
                  o.type === "bool" ? (
                    <Toggle key={o.key} checked={!!options[o.key]} onChange={(v) => setOpt(o.key, v)} label={o.label} />
                  ) : (
                    <div key={o.key} className="grid grid-cols-[150px_1fr] items-center gap-2">
                      <span className="text-sm text-cream/80">{o.label}</span>
                      <Select value={String(options[o.key])} onChange={(e) => setOpt(o.key, e.target.value)}>
                        {o.values!.map((v) => <option key={v.v} value={v.v}>{v.label}</option>)}
                      </Select>
                    </div>
                  ),
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
