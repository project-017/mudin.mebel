import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import { getBot } from "./settings";
import type { AdminNotification, Client, Worker } from "./types";

export interface TgUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
}

export async function tg<T = unknown>(token: string, method: string, body?: Record<string, unknown> | FormData): Promise<T> {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: isForm ? undefined : { "content-type": "application/json" },
    body: isForm ? (body as FormData) : JSON.stringify(body || {}),
  });
  const j = (await res.json()) as { ok: boolean; result: T; description?: string };
  if (!j.ok) throw new Error(j.description || `Telegram ${method} xatosi`);
  return j.result;
}

export function webhookSecret(token: string) {
  return crypto.createHash("sha256").update("mm-webhook:" + token).digest("hex").slice(0, 48);
}

/** Telegram Mini App initData imzosini tekshirish */
export function verifyInitData(initData: string, token: string): TgUser | null {
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get("hash");
    if (!hash) return null;
    params.delete("hash");
    const dataCheck = [...params.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join("\n");
    const secret = crypto.createHmac("sha256", "WebAppData").update(token).digest();
    const calc = crypto.createHmac("sha256", secret).update(dataCheck).digest("hex");
    if (calc.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(calc), Buffer.from(hash))) return null;
    const authDate = Number(params.get("auth_date") || 0);
    if (Date.now() / 1000 - authDate > 7 * 86400) return null;
    return JSON.parse(params.get("user") || "null");
  } catch {
    return null;
  }
}

export async function siteUrl() {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env) return env.replace(/\/$/, "");
  return (await db.getSetting<string>("site_url", "")).replace(/\/$/, "");
}

export function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function appButton(text: string, path: string) {
  const url = await siteUrl();
  if (!url || !url.startsWith("https://")) return undefined;
  return { inline_keyboard: [[{ text, web_app: { url: url + path } }]] };
}

/** Admin panelga bildirishnoma + adminning Telegramiga xabar */
export async function notifyAdmin(n: { kind: string; title: string; body: string; link?: string }) {
  await db.insert<AdminNotification>("notifications", { ...n, read: false });
  const bot = await getBot();
  if (!bot.token || !bot.admin_chat_ids.length) return;
  const url = await siteUrl();
  const markup = url && n.link ? { inline_keyboard: [[{ text: "Saytda ochish", url: url + n.link }]] } : undefined;
  for (const chat of bot.admin_chat_ids) {
    try {
      await tg(bot.token, "sendMessage", {
        chat_id: chat,
        text: `🔔 <b>${esc(n.title)}</b>\n\n${esc(n.body)}`,
        parse_mode: "HTML",
        reply_markup: markup,
      });
    } catch (e) {
      console.error("notifyAdmin", e);
    }
  }
}

export async function notifyClient(client: Client | null, html: string, button?: { text: string; path: string }) {
  if (!client?.tg_id || client.tg_id < 0) return false;
  const bot = await getBot();
  if (!bot.token) return false;
  try {
    await tg(bot.token, "sendMessage", {
      chat_id: client.tg_id,
      text: html,
      parse_mode: "HTML",
      reply_markup: button ? await appButton(button.text, button.path) : undefined,
    });
    return true;
  } catch (e) {
    console.error("notifyClient", e);
    return false;
  }
}

export async function notifyWorker(w: Worker | null, html: string) {
  if (!w?.tg_chat_id) return;
  const bot = await getBot();
  if (!bot.token) return;
  try {
    await tg(bot.token, "sendMessage", { chat_id: w.tg_chat_id, text: html, parse_mode: "HTML" });
  } catch (e) {
    console.error("notifyWorker", e);
  }
}

export async function openAppMarkup(text = "🛋 Ilovani ochish", path = "/app") {
  return appButton(text, path);
}

export function fillTemplate(t: string, vars: Record<string, string | number>) {
  return t.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : ""));
}

export function safeEq(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
