"use client";
import { useCallback, useEffect, useState } from "react";
import { Megaphone, Newspaper, ImagePlus, Send, Trash2, Users, Eye, X } from "lucide-react";
import { Badge, Button, Card, Field, Input, PageHeader, Textarea, Toggle, cx, useToast } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import { fmtDate } from "@/lib/format";
import type { Broadcast } from "@/lib/types";

export default function BroadcastPage() {
  const toast = useToast();
  const [data, setData] = useState<{ list: Broadcast[]; audience: number } | null>(null);
  const [f, setF] = useState({ kind: "news" as "news" | "ad", title: "", text: "", button_text: "", button_url: "", image_url: "", show_in_app: true, send: true });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(() => api<{ list: Broadcast[]; audience: number }>("/api/admin/broadcasts").then(setData), []);
  useEffect(() => { load().catch(() => {}); }, [load]);

  const pick = (file?: File) => {
    if (!file) return;
    setFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const submit = async () => {
    if (f.send && !confirm(`Xabar ${data?.audience || 0} ta mijozga yuborilsinmi?`)) return;
    setSending(true);
    try {
      const fd = new FormData();
      Object.entries(f).forEach(([k, v]) => fd.append(k, String(v)));
      if (file) fd.append("image", file);
      const r = await api<Broadcast>("/api/admin/broadcasts", { body: fd });
      toast(f.send ? `Yuborildi: ${r.sent_count} ta, xato: ${r.failed_count}` : "Ilovaga joylandi");
      setF({ ...f, title: "", text: "", button_text: "", button_url: "", image_url: "" });
      setFile(null);
      setPreview(null);
      load();
    } catch (e) {
      toast((e as Error).message, "err");
      load();
    } finally {
      setSending(false);
    }
  };

  const img = preview || f.image_url;

  return (
    <div>
      <PageHeader title="Reklama va yangiliklar" sub="Mijoz botining barcha obunachilariga umumiy xabar yuboring: aksiyalar, yangi kolleksiyalar, chegirmalar. Xohlasangiz, yangilik mini app bosh sahifasida ham ko'rinadi." />
      <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
        <Card title="Yangi xabar" action={<span className="flex items-center gap-1.5 text-xs text-mute"><Users className="h-3.5 w-3.5" /> {data?.audience ?? "…"} ta obunachi</span>}>
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-2">
              {([["news", "Yangilik", Newspaper], ["ad", "Reklama / aksiya", Megaphone]] as const).map(([k, l, I]) => (
                <button key={k} onClick={() => setF({ ...f, kind: k })} className={cx("flex items-center gap-3 rounded-2xl border p-4 text-left transition", f.kind === k ? "border-brass/50 bg-brass/10" : "border-line hover:bg-white/[.03]")}>
                  <I className={cx("h-5 w-5", f.kind === k ? "text-brass" : "text-mute")} />
                  <span className="text-sm font-semibold">{l}</span>
                </button>
              ))}
            </div>
            <Field label="Sarlavha"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Masalan: Yangi yil chegirmasi -20%!" /></Field>
            <Field label="Matn"><Textarea value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} className="min-h-[130px]" placeholder="Batafsil ma'lumot..." /></Field>
            <Field label="Rasm">
              <div className="flex gap-3">
                <label className="flex h-24 w-32 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-line text-xs text-mute hover:border-brass/40 hover:text-cream">
                  <ImagePlus className="h-5 w-5" /> Yuklash
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
                </label>
                <div className="flex-1 space-y-2">
                  <Input value={f.image_url} onChange={(e) => setF({ ...f, image_url: e.target.value })} placeholder="yoki rasm havolasi (https://...)" disabled={!!file} />
                  {file && <button onClick={() => { setFile(null); setPreview(null); }} className="flex items-center gap-1 text-xs text-mute hover:text-cream"><X className="h-3 w-3" /> {file.name}</button>}
                </div>
              </div>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tugma matni" hint="Bo'sh qolsa — «Ilovani ochish»"><Input value={f.button_text} onChange={(e) => setF({ ...f, button_text: e.target.value })} /></Field>
              <Field label="Tugma havolasi" hint="Bo'sh qolsa — mini app ochiladi"><Input value={f.button_url} onChange={(e) => setF({ ...f, button_url: e.target.value })} placeholder="https://" /></Field>
            </div>
            <div className="flex flex-col gap-3 rounded-2xl bg-white/[.03] p-4">
              <Toggle checked={f.send} onChange={(v) => setF({ ...f, send: v })} label="Telegram bot orqali barcha mijozlarga yuborish" />
              <Toggle checked={f.show_in_app} onChange={(v) => setF({ ...f, show_in_app: v })} label="Mini app bosh sahifasida ko'rsatish" />
            </div>
            <Button size="lg" className="w-full" loading={sending} onClick={submit} disabled={!f.title && !f.text}>
              <Send className="h-4 w-4" /> {f.send ? "Yuborish" : "Ilovaga joylash"}
            </Button>
          </div>
        </Card>

        <div className="space-y-6">
          <Card title={<span className="flex items-center gap-2"><Eye className="h-4 w-4 text-brass" /> Telegramdagi ko&apos;rinishi</span>}>
            <div className="rounded-2xl bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2240%22 height=%2240%22><circle cx=%2220%22 cy=%2220%22 r=%221.5%22 fill=%22%23ffffff10%22/></svg>')] bg-[#0e1621] p-4">
              <div className="max-w-[320px] overflow-hidden rounded-2xl rounded-bl-md bg-[#182533] text-[14px] text-white shadow-lg">
                {img && (/* eslint-disable-next-line @next/next/no-img-element */ <img src={img} alt="" className="max-h-56 w-full object-cover" />)}
                <div className="px-3.5 py-2.5">
                  <p className="font-bold">{f.kind === "ad" ? "📣" : "📰"} {f.title || "Sarlavha"}</p>
                  <p className="mt-2 whitespace-pre-line text-white/90">{f.text || "Xabar matni shu yerda ko'rinadi..."}</p>
                  <p className="mt-1 text-right text-[11px] text-white/40">12:00</p>
                </div>
              </div>
              <div className="mt-1 max-w-[320px] rounded-xl bg-[#2b5278]/60 py-2 text-center text-[13px] font-medium text-white">{f.button_text || "🛋 Ilovani ochish"}</div>
            </div>
          </Card>
          <Card title="Yuborilganlar tarixi" pad={false}>
            <div className="divide-y divide-line">
              {(data?.list || []).length === 0 && <p className="p-6 text-center text-sm text-mute">Hali xabar yuborilmagan</p>}
              {data?.list.map((b) => (
                <div key={b.id} className="flex items-start gap-3 px-5 py-4">
                  <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-xl", b.kind === "ad" ? "bg-[#e0a43a]/15 text-[#e0a43a]" : "bg-[#3f8cff]/15 text-[#6aa6ff]")}>{b.kind === "ad" ? <Megaphone className="h-4 w-4" /> : <Newspaper className="h-4 w-4" />}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{b.title || b.text.slice(0, 40)}</p>
                    <p className="text-xs text-mute">{fmtDate(b.created_at, true)} · ✓ {b.sent_count} {b.failed_count ? `· ✗ ${b.failed_count}` : ""}</p>
                    <div className="mt-1.5 flex gap-1.5">
                      {b.show_in_app && <Badge color="#2bb673">Ilovada</Badge>}
                      <Badge color={b.status === "sent" ? "#3f8cff" : "#a1978b"}>{b.status === "sent" ? "Yuborilgan" : "Faqat ilova"}</Badge>
                    </div>
                  </div>
                  <button onClick={async () => { if (confirm("O'chirilsinmi? (Telegramdagi xabarlar qoladi)")) { await api(`/api/admin/broadcasts?id=${b.id}`, { method: "DELETE" }); load(); } }} className="text-mute hover:text-cream"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
