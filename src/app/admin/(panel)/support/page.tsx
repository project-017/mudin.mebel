"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, Send, Phone, ArrowLeft } from "lucide-react";
import { Empty, PageHeader, Skeleton, StatusBadge, cx } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import { timeAgo, fmtDate } from "@/lib/format";
import type { Client, OrderStatus, SupportMessage } from "@/lib/types";

interface Thread { client?: Client; last: SupportMessage; unread: number }
interface Conv { messages: SupportMessage[]; client: Client; orders: { id: string; number: number; title: string; status: OrderStatus }[] }

function Support() {
  const sp = useSearchParams();
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [active, setActive] = useState<string | null>(sp.get("c"));
  const [conv, setConv] = useState<Conv | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(() => api<Thread[]>("/api/admin/support").then(setThreads), []);
  const loadConv = useCallback(async (id: string) => {
    const c = await api<Conv>(`/api/admin/support/${id}`);
    setConv(c);
    setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }, []);

  useEffect(() => {
    loadThreads();
    const t = setInterval(() => { loadThreads(); if (active) loadConv(active); }, 10000);
    return () => clearInterval(t);
  }, [loadThreads, loadConv, active]);
  useEffect(() => { if (active) loadConv(active); }, [active, loadConv]);

  const send = async () => {
    if (!text.trim() || !active) return;
    setSending(true);
    try {
      await api("/api/admin/support", { body: { client_id: active, text } });
      setText("");
      await loadConv(active);
      loadThreads();
    } finally {
      setSending(false);
    }
  };

  return (
    <div>
      <PageHeader title="Qo'llab-quvvatlash" sub="Mijozlarning bot va mini app orqali yozgan savollari. Javobingiz mijozga Telegram bot orqali darhol yetib boradi." />
      <div className="grid h-[calc(100vh-230px)] min-h-[520px] overflow-hidden rounded-3xl border border-line bg-ink-2/70 md:grid-cols-[340px_1fr]">
        <div className={cx("flex flex-col border-r border-line", active && "hidden md:flex")}>
          <div className="border-b border-line px-5 py-4 text-sm font-semibold">Suhbatlar</div>
          <div className="scroll-thin flex-1 overflow-y-auto">
            {!threads ? <div className="space-y-2 p-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-16" />)}</div> :
              threads.length === 0 ? <p className="p-8 text-center text-sm text-mute">Xabarlar yo&apos;q</p> :
              threads.map((t) => (
                <button key={t.last.client_id} onClick={() => setActive(t.last.client_id)} className={cx("flex w-full items-center gap-3 border-b border-line/60 px-4 py-3.5 text-left transition", active === t.last.client_id ? "bg-white/[.06]" : "hover:bg-white/[.03]")}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brass/70 to-walnut font-bold text-ink">{t.client?.first_name?.[0] || "?"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2"><span className="truncate text-sm font-semibold">{t.client?.first_name || "Mijoz"}</span><span className="shrink-0 text-[10px] text-mute">{timeAgo(t.last.created_at)}</span></span>
                    <span className="flex items-center justify-between gap-2"><span className="truncate text-xs text-mute">{t.last.sender === "admin" && "Siz: "}{t.last.text}</span>{t.unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brass px-1.5 text-[10px] font-bold text-ink">{t.unread}</span>}</span>
                  </span>
                </button>
              ))}
          </div>
        </div>
        <div className={cx("flex min-h-0 flex-col", !active && "hidden md:flex")}>
          {!active || !conv ? (
            <div className="grid flex-1 place-items-center p-8"><Empty icon={<MessageCircle className="h-6 w-6" />} title="Suhbatni tanlang" text="Chap tomondan mijozni tanlang" /></div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
                <button className="md:hidden" onClick={() => setActive(null)}><ArrowLeft className="h-5 w-5" /></button>
                <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brass/70 to-walnut font-bold text-ink">{conv.client?.first_name?.[0]}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{conv.client?.first_name} {conv.client?.last_name || ""}</p>
                  <p className="text-xs text-mute">{conv.client?.username ? "@" + conv.client.username : ""} {conv.client?.phone && <span className="ml-2 inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {conv.client.phone}</span>}</p>
                </div>
              </div>
              {conv.orders.length > 0 && (
                <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-line px-5 py-2.5">
                  {conv.orders.map((o) => (
                    <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex shrink-0 items-center gap-2 rounded-full bg-white/5 py-1 pl-3 pr-1 text-xs hover:bg-white/10">#{o.number} <StatusBadge status={o.status} /></Link>
                  ))}
                </div>
              )}
              <div className="scroll-thin flex-1 space-y-3 overflow-y-auto px-5 py-5">
                {conv.messages.map((m) => (
                  <div key={m.id} className={cx("flex", m.sender === "admin" ? "justify-end" : "justify-start")}>
                    <div className={cx("max-w-[75%] rounded-2xl px-4 py-2.5 text-sm", m.sender === "admin" ? "rounded-br-md bg-brass text-ink" : "rounded-bl-md bg-white/[.07]")}>
                      <p className="whitespace-pre-line">{m.text}</p>
                      <p className={cx("mt-1 text-right text-[10px]", m.sender === "admin" ? "text-ink/60" : "text-mute")}>{fmtDate(m.created_at, true)}</p>
                    </div>
                  </div>
                ))}
                <div ref={end} />
              </div>
              <div className="flex gap-2 border-t border-line p-3">
                <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} rows={1} placeholder="Javob yozing... (Enter — yuborish)" className="max-h-32 min-h-11 flex-1 resize-none rounded-xl border border-line bg-ink px-4 py-3 text-sm outline-none focus:border-brass/50" />
                <button onClick={send} disabled={sending || !text.trim()} className="grid h-11 w-11 place-items-center rounded-xl bg-brass text-ink disabled:opacity-40"><Send className="h-4 w-4" /></button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Support /></Suspense>;
}
