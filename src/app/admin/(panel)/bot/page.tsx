"use client";
import { useCallback, useEffect, useState } from "react";
import { Bot, CheckCircle2, AlertTriangle, Copy, ExternalLink, Unlink, Link2, Smartphone, BellRing, KeyRound } from "lucide-react";
import { Badge, Button, Card, Field, Input, PageHeader, Skeleton, useToast } from "@/components/admin/ui";
import { api } from "@/lib/client-api";

interface Status { connected: boolean; username: string; name: string; webhook_ok: boolean; token_hint: string; admins: number; admin_link: string; site: string; info: { url?: string; last_error_message?: string; pending_update_count?: number; error?: string } | null }

export default function BotPage() {
  const toast = useToast();
  const [s, setS] = useState<Status | null>(null);
  const [token, setToken] = useState("");
  const [site, setSite] = useState("");
  const [loading, setLoading] = useState(false);
  const load = useCallback(() => api<Status>("/api/admin/bot").then((r) => { setS(r); setSite((v) => v || r.site || window.location.origin); }), []);
  useEffect(() => { load().catch(() => {}); }, [load]);

  const connect = async () => {
    setLoading(true);
    try {
      const r = await api<{ username: string; webhook_ok: boolean; warning?: string }>("/api/admin/bot", { body: { token, site } });
      toast(r.warning || `@${r.username} ulandi! Mini app ishga tushdi 🎉`, r.warning ? "err" : "ok");
      setToken("");
      load();
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setLoading(false);
    }
  };

  const copy = (t: string) => { navigator.clipboard.writeText(t); toast("Nusxa olindi"); };

  return (
    <div>
      <PageHeader title="Mijoz boti" sub="Telegram bot tokenini shu yerga joylang — bot avtomatik sozlanadi: webhook, menyu tugmasi va mini app. Mijozlar botni ochib, mebel yig'ishni boshlaydi." />
      {!s ? <Skeleton className="h-72" /> : (
        <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
          <div className="space-y-6">
            <Card>
              <div className="flex flex-wrap items-center gap-5">
                <span className={`grid h-16 w-16 place-items-center rounded-2xl ${s.connected ? "bg-[#2bb673]/15 text-[#2bb673]" : "bg-white/5 text-mute"}`}><Bot className="h-8 w-8" /></span>
                <div className="flex-1">
                  <p className="font-display text-2xl">{s.connected ? s.name : "Bot ulanmagan"}</p>
                  <p className="text-sm text-mute">{s.connected ? <>@{s.username} · token {s.token_hint}</> : "Pastdagi formaga BotFather tokenini kiriting"}</p>
                </div>
                {s.connected && (
                  <div className="flex flex-col items-end gap-2">
                    <Badge color={s.webhook_ok ? "#2bb673" : "#e0a43a"}>{s.webhook_ok ? "Webhook faol" : "Webhook o'rnatilmagan"}</Badge>
                    <a href={`https://t.me/${s.username}`} target="_blank" className="flex items-center gap-1 text-xs text-brass hover:underline">Botni ochish <ExternalLink className="h-3 w-3" /></a>
                  </div>
                )}
              </div>
              {s.info?.last_error_message && <p className="mt-4 flex items-start gap-2 rounded-xl bg-[#e5484d]/10 p-3 text-xs text-[#ff8a8d]"><AlertTriangle className="h-4 w-4 shrink-0" /> Telegram: {s.info.last_error_message}</p>}
            </Card>

            <Card title={<span className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-brass" /> {s.connected ? "Tokenni almashtirish" : "Botni ulash"}</span>}>
              <div className="space-y-4">
                <Field label="Bot tokeni" hint="@BotFather → /newbot → token (masalan 123456789:AA...)">
                  <Input value={token} onChange={(e) => setToken(e.target.value)} placeholder="123456789:AAH..." className="font-mono" />
                </Field>
                <Field label="Sayt manzili (HTTPS)" hint="Vercel'dagi sayt manzili. Mini app shu manzilning /app sahifasida ochiladi.">
                  <Input value={site} onChange={(e) => setSite(e.target.value)} placeholder="https://mebel-mudin.vercel.app" />
                </Field>
                <div className="flex flex-wrap gap-2">
                  <Button loading={loading} onClick={connect} disabled={!token}><Link2 className="h-4 w-4" /> Ulash va mini appni ishga tushirish</Button>
                  {s.connected && <Button variant="ghost" onClick={async () => { if (confirm("Bot uzilsinmi?")) { await api("/api/admin/bot", { method: "DELETE" }); load(); } }}><Unlink className="h-4 w-4" /> Uzish</Button>}
                </div>
              </div>
            </Card>

            {s.connected && (
              <Card title={<span className="flex items-center gap-2"><BellRing className="h-4 w-4 text-brass" /> Bildirishnomalarni Telegramda olish</span>}>
                <p className="mb-4 text-sm text-mute">Yangi buyurtma va xabarlar haqida o&apos;z Telegramingizga xabar olish uchun quyidagi havolani oching va <b>Start</b> ni bosing. Ulangan adminlar: <b className="text-cream">{s.admins}</b></p>
                <div className="flex gap-2">
                  <Input readOnly value={s.admin_link} className="font-mono text-xs" />
                  <Button variant="soft" onClick={() => copy(s.admin_link)}><Copy className="h-4 w-4" /></Button>
                  <a href={s.admin_link} target="_blank"><Button><ExternalLink className="h-4 w-4" /> Ochish</Button></a>
                </div>
                <p className="mt-3 text-xs text-mute">⚠️ Bu havolani boshqalarga bermang — u admin huquqini beradi.</p>
              </Card>
            )}
          </div>

          <Card title="Qanday ishlaydi?">
            <ol className="space-y-5">
              {[
                ["@BotFather'da bot yarating", "Telegramda @BotFather → /newbot → nom va username bering. Sizga token beriladi."],
                ["Tokenni shu yerga joylang", "«Ulash» bosilganda webhook, menyu tugmasi (🛋 Mebel) va buyruqlar avtomatik o'rnatiladi."],
                ["Mijozlar botga kiradi", "/start bosgan mijozga salomlashish xabari va «Mebel tanlash» tugmasi chiqadi — u mini appni ochadi."],
                ["Buyurtma va xabarlar", "Mijoz buyurtma berganda sizga bildirishnoma keladi. Tasdiqlasangiz — mijozga bot orqali xabar boradi."],
              ].map(([t, d], i) => (
                <li key={i} className="flex gap-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brass/15 font-display text-brass">{i + 1}</span>
                  <div><p className="text-sm font-semibold">{t}</p><p className="mt-0.5 text-xs text-mute">{d}</p></div>
                </li>
              ))}
            </ol>
            <div className="mt-6 rounded-2xl border border-line bg-white/[.02] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold"><Smartphone className="h-4 w-4 text-brass" /> Mini app manzili</p>
              <p className="mt-1 break-all font-mono text-xs text-mute">{(s.site || "https://<sayt>") + "/app"}</p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-mute"><CheckCircle2 className="h-3.5 w-3.5 text-[#2bb673]" /> BotFather → Bot Settings → Configure Mini App orqali ham qo&apos;shish mumkin</p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
