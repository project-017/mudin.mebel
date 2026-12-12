"use client";
import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/components/app/AppProvider";
import { Loading, Page, Thumb, TopBar, cx } from "@/components/app/ui";
import { startPrice } from "@/components/app/price";
import { Icon } from "@/components/icons";
import { money } from "@/lib/format";
import { KINDS } from "@/lib/furniture/kinds";

export default function Catalog() {
  const { boot } = useApp();
  const [cat, setCat] = useState<string>("all");
  if (!boot) return <Loading />;
  const list = boot.templates.filter((t) => cat === "all" || t.category_id === cat);
  return (
    <Page>
      <TopBar sub="Katalog" title="Mebel tanlang" />
      <div className="no-scrollbar sticky top-0 z-30 flex gap-2 overflow-x-auto bg-sand/90 px-5 pb-3 pt-1 backdrop-blur">
        <button onClick={() => setCat("all")} className={cx("shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition", cat === "all" ? "bg-coal text-white" : "bg-white text-coal")}>Barchasi</button>
        {boot.categories.map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)} className={cx("flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition", cat === c.id ? "bg-coal text-white" : "bg-white text-coal")}>
            <Icon name={c.icon} className="h-4 w-4" /> {c.name}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 px-5 pt-2">
        {list.map((t, i) => (
          <Link key={t.id} href={`/app/t/${t.id}`} className="fade-up overflow-hidden rounded-3xl bg-white active:scale-[.98]" style={{ animationDelay: `${(i % 8) * 35}ms` }}>
            <div className="bg-gradient-to-b from-[#efe8dd] to-[#faf7f2]"><Thumb tpl={t} products={boot.products} className="h-[130px]" /></div>
            <div className="p-3.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">{KINDS[t.kind].label}</p>
              <p className="mt-0.5 line-clamp-2 text-[14px] font-bold leading-tight">{t.name}</p>
              <p className="mt-1.5 text-[12px] text-stone">{money(startPrice(t, boot.products))} dan</p>
            </div>
          </Link>
        ))}
      </div>
      {list.length === 0 && <p className="px-5 py-16 text-center text-sm text-stone">Bu bo&apos;limda hozircha modellar yo&apos;q</p>}
    </Page>
  );
}
