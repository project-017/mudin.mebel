"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useApp } from "@/components/app/AppProvider";
import { Loading, Page, Thumb } from "@/components/app/ui";
import { startPrice } from "@/components/app/price";
import { Icon } from "@/components/icons";
import { money } from "@/lib/format";
import { KINDS } from "@/lib/furniture/kinds";

export default function CategoryPage() {
  const { id } = useParams<{ id: string }>();
  const { boot } = useApp();
  if (!boot) return <Loading />;
  const c = boot.categories.find((x) => x.id === id);
  const list = boot.templates.filter((t) => t.category_id === id);
  if (!c) return <Page><p className="p-10 text-center text-stone">Bo&apos;lim topilmadi</p></Page>;
  return (
    <Page>
      <div className="relative overflow-hidden px-5 pb-6 pt-8" style={{ background: `linear-gradient(180deg, ${c.color}26, transparent)` }}>
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white shadow-sm" style={{ color: c.color }}><Icon name={c.icon} className="h-7 w-7" /></span>
        <h1 className="mt-4 font-display text-[2rem] leading-tight tracking-tight">{c.name}</h1>
        <p className="mt-1 text-sm text-stone">{c.description}</p>
      </div>
      <div className="space-y-4 px-5">
        {list.map((t, i) => (
          <Link key={t.id} href={`/app/t/${t.id}`} className="fade-up block overflow-hidden rounded-[28px] bg-white active:scale-[.99]" style={{ animationDelay: `${i * 50}ms` }}>
            <div className="relative bg-gradient-to-b from-[#efe8dd] to-[#faf7f2]">
              <Thumb tpl={t} products={boot.products} className="h-[210px]" />
              <span className="absolute left-4 top-4 rounded-full bg-white/80 px-3 py-1 text-[11px] font-bold backdrop-blur">{KINDS[t.kind].label}</span>
            </div>
            <div className="flex items-center gap-3 p-5">
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-bold">{t.name}</p>
                <p className="mt-1 line-clamp-2 text-[13px] text-stone">{t.description}</p>
                <p className="mt-2 text-sm font-bold text-[var(--accent)]">{money(startPrice(t, boot.products))} dan</p>
              </div>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-coal text-white"><ChevronRight className="h-5 w-5" /></span>
            </div>
          </Link>
        ))}
        {list.length === 0 && <p className="py-16 text-center text-sm text-stone">Hozircha modellar yo&apos;q</p>}
      </div>
    </Page>
  );
}
