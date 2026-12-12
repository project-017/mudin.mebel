"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  LayoutDashboard, ShoppingBag, LayoutGrid, Package, Hammer, Users, UserCog, Megaphone, MessageCircle, CreditCard,
  Smartphone, Bot, Settings, Bell, LogOut, Menu, X, ExternalLink, Database,
} from "lucide-react";
import { Logo } from "@/components/icons";
import { api } from "@/lib/client-api";
import { timeAgo } from "@/lib/format";
import type { AdminNotification } from "@/lib/types";
import { cx, ToastProvider, useToast } from "./ui";

const NAV = [
  { group: "Asosiy", items: [
    { href: "/admin", label: "Boshqaruv paneli", icon: LayoutDashboard },
    { href: "/admin/orders", label: "Buyurtmalar", icon: ShoppingBag, badge: "orders" },
    { href: "/admin/support", label: "Qo'llab-quvvatlash", icon: MessageCircle, badge: "support" },
  ] },
  { group: "Katalog", items: [
    { href: "/admin/catalog", label: "Bo'limlar va shablonlar", icon: LayoutGrid },
    { href: "/admin/products", label: "Mahsulotlar va narxlar", icon: Package },
    { href: "/admin/services", label: "Usta xizmatlari", icon: Hammer },
  ] },
  { group: "Odamlar", items: [
    { href: "/admin/clients", label: "Mijozlar", icon: Users },
    { href: "/admin/workers", label: "Ishchilar", icon: UserCog },
  ] },
  { group: "Marketing va kanal", items: [
    { href: "/admin/broadcast", label: "Reklama va yangiliklar", icon: Megaphone },
    { href: "/admin/bot", label: "Mijoz boti", icon: Bot },
    { href: "/admin/miniapp", label: "Mini app sozlamalari", icon: Smartphone },
    { href: "/admin/payments", label: "To'lov usullari", icon: CreditCard },
  ] },
  { group: "Tizim", items: [{ href: "/admin/settings", label: "Sozlamalar", icon: Settings }] },
];

interface Badges { orders: number; support: number; storage?: string }

function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const [login, setLogin] = useState("");
  const [menu, setMenu] = useState(false);
  const [badges, setBadges] = useState<Badges>({ orders: 0, support: 0 });
  const [notifs, setNotifs] = useState<{ list: AdminNotification[]; unread: number }>({ list: [], unread: 0 });
  const [bellOpen, setBellOpen] = useState(false);
  const lastSeen = useRef<string | null>(null);

  useEffect(() => {
    api<{ admin: { login: string } | null }>("/api/auth/me")
      .then((r) => {
        if (!r.admin) router.replace("/admin/login");
        else {
          setLogin(r.admin.login);
          setReady(true);
        }
      })
      .catch(() => router.replace("/admin/login"));
  }, [router]);

  const poll = useCallback(async () => {
    try {
      const [n, s] = await Promise.all([
        api<{ list: AdminNotification[]; unread: number }>("/api/admin/notifications"),
        api<{ newOrders: number; unreadSupport: number; storage: string }>("/api/admin/stats"),
      ]);
      setNotifs(n);
      setBadges({ orders: s.newOrders, support: s.unreadSupport, storage: s.storage });
      const newest = n.list[0];
      if (newest && lastSeen.current && newest.created_at > lastSeen.current && !newest.read) {
        toast(`🔔 ${newest.title}`);
        try {
          const a = new AudioContext();
          const o = a.createOscillator();
          const g = a.createGain();
          o.frequency.value = 880;
          g.gain.setValueAtTime(0.08, a.currentTime);
          g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.4);
          o.connect(g).connect(a.destination);
          o.start();
          o.stop(a.currentTime + 0.4);
        } catch {}
      }
      if (newest) lastSeen.current = newest.created_at;
      else lastSeen.current = new Date(0).toISOString();
    } catch {}
  }, [toast]);

  useEffect(() => {
    if (!ready) return;
    poll();
    const t = setInterval(poll, 15000);
    return () => clearInterval(t);
  }, [ready, poll, path]);

  useEffect(() => setMenu(false), [path]);

  const logout = async () => {
    await api("/api/auth/logout", { body: { role: "admin" } });
    router.replace("/admin/login");
  };

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-ink">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brass/20 border-t-brass" />
      </div>
    );
  }

  const isActive = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

  const sidebar = (
    <nav className="flex h-full flex-col">
      <div className="flex items-center justify-between px-6 pb-6 pt-7">
        <Link href="/admin" className="text-cream"><Logo /></Link>
        <button className="lg:hidden text-mute" onClick={() => setMenu(false)}><X className="h-5 w-5" /></button>
      </div>
      <div className="scroll-thin flex-1 space-y-6 overflow-y-auto px-3 pb-6">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.18em] text-mute/60">{g.group}</p>
            <div className="space-y-0.5">
              {g.items.map((it) => {
                const active = isActive(it.href);
                const b = "badge" in it && it.badge ? badges[it.badge as "orders" | "support"] : 0;
                return (
                  <Link
                    key={it.href}
                    href={it.href}
                    className={cx(
                      "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition",
                      active ? "bg-gradient-to-r from-brass/15 to-transparent text-cream" : "text-mute hover:bg-white/[.04] hover:text-cream",
                    )}
                  >
                    {active && <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brass" />}
                    <it.icon className={cx("h-[18px] w-[18px]", active ? "text-brass" : "text-mute/80 group-hover:text-cream")} />
                    <span className="flex-1">{it.label}</span>
                    {b > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brass px-1.5 text-[10px] font-bold text-ink">{b}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-line p-4">
        <Link href="/app" target="_blank" className="mb-3 flex items-center justify-between rounded-xl bg-white/[.04] px-3 py-2.5 text-xs text-mute hover:text-cream">
          <span className="flex items-center gap-2"><Smartphone className="h-4 w-4" /> Mini appni ko'rish</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <div className="flex items-center gap-3 px-1">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brass to-walnut text-sm font-bold text-ink">{login.slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-cream">{login}</p>
            <p className="text-[11px] text-mute">Mebelchi · admin</p>
          </div>
          <button onClick={logout} title="Chiqish" className="grid h-9 w-9 place-items-center rounded-lg text-mute hover:bg-white/5 hover:text-cream"><LogOut className="h-4 w-4" /></button>
        </div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-ink text-cream">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(1200px_600px_at_80%_-10%,rgba(201,154,107,.09),transparent),radial-gradient(800px_500px_at_0%_100%,rgba(110,75,50,.12),transparent)]" />
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] border-r border-line bg-ink/80 backdrop-blur-xl lg:block">{sidebar}</aside>
      {menu && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMenu(false)}>
          <div className="absolute inset-0 bg-black/60" />
          <aside className="absolute inset-y-0 left-0 w-[284px] border-r border-line bg-ink" onClick={(e) => e.stopPropagation()}>{sidebar}</aside>
        </div>
      )}
      <div className="relative lg:pl-[272px]">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-ink/70 px-4 backdrop-blur-xl sm:px-8">
          <button className="grid h-10 w-10 place-items-center rounded-xl text-mute hover:bg-white/5 lg:hidden" onClick={() => setMenu(true)}><Menu className="h-5 w-5" /></button>
          <div className="flex-1" />
          {badges.storage === "local" && (
            <span className="hidden items-center gap-1.5 rounded-full border border-[#e0a43a]/30 bg-[#e0a43a]/10 px-3 py-1 text-[11px] font-semibold text-[#e0a43a] sm:inline-flex" title="Supabase ulanmagan — ma'lumotlar lokal faylda saqlanmoqda">
              <Database className="h-3.5 w-3.5" /> Demo baza
            </span>
          )}
          <div className="relative">
            <button onClick={() => setBellOpen((v) => !v)} className="relative grid h-10 w-10 place-items-center rounded-xl text-mute hover:bg-white/5 hover:text-cream">
              <Bell className="h-5 w-5" />
              {notifs.unread > 0 && <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#e5484d] px-1 text-[9px] font-bold text-white">{notifs.unread}</span>}
            </button>
            {bellOpen && (
              <div className="pop absolute right-0 top-12 w-[340px] overflow-hidden rounded-2xl border border-line bg-ink-2 shadow-2xl">
                <div className="flex items-center justify-between border-b border-line px-4 py-3">
                  <span className="text-sm font-semibold">Bildirishnomalar</span>
                  <button className="text-xs text-brass hover:underline" onClick={async () => { await api("/api/admin/notifications", { method: "POST" }); poll(); }}>Hammasini o'qildi</button>
                </div>
                <div className="scroll-thin max-h-[420px] overflow-y-auto">
                  {notifs.list.length === 0 && <p className="px-4 py-10 text-center text-sm text-mute">Hozircha bildirishnoma yo'q</p>}
                  {notifs.list.map((n) => (
                    <Link key={n.id} href={n.link || "#"} onClick={() => setBellOpen(false)} className="flex gap-3 border-b border-line/60 px-4 py-3 hover:bg-white/[.03]">
                      <span className={cx("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-white/10" : "bg-brass")} />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-cream">{n.title}</span>
                        <span className="line-clamp-2 block whitespace-pre-line text-xs text-mute">{n.body}</span>
                        <span className="mt-1 block text-[10px] uppercase tracking-wider text-mute/60">{timeAgo(n.created_at)}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>
        <main className="relative mx-auto max-w-[1400px] px-4 py-8 sm:px-8 fade-up" key={path}>{children}</main>
      </div>
    </div>
  );
}

export default function AdminShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <Shell>{children}</Shell>
    </ToastProvider>
  );
}
