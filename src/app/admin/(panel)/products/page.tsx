"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Search, Package, Percent } from "lucide-react";
import { Badge, Button, Empty, Field, Input, Modal, PageHeader, Select, Skeleton, Toggle, cx, inputCls, useToast } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import { money } from "@/lib/format";
import { FINISH_LABELS, SLOT_LABELS, UNIT_LABELS, type Finish, type Product, type SlotType, type Unit } from "@/lib/types";

const DEFAULT_UNIT: Record<SlotType, Unit> = {
  korpus: "m2", fasad: "m2", stoleshnitsa: "m", tutqich: "dona", oyoq: "dona", oyna: "m2", mato: "m2", matras: "dona", metall: "m", petlya: "dona", rels: "dona",
};

export default function ProductsPage() {
  const toast = useToast();
  const [rows, setRows] = useState<Product[] | null>(null);
  const [type, setType] = useState<"all" | SlotType>("all");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<Partial<Product> | null>(null);
  const [bulk, setBulk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => api<Product[]>("/api/admin/crud/products").then(setRows), []);
  useEffect(() => {
    load().catch((e) => toast(e.message, "err"));
  }, [load, toast]);

  const list = useMemo(() => {
    const s = q.toLowerCase();
    return (rows || []).filter((p) => (type === "all" || p.type === type) && (!s || (p.name + " " + (p.sku || "")).toLowerCase().includes(s)));
  }, [rows, type, q]);

  const save = async () => {
    if (!edit?.name) return;
    setSaving(true);
    try {
      if (edit.id) await api(`/api/admin/crud/products/${edit.id}`, { method: "PATCH", body: edit });
      else await api("/api/admin/crud/products", { body: edit });
      setEdit(null);
      await load();
      toast("Mahsulot saqlandi");
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setSaving(false);
    }
  };

  const applyBulk = async () => {
    const pct = Number(bulk);
    if (!pct) return;
    setSaving(true);
    for (const p of list) {
      await api(`/api/admin/crud/products/${p.id}`, { method: "PATCH", body: { sale_price: Math.round((p.sale_price * (1 + pct / 100)) / 1000) * 1000 } });
    }
    setSaving(false);
    setBulk(null);
    load();
    toast(`${list.length} ta mahsulot narxi ${pct > 0 ? "+" : ""}${pct}% o'zgartirildi`);
  };

  const margin = (p: Partial<Product>) => (p.sale_price && p.cost_price ? Math.round(((p.sale_price - p.cost_price) / p.sale_price) * 100) : 0);

  return (
    <div>
      <PageHeader
        title="Mahsulotlar va narxlar"
        sub="Mebel qismlari va materiallar: kelish narxi faqat sizga ko'rinadi, mijoz mebelni sotuv narxida yig'adi. Narxlar test uchun taxminiy kiritilgan."
        actions={<>
          <Button variant="outline" onClick={() => setBulk("10")} disabled={!list.length}><Percent className="h-4 w-4" /> Narxlarni o&apos;zgartirish</Button>
          <Button onClick={() => setEdit({ type: type === "all" ? "korpus" : type, unit: DEFAULT_UNIT[type === "all" ? "korpus" : type], finish: "matte", color: "#c9a77a", active: true, cost_price: 0, sale_price: 0 })}><Plus className="h-4 w-4" /> Mahsulot</Button>
        </>}
      />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-line bg-ink-2/70 p-1.5">
          {(["all", ...Object.keys(SLOT_LABELS)] as ("all" | SlotType)[]).map((k) => (
            <button key={k} onClick={() => setType(k)} className={cx("shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition", type === k ? "bg-white/10 text-cream" : "text-mute hover:text-cream")}>
              {k === "all" ? "Barchasi" : SLOT_LABELS[k].split(" (")[0]}
              <span className="ml-1.5 text-[10px] text-mute">{k === "all" ? rows?.length || 0 : rows?.filter((p) => p.type === k).length || 0}</span>
            </button>
          ))}
        </div>
        <div className="relative lg:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Qidirish..." className={cx(inputCls, "h-12 pl-10")} />
        </div>
      </div>

      {!rows ? (
        <div className="space-y-2">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : list.length === 0 ? (
        <Empty icon={<Package className="h-6 w-6" />} title="Mahsulotlar yo'q" text="Korpus, fasad, tutqich va boshqa materiallarni qo'shing — mijoz ularni mini appda tanlaydi." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-ink-2/70">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-mute">
                <th className="px-5 py-3 font-semibold">Mahsulot</th>
                <th className="px-3 py-3 font-semibold">Turi</th>
                <th className="px-3 py-3 text-right font-semibold">Kelish narxi</th>
                <th className="px-3 py-3 text-right font-semibold">Sotuv narxi</th>
                <th className="px-3 py-3 text-right font-semibold">Ustama</th>
                <th className="px-3 py-3 font-semibold">Holat</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {list.map((p) => (
                <tr key={p.id} className="hover:bg-white/[.02]">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="h-10 w-10 shrink-0 rounded-xl border border-white/10 shadow-inner" style={{ background: p.finish === "wood" ? `repeating-linear-gradient(100deg, ${p.color}, ${p.color} 6px, color-mix(in srgb, ${p.color} 80%, black) 8px)` : p.finish === "metal" || p.finish === "mirror" ? `linear-gradient(135deg, ${p.color}, #fff8, ${p.color})` : p.color }} />
                      <div>
                        <p className="font-semibold">{p.name}</p>
                        <p className="text-xs text-mute">{FINISH_LABELS[p.finish]}{p.sku ? ` · ${p.sku}` : ""}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-mute">{SLOT_LABELS[p.type]?.split(" (")[0]}</td>
                  <td className="px-3 py-3 text-right text-mute">{money(p.cost_price, "")} <span className="text-[10px]">/{UNIT_LABELS[p.unit]}</span></td>
                  <td className="px-3 py-3 text-right font-semibold">{money(p.sale_price, "")} <span className="text-[10px] font-normal text-mute">/{UNIT_LABELS[p.unit]}</span></td>
                  <td className="px-3 py-3 text-right"><span className={cx("font-semibold", margin(p) >= 25 ? "text-[#2bb673]" : margin(p) > 0 ? "text-[#e0a43a]" : "text-[#e5484d]")}>{margin(p)}%</span></td>
                  <td className="px-3 py-3"><Badge color={p.active ? "#2bb673" : "#8a8a8a"}>{p.active ? "Faol" : "Nofaol"}</Badge></td>
                  <td className="px-5 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setEdit(p)}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button size="sm" variant="ghost" onClick={async () => { if (confirm(`"${p.name}" o'chirilsinmi?`)) { await api(`/api/admin/crud/products/${p.id}`, { method: "DELETE" }); load(); } }}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Mahsulotni tahrirlash" : "Yangi mahsulot"}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Bekor qilish</Button><Button loading={saving} onClick={save} disabled={!edit?.name}>Saqlash</Button></>}>
        {edit && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nomi" className="sm:col-span-2"><Input value={edit.name || ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Masalan: MDF Mat Olivka" /></Field>
            <Field label="Turi (qaysi qism uchun)">
              <Select value={edit.type} onChange={(e) => { const t = e.target.value as SlotType; setEdit({ ...edit, type: t, unit: DEFAULT_UNIT[t] }); }}>
                {Object.entries(SLOT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
            <Field label="O'lchov birligi">
              <Select value={edit.unit} onChange={(e) => setEdit({ ...edit, unit: e.target.value as Unit })}>
                <option value="m2">m² (kvadrat metr)</option>
                <option value="m">p/m (pogon metr)</option>
                <option value="dona">dona</option>
              </Select>
            </Field>
            <Field label="Kelish narxi (so'm)" hint="Faqat sizga ko'rinadi"><Input type="number" value={edit.cost_price ?? ""} onChange={(e) => setEdit({ ...edit, cost_price: Number(e.target.value) })} /></Field>
            <Field label="Sotuv narxi (so'm)" hint={`Ustama: ${margin(edit)}%`}><Input type="number" value={edit.sale_price ?? ""} onChange={(e) => setEdit({ ...edit, sale_price: Number(e.target.value) })} /></Field>
            <Field label="Rang (3D ko'rinish uchun)">
              <div className="flex gap-2">
                <input type="color" value={edit.color || "#cccccc"} onChange={(e) => setEdit({ ...edit, color: e.target.value })} className="h-10 w-12 cursor-pointer rounded-lg border border-line bg-transparent" />
                <Input value={edit.color || ""} onChange={(e) => setEdit({ ...edit, color: e.target.value })} />
              </div>
            </Field>
            <Field label="Sirt turi (tekstura)">
              <Select value={edit.finish} onChange={(e) => setEdit({ ...edit, finish: e.target.value as Finish })}>
                {Object.entries(FINISH_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
            <Field label="Artikul (SKU)"><Input value={edit.sku || ""} onChange={(e) => setEdit({ ...edit, sku: e.target.value })} /></Field>
            <Field label="Omborda"><Input type="number" value={edit.stock ?? ""} onChange={(e) => setEdit({ ...edit, stock: Number(e.target.value) })} /></Field>
            <div className="sm:col-span-2"><Toggle checked={edit.active !== false} onChange={(v) => setEdit({ ...edit, active: v })} label="Faol (mijozlar tanlay oladi)" /></div>
          </div>
        )}
      </Modal>

      <Modal open={bulk !== null} onClose={() => setBulk(null)} title="Sotuv narxlarini ommaviy o'zgartirish"
        footer={<><Button variant="ghost" onClick={() => setBulk(null)}>Bekor qilish</Button><Button loading={saving} onClick={applyBulk}>Qo&apos;llash ({list.length} ta)</Button></>}>
        <p className="mb-4 text-sm text-mute">Joriy filtrdagi {list.length} ta mahsulotning sotuv narxi foizga o&apos;zgaradi (masalan, dollar kursi oshganda). Kamaytirish uchun manfiy son kiriting.</p>
        <Field label="Foiz (%)"><Input type="number" value={bulk || ""} onChange={(e) => setBulk(e.target.value)} /></Field>
      </Modal>
    </div>
  );
}
