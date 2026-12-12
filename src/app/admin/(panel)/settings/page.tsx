"use client";
import { useEffect, useState } from "react";
import { KeyRound, ShieldAlert, Database, RefreshCw, AlertTriangle, Sparkles, Trash2 } from "lucide-react";
import { Button, Card, Field, Input, Modal, PageHeader, Toggle, useToast } from "@/components/admin/ui";
import { api } from "@/lib/client-api";

export default function SettingsPage() {
  const toast = useToast();
  const [login, setLogin] = useState("");
  const [acc, setAcc] = useState({ current: "", login: "", password: "", password2: "" });
  const [saving, setSaving] = useState(false);
  const [storage, setStorage] = useState("");
  const [reset, setReset] = useState(false);
  const [step, setStep] = useState(1);
  const [opts, setOpts] = useState({ orders: true, clients: false, workers: false, news: true });
  const [confirmWord, setConfirmWord] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ admin: { login: string } }>("/api/auth/me").then((r) => { setLogin(r.admin.login); setAcc((a) => ({ ...a, login: r.admin.login })); });
    api<{ storage: string }>("/api/admin/stats").then((r) => setStorage(r.storage));
  }, []);

  const saveAcc = async () => {
    if (acc.password && acc.password !== acc.password2) return toast("Yangi parollar mos emas", "err");
    setSaving(true);
    try {
      const r = await api<{ login: string }>("/api/admin/account", { method: "PATCH", body: { current: acc.current, login: acc.login, password: acc.password || undefined } });
      setLogin(r.login);
      setAcc({ current: "", login: r.login, password: "", password2: "" });
      toast("Login va parol yangilandi");
    } catch (e) { toast((e as Error).message, "err"); } finally { setSaving(false); }
  };

  const doReset = async () => {
    setBusy(true);
    try {
      await api("/api/admin/reset", { body: { confirm: confirmWord, password: pw, ...opts } });
      toast("Baza yangilandi — katalog tozalandi");
      setReset(false);
      setStep(1);
      setConfirmWord("");
      setPw("");
    } catch (e) { toast((e as Error).message, "err"); } finally { setBusy(false); }
  };

  const seed = async () => {
    setBusy(true);
    try { await api("/api/admin/seed", { method: "POST" }); toast("Demo katalog yuklandi"); }
    catch (e) { toast((e as Error).message, "err"); } finally { setBusy(false); }
  };

  return (
    <div>
      <PageHeader title="Sozlamalar" sub="Admin hisobi, xavfsizlik va ma'lumotlar bazasini boshqarish." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={<span className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-brass" /> Login va parolni o&apos;zgartirish</span>}>
          <div className="space-y-4">
            <p className="text-sm text-mute">Joriy login: <b className="text-cream">{login}</b></p>
            <Field label="Yangi login"><Input value={acc.login} onChange={(e) => setAcc({ ...acc, login: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Yangi parol" hint="Bo'sh qoldirsangiz o'zgarmaydi"><Input type="password" value={acc.password} onChange={(e) => setAcc({ ...acc, password: e.target.value })} /></Field>
              <Field label="Yangi parolni takrorlang"><Input type="password" value={acc.password2} onChange={(e) => setAcc({ ...acc, password2: e.target.value })} /></Field>
            </div>
            <Field label="Joriy parol (tasdiqlash uchun)"><Input type="password" value={acc.current} onChange={(e) => setAcc({ ...acc, current: e.target.value })} /></Field>
            <Button loading={saving} onClick={saveAcc} disabled={!acc.current}>Saqlash</Button>
          </div>
        </Card>

        <div className="space-y-6">
          <Card title={<span className="flex items-center gap-2"><Database className="h-4 w-4 text-brass" /> Ma&apos;lumotlar bazasi</span>}>
            <p className="text-sm text-mute">Saqlash joyi: <b className="text-cream">{storage === "supabase" ? "Supabase (PostgreSQL) — doimiy" : "Lokal demo fayl — vaqtinchalik"}</b></p>
            {storage !== "supabase" && <p className="mt-2 text-xs text-mute">Doimiy saqlash uchun Vercel&apos;da <code className="text-brass-2">SUPABASE_URL</code> va <code className="text-brass-2">SUPABASE_SERVICE_ROLE_KEY</code> o&apos;zgaruvchilarini qo&apos;shing.</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              <Button variant="soft" loading={busy && !reset} onClick={seed}><Sparkles className="h-4 w-4" /> Demo katalogni yuklash</Button>
            </div>
            <p className="mt-2 text-xs text-mute">Demo katalog faqat katalog bo&apos;sh bo&apos;lganda yuklanadi (bazani yangilagandan so&apos;ng).</p>
          </Card>

          <section className="relative overflow-hidden rounded-2xl border-2 border-[#e5484d]/40 bg-gradient-to-br from-[#e5484d]/[.12] to-transparent p-6">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[#e5484d]/20 blur-3xl" />
            <div className="relative">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#e5484d]/20 text-[#ff6b70]"><ShieldAlert className="h-5 w-5" /></span>
                <div>
                  <h3 className="font-display text-xl text-[#ff8a8d]">Xavfli hudud</h3>
                  <p className="text-xs text-mute">Bu amallarni qaytarib bo&apos;lmaydi</p>
                </div>
              </div>
              <p className="mt-4 text-sm text-cream/80">«Bazani yangilash» barcha mebel turlari (bo&apos;limlar), shablonlar, mahsulotlar, narxlar va usta xizmatlarini <b>butunlay o&apos;chiradi</b>. Shundan so&apos;ng katalogni noldan to&apos;ldirishingiz mumkin.</p>
              <button onClick={() => setReset(true)} className="mt-5 flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-[#e5484d] text-base font-bold uppercase tracking-wider text-white shadow-[0_10px_40px_-10px_rgba(229,72,77,.8)] transition hover:bg-[#f0585d] active:scale-[.99]">
                <RefreshCw className="h-5 w-5" /> Bazani yangilash
              </button>
            </div>
          </section>
        </div>
      </div>

      <Modal open={reset} onClose={() => { setReset(false); setStep(1); }} title={<span className="flex items-center gap-2 text-[#ff8a8d]"><AlertTriangle className="h-5 w-5" /> Diqqat! Bazani yangilash</span>}
        footer={step === 1 ? (
          <><Button variant="ghost" onClick={() => setReset(false)}>Bekor qilish</Button><Button variant="danger" onClick={() => setStep(2)}>Davom etish</Button></>
        ) : (
          <><Button variant="ghost" onClick={() => setStep(1)}>Ortga</Button><Button variant="danger" loading={busy} disabled={confirmWord !== "TASDIQLAYMAN" || !pw} onClick={doReset}><Trash2 className="h-4 w-4" /> Butunlay o&apos;chirish</Button></>
        )}>
        {step === 1 ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#e5484d]/30 bg-[#e5484d]/10 p-4 text-sm">
              <p className="font-semibold text-[#ff8a8d]">Quyidagilar albatta o&apos;chiriladi:</p>
              <ul className="mt-2 list-inside list-disc space-y-1 text-cream/80">
                <li>Barcha bo&apos;limlar (mebel turlari)</li>
                <li>Barcha mebel shablonlari</li>
                <li>Barcha mahsulotlar va ularning narxlari</li>
                <li>Usta xizmatlari</li>
              </ul>
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-mute">Qo&apos;shimcha o&apos;chirish:</p>
            <div className="space-y-3">
              <Toggle checked={opts.orders} onChange={(v) => setOpts({ ...opts, orders: v })} label="Buyurtmalar va vazifalar" />
              <Toggle checked={opts.news} onChange={(v) => setOpts({ ...opts, news: v })} label="Yangiliklar va bildirishnomalar" />
              <Toggle checked={opts.clients} onChange={(v) => setOpts({ ...opts, clients: v })} label="Mijozlar va yozishmalar (bot obunachilari ham)" />
              <Toggle checked={opts.workers} onChange={(v) => setOpts({ ...opts, workers: v })} label="Ishchilar profillari" />
            </div>
            <p className="text-xs text-mute">Admin login/paroli va bot sozlamalari saqlanib qoladi.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm">Tasdiqlash uchun quyiga katta harflar bilan <b className="font-mono text-[#ff8a8d]">TASDIQLAYMAN</b> deb yozing va parolingizni kiriting.</p>
            <Field label="Tasdiqlash so'zi"><Input value={confirmWord} onChange={(e) => setConfirmWord(e.target.value)} placeholder="TASDIQLAYMAN" className="font-mono" /></Field>
            <Field label="Admin paroli"><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
