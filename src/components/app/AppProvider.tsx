"use client";
import Script from "next/script";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api } from "@/lib/client-api";
import type { Category, Client, MiniAppSettings, PaymentMethod, PublicProduct, RepairService, Template } from "@/lib/types";

export interface NewsItem { id: string; kind: string; title: string; text: string; image: string | null; button_text?: string | null; button_url?: string | null; created_at: string }
export interface Boot {
  client: Client;
  settings: MiniAppSettings;
  payments: PaymentMethod[];
  categories: Category[];
  templates: Template[];
  products: PublicProduct[];
  services: RepairService[];
  news: NewsItem[];
  bot: { username: string };
}

interface TgWebApp {
  initData: string;
  initDataUnsafe?: { user?: { first_name: string } };
  ready: () => void;
  expand: () => void;
  setHeaderColor?: (c: string) => void;
  setBackgroundColor?: (c: string) => void;
  disableVerticalSwipes?: () => void;
  enableClosingConfirmation?: () => void;
  openLink?: (u: string) => void;
  openTelegramLink?: (u: string) => void;
  HapticFeedback?: { impactOccurred: (s: string) => void; notificationOccurred: (s: string) => void; selectionChanged: () => void };
  BackButton?: { show: () => void; hide: () => void; onClick: (f: () => void) => void; offClick: (f: () => void) => void };
  colorScheme?: string;
  platform?: string;
  version?: string;
  isVersionAtLeast?: (v: string) => boolean;
}

export function tgApp(): TgWebApp | undefined {
  if (typeof window === "undefined") return undefined;
  const w = (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp;
  return w && w.initData !== undefined ? w : undefined;
}

export function haptic(kind: "light" | "medium" | "success" | "error" | "select" = "light") {
  const h = tgApp()?.HapticFeedback;
  if (!h) return;
  try {
    if (kind === "success" || kind === "error") h.notificationOccurred(kind);
    else if (kind === "select") h.selectionChanged();
    else h.impactOccurred(kind);
  } catch {}
}

export function openLink(url: string) {
  const t = tgApp();
  if (t?.openLink && t.initData) t.openLink(url);
  else window.open(url, "_blank");
}

interface Ctx {
  boot: Boot | null;
  error: string;
  call: <T>(path: string, opts?: { method?: string; body?: unknown }) => Promise<T>;
  reload: () => Promise<void>;
}

const AppCtx = createContext<Ctx>(null as unknown as Ctx);
export const useApp = () => useContext(AppCtx);

function demoId() {
  let id = Number(localStorage.getItem("mm_demo_id") || 0);
  if (!id) {
    id = -Math.floor(1e9 + Math.random() * 8e9);
    localStorage.setItem("mm_demo_id", String(id));
  }
  return id;
}

export default function AppProvider({ children }: { children: ReactNode }) {
  const [sdk, setSdk] = useState(false);
  const [boot, setBoot] = useState<Boot | null>(null);
  const [error, setError] = useState("");
  const router = useRouter();
  const path = usePathname();
  const headers = useRef<Record<string, string>>({});

  const call = useCallback(<T,>(p: string, opts: { method?: string; body?: unknown } = {}) => api<T>(p, { ...opts, headers: headers.current }), []);

  const reload = useCallback(async () => {
    try {
      const b = await call<Boot>("/api/app/bootstrap");
      setBoot(b);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }, [call]);

  // SDK yuklanishini kutish (Telegramdan tashqarida ham ishlaydi)
  useEffect(() => {
    if (sdk) return;
    const t = setTimeout(() => setSdk(true), 1800);
    return () => clearTimeout(t);
  }, [sdk]);

  useEffect(() => {
    if (!sdk) return;
    const t = tgApp();
    if (t && t.initData) {
      headers.current = { "x-tg-init-data": t.initData };
      try {
        t.ready();
        t.expand();
        t.setHeaderColor?.("#f6f2ec");
        t.setBackgroundColor?.("#f6f2ec");
        t.disableVerticalSwipes?.();
      } catch {}
    } else {
      headers.current = { "x-demo-id": String(demoId()) };
    }
    reload();
  }, [sdk, reload]);

  // Telegram "orqaga" tugmasi
  useEffect(() => {
    const bb = tgApp()?.BackButton;
    if (!bb) return;
    const back = () => router.back();
    if (path !== "/app") {
      bb.show();
      bb.onClick(back);
    } else bb.hide();
    return () => bb.offClick(back);
  }, [path, router, boot]);

  const value = useMemo(() => ({ boot, error, call, reload }), [boot, error, call, reload]);
  const accent = boot?.settings.accent || "#b8865b";

  return (
    <AppCtx.Provider value={value}>
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" onLoad={() => setSdk(true)} onError={() => setSdk(true)} />
      <div style={{ ["--accent" as string]: accent, ["--thumb" as string]: accent }} className="min-h-screen bg-sand text-coal">
        {children}
      </div>
    </AppCtx.Provider>
  );
}
