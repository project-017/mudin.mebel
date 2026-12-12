"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Search, Users, MessageCircle, Ban, CheckCircle2 } from "lucide-react";
import { Badge, Button, Empty, PageHeader, Skeleton, cx, inputCls, useToast } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import { fmtDate, money } from "@/lib/format";
import type { Client, Order } from "@/lib/types";

export default function ClientsPage() {
  const toast = useToast();
  const [rows, setRows] = useState<Client[] | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [q, setQ] = useState("");
  const load = () => Promise.all([api<Client[]>("/api/admin/crud/clients"), api<Order[]>("/api/admin/orders")]).then(([c, o]) => { setRows(c); setOrders(o); });
  useEffect(() => { load().catch((e) => toast(e.message, "err")); }, [toast]);

  const list = useMemo(() => {
    const s = q.toLowerCase();
    return (rows || []).filter((c) => !s || [c.first_name, c.last_name, c.username, c.phone].join(" ").toLowerCase().includes(s));
  }, [rows, q]);

  return (
    <div>
      <PageHeader title="Mijozlar" sub="Telegram bot va mini app orqali kelgan barcha mijozlar. Reklama va yangiliklar shu ro'yxatdagi faol mijozlarga yuboriladi." />
      <div className="relative mb-5 max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ism, username, telefon..." className={cx(inputCls, "pl-10")} />
      </div>
      {!rows ? <Skeleton className="h-80" /> : list.length === 0 ? (
        <Empty icon={<Users className="h-6 w-6" />} title="Mijozlar yo'q" text="Mijozlar botga /start bosganda yoki mini appni ochganda shu yerda paydo bo'ladi." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-ink-2/70">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-mute">
              <th className="px-5 py-3">Mijoz</th><th className="px-3 py-3">Telefon</th><th className="px-3 py-3 text-right">Buyurtmalar</th><th className="px-3 py-3 text-right">Jami xarid</th><th className="px-3 py-3">Qo&apos;shilgan</th><th className="px-5 py-3" />
            </tr></thead>
            <tbody className="divide-y divide-line/70">
              {list.map((c) => {
                const os = orders.filter((o) => o.client_id === c.id);
                const sum = os.filter((o) => !["cancelled", "rejected", "new"].includes(o.status)).reduce((s, o) => s + Number(o.final_price || 0), 0);
                return (
                  <tr key={c.id} className="hover:bg-white/[.02]">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brass/70 to-walnut text-sm font-bold text-ink">{c.first_name?.[0] || "?"}</span>
                        <div>
                          <p className="font-semibold">{c.first_name} {c.last_name || ""} {c.tg_id < 0 && <Badge color="#a1978b" className="ml-1">demo</Badge>}</p>
                          <p className="text-xs text-mute">{c.username ? "@" + c.username : `ID ${c.tg_id}`}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-mute">{c.phone || "—"}</td>
                    <td className="px-3 py-3 text-right">{os.length}</td>
                    <td className="px-3 py-3 text-right font-semibold">{money(sum)}</td>
                    <td className="px-3 py-3 text-mute">{fmtDate(c.created_at)}</td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <Link href={`/admin/support?c=${c.id}`}><Button size="sm" variant="ghost"><MessageCircle className="h-3.5 w-3.5" /></Button></Link>
                        <Button size="sm" variant="ghost" title={c.blocked ? "Blokdan chiqarish" : "Bloklash"} onClick={async () => { await api(`/api/admin/crud/clients/${c.id}`, { method: "PATCH", body: { blocked: !c.blocked } }); load(); }}>
                          {c.blocked ? <CheckCircle2 className="h-3.5 w-3.5 text-[#2bb673]" /> : <Ban className="h-3.5 w-3.5" />}
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
