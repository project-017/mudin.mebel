"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Lock, User, ArrowRight } from "lucide-react";
import { Logo } from "@/components/icons";
import { api } from "@/lib/client-api";
import { DEMO_KITCHEN, DEMO_PRODUCTS } from "./demo";

const Scene = dynamic(() => import("@/components/three/Scene"), { ssr: false });

export default function LoginScreen({ role }: { role: "admin" | "worker" }) {
  const router = useRouter();
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const isAdmin = role === "admin";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      await api("/api/auth/login", { body: { role, login, password } });
      router.replace(isAdmin ? "/admin" : "/worker");
    } catch (e) {
      setErr((e as Error).message);
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-ink text-cream lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden lg:block">
        <Scene kind="kitchen" selection={DEMO_KITCHEN} config={{ defaults: {} }} products={DEMO_PRODUCTS} className="absolute inset-0" background="#1a1612" wall="#2b241e" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-12">
          <p className="mb-3 text-xs font-bold uppercase tracking-[.25em] text-brass">{isAdmin ? "Mebelchi kabineti" : "Ishchi kabineti"}</p>
          <h2 className="font-display text-5xl leading-[1.05] tracking-tight">
            Har bir mebel — <em className="text-brass-2">san'at asari.</em>
          </h2>
          <p className="mt-4 max-w-md text-sm text-mute">Buyurtmalar, 3D shablonlar, narxlar, ishchilar va Telegram mijozlaringiz — barchasi bitta joyda.</p>
        </div>
      </div>
      <div className="relative flex items-center justify-center p-6">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_400px_at_70%_10%,rgba(201,154,107,.12),transparent)]" />
        <form onSubmit={submit} className="relative w-full max-w-sm fade-up">
          <Link href="/" className="mb-12 inline-block text-cream"><Logo /></Link>
          <h1 className="font-display text-4xl tracking-tight">{isAdmin ? "Xush kelibsiz" : "Ishchi profili"}</h1>
          <p className="mb-8 mt-2 text-sm text-mute">{isAdmin ? "Mebelchi kabinetiga kirish uchun login va parolingizni kiriting." : "Sizga biriktirilgan ishlarni ko'rish uchun tizimga kiring."}</p>
          <label className="mb-4 block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-mute">Login</span>
            <div className="flex h-12 items-center gap-3 rounded-xl border border-line bg-ink-2 px-4 focus-within:border-brass/60 focus-within:ring-4 focus-within:ring-brass/10">
              <User className="h-4 w-4 text-mute" />
              <input value={login} onChange={(e) => setLogin(e.target.value)} autoComplete="username" autoFocus className="h-full flex-1 bg-transparent text-sm outline-none" placeholder="login" />
            </div>
          </label>
          <label className="mb-2 block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-mute">Parol</span>
            <div className="flex h-12 items-center gap-3 rounded-xl border border-line bg-ink-2 px-4 focus-within:border-brass/60 focus-within:ring-4 focus-within:ring-brass/10">
              <Lock className="h-4 w-4 text-mute" />
              <input value={password} onChange={(e) => setPassword(e.target.value)} type={show ? "text" : "password"} autoComplete="current-password" className="h-full flex-1 bg-transparent text-sm outline-none" placeholder="••••••••" />
              <button type="button" onClick={() => setShow(!show)} className="text-mute hover:text-cream">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
            </div>
          </label>
          {err && <p className="mt-3 rounded-xl bg-[#e5484d]/10 px-4 py-2.5 text-sm text-[#ff8a8d]">{err}</p>}
          <button disabled={loading || !login || !password} className="group mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brass font-semibold text-ink transition hover:bg-brass-2 disabled:opacity-50">
            {loading ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-ink/30 border-t-ink" /> : <>Kirish <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></>}
          </button>
          <p className="mt-8 text-center text-xs text-mute">
            {isAdmin ? <>Ishchimisiz? <Link href="/worker/login" className="text-brass hover:underline">Ishchi kabineti</Link></> : <>Mebelchimisiz? <Link href="/admin/login" className="text-brass hover:underline">Admin kabineti</Link></>}
          </p>
        </form>
      </div>
    </div>
  );
}
