"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronRight, ShieldCheck, Clock3, BadgeCheck, PartyPopper } from "lucide-react";
import { useApp, haptic } from "@/components/app/AppProvider";
import { Btn, Loading, Page, Sheet, TopBar, cx, fieldCls } from "@/components/app/ui";
import { Icon } from "@/components/icons";
import { money } from "@/lib/format";
import type { Order, RepairService } from "@/lib/types";

const WHEN = ["Bugun", "Ertaga", "Shu hafta", "Kelishamiz"];

export default function Repair() {
  const { boot, call } = useApp();
  const [svc, setSvc] = useState<RepairService | null>(null);
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [when, setWhen] = useState(WHEN[1]);
  const [time, setTime] = useState("10:00");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<Order | null>(null);
  if (!boot) return <Loading />;
  const s = boot.settings;

  const open = (x: RepairService) => {
    haptic();
    setSvc(x);
    setPhone(boot.client.phone || "+998 ");
    setErr("");
  };
  const submit = async () => {
    setLoading(true);
    setErr("");
    try {
      const o = await call<Order>("/api/app/orders", { body: { type: "repair", service_id: svc!.id, phone, address, note, visit_time: `${when}${when !== "Kelishamiz" ? ", " + time : ""}` } });
      haptic("success");
      setSvc(null);
      setDone(o);
    } catch (e) {
      haptic("error");
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Page>
      <TopBar sub="Xizmatlar" title={s.repair_title} />
      <div className="px-5">
        <div className="grain relative overflow-hidden rounded-[28px] bg-coal p-6 text-white">
          <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-[var(--accent)]/40 blur-3xl" />
          <p className="relative max-w-[18rem] text-[15px] leading-relaxed text-white/85">{s.repair_text}</p>
          <div className="relative mt-5 grid grid-cols-3 gap-2 text-center text-[11px]">
            {[[ShieldCheck, "Kafolat"], [Clock3, "Tez tashrif"], [BadgeCheck, "Tajribali usta"]].map(([I, t], i) => {
              const C = I as typeof ShieldCheck;
              return <div key={i} className="rounded-2xl bg-white/10 py-3"><C className="mx-auto h-5 w-5 text-[var(--accent)]" /><p className="mt-1 font-semibold">{t as string}</p></div>;
            })}
          </div>
        </div>
        <div className="mt-5 space-y-3">
          {boot.services.map((x, i) => (
            <button key={x.id} onClick={() => open(x)} className="fade-up flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left active:scale-[.99]" style={{ animationDelay: `${i * 40}ms` }}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[var(--accent)]/12 text-[var(--accent)]"><Icon name={x.icon} className="h-6 w-6" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold">{x.name}</span>
                <span className="block text-[12px] text-stone">{x.description}</span>
                <span className="mt-1 block text-[13px] font-bold text-[var(--accent)]">{money(x.price_from)} dan</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-stone/50" />
            </button>
          ))}
        </div>
      </div>

      <Sheet open={!!svc} onClose={() => setSvc(null)} title={svc?.name} footer={
        <div>
          {err && <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-600">{err}</p>}
          <Btn className="w-full" onClick={submit} disabled={loading}>{loading ? "Yuborilmoqda..." : "Usta chaqirish"}</Btn>
        </div>
      }>
        <div className="space-y-3">
          <p className="rounded-2xl bg-[var(--accent)]/10 p-3 text-[13px]">Narx: <b>{money(svc?.price_from)} dan</b>. Aniq narxni usta joyida ko&apos;rib aytadi.</p>
          <label className="block"><span className="mb-1.5 block text-[12px] font-bold text-stone">Telefon *</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" className={fieldCls} /></label>
          <label className="block"><span className="mb-1.5 block text-[12px] font-bold text-stone">Manzil *</span><input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Shahar, tuman, ko'cha, uy" className={fieldCls} /></label>
          <div>
            <span className="mb-1.5 block text-[12px] font-bold text-stone">Qachon kelsin?</span>
            <div className="flex flex-wrap gap-2">
              {WHEN.map((w) => <button key={w} onClick={() => { haptic("select"); setWhen(w); }} className={cx("rounded-full px-4 py-2 text-[13px] font-semibold", when === w ? "bg-coal text-white" : "bg-white")}>{w}</button>)}
            </div>
            {when !== "Kelishamiz" && <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={cx(fieldCls, "mt-2")} />}
          </div>
          <label className="block"><span className="mb-1.5 block text-[12px] font-bold text-stone">Muammoni tasvirlang</span><textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Masalan: shkaf eshigi yopilmayapti..." className={cx(fieldCls, "h-24 py-3")} /></label>
        </div>
      </Sheet>

      {done && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-sand p-8 text-center">
          <div className="pop max-w-sm">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[var(--accent)] text-white shadow-xl"><PartyPopper className="h-9 w-9" /></div>
            <h2 className="mt-6 font-display text-3xl">So&apos;rov #{done.number} yuborildi!</h2>
            <p className="mt-3 text-stone">Usta tashrif vaqtini tasdiqlaganda sizga Telegram orqali xabar keladi.</p>
            <Link href={`/app/orders/${done.id}`} className="mt-8 flex h-[52px] items-center justify-center rounded-2xl bg-coal font-bold text-white">Kuzatish</Link>
            <button onClick={() => setDone(null)} className="mt-2 h-[52px] w-full font-bold">Yopish</button>
          </div>
        </div>
      )}
    </Page>
  );
}
