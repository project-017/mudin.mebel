"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ShoppingBag, Users, Wallet, TrendingUp, MessageCircle, Bot, ArrowUpRight, Package, LayoutGrid, UserCog, Smartphone } from "lucide-react";
import { Card, PageHeader, Skeleton, Stat, StatusBadge, Badge } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import { money, shortMoney, timeAgo } from "@/lib/format";
import { STATUS_COLORS, STATUS_LABELS, type Order, type OrderStatus, type Client } from "@/lib/types";

interface Stats {
  orders: number; newOrders: number; clients: number; unreadSupport: number; revenue: number; profit: number; paid: number;
  templates: number; products: number; workers: number;
  days: { date: string; count: number; sum: number }[]; byStatus: Record<string, number>; top: { name: string; count: number }[];
  recent: (Order & { client?: Client })[]; bot: { connected: boolean; username: string; webhook_ok: boolean }; storage: string;
}

function Chart({ days }: { days: Stats["days"] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const maxSum = Math.max(1, ...days.map((d) => d.sum));
  const W = 640, H = 180;
  const pts = days.map((d, i) => [(i / (days.length - 1)) * W, H - (d.sum / maxSum) * (H - 20) - 10]);
  const path = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H + 24}`} className="h-56 w-full overflow-visible">
        <defs>
          <linearGradient id="g1" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#c99a6b" stopOpacity=".35" />
            <stop offset="1" stopColor="#c99a6b" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1="0" x2={W} y1={H - f * (H - 20) - 10} y2={H - f * (H - 20) - 10} stroke="rgba(255,255,255,.05)" />
        ))}
        {days.map((d, i) => {
          const bw = W / days.length - 10;
          const x = (i / (days.length - 1)) * W - bw / 2;
          const h = (d.count / max) * (H - 30);
          return <rect key={d.date} x={Math.max(0, x)} y={H - h} width={bw} height={h} rx="4" fill="rgba(255,255,255,.06)" />;
        })}
        <path d={`${path} L ${W} ${H} L 0 ${H} Z`} fill="url(#g1)" />
        <path d={path} fill="none" stroke="#c99a6b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map((p, i) => days[i].sum > 0 && <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="#12100e" stroke="#e6c49c" strokeWidth="2" />)}
        {days.map((d, i) => i % 2 === 0 && (
          <text key={d.date} x={(i / (days.length - 1)) * W} y={H + 18} textAnchor="middle" fontSize="10" fill="#a1978b">{d.date.slice(8)}.{d.date.slice(5, 7)}</text>
        ))}
      </svg>
      <div className="mt-2 flex gap-5 text-xs text-mute">
        <span className="flex items-center gap-2"><span className="h-0.5 w-4 rounded bg-brass" /> Buyurtmalar summasi</span>
        <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-white/10" /> Buyurtmalar soni</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [s, setS] = useState<Stats | null>(null);
  useEffect(() => {
    api<Stats>("/api/admin/stats").then(setS).catch(() => {});
  }, []);

  if (!s)
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-72" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32" />)}</div>
        <Skeleton className="h-80" />
      </div>
    );

  const hour = new Date().getHours();
  const greet = hour < 12 ? "Xayrli tong" : hour < 18 ? "Xayrli kun" : "Xayrli kech";
  const totalSt = Object.values(s.byStatus).reduce((a, b) => a + b, 0) || 1;

  return (
    <div>
      <PageHeader
        title={`${greet}! 👋`}
        sub="Ustaxonangizning bugungi holati: buyurtmalar, daromad va mijozlar faolligi."
        actions={
          <>
            <Link href="/admin/catalog" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold hover:bg-white/5"><LayoutGrid className="h-4 w-4" /> Shablon qo'shish</Link>
            <Link href="/admin/orders" className="inline-flex h-10 items-center gap-2 rounded-xl bg-brass px-4 text-sm font-semibold text-ink hover:bg-brass-2"><ShoppingBag className="h-4 w-4" /> Buyurtmalar</Link>
          </>
        }
      />

      {(!s.bot.connected || s.storage === "local") && (
        <div className="mb-6 grid gap-3 md:grid-cols-2">
          {!s.bot.connected && (
            <Link href="/admin/bot" className="group flex items-center gap-4 rounded-2xl border border-brass/25 bg-gradient-to-r from-brass/10 to-transparent p-4">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brass/15 text-brass"><Bot className="h-5 w-5" /></span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">Mijoz botini ulang</span>
                <span className="block text-xs text-mute">BotFather tokenini kiriting — mini app avtomatik ishga tushadi</span>
              </span>
              <ArrowUpRight className="h-4 w-4 text-brass transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          )}
          {s.storage === "local" && (
            <div className="flex items-center gap-4 rounded-2xl border border-[#e0a43a]/25 bg-[#e0a43a]/5 p-4">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#e0a43a]/15 text-[#e0a43a]"><Package className="h-5 w-5" /></span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">Demo baza rejimi</span>
                <span className="block text-xs text-mute">Doimiy saqlash uchun Supabase kalitlarini muhit o'zgaruvchilariga qo'shing</span>
              </span>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Buyurtmalar" value={s.orders} sub={<><span className="text-brass">{s.newOrders} ta yangi</span> · ko'rib chiqish kutilmoqda</>} icon={<ShoppingBag className="h-4 w-4" />} />
        <Stat label="Tasdiqlangan savdo" value={shortMoney(s.revenue)} sub={`To'langan: ${money(s.paid)}`} icon={<Wallet className="h-4 w-4" />} tone="#2bb673" />
        <Stat label="Taxminiy foyda" value={shortMoney(s.profit)} sub="Sotuv − kelish narxi (materiallar)" icon={<TrendingUp className="h-4 w-4" />} tone="#9b6bff" />
        <Stat label="Mijozlar" value={s.clients} sub={<>{s.unreadSupport > 0 ? <span className="text-[#e5484d]">{s.unreadSupport} ta javobsiz xabar</span> : "Barcha xabarlarga javob berilgan"}</>} icon={<Users className="h-4 w-4" />} tone="#3f8cff" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card title="So'nggi 14 kun" action={<Badge color="#c99a6b">Dinamika</Badge>}>
          <Chart days={s.days} />
        </Card>
        <Card title="Buyurtmalar holati">
          <div className="mb-5 flex h-3 overflow-hidden rounded-full bg-white/5">
            {Object.entries(s.byStatus).map(([k, v]) => (
              <div key={k} style={{ width: `${(v / totalSt) * 100}%`, background: STATUS_COLORS[k as OrderStatus] }} />
            ))}
          </div>
          <div className="space-y-3">
            {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((k) => (
              <div key={k} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2.5 text-mute"><span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[k] }} />{STATUS_LABELS[k]}</span>
                <span className="font-semibold">{s.byStatus[k] || 0}</span>
              </div>
            ))}
          </div>
          {s.top.length > 0 && (
            <div className="mt-6 border-t border-line pt-5">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-mute">Eng ko'p buyurtma qilingan</p>
              {s.top.map((t, i) => (
                <div key={t.name} className="flex items-center gap-3 py-1.5 text-sm">
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-white/5 text-[11px] font-bold text-brass">{i + 1}</span>
                  <span className="flex-1 truncate">{t.name}</span>
                  <span className="text-mute">{t.count}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Card title="So'nggi buyurtmalar" pad={false} action={<Link href="/admin/orders" className="text-xs font-semibold text-brass hover:underline">Barchasi →</Link>}>
          <div className="divide-y divide-line">
            {s.recent.length === 0 && <p className="p-8 text-center text-sm text-mute">Hali buyurtmalar yo'q</p>}
            {s.recent.map((o) => (
              <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/[.02]">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/5 font-display text-sm text-brass">#{o.number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{o.title}</span>
                  <span className="block text-xs text-mute">{o.client?.first_name || "Mijoz"} · {timeAgo(o.created_at)}</span>
                </span>
                <span className="hidden text-right text-sm font-semibold sm:block">{money(o.final_price ?? o.estimated_total)}</span>
                <StatusBadge status={o.status} />
              </Link>
            ))}
          </div>
        </Card>
        <Card title="Tezkor havolalar">
          <div className="grid grid-cols-2 gap-3">
            {[
              { href: "/admin/products", icon: Package, label: "Mahsulotlar", v: s.products },
              { href: "/admin/catalog", icon: LayoutGrid, label: "Shablonlar", v: s.templates },
              { href: "/admin/workers", icon: UserCog, label: "Ishchilar", v: s.workers },
              { href: "/admin/support", icon: MessageCircle, label: "Xabarlar", v: s.unreadSupport },
              { href: "/admin/bot", icon: Bot, label: s.bot.connected ? "@" + s.bot.username : "Bot ulanmagan", v: s.bot.connected ? "✓" : "!" },
              { href: "/app", icon: Smartphone, label: "Mini app", v: "↗" },
            ].map((q) => (
              <Link key={q.label} href={q.href} target={q.href === "/app" ? "_blank" : undefined} className="group rounded-xl border border-line bg-white/[.02] p-4 transition hover:border-brass/30 hover:bg-brass/5">
                <q.icon className="h-5 w-5 text-brass" />
                <p className="mt-3 truncate text-xs text-mute">{q.label}</p>
                <p className="font-display text-xl">{q.v}</p>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
