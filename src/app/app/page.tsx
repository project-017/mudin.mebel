"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Search, Sparkles, Wrench, Phone, MapPin, Clock, ChevronRight, Camera, Box, Receipt, Star } from "lucide-react";
import { useApp, openLink } from "@/components/app/AppProvider";
import { Loading, Page, Thumb, cx, fieldCls } from "@/components/app/ui";
import { startPrice } from "@/components/app/price";
import { Icon } from "@/components/icons";
import { money, timeAgo } from "@/lib/format";

export default function Home() {
  const { boot, error } = useApp();
  const [q, setQ] = useState("");
  const found = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s || !boot) return [];
    return boot.templates.filter((t) => (t.name + " " + t.description).toLowerCase().includes(s)).slice(0, 8);
  }, [q, boot]);

  if (error) return <ErrorScreen text={error} />;
  if (!boot) return <Loading />;
  const s = boot.settings;
  const popular = boot.templates.filter((t) => t.popular);

  return (
    <Page>
      <header className="flex items-center justify-between px-5 pb-2 pt-6">
        <div>
          <p className="text-[13px] text-stone">Assalomu alaykum, {boot.client.first_name} 👋</p>
          <p className="font-display text-[1.6rem] leading-tight tracking-tight">{s.brand}</p>
        </div>
        <Link href="/app/profile" className="grid h-11 w-11 place-items-center rounded-full bg-coal font-display text-lg text-white">{boot.client.first_name?.[0] || "M"}</Link>
      </header>

      <div className="px-5 pt-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-stone" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Oshxona, shkaf, divan..." className={cx(fieldCls, "pl-11")} />
        </div>
        {found.length > 0 && (
          <div className="pop mt-2 overflow-hidden rounded-2xl bg-white shadow-lg">
            {found.map((t) => (
              <Link key={t.id} href={`/app/t/${t.id}`} className="flex items-center justify-between border-b border-black/5 px-4 py-3 text-sm last:border-0">
                <span className="font-semibold">{t.name}</span><ChevronRight className="h-4 w-4 text-stone" />
              </Link>
            ))}
          </div>
        )}
      </div>

      <section className="px-5 pt-5">
        <div className="grain relative overflow-hidden rounded-[28px] p-6 text-white" style={{ background: `linear-gradient(135deg, var(--accent) 0%, #3a2b20 60%, #1d1a17 100%)` }}>
          <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <svg viewBox="0 0 200 160" className="absolute -bottom-3 -right-4 h-40 w-48 opacity-90">
            <g fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="2" strokeLinejoin="round">
              <path d="M30 120 L100 150 L170 120 L170 60 L100 30 L30 60 Z" fill="rgba(255,255,255,.06)" />
              <path d="M30 60 L100 90 L170 60 M100 90 L100 150" />
              <path d="M45 75 L85 92 L85 135 L45 118 Z M115 92 L155 75 L155 118 L115 135 Z" fill="rgba(255,255,255,.08)" />
              <path d="M80 105 L80 118 M120 105 L120 118" strokeWidth="3" stroke="rgba(255,255,255,.8)" />
            </g>
          </svg>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold backdrop-blur"><Sparkles className="h-3 w-3" /> 3D konstruktor</span>
          <h2 className="mt-3 max-w-[15rem] font-display text-[1.75rem] leading-[1.1]">{s.banner_title}</h2>
          <p className="mt-2 max-w-[16rem] text-[13px] leading-relaxed text-white/80">{s.banner_text}</p>
          <Link href="/app/catalog" className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-coal">{s.banner_button} <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-2 px-5 pt-4">
        {[[Box, "3D'da yig'ing"], [Camera, "Uyingizda ko'ring"], [Receipt, "Narx darhol"]].map(([I, t], i) => {
          const C = I as typeof Box;
          return (
            <div key={i} className="rounded-2xl bg-white p-3 text-center shadow-[0_1px_0_rgba(0,0,0,.03)]">
              <C className="mx-auto h-5 w-5 text-[var(--accent)]" />
              <p className="mt-1.5 text-[11px] font-semibold leading-tight">{t as string}</p>
            </div>
          );
        })}
      </section>

      <section className="pt-7">
        <div className="flex items-center justify-between px-5 pb-3">
          <h3 className="font-display text-xl">Bo&apos;limlar</h3>
          <Link href="/app/catalog" className="text-[13px] font-semibold text-[var(--accent)]">Barchasi</Link>
        </div>
        <div className="grid grid-cols-2 gap-3 px-5">
          {boot.categories.map((c, i) => (
            <Link key={c.id} href={`/app/c/${c.id}`} className="fade-up group relative overflow-hidden rounded-3xl bg-white p-4 shadow-[0_1px_0_rgba(0,0,0,.03)] active:scale-[.98]" style={{ animationDelay: `${i * 40}ms` }}>
              <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-[.13]" style={{ background: c.color }} />
              <span className="grid h-11 w-11 place-items-center rounded-2xl" style={{ background: c.color + "1f", color: c.color }}><Icon name={c.icon} className="h-[22px] w-[22px]" /></span>
              <p className="mt-3 text-[14px] font-bold leading-tight">{c.name}</p>
              <p className="mt-0.5 text-[11px] text-stone">{boot.templates.filter((t) => t.category_id === c.id).length} ta model</p>
            </Link>
          ))}
        </div>
      </section>

      {popular.length > 0 && (
        <section className="pt-8">
          <div className="flex items-center justify-between px-5 pb-3">
            <h3 className="flex items-center gap-2 font-display text-xl"><Star className="h-4 w-4 fill-[var(--accent)] text-[var(--accent)]" /> Mashhur</h3>
          </div>
          <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto px-5 pb-2">
            {popular.map((t) => (
              <Link key={t.id} href={`/app/t/${t.id}`} className="w-[230px] shrink-0 snap-start overflow-hidden rounded-3xl bg-white shadow-[0_1px_0_rgba(0,0,0,.03)] active:scale-[.98]">
                <div className="bg-gradient-to-b from-[#efe8dd] to-[#f8f4ee]">
                  <Thumb tpl={t} products={boot.products} className="h-[160px]" />
                </div>
                <div className="p-4">
                  <p className="truncate font-bold">{t.name}</p>
                  <p className="mt-0.5 text-xs text-stone">{money(startPrice(t, boot.products))} dan</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="px-5 pt-7">
        <Link href="/app/repair" className="flex items-center gap-4 rounded-3xl bg-coal p-5 text-white active:scale-[.99]">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10"><Wrench className="h-6 w-6 text-[var(--accent)]" /></span>
          <span className="flex-1">
            <span className="block font-bold">{s.repair_title}</span>
            <span className="block text-xs text-white/60">{s.repair_text}</span>
          </span>
          <ChevronRight className="h-5 w-5 text-white/50" />
        </Link>
      </section>

      {boot.news.length > 0 && (
        <section className="pt-8">
          <h3 className="px-5 pb-3 font-display text-xl">Yangiliklar</h3>
          <div className="space-y-3 px-5">
            {boot.news.map((n) => (
              <article key={n.id} className="overflow-hidden rounded-3xl bg-white">
                {n.image && (/* eslint-disable-next-line @next/next/no-img-element */ <img src={n.image} alt="" className="max-h-56 w-full object-cover" />)}
                <div className="p-4">
                  <span className={cx("rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider", n.kind === "ad" ? "bg-[#e0a43a]/15 text-[#b07a18]" : "bg-[#3f8cff]/10 text-[#2f6fd6]")}>{n.kind === "ad" ? "Aksiya" : "Yangilik"}</span>
                  <p className="mt-2 font-bold">{n.title}</p>
                  <p className="mt-1 whitespace-pre-line text-sm text-stone">{n.text}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[11px] text-stone/70">{timeAgo(n.created_at)}</span>
                    {n.button_url && <button onClick={() => openLink(n.button_url!)} className="text-sm font-bold text-[var(--accent)]">{n.button_text || "Batafsil"} →</button>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="px-5 pb-4 pt-8">
        <div className="space-y-3 rounded-3xl bg-white p-5 text-sm">
          <p className="font-display text-lg">Biz bilan bog&apos;laning</p>
          <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="flex items-center gap-3"><Phone className="h-4 w-4 text-[var(--accent)]" /> {s.phone}</a>
          <p className="flex items-center gap-3"><MapPin className="h-4 w-4 text-[var(--accent)]" /> {s.address}</p>
          <p className="flex items-center gap-3"><Clock className="h-4 w-4 text-[var(--accent)]" /> {s.working_hours}</p>
        </div>
        <p className="pt-6 text-center text-[11px] text-stone/70">{s.brand} · {s.tagline}</p>
      </section>
    </Page>
  );
}

function ErrorScreen({ text }: { text: string }) {
  return (
    <div className="grid min-h-screen place-items-center bg-sand p-8 text-center">
      <div>
        <p className="font-display text-2xl">Ilovani ochib bo&apos;lmadi</p>
        <p className="mt-2 text-sm text-stone">{text}</p>
        <button onClick={() => location.reload()} className="mt-6 rounded-2xl bg-coal px-6 py-3 font-semibold text-white">Qayta urinish</button>
      </div>
    </div>
  );
}
