"use client";
import { useEffect, useState } from "react";
import { Save, Smartphone, ExternalLink } from "lucide-react";
import { Button, Card, Field, Input, PageHeader, Skeleton, Textarea, Toggle, useToast } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import type { MiniAppSettings } from "@/lib/types";

const ACCENTS = ["#b8865b", "#8c6a4f", "#6f8a73", "#4f6a8a", "#b0634a", "#2f5d50", "#1d1a17", "#9b6bff"];

export default function MiniAppPage() {
  const toast = useToast();
  const [s, setS] = useState<MiniAppSettings | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { api<{ miniapp: MiniAppSettings }>("/api/admin/settings").then((r) => setS(r.miniapp)); }, []);
  const save = async () => {
    setSaving(true);
    try { await api("/api/admin/settings", { method: "PATCH", body: { miniapp: s } }); toast("Saqlandi — mini app yangilandi"); }
    catch (e) { toast((e as Error).message, "err"); } finally { setSaving(false); }
  };
  if (!s) return <Skeleton className="h-96" />;
  const set = (k: keyof MiniAppSettings, v: string | boolean) => setS({ ...s, [k]: v });

  return (
    <div>
      <PageHeader title="Mini app sozlamalari" sub="Mijozlar ko'radigan barcha matnlar, banner, rang va aloqa ma'lumotlari. Bo'limlar va shablonlar «Katalog»da, to'lovlar «To'lov usullari»da tahrirlanadi."
        actions={<><a href="/app" target="_blank"><Button variant="outline"><ExternalLink className="h-4 w-4" /> Ko&apos;rish</Button></a><Button loading={saving} onClick={save}><Save className="h-4 w-4" /> Saqlash</Button></>} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Card title="Brend va bosh sahifa banneri">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brend nomi"><Input value={s.brand} onChange={(e) => set("brand", e.target.value)} /></Field>
              <Field label="Shior"><Input value={s.tagline} onChange={(e) => set("tagline", e.target.value)} /></Field>
              <Field label="Banner sarlavhasi"><Input value={s.banner_title} onChange={(e) => set("banner_title", e.target.value)} /></Field>
              <Field label="Banner tugmasi"><Input value={s.banner_button} onChange={(e) => set("banner_button", e.target.value)} /></Field>
              <Field label="Banner matni" className="sm:col-span-2"><Textarea value={s.banner_text} onChange={(e) => set("banner_text", e.target.value)} /></Field>
              <Field label="Asosiy rang" className="sm:col-span-2">
                <div className="flex flex-wrap items-center gap-2">
                  {ACCENTS.map((c) => <button key={c} onClick={() => set("accent", c)} className={`h-9 w-9 rounded-full border-2 ${s.accent === c ? "border-white" : "border-transparent"}`} style={{ background: c }} />)}
                  <input type="color" value={s.accent} onChange={(e) => set("accent", e.target.value)} className="h-9 w-12 cursor-pointer rounded bg-transparent" />
                </div>
              </Field>
            </div>
          </Card>
          <Card title="Usta chaqirish va yordam bo'limlari">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Usta bo'limi sarlavhasi"><Input value={s.repair_title} onChange={(e) => set("repair_title", e.target.value)} /></Field>
              <Field label="Yordam matni"><Input value={s.support_text} onChange={(e) => set("support_text", e.target.value)} /></Field>
              <Field label="Usta bo'limi matni" className="sm:col-span-2"><Textarea value={s.repair_text} onChange={(e) => set("repair_text", e.target.value)} className="min-h-[70px]" /></Field>
            </div>
          </Card>
          <Card title="Bot xabarlari">
            <div className="space-y-4">
              <Field label="Salomlashish (/start)" hint="{name} — mijoz ismi. HTML: <b>qalin</b>, <i>kursiv</i>"><Textarea value={s.welcome_text} onChange={(e) => set("welcome_text", e.target.value)} className="min-h-[140px]" /></Field>
              <Field label="Buyurtma tasdiqlanganda" hint="{number}, {title}, {price}, {deadline}, {name}"><Textarea value={s.confirm_text} onChange={(e) => set("confirm_text", e.target.value)} className="min-h-[120px]" /></Field>
            </div>
          </Card>
          <Card title="Aloqa ma'lumotlari">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Telefon"><Input value={s.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
              <Field label="Manzil"><Input value={s.address} onChange={(e) => set("address", e.target.value)} /></Field>
              <Field label="Ish vaqti"><Input value={s.working_hours} onChange={(e) => set("working_hours", e.target.value)} /></Field>
            </div>
            <div className="mt-5"><Toggle checked={s.allow_browser_demo} onChange={(v) => set("allow_browser_demo", v)} label="Mini appni brauzerda (Telegramsiz) test qilishga ruxsat" /></div>
          </Card>
        </div>
        <div className="xl:sticky xl:top-24 xl:self-start">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-mute"><Smartphone className="h-4 w-4" /> Jonli ko&apos;rinish</p>
          <div className="mx-auto w-[320px] rounded-[44px] border-[10px] border-[#0b0a09] bg-[#f6f2ec] p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div><p className="text-[11px] text-[#8b8278]">Assalomu alaykum 👋</p><p className="font-display text-lg text-[#1d1a17]">{s.brand}</p></div>
              <span className="h-9 w-9 rounded-full" style={{ background: s.accent }} />
            </div>
            <div className="relative overflow-hidden rounded-3xl p-5 text-white" style={{ background: `linear-gradient(135deg, ${s.accent}, #1d1a17)` }}>
              <p className="font-display text-xl leading-tight">{s.banner_title}</p>
              <p className="mt-2 text-[11px] text-white/80">{s.banner_text}</p>
              <span className="mt-4 inline-block rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#1d1a17]">{s.banner_button}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {["Oshxona", "Yotoqxona", "Mehmonxona", "Ofis"].map((c) => <div key={c} className="rounded-2xl bg-white p-3 text-xs font-semibold text-[#1d1a17] shadow-sm">{c}</div>)}
            </div>
            <div className="mt-3 rounded-2xl p-3 text-xs font-semibold text-white" style={{ background: s.accent }}>🛠 {s.repair_title}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
