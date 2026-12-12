"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Home, LayoutGrid, Wrench, Package, MessageCircle, X } from "lucide-react";
import type { PublicProduct, Selection, Template } from "@/lib/types";
import { renderThumb } from "@/components/three/thumbs";
import { haptic } from "./AppProvider";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Thumb({ tpl, products, sel, className }: { tpl: Pick<Template, "id" | "kind" | "config">; products: PublicProduct[]; sel?: Selection; className?: string }) {
  const [src, setSrc] = useState<string>("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => {
      if (e[0].isIntersecting) {
        io.disconnect();
        renderThumb(tpl, products, sel).then((u) => alive && setSrc(u));
      }
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => { alive = false; io.disconnect(); };
  }, [tpl, products, sel]);
  return (
    <div ref={ref} className={cx("relative overflow-hidden", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="fade-up h-full w-full object-contain" />
      ) : (
        <div className="skeleton absolute inset-4 rounded-2xl" />
      )}
    </div>
  );
}

export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 backdrop-blur-[2px]" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet-in flex max-h-[92vh] w-full max-w-xl flex-col rounded-t-[28px] bg-paper shadow-2xl">
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-black/10" />
        {title && (
          <div className="flex items-center justify-between px-5 pb-2 pt-3">
            <h3 className="font-display text-xl">{title}</h3>
            <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-black/5"><X className="h-4 w-4" /></button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-5 pb-4">{children}</div>
        {footer && <div className="border-t border-black/5 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
      </div>
    </div>
  );
}

const NAV = [
  { href: "/app", label: "Asosiy", icon: Home },
  { href: "/app/catalog", label: "Katalog", icon: LayoutGrid },
  { href: "/app/repair", label: "Usta", icon: Wrench },
  { href: "/app/orders", label: "Buyurtmalar", icon: Package },
  { href: "/app/support", label: "Yordam", icon: MessageCircle },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-paper/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-xl">
        {NAV.map((n) => {
          const active = n.href === "/app" ? path === "/app" : path.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} onClick={() => haptic("select")} className="relative flex flex-1 flex-col items-center gap-1 pb-2 pt-2.5 text-[10.5px] font-semibold">
              {active && <span className="absolute top-0 h-[3px] w-8 rounded-b-full bg-[var(--accent)]" />}
              <n.icon className={cx("h-[22px] w-[22px] transition", active ? "text-[var(--accent)]" : "text-stone/70")} strokeWidth={active ? 2.3 : 1.8} />
              <span className={active ? "text-coal" : "text-stone/80"}>{n.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function Page({ children, nav = true, className }: { children: ReactNode; nav?: boolean; className?: string }) {
  return (
    <div className={cx("mx-auto min-h-screen max-w-xl", nav && "pb-24", className)}>
      {children}
      {nav && <BottomNav />}
    </div>
  );
}

export function TopBar({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 px-5 pb-4 pt-6">
      <div>
        {sub && <p className="text-xs font-semibold uppercase tracking-[.14em] text-stone">{sub}</p>}
        <h1 className="font-display text-[1.9rem] leading-tight tracking-tight">{title}</h1>
      </div>
      {right}
    </div>
  );
}

export function swatchStyle(p: Pick<PublicProduct, "color" | "finish">): React.CSSProperties {
  const c = p.color;
  switch (p.finish) {
    case "wood":
      return { background: `repeating-linear-gradient(100deg, ${c} 0 5px, color-mix(in srgb, ${c} 82%, black) 6px 7px, ${c} 8px 13px)` };
    case "gloss":
      return { background: `linear-gradient(140deg, color-mix(in srgb, ${c} 70%, white) 0%, ${c} 45%, color-mix(in srgb, ${c} 88%, black) 100%)` };
    case "metal":
    case "mirror":
      return { background: `linear-gradient(135deg, ${c} 0%, color-mix(in srgb, ${c} 40%, white) 45%, ${c} 55%, color-mix(in srgb, ${c} 70%, black) 100%)` };
    case "marble":
      return { background: `linear-gradient(120deg, transparent 40%, rgba(90,90,95,.35) 42%, transparent 44%), linear-gradient(60deg, transparent 60%, rgba(90,90,95,.25) 61%, transparent 63%), ${c}` };
    case "fabric":
      return { background: `repeating-linear-gradient(45deg, ${c} 0 2px, color-mix(in srgb, ${c} 88%, black) 2px 3px), ${c}` };
    case "glass":
      return { background: `linear-gradient(135deg, color-mix(in srgb, ${c} 50%, white), ${c})`, opacity: 0.85 };
    default:
      return { background: c };
  }
}

export function Loading() {
  return (
    <div className="grid min-h-screen place-items-center bg-sand">
      <div className="text-center">
        <div className="relative mx-auto h-16 w-16">
          <div className="absolute inset-0 animate-ping rounded-2xl bg-[var(--accent,#b8865b)]/20" />
          <svg viewBox="0 0 64 64" className="relative h-16 w-16"><rect width="64" height="64" rx="18" fill="#1d1a17" /><path d="M14 44V24l9 10 9-10 9 10 9-10v20" fill="none" stroke="#c99a6b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
        <p className="mt-4 font-display text-lg">mebel.mudin</p>
        <p className="text-xs text-stone">yuklanmoqda...</p>
      </div>
    </div>
  );
}

export function Btn({ children, className, variant = "primary", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "dark" | "soft" | "outline" }) {
  const v = {
    primary: "bg-[var(--accent)] text-white shadow-[0_10px_24px_-10px_var(--accent)]",
    dark: "bg-coal text-white",
    soft: "bg-black/[.05] text-coal",
    outline: "border border-black/10 bg-white text-coal",
  }[variant];
  return (
    <button {...p} className={cx("flex h-[52px] items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-bold transition active:scale-[.98] disabled:opacity-50", v, className)}>
      {children}
    </button>
  );
}

export const fieldCls = "w-full rounded-2xl border border-black/[.07] bg-white px-4 h-[52px] text-[15px] outline-none transition focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10";
