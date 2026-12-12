"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Package, Wrench, ChevronRight } from "lucide-react";
import { useApp } from "@/components/app/AppProvider";
import { Loading, Page, Thumb, TopBar } from "@/components/app/ui";
import { fmtDate, money } from "@/lib/format";
import { STATUS_COLORS, STATUS_LABELS, type Order } from "@/lib/types";

export default function Orders() {
  const { boot, call } = useApp();
  const [list, setList] = useState<Order[] | null>(null);
  useEffect(() => {
    if (!boot) return;
    const load = () => call<Order[]>("/api/app/orders").then(setList).catch(() => setList([]));
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [boot, call]);
  if (!boot) return <Loading />;
  return (
    <Page>
      <TopBar sub="Mening" title="Buyurtmalarim" />
      <div className="space-y-3 px-5">
        {!list && [1, 2].map((i) => <div key={i} className="skeleton h-28 rounded-3xl" />)}
        {list?.length === 0 && (
          <div className="rounded-3xl bg-white px-6 py-14 text-center">
            <Package className="mx-auto h-10 w-10 text-stone/50" />
            <p className="mt-4 font-bold">Hali buyurtma yo&apos;q</p>
            <p className="mt-1 text-sm text-stone">Katalogdan mebel tanlang va 3D&apos;da yig&apos;ing</p>
            <Link href="/app/catalog" className="mt-5 inline-block rounded-2xl bg-[var(--accent)] px-6 py-3 font-bold text-white">Katalogga o&apos;tish</Link>
          </div>
        )}
        {list?.map((o) => {
          const tpl = boot.templates.find((t) => t.id === o.template_id);
          return (
            <Link key={o.id} href={`/app/orders/${o.id}`} className="fade-up flex items-center gap-4 rounded-3xl bg-white p-3 pr-4 active:scale-[.99]">
              <div className="grid h-[84px] w-[84px] shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-b from-[#efe8dd] to-[#faf7f2]">
                {tpl && o.config ? <Thumb tpl={tpl} products={boot.products} sel={o.config} className="h-full w-full" /> : <Wrench className="h-8 w-8 text-[var(--accent)]" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-bold text-stone">#{o.number}</span>
                  <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: STATUS_COLORS[o.status] + "1f", color: STATUS_COLORS[o.status] }}>{STATUS_LABELS[o.status]}</span>
                </div>
                <p className="mt-1 truncate text-[14px] font-bold">{o.title}</p>
                <p className="mt-0.5 text-[12px] text-stone">{money(o.final_price ?? o.estimated_total)}{o.deadline ? ` · ${fmtDate(o.deadline)}` : ""}</p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-stone/50" />
            </Link>
          );
        })}
      </div>
    </Page>
  );
}
