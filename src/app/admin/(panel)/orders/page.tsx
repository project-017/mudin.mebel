"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search, ShoppingBag, Wrench, Sofa } from "lucide-react";
import { Empty, PageHeader, Skeleton, StatusBadge, cx, inputCls } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import { fmtDate, money, timeAgo } from "@/lib/format";
import { STATUS_COLORS, STATUS_LABELS, type Client, type Order, type OrderStatus } from "@/lib/types";

type Row = Order & { client: Client | null };

export default function OrdersPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [tab, setTab] = useState<"all" | OrderStatus>("all");
  const [type, setType] = useState<"all" | "furniture" | "repair">("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    const load = () => api<Row[]>("/api/admin/orders").then(setRows).catch(() => {});
    load();
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: rows?.length || 0 };
    for (const r of rows || []) c[r.status] = (c[r.status] || 0) + 1;
    return c;
  }, [rows]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (rows || []).filter((r) =>
      (tab === "all" || r.status === tab) &&
      (type === "all" || r.type === type) &&
      (!s || [r.number, r.title, r.client?.first_name, r.phone, r.address].join(" ").toLowerCase().includes(s)));
  }, [rows, tab, type, q]);

  return (
    <div>
      <PageHeader title="Buyurtmalar" sub="Mini app orqali kelgan mebel buyurtmalari va usta chaqirish so'rovlari. Yangi buyurtmani oching, narx va muddatni belgilab tasdiqlang — mijozga bot orqali xabar boradi." />
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl border border-line bg-ink-2/70 p-1.5">
          {(["all", "new", "confirmed", "in_production", "ready", "delivered", "cancelled", "rejected"] as const).map((k) => (
            <button key={k} onClick={() => setTab(k)} className={cx("flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition", tab === k ? "bg-white/10 text-cream" : "text-mute hover:text-cream")}>
              {k !== "all" && <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLORS[k] }} />}
              {k === "all" ? "Barchasi" : STATUS_LABELS[k]}
              <span className="rounded-md bg-white/5 px-1.5 text-[10px]">{counts[k] || 0}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Raqam, mijoz, telefon..." className={cx(inputCls, "pl-10")} />
          </div>
          <select value={type} onChange={(e) => setType(e.target.value as typeof type)} className={cx(inputCls, "w-40")}>
            <option value="all">Barcha turlar</option>
            <option value="furniture">Mebel</option>
            <option value="repair">Usta chaqirish</option>
          </select>
        </div>
      </div>

      {!rows ? (
        <div className="space-y-2">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-16" />)}</div>
      ) : list.length === 0 ? (
        <Empty icon={<ShoppingBag className="h-6 w-6" />} title="Buyurtmalar topilmadi" text="Mijozlar mini app orqali buyurtma berganda shu yerda paydo bo'ladi." />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-line bg-ink-2/70">
          <div className="hidden grid-cols-[90px_1.6fr_1fr_140px_150px_130px] gap-4 border-b border-line px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-mute md:grid">
            <span>Raqam</span><span>Buyurtma</span><span>Mijoz</span><span>Summa</span><span>Muddat</span><span>Holat</span>
          </div>
          <div className="divide-y divide-line">
            {list.map((o) => (
              <Link key={o.id} href={`/admin/orders/${o.id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-4 transition hover:bg-white/[.025] md:grid-cols-[90px_1.6fr_1fr_140px_150px_130px] md:gap-4">
                <span className="font-display text-lg text-brass">#{o.number}</span>
                <span className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
                  <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-xl", o.type === "repair" ? "bg-[#3f8cff]/10 text-[#6aa6ff]" : "bg-brass/10 text-brass")}>
                    {o.type === "repair" ? <Wrench className="h-4 w-4" /> : <Sofa className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{o.title}</span>
                    <span className="block text-xs text-mute">{timeAgo(o.created_at)}</span>
                  </span>
                </span>
                <span className="min-w-0 text-sm">
                  <span className="block truncate">{o.client?.first_name || "—"} {o.client?.username ? <span className="text-mute">@{o.client.username}</span> : null}</span>
                  <span className="block text-xs text-mute">{o.phone || "—"}</span>
                </span>
                <span className="text-sm font-semibold">
                  {money(o.final_price ?? o.estimated_total)}
                  {o.final_price == null && <span className="block text-[10px] font-normal text-mute">taxminiy</span>}
                </span>
                <span className="text-sm text-mute">{o.deadline ? fmtDate(o.deadline) : "—"}</span>
                <span><StatusBadge status={o.status} /></span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
