"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Send, Phone, Headphones } from "lucide-react";
import { useApp, haptic } from "@/components/app/AppProvider";
import { Loading, Page, TopBar, cx } from "@/components/app/ui";
import { fmtDate } from "@/lib/format";
import type { SupportMessage } from "@/lib/types";

export default function Support() {
  const { boot, call } = useApp();
  const [msgs, setMsgs] = useState<SupportMessage[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const load = useCallback(() => call<SupportMessage[]>("/api/app/support").then((m) => { setMsgs(m); setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth" }), 60); }), [call]);
  useEffect(() => {
    if (!boot) return;
    load().catch(() => setMsgs([]));
    const t = setInterval(() => load().catch(() => {}), 8000);
    return () => clearInterval(t);
  }, [boot, load]);
  if (!boot) return <Loading />;
  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await call("/api/app/support", { body: { text } });
      haptic("light");
      setText("");
      await load();
    } finally {
      setSending(false);
    }
  };
  return (
    <Page className="flex flex-col">
      <TopBar sub="Qo'llab-quvvatlash" title="Yordam" right={<a href={`tel:${boot.settings.phone.replace(/\s/g, "")}`} className="grid h-11 w-11 place-items-center rounded-full bg-white"><Phone className="h-5 w-5 text-[var(--accent)]" /></a>} />
      <div className="flex-1 space-y-3 px-5 pb-28">
        <div className="flex gap-3 rounded-3xl bg-white p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--accent)]/12 text-[var(--accent)]"><Headphones className="h-5 w-5" /></span>
          <p className="text-[13px] text-stone">{boot.settings.support_text}<br /><span className="text-[11px]">{boot.settings.working_hours}</span></p>
        </div>
        {msgs?.map((m) => (
          <div key={m.id} className={cx("flex", m.sender === "client" ? "justify-end" : "justify-start")}>
            <div className={cx("max-w-[80%] rounded-3xl px-4 py-2.5 text-[14px]", m.sender === "client" ? "rounded-br-lg bg-[var(--accent)] text-white" : "rounded-bl-lg bg-white")}>
              <p className="whitespace-pre-line">{m.text}</p>
              <p className={cx("mt-1 text-right text-[10px]", m.sender === "client" ? "text-white/70" : "text-stone")}>{fmtDate(m.created_at, true).split(" ").slice(-1)}</p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <div className="fixed inset-x-0 bottom-[66px] z-30 mx-auto max-w-xl px-4 pb-2 pt-2">
        <div className="flex items-end gap-2 rounded-[26px] bg-white p-1.5 shadow-lg">
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={1} placeholder="Xabar yozing..." className="max-h-28 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] outline-none" />
          <button onClick={send} disabled={sending || !text.trim()} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-white disabled:opacity-40"><Send className="h-[18px] w-[18px]" /></button>
        </div>
      </div>
    </Page>
  );
}
