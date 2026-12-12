"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Eye, EyeOff, Star, LayoutGrid, ArrowUp, ArrowDown, Copy } from "lucide-react";
import TemplateEditor, { emptyTemplate, type Draft } from "@/components/admin/TemplateEditor";
import { Badge, Button, Card, Empty, Field, Input, Modal, PageHeader, Skeleton, Textarea, Toggle, cx, useToast } from "@/components/admin/ui";
import { Icon, ICON_KEYS } from "@/components/icons";
import { api } from "@/lib/client-api";
import { money } from "@/lib/format";
import { KINDS } from "@/lib/furniture/kinds";
import type { Category, Product, Template } from "@/lib/types";

type CatDraft = Partial<Category>;
const COLORS = ["#c58b5c", "#8c7a6b", "#6f8a73", "#4f6a8a", "#d29a5a", "#7b6a8c", "#5f8f99", "#9a7b5a", "#b0634a", "#3a3c3f"];

export default function CatalogPage() {
  const toast = useToast();
  const [cats, setCats] = useState<Category[] | null>(null);
  const [tpls, setTpls] = useState<Template[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sel, setSel] = useState<string>("");
  const [catModal, setCatModal] = useState<CatDraft | null>(null);
  const [tplDraft, setTplDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [c, t, p] = await Promise.all([
      api<Category[]>("/api/admin/crud/categories"),
      api<Template[]>("/api/admin/crud/templates"),
      api<Product[]>("/api/admin/crud/products"),
    ]);
    setCats(c);
    setTpls(t);
    setProducts(p);
    setSel((s) => (s && c.find((x) => x.id === s) ? s : c[0]?.id || ""));
  }, []);
  useEffect(() => {
    load().catch((e) => toast(e.message, "err"));
  }, [load, toast]);

  const list = useMemo(() => tpls.filter((t) => t.category_id === sel), [tpls, sel]);
  const cat = cats?.find((c) => c.id === sel);

  const saveCat = async () => {
    if (!catModal?.name) return;
    setSaving(true);
    try {
      const body = { ...catModal, slug: catModal.slug || catModal.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") };
      if (catModal.id) await api(`/api/admin/crud/categories/${catModal.id}`, { method: "PATCH", body });
      else await api("/api/admin/crud/categories", { body: { ...body, sort: cats?.length || 0 } });
      setCatModal(null);
      await load();
      toast("Bo'lim saqlandi");
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setSaving(false);
    }
  };

  const moveCat = async (c: Category, dir: -1 | 1) => {
    if (!cats) return;
    const i = cats.findIndex((x) => x.id === c.id);
    const j = i + dir;
    if (j < 0 || j >= cats.length) return;
    const a = cats[i], b = cats[j];
    await Promise.all([
      api(`/api/admin/crud/categories/${a.id}`, { method: "PATCH", body: { sort: j } }),
      api(`/api/admin/crud/categories/${b.id}`, { method: "PATCH", body: { sort: i } }),
    ]);
    load();
  };

  const saveTpl = async (d: Draft) => {
    setSaving(true);
    try {
      if (d.id) await api(`/api/admin/crud/templates/${d.id}`, { method: "PATCH", body: d });
      else await api("/api/admin/crud/templates", { body: d });
      setTplDraft(null);
      await load();
      toast("Shablon saqlandi — mini appda yangilandi");
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setSaving(false);
    }
  };

  const patchTpl = async (t: Template, patch: Partial<Template>) => {
    await api(`/api/admin/crud/templates/${t.id}`, { method: "PATCH", body: patch });
    load();
  };

  return (
    <div>
      <PageHeader
        title="Bo'limlar va shablonlar"
        sub="Mini appdagi barcha bo'limlar va mebel shablonlarini shu yerda boshqarasiz: nomi, ikonka, rang, 3D model turi, o'lchamlar va standart materiallar."
        actions={<>
          <Button variant="outline" onClick={() => setCatModal({ name: "", icon: "box", color: COLORS[0], description: "", visible: true })}><Plus className="h-4 w-4" /> Bo&apos;lim</Button>
          <Button onClick={() => sel && setTplDraft(emptyTemplate(sel))} disabled={!sel}><Plus className="h-4 w-4" /> Shablon</Button>
        </>}
      />

      {!cats ? (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]"><Skeleton className="h-96" /><Skeleton className="h-96" /></div>
      ) : cats.length === 0 ? (
        <Empty icon={<LayoutGrid className="h-6 w-6" />} title="Bo'limlar yo'q" text="Avval bo'lim yarating (masalan: Oshxona mebeli), so'ng unga shablonlar qo'shing."
          action={<Button onClick={() => setCatModal({ name: "", icon: "chef", color: COLORS[0], description: "", visible: true })}><Plus className="h-4 w-4" /> Bo&apos;lim yaratish</Button>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <Card pad={false} title={`Bo'limlar (${cats.length})`} className="self-start">
            <div className="p-2">
              {cats.map((c, i) => (
                <div key={c.id} onClick={() => setSel(c.id)}
                  className={cx("group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition", sel === c.id ? "bg-white/[.07]" : "hover:bg-white/[.03]")}>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: c.color + "26", color: c.color }}><Icon name={c.icon} className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className={cx("block truncate text-sm font-semibold", !c.visible && "text-mute line-through")}>{c.name}</span>
                    <span className="text-xs text-mute">{tpls.filter((t) => t.category_id === c.id).length} ta shablon</span>
                  </span>
                  <span className="hidden flex-col group-hover:flex">
                    <button onClick={(e) => { e.stopPropagation(); moveCat(c, -1); }} disabled={i === 0} className="text-mute hover:text-cream disabled:opacity-20"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button onClick={(e) => { e.stopPropagation(); moveCat(c, 1); }} disabled={i === cats.length - 1} className="text-mute hover:text-cream disabled:opacity-20"><ArrowDown className="h-3.5 w-3.5" /></button>
                  </span>
                </div>
              ))}
            </div>
          </Card>

          <div>
            {cat && (
              <div className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-ink-2/70 p-5">
                <span className="grid h-14 w-14 place-items-center rounded-2xl" style={{ background: cat.color + "26", color: cat.color }}><Icon name={cat.icon} className="h-7 w-7" /></span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-2xl">{cat.name}</h2>
                  <p className="text-sm text-mute">{cat.description || "—"}</p>
                </div>
                <Badge color={cat.visible ? "#2bb673" : "#8a8a8a"}>{cat.visible ? "Ko'rinadi" : "Yashirin"}</Badge>
                <Button variant="soft" size="sm" onClick={() => setCatModal(cat)}><Pencil className="h-3.5 w-3.5" /> Tahrirlash</Button>
                <Button variant="ghost" size="sm" onClick={async () => {
                  if (!confirm(`"${cat.name}" bo'limi va undagi barcha shablonlar o'chirilsinmi?`)) return;
                  await api(`/api/admin/crud/categories/${cat.id}`, { method: "DELETE" });
                  setSel("");
                  load();
                }}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            )}
            {list.length === 0 ? (
              <Empty icon={<LayoutGrid className="h-6 w-6" />} title="Bu bo'limda shablon yo'q" text="Mijozlar tanlashi uchun birinchi mebel shablonini yarating."
                action={<Button onClick={() => setTplDraft(emptyTemplate(sel))}><Plus className="h-4 w-4" /> Shablon yaratish</Button>} />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {list.map((t) => {
                  const sw = Object.values(t.config.defaults || {}).map((id) => products.find((p) => p.id === id)).filter((p) => p && !["petlya", "rels"].includes(p.type)).slice(0, 5);
                  return (
                    <div key={t.id} className="group overflow-hidden rounded-2xl border border-line bg-ink-2/80 transition hover:border-brass/30">
                      <div className="relative h-36 overflow-hidden" style={{ background: `linear-gradient(135deg, ${sw[1]?.color || "#3a302a"}, ${sw[0]?.color || "#1d1915"})` }}>
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,.25),transparent_60%)]" />
                        <Icon name={cat?.icon} className="absolute -bottom-4 -right-3 h-32 w-32 text-white/15" />
                        <div className="absolute left-4 top-4 flex gap-1.5">
                          {t.popular && <span className="flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-semibold text-brass-2 backdrop-blur"><Star className="h-3 w-3 fill-current" /> Mashhur</span>}
                          {!t.visible && <span className="rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-semibold backdrop-blur">Yashirin</span>}
                        </div>
                        <div className="absolute bottom-3 left-4 flex -space-x-1.5">
                          {sw.map((p) => <span key={p!.id} title={p!.name} className="h-6 w-6 rounded-full border-2 border-white/80 shadow" style={{ background: p!.color }} />)}
                        </div>
                      </div>
                      <div className="p-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-brass">{KINDS[t.kind]?.label}</p>
                        <h3 className="mt-0.5 font-semibold">{t.name}</h3>
                        <p className="mt-1 line-clamp-2 text-xs text-mute">{t.description}</p>
                        <p className="mt-3 text-xs text-mute">Ish haqi: <span className="text-cream">{money(t.base_price)}</span> · {t.config.dims.w[0]}–{t.config.dims.w[1]} mm</p>
                        <div className="mt-4 flex gap-1.5">
                          <Button size="sm" variant="soft" className="flex-1" onClick={() => setTplDraft(t)}><Pencil className="h-3.5 w-3.5" /> Tahrirlash</Button>
                          <Button size="sm" variant="ghost" title="Ko'rinish" onClick={() => patchTpl(t, { visible: !t.visible })}>{t.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}</Button>
                          <Button size="sm" variant="ghost" title="Mashhur" onClick={() => patchTpl(t, { popular: !t.popular })}><Star className={cx("h-3.5 w-3.5", t.popular && "fill-brass text-brass")} /></Button>
                          <Button size="sm" variant="ghost" title="Nusxa" onClick={() => { const { id: _i, ...rest } = t; setTplDraft({ ...rest, name: t.name + " (nusxa)" }); }}><Copy className="h-3.5 w-3.5" /></Button>
                          <Button size="sm" variant="ghost" title="O'chirish" onClick={async () => { if (confirm("Shablon o'chirilsinmi?")) { await api(`/api/admin/crud/templates/${t.id}`, { method: "DELETE" }); load(); } }}><Trash2 className="h-3.5 w-3.5" /></Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <Modal open={!!catModal} onClose={() => setCatModal(null)} title={catModal?.id ? "Bo'limni tahrirlash" : "Yangi bo'lim"}
        footer={<><Button variant="ghost" onClick={() => setCatModal(null)}>Bekor qilish</Button><Button loading={saving} onClick={saveCat} disabled={!catModal?.name}>Saqlash</Button></>}>
        {catModal && (
          <div className="space-y-5">
            <div className="flex items-center gap-4 rounded-2xl bg-white/[.03] p-4">
              <span className="grid h-14 w-14 place-items-center rounded-2xl" style={{ background: (catModal.color || "#c99a6b") + "26", color: catModal.color }}><Icon name={catModal.icon} className="h-7 w-7" /></span>
              <div><p className="font-semibold">{catModal.name || "Bo'lim nomi"}</p><p className="text-xs text-mute">Mini appda shunday ko&apos;rinadi</p></div>
            </div>
            <Field label="Nomi"><Input value={catModal.name || ""} onChange={(e) => setCatModal({ ...catModal, name: e.target.value })} placeholder="Oshxona mebeli" /></Field>
            <Field label="Qisqa tavsif"><Textarea value={catModal.description || ""} onChange={(e) => setCatModal({ ...catModal, description: e.target.value })} className="min-h-[60px]" /></Field>
            <Field label="Ikonka">
              <div className="flex flex-wrap gap-2">
                {ICON_KEYS.map((k) => (
                  <button key={k} onClick={() => setCatModal({ ...catModal, icon: k })} className={cx("grid h-10 w-10 place-items-center rounded-xl border transition", catModal.icon === k ? "border-brass bg-brass/15 text-brass" : "border-line text-mute hover:text-cream")}><Icon name={k} className="h-5 w-5" /></button>
                ))}
              </div>
            </Field>
            <Field label="Rang">
              <div className="flex flex-wrap items-center gap-2">
                {COLORS.map((c) => <button key={c} onClick={() => setCatModal({ ...catModal, color: c })} className={cx("h-8 w-8 rounded-full border-2 transition", catModal.color === c ? "scale-110 border-white" : "border-transparent")} style={{ background: c }} />)}
                <input type="color" value={catModal.color || "#c99a6b"} onChange={(e) => setCatModal({ ...catModal, color: e.target.value })} className="h-8 w-10 cursor-pointer rounded bg-transparent" />
              </div>
            </Field>
            <Toggle checked={catModal.visible !== false} onChange={(v) => setCatModal({ ...catModal, visible: v })} label="Mini appda ko'rinsin" />
          </div>
        )}
      </Modal>

      {tplDraft && cats && <TemplateEditor draft={tplDraft} categories={cats} products={products} saving={saving} onClose={() => setTplDraft(null)} onSave={saveTpl} />}
    </div>
  );
}
