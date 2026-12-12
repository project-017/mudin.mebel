"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Camera, DoorOpen, Ruler, Box, Eye, ArrowUpFromLine, Palette, SlidersHorizontal, Receipt, Home as HomeIcon, Minus, Plus, Check, ChevronUp, PartyPopper, Info } from "lucide-react";
import { useApp, haptic } from "@/components/app/AppProvider";
import { Btn, Loading, Sheet, cx, fieldCls, swatchStyle } from "@/components/app/ui";
import { defaultSelection } from "@/components/app/price";
import type { CameraView } from "@/components/three/Scene";
import { generate } from "@/lib/furniture/generate";
import { priceModel } from "@/lib/furniture/pricing";
import { KINDS } from "@/lib/furniture/kinds";
import { money } from "@/lib/format";
import { SLOT_LABELS, UNIT_LABELS, type Order, type Selection, type SlotType } from "@/lib/types";

const Scene = dynamic(() => import("@/components/three/Scene"), { ssr: false, loading: () => <div className="skeleton h-full w-full" /> });
const ARView = dynamic(() => import("@/components/three/ARView"), { ssr: false });

const WALLS = ["#ebe5dc", "#f4f1ec", "#d9d4cc", "#c9d1c8", "#d6dde3", "#e9d9c8", "#3b3a38", "#b7a99a"];
const FLOORS = [["parquet", "Parket"], ["tile", "Kafel"], ["concrete", "Beton"]] as const;
type Tab = "materials" | "size" | "options" | "room" | "check";

function Configurator() {
  const { id } = useParams<{ id: string }>();
  const sp = useSearchParams();
  const { boot, call } = useApp();
  const tpl = boot?.templates.find((t) => t.id === id);
  const [sel, setSel] = useState<Selection | null>(null);
  const [tab, setTab] = useState<Tab>("materials");
  const [open, setOpen] = useState(false);
  const [dims, setDims] = useState(false);
  const [view, setView] = useState<CameraView>("3d");
  const [wall, setWall] = useState(WALLS[0]);
  const [floor, setFloor] = useState<"parquet" | "tile" | "concrete">("parquet");
  const [ar, setAr] = useState(false);
  const [checkout, setCheckout] = useState(false);
  const [done, setDone] = useState<Order | null>(null);
  const [miniCheck, setMiniCheck] = useState(false);
  const [bump, setBump] = useState(0);
  const canvas = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!tpl || sel) return;
    const from = sp.get("o");
    if (from) {
      call<Order>(`/api/app/orders/${from}`).then((o) => setSel(o.config || defaultSelection(tpl))).catch(() => setSel(defaultSelection(tpl)));
    } else setSel(defaultSelection(tpl));
  }, [tpl, sel, sp, call]);

  const price = useMemo(() => {
    if (!tpl || !sel || !boot) return null;
    return priceModel(generate(tpl.kind, sel), sel, tpl, boot.products);
  }, [tpl, sel, boot]);

  useEffect(() => setBump((b) => b + 1), [price?.total]);

  const onCanvas = useCallback((c: HTMLCanvasElement) => (canvas.current = c), []);

  if (!boot) return <Loading />;
  if (!tpl) return <div className="p-10 text-center text-stone">Model topilmadi. <Link href="/app" className="text-[var(--accent)]">Bosh sahifa</Link></div>;
  if (!sel || !price) return <Loading />;

  const meta = KINDS[tpl.kind];
  const setMat = (slot: SlotType, pid: string) => { haptic("select"); setSel({ ...sel, materials: { ...sel.materials, [slot]: pid } }); };
  const setOpt = (k: string, v: string | boolean) => { haptic("select"); setSel({ ...sel, options: { ...sel.options, [k]: v } }); };
  const setDim = (k: "w" | "h" | "d", v: number) => {
    const [mn, mx] = tpl.config.dims[k];
    setSel({ ...sel, [k]: Math.max(mn, Math.min(mx, Math.round(v / 10) * 10)) });
  };
  const slots = meta.slots.filter((s) => boot.products.some((p) => p.type === s));
  const hasDoors = generate(tpl.kind, sel).parts.some((p) => p.door || p.drawer || p.slide);

  const TABS: { k: Tab; label: string; icon: typeof Palette }[] = [
    { k: "materials", label: "Materiallar", icon: Palette },
    { k: "size", label: "O'lcham", icon: Ruler },
    ...(meta.options.length ? [{ k: "options" as Tab, label: "Variantlar", icon: SlidersHorizontal }] : []),
    { k: "room", label: "Xona", icon: HomeIcon },
    { k: "check", label: "Chek", icon: Receipt },
  ];

  return (
    <div className="mx-auto flex h-[100dvh] max-w-xl flex-col bg-sand lg:max-w-none lg:flex-row">
      {/* 3D ko'rinish */}
      <div className="relative h-[46dvh] shrink-0 lg:h-full lg:flex-1">
        <Scene kind={tpl.kind} selection={sel} config={tpl.config} products={boot.products} open={open} view={view} wall={wall} floor={floor} showDims={dims} onCanvas={onCanvas} className="h-full w-full" />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
          <div className="pointer-events-auto max-w-[60%] rounded-2xl bg-white/85 px-3.5 py-2 shadow-sm backdrop-blur">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">{meta.label}</p>
            <p className="truncate text-sm font-bold">{tpl.name}</p>
          </div>
          <div className="pointer-events-auto flex flex-col gap-2">
            {hasDoors && (
              <button onClick={() => { haptic(); setOpen(!open); }} className={cx("grid h-10 w-10 place-items-center rounded-full shadow-sm backdrop-blur", open ? "bg-coal text-white" : "bg-white/85")} title="Eshiklarni ochish"><DoorOpen className="h-[18px] w-[18px]" /></button>
            )}
            <button onClick={() => { haptic(); setDims(!dims); }} className={cx("grid h-10 w-10 place-items-center rounded-full shadow-sm backdrop-blur", dims ? "bg-coal text-white" : "bg-white/85")} title="O'lchamlar"><Ruler className="h-[18px] w-[18px]" /></button>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-3">
          <div className="flex rounded-full bg-white/85 p-1 shadow-sm backdrop-blur">
            {([["3d", Box, "3D"], ["front", Eye, "Old"], ["top", ArrowUpFromLine, "Tepa"]] as const).map(([v, I, l]) => (
              <button key={v} onClick={() => { haptic("select"); setView(v); }} className={cx("flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition", view === v ? "bg-coal text-white" : "text-coal")}><I className="h-3.5 w-3.5" />{l}</button>
            ))}
          </div>
          <button onClick={() => { haptic("medium"); setAr(true); }} className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2.5 text-[13px] font-bold text-white shadow-lg">
            <Camera className="h-4 w-4" /> Vizual ko&apos;rish
          </button>
        </div>
      </div>

      {/* boshqaruv paneli */}
      <div className="flex min-h-0 flex-1 flex-col rounded-t-[28px] bg-paper shadow-[0_-10px_30px_-15px_rgba(0,0,0,.15)] lg:w-[440px] lg:flex-none lg:rounded-none">
        <div className="no-scrollbar flex gap-1 overflow-x-auto px-4 pt-4">
          {TABS.map((t) => (
            <button key={t.k} onClick={() => { haptic("select"); setTab(t.k); }} className={cx("flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-bold transition", tab === t.k ? "bg-coal text-white" : "text-stone")}>
              <t.icon className="h-4 w-4" /> {t.label}
              {t.k === "check" && <span className={cx("rounded-full px-1.5 text-[10px]", tab === t.k ? "bg-white/20" : "bg-black/5")}>{price.lines.length}</span>}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-4 pt-4">
          {tab === "materials" && (
            <div className="space-y-6">
              {slots.map((slot) => {
                const list = boot.products.filter((p) => p.type === slot);
                const cur = list.find((p) => p.id === (sel.materials[slot] || tpl.config.defaults[slot])) || list[0];
                const line = price.lines.find((l) => l.slot === slot);
                return (
                  <div key={slot}>
                    <div className="mb-2.5 flex items-baseline justify-between gap-2">
                      <p className="text-[13px] font-bold">{SLOT_LABELS[slot]}</p>
                      <p className="truncate text-[12px] text-stone">{cur?.name} · <span className="font-semibold text-coal">{money(cur?.sale_price, "")}</span>/{UNIT_LABELS[cur?.unit || "dona"]}</p>
                    </div>
                    <div className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
                      {list.map((p) => {
                        const on = p.id === cur?.id;
                        return (
                          <button key={p.id} onClick={() => setMat(slot, p.id)} className="flex w-[68px] shrink-0 flex-col items-center gap-1.5">
                            <span className={cx("relative grid h-14 w-14 place-items-center rounded-2xl border-[3px] shadow-sm transition", on ? "scale-105 border-[var(--accent)]" : "border-white")} style={swatchStyle(p)}>
                              {on && <span className="grid h-5 w-5 place-items-center rounded-full bg-white/90 shadow"><Check className="h-3 w-3 text-[var(--accent)]" strokeWidth={3} /></span>}
                            </span>
                            <span className={cx("line-clamp-2 text-center text-[10px] leading-tight", on ? "font-bold" : "text-stone")}>{p.name.replace(/^(LDSP|MDF|Stoleshnitsa|Tutqich|Oyoq|Metall profil|Velyur|Ko'zgu|Shisha)\s/, "")}</span>
                          </button>
                        );
                      })}
                    </div>
                    {line && <p className="mt-1.5 text-[11px] text-stone">Chekda: {line.qty} {UNIT_LABELS[line.unit]} × {money(line.price, "")} = <b className="text-coal">{money(line.total)}</b></p>}
                  </div>
                );
              })}
            </div>
          )}

          {tab === "size" && (
            <div className="space-y-6">
              {(["w", "h", "d"] as const).map((k) => {
                const [mn, mx] = tpl.config.dims[k];
                if (mn === mx) return null;
                return (
                  <div key={k}>
                    <div className="mb-3 flex items-center justify-between">
                      <p className="text-[13px] font-bold">{meta.dimLabels[k]}</p>
                      <div className="flex items-center gap-2">
                        <button onClick={() => setDim(k, sel[k] - 50)} className="grid h-8 w-8 place-items-center rounded-full bg-black/5"><Minus className="h-4 w-4" /></button>
                        <span className="w-20 text-center font-display text-lg">{sel[k]} <span className="font-sans text-xs text-stone">mm</span></span>
                        <button onClick={() => setDim(k, sel[k] + 50)} className="grid h-8 w-8 place-items-center rounded-full bg-black/5"><Plus className="h-4 w-4" /></button>
                      </div>
                    </div>
                    <input type="range" min={mn} max={mx} step={10} value={sel[k]} onChange={(e) => setDim(k, +e.target.value)} />
                    <div className="mt-1 flex justify-between text-[10px] text-stone"><span>{mn}</span><span>{mx}</span></div>
                  </div>
                );
              })}
              <p className="flex gap-2 rounded-2xl bg-[var(--accent)]/10 p-3 text-[12px] text-coal/80"><Info className="h-4 w-4 shrink-0 text-[var(--accent)]" /> Aniq o&apos;lchamlarni buyurtmadan so&apos;ng usta kelib o&apos;lchab beradi.</p>
            </div>
          )}

          {tab === "options" && (
            <div className="space-y-3">
              {meta.options.map((o) =>
                o.type === "bool" ? (
                  <button key={o.key} onClick={() => setOpt(o.key, !sel.options[o.key])} className="flex w-full items-center justify-between rounded-2xl bg-white p-4 text-left">
                    <span className="text-[14px] font-semibold">{o.label}</span>
                    <span className={cx("relative h-7 w-12 rounded-full transition", sel.options[o.key] ? "bg-[var(--accent)]" : "bg-black/10")}>
                      <span className={cx("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", sel.options[o.key] ? "left-6" : "left-1")} />
                    </span>
                  </button>
                ) : (
                  <div key={o.key} className="rounded-2xl bg-white p-4">
                    <p className="mb-3 text-[14px] font-semibold">{o.label}</p>
                    <div className="flex flex-wrap gap-2">
                      {o.values!.map((v) => (
                        <button key={v.v} onClick={() => setOpt(o.key, v.v)} className={cx("rounded-full px-4 py-2 text-[13px] font-semibold transition", String(sel.options[o.key]) === v.v ? "bg-coal text-white" : "bg-black/5")}>{v.label}</button>
                      ))}
                    </div>
                  </div>
                ),
              )}
            </div>
          )}

          {tab === "room" && (
            <div className="space-y-6">
              <div>
                <p className="mb-3 text-[13px] font-bold">Devor rangi</p>
                <div className="flex flex-wrap gap-3">
                  {WALLS.map((c) => <button key={c} onClick={() => { haptic("select"); setWall(c); }} className={cx("h-12 w-12 rounded-2xl border-[3px] shadow-sm", wall === c ? "border-[var(--accent)]" : "border-white")} style={{ background: c }} />)}
                </div>
              </div>
              <div>
                <p className="mb-3 text-[13px] font-bold">Pol</p>
                <div className="grid grid-cols-3 gap-2">
                  {FLOORS.map(([k, l]) => (
                    <button key={k} onClick={() => { haptic("select"); setFloor(k); }} className={cx("rounded-2xl border-2 p-3 text-[13px] font-semibold", floor === k ? "border-[var(--accent)] bg-white" : "border-transparent bg-white/60")}>
                      <span className="mb-2 block h-10 rounded-xl" style={{ background: k === "parquet" ? "repeating-linear-gradient(90deg,#c9a77a 0 18px,#b8956a 18px 20px)" : k === "tile" ? "repeating-conic-gradient(#e6e2dc 0 25%, #dcd8d2 0 50%) 0 0/20px 20px" : "#a9a6a1" }} />
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[12px] text-stone">💡 Xonani o&apos;z uyingizdagidek sozlab, mebel qanday ko&apos;rinishini tasavvur qiling. Barmoq bilan aylantiring, ikki barmoq bilan yaqinlashtiring.</p>
            </div>
          )}

          {tab === "check" && <CheckList lines={price.lines} total={price.total} />}
        </div>

        {/* pastki panel */}
        <div className="border-t border-black/5 bg-paper px-4 pb-[max(.9rem,env(safe-area-inset-bottom))] pt-3">
          {miniCheck && tab !== "check" && (
            <div className="sheet-in mb-3 max-h-48 overflow-y-auto rounded-2xl bg-white p-3">
              <CheckList lines={price.lines} total={price.total} compact />
            </div>
          )}
          <div className="flex items-center gap-3">
            <button onClick={() => setMiniCheck(!miniCheck)} className="min-w-0 flex-1 text-left">
              <p className="flex items-center gap-1 text-[11px] font-semibold text-stone">Taxminiy narx <ChevronUp className={cx("h-3.5 w-3.5 transition", !miniCheck && "rotate-180")} /></p>
              <p key={bump} className="bump font-display text-[1.45rem] leading-tight">{money(price.total)}</p>
            </button>
            <Btn onClick={() => { haptic("medium"); setCheckout(true); }} className="px-6">Buyurtma berish</Btn>
          </div>
        </div>
      </div>

      {ar && <ARView kind={tpl.kind} selection={sel} config={tpl.config} products={boot.products} onClose={() => setAr(false)} />}
      {checkout && <Checkout tplId={tpl.id} sel={sel} total={price.total} canvas={canvas} onClose={() => setCheckout(false)} onDone={(o) => { setCheckout(false); setDone(o); }} />}
      {done && <Success order={done} />}
    </div>
  );
}

function CheckList({ lines, total, compact }: { lines: ReturnType<typeof priceModel>["lines"]; total: number; compact?: boolean }) {
  return (
    <div className={cx(!compact && "rounded-3xl bg-white p-5")}>
      {!compact && (
        <div className="mb-4 flex items-center justify-between border-b border-dashed border-black/10 pb-4">
          <div><p className="font-display text-lg">Chek</p><p className="text-[11px] text-stone">Tanlovingiz bo&apos;yicha avtomatik hisob</p></div>
          <Receipt className="h-6 w-6 text-[var(--accent)]" />
        </div>
      )}
      <div className="space-y-2.5">
        {lines.map((l, i) => (
          <div key={i} className="flex items-start justify-between gap-3 text-[13px]">
            <div className="min-w-0">
              <p className="font-semibold leading-tight">{l.name}</p>
              <p className="text-[11px] text-stone">{l.qty} {UNIT_LABELS[l.unit]} × {money(l.price, "")}</p>
            </div>
            <p className="shrink-0 font-semibold">{money(l.total, "")}</p>
          </div>
        ))}
      </div>
      {!compact && (
        <>
          <div className="mt-4 flex items-center justify-between border-t border-dashed border-black/10 pt-4">
            <p className="font-bold">Jami</p>
            <p className="font-display text-xl">{money(total)}</p>
          </div>
          <p className="mt-3 text-[11px] text-stone">* Narx taxminiy. Yakuniy narx va tayyor bo&apos;lish muddatini mebelchi tasdiqlaydi.</p>
        </>
      )}
    </div>
  );
}

function Checkout({ tplId, sel, total, canvas, onClose, onDone }: { tplId: string; sel: Selection; total: number; canvas: React.RefObject<HTMLCanvasElement | null>; onClose: () => void; onDone: (o: Order) => void }) {
  const { boot, call } = useApp();
  const [phone, setPhone] = useState(boot?.client.phone || "+998 ");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [pay, setPay] = useState(boot?.payments[0]?.key || "cash");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const preview = useMemo(() => {
    try {
      const c = canvas.current;
      if (!c) return "";
      const t = document.createElement("canvas");
      const s = Math.min(1, 640 / c.width);
      t.width = c.width * s;
      t.height = c.height * s;
      t.getContext("2d")!.drawImage(c, 0, 0, t.width, t.height);
      return t.toDataURL("image/jpeg", 0.78);
    } catch {
      return "";
    }
  }, [canvas]);

  const submit = async () => {
    setErr("");
    setLoading(true);
    try {
      const o = await call<Order>("/api/app/orders", { body: { type: "furniture", template_id: tplId, selection: sel, phone, address, note, payment_method: pay, preview } });
      haptic("success");
      onDone(o);
    } catch (e) {
      haptic("error");
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet open onClose={onClose} title="Buyurtmani rasmiylashtirish" footer={
      <div>
        {err && <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{err}</p>}
        <Btn className="w-full" onClick={submit} disabled={loading}>{loading ? "Yuborilmoqda..." : `Yuborish · ${money(total)}`}</Btn>
      </div>
    }>
      {preview && (/* eslint-disable-next-line @next/next/no-img-element */ <img src={preview} alt="" className="mb-4 h-36 w-full rounded-2xl object-cover" />)}
      <div className="space-y-3">
        <label className="block"><span className="mb-1.5 block text-[12px] font-bold text-stone">Telefon raqam *</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" className={fieldCls} /></label>
        <label className="block"><span className="mb-1.5 block text-[12px] font-bold text-stone">Manzil</span><input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Shahar, tuman, ko'cha, uy" className={fieldCls} /></label>
        <label className="block"><span className="mb-1.5 block text-[12px] font-bold text-stone">Izoh</span><textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Qo'shimcha istaklar..." className={cx(fieldCls, "h-20 py-3")} /></label>
        <div>
          <span className="mb-1.5 block text-[12px] font-bold text-stone">To&apos;lov usuli</span>
          <div className="space-y-2">
            {boot?.payments.map((p) => (
              <button key={p.key} onClick={() => { haptic("select"); setPay(p.key); }} className={cx("flex w-full items-center gap-3 rounded-2xl border-2 bg-white px-4 py-3 text-left transition", pay === p.key ? "border-[var(--accent)]" : "border-transparent")}>
                <span className={cx("grid h-5 w-5 shrink-0 place-items-center rounded-full border-2", pay === p.key ? "border-[var(--accent)]" : "border-black/15")}>{pay === p.key && <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />}</span>
                <span className="min-w-0"><span className="block text-[14px] font-semibold">{p.name}</span>{p.details && <span className="block truncate text-[11px] text-stone">{p.details}</span>}</span>
              </button>
            ))}
          </div>
        </div>
        <p className="pt-1 text-[11px] text-stone">Buyurtmani yuborganingizdan so&apos;ng mebelchi narx va muddatni tasdiqlaydi — sizga Telegram orqali xabar keladi. To&apos;lov tasdiqlangandan keyin amalga oshiriladi.</p>
      </div>
    </Sheet>
  );
}

function Success({ order }: { order: Order }) {
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-sand p-8 text-center">
      <div className="pop max-w-sm">
        <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-[var(--accent)]/15">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-[var(--accent)] text-white shadow-xl"><PartyPopper className="h-8 w-8" /></div>
        </div>
        <h2 className="mt-6 font-display text-3xl">Buyurtma #{order.number} yuborildi!</h2>
        <p className="mt-3 text-[15px] text-stone">Mebelchi tez orada narx va tayyor bo&apos;lish muddatini tasdiqlaydi. Tasdiqlanganda sizga Telegram orqali xabar keladi.</p>
        <div className="mt-8 space-y-2">
          <Link href={`/app/orders/${order.id}`} className="flex h-[52px] items-center justify-center rounded-2xl bg-coal font-bold text-white">Buyurtmani kuzatish</Link>
          <Link href="/app" className="flex h-[52px] items-center justify-center rounded-2xl font-bold text-coal">Bosh sahifa</Link>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<Loading />}><Configurator /></Suspense>;
}
