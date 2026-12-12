"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowUpRight, Box, Camera, Hammer, LayoutDashboard, Megaphone, Receipt, Send, Smartphone, Users } from "lucide-react";
import { Logo } from "@/components/icons";
import { DEMO_KITCHEN, DEMO_PRODUCTS } from "@/components/demo";

const Scene = dynamic(() => import("@/components/three/Scene"), { ssr: false, loading: () => <div className="h-full w-full skeleton-dark" /> });

const FEATURES = [
  { icon: Box, t: "3D konstruktor", d: "Mijoz oshxona, shkaf, yotoqxona va boshqa mebelni rang, material va o'lcham bo'yicha o'zi yig'adi." },
  { icon: Camera, t: "Vizual ko'rish", d: "Kamera orqali yig'ilgan mebelni o'z devorida ko'rish — AR uslubida." },
  { icon: Receipt, t: "Jonli chek", d: "Har bir detal sotuv narxida chekka qo'shilib boradi. Kelish narxi faqat sizga ko'rinadi." },
  { icon: Hammer, t: "Usta chaqirish", d: "Ta'mirlash, yig'ish va o'lchov xizmatlariga bir necha bosishda buyurtma." },
  { icon: Megaphone, t: "Reklama tarqatish", d: "Bot foydalanuvchilariga rasm va tugmali yangiliklarni ommaviy yuborish." },
  { icon: Users, t: "Ishchilar kabineti", d: "Har bir ishchiga alohida kabinet: vazifalar, bosqichlar, Telegram bildirishnomalari." },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-ink text-cream">
      <header className="absolute inset-x-0 top-0 z-20">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Logo />
          <nav className="flex items-center gap-2 text-sm">
            <Link href="/worker" className="hidden rounded-xl px-4 py-2 text-mute hover:text-cream sm:block">Ishchi kabineti</Link>
            <Link href="/admin" className="rounded-xl bg-brass px-4 py-2.5 font-semibold text-ink hover:bg-brass-2">Kirish</Link>
          </nav>
        </div>
      </header>

      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <Scene kind="kitchen" selection={DEMO_KITCHEN} config={{ defaults: {} }} products={DEMO_PRODUCTS} className="absolute inset-0" background="#1a1612" wall="#2b241e" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink via-ink/80 to-ink/10" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />
        </div>
        <div className="pointer-events-none mx-auto flex min-h-[92vh] max-w-7xl flex-col justify-center px-5 pt-24 pb-16 sm:px-8">
          <p className="fade-up mb-5 text-xs font-bold uppercase tracking-[.3em] text-brass">Mebelchilar uchun tizim</p>
          <h1 className="fade-up max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            Mijoz mebelni <em className="text-brass">o&apos;zi yig&apos;adi</em>,<br /> siz tasdiqlaysiz.
          </h1>
          <p className="fade-up mt-6 max-w-xl text-lg text-mute">Telegram mini app, 3D konstruktor, jonli chek, buyurtmalar, ishchilar va reklama — hammasi bitta mebel.mudin paneli ichida.</p>
          <div className="pointer-events-auto fade-up mt-10 flex flex-wrap gap-3">
            <Link href="/admin" className="group flex items-center gap-2 rounded-2xl bg-brass px-6 py-4 font-semibold text-ink hover:bg-brass-2"><LayoutDashboard className="h-5 w-5" /> Mebelchi paneli <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></Link>
            <Link href="/app" className="flex items-center gap-2 rounded-2xl border border-line bg-white/5 px-6 py-4 font-semibold backdrop-blur hover:bg-white/10"><Smartphone className="h-5 w-5" /> Mini app (demo)</Link>
            <Link href="/worker" className="flex items-center gap-2 rounded-2xl border border-line bg-white/5 px-6 py-4 font-semibold backdrop-blur hover:bg-white/10"><Users className="h-5 w-5" /> Ishchi</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.t} className="bg-ink-2 p-8 transition hover:bg-ink-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brass/10 text-brass"><f.icon className="h-6 w-6" /></span>
              <h3 className="mt-6 font-display text-2xl">{f.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mute">{f.d}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 grid gap-6 rounded-3xl border border-line bg-gradient-to-br from-ink-3 to-ink-2 p-8 sm:p-12 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <h2 className="font-display text-4xl tracking-tight">Botni 1 daqiqada ulang</h2>
            <p className="mt-3 text-mute">@BotFather dan token oling, panelda <b className="text-cream">Mijoz boti</b> bo&apos;limiga joylang — mini app menyu tugmasi va webhook avtomatik sozlanadi.</p>
          </div>
          <ol className="space-y-3 text-sm">
            {["Panelga kiring", "Mijoz boti → token joylang", "Mahsulot va narxlarni kiriting", "Buyurtmalarni qabul qiling"].map((s, i) => (
              <li key={s} className="flex items-center gap-4 rounded-2xl border border-line bg-ink/40 px-5 py-4"><span className="font-display text-2xl text-brass">0{i + 1}</span> {s}</li>
            ))}
          </ol>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-8 text-sm text-mute sm:px-8">
          <Logo />
          <span className="flex items-center gap-2"><Send className="h-4 w-4" /> Telegram mini app bilan</span>
        </div>
      </footer>
    </div>
  );
}
