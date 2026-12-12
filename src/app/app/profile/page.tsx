"use client";
import Link from "next/link";
import { useState } from "react";
import { Phone, User, Package, MessageCircle, MapPin, Clock, Check } from "lucide-react";
import { useApp, haptic } from "@/components/app/AppProvider";
import { Btn, Loading, Page, TopBar, fieldCls } from "@/components/app/ui";

export default function Profile() {
  const { boot, call, reload } = useApp();
  const [name, setName] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  if (!boot) return <Loading />;
  const c = boot.client;
  const s = boot.settings;
  const save = async () => {
    await call("/api/app/profile", { body: { first_name: name ?? c.first_name, phone: phone ?? c.phone } });
    haptic("success");
    setSaved(true);
    reload();
    setTimeout(() => setSaved(false), 2000);
  };
  return (
    <Page>
      <TopBar sub="Profil" title={c.first_name} />
      <div className="space-y-4 px-5">
        <div className="flex items-center gap-4 rounded-3xl bg-coal p-5 text-white">
          <span className="grid h-16 w-16 place-items-center rounded-full bg-[var(--accent)] font-display text-3xl">{c.first_name?.[0]}</span>
          <div>
            <p className="font-display text-xl">{c.first_name} {c.last_name || ""}</p>
            <p className="text-sm text-white/60">{c.username ? "@" + c.username : c.tg_id < 0 ? "Demo rejim (brauzer)" : "Telegram foydalanuvchi"}</p>
          </div>
        </div>
        <div className="space-y-3 rounded-3xl bg-white p-5">
          <label className="block"><span className="mb-1.5 flex items-center gap-1.5 text-[12px] font-bold text-stone"><User className="h-3.5 w-3.5" /> Ism</span><input value={name ?? c.first_name} onChange={(e) => setName(e.target.value)} className={fieldCls} /></label>
          <label className="block"><span className="mb-1.5 flex items-center gap-1.5 text-[12px] font-bold text-stone"><Phone className="h-3.5 w-3.5" /> Telefon</span><input value={phone ?? c.phone ?? ""} onChange={(e) => setPhone(e.target.value)} placeholder="+998" inputMode="tel" className={fieldCls} /></label>
          <Btn className="w-full" onClick={save}>{saved ? <><Check className="h-4 w-4" /> Saqlandi</> : "Saqlash"}</Btn>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/app/orders" className="rounded-3xl bg-white p-4"><Package className="h-5 w-5 text-[var(--accent)]" /><p className="mt-2 font-bold">Buyurtmalar</p></Link>
          <Link href="/app/support" className="rounded-3xl bg-white p-4"><MessageCircle className="h-5 w-5 text-[var(--accent)]" /><p className="mt-2 font-bold">Yordam</p></Link>
        </div>
        <div className="space-y-3 rounded-3xl bg-white p-5 text-sm">
          <p className="font-display text-lg">{s.brand}</p>
          <p className="flex items-center gap-3"><Phone className="h-4 w-4 text-[var(--accent)]" /> {s.phone}</p>
          <p className="flex items-center gap-3"><MapPin className="h-4 w-4 text-[var(--accent)]" /> {s.address}</p>
          <p className="flex items-center gap-3"><Clock className="h-4 w-4 text-[var(--accent)]" /> {s.working_hours}</p>
        </div>
      </div>
    </Page>
  );
}
