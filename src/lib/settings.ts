import "server-only";
import crypto from "node:crypto";
import { db } from "./db";
import type { BotSettings, MiniAppSettings, PaymentMethod } from "./types";

export const DEFAULT_MINIAPP: MiniAppSettings = {
  brand: "mebel.mudin",
  tagline: "Orzuingizdagi mebelni o'zingiz yig'ing",
  accent: "#b8865b",
  banner_title: "Mebelni 3D'da yig'ing",
  banner_text: "Rang, material va o'lchamlarni tanlang — narx darhol hisoblanadi. Kamera orqali uyingizda ko'ring!",
  banner_button: "Boshlash",
  welcome_text:
    "Assalomu alaykum, {name}! 👋\n\n<b>mebel.mudin</b> ga xush kelibsiz.\n\nBu yerda siz oshxona, yotoqxona, ofis va boshqa mebellarni 3D ko'rinishda o'zingiz yig'ib, kamera orqali uyingizda ko'rishingiz va buyurtma berishingiz mumkin. Mebel ta'mirlash uchun usta ham chaqirishingiz mumkin.\n\nPastdagi tugmani bosing 👇",
  confirm_text:
    "✅ <b>Buyurtmangiz #{number} tasdiqlandi!</b>\n\n🪑 {title}\n💰 Narxi: <b>{price}</b>\n📅 Tayyor bo'lish muddati: <b>{deadline}</b>\n\nTo'liq ma'lumotni ilovada ko'rishingiz mumkin.",
  repair_title: "Usta chaqirish",
  repair_text: "Mebel ta'mirlash, yig'ish yoki o'rnatish uchun tajribali usta uyingizga boradi.",
  support_text: "Savolingiz bormi? Bizga yozing — tez orada javob beramiz.",
  phone: "+998 90 000 00 00",
  address: "Toshkent sh.",
  working_hours: "Du–Sha, 9:00–19:00",
  allow_browser_demo: true,
};

export const DEFAULT_PAYMENTS: PaymentMethod[] = [
  { key: "cash", name: "Naqd pul", enabled: true, details: "Yetkazib berilganda to'lanadi" },
  { key: "card", name: "Karta orqali o'tkazma", enabled: true, details: "8600 0000 0000 0000 — Mebel Mudin" },
  { key: "click", name: "Click", enabled: true, details: "", merchant_id: "", service_id: "" },
  { key: "payme", name: "Payme", enabled: true, details: "", merchant_id: "" },
  { key: "uzum", name: "Uzum Bank", enabled: false, details: "" },
  { key: "installment", name: "Muddatli to'lov", enabled: true, details: "3, 6 yoki 12 oyga — menejer bog'lanadi" },
];

export async function getMiniApp(): Promise<MiniAppSettings> {
  return { ...DEFAULT_MINIAPP, ...(await db.getSetting<Partial<MiniAppSettings>>("miniapp", {})) };
}

export async function getPayments(): Promise<PaymentMethod[]> {
  const saved = await db.getSetting<PaymentMethod[] | null>("payments", null);
  return saved && saved.length ? saved : DEFAULT_PAYMENTS;
}

export async function getBot(): Promise<BotSettings> {
  const b = await db.getSetting<Partial<BotSettings>>("bot", {});
  const s: BotSettings = {
    token: process.env.TELEGRAM_BOT_TOKEN || "",
    username: "",
    name: "",
    webhook_ok: false,
    admin_chat_ids: [],
    link_code: "",
    ...b,
  };
  if (!s.token && process.env.TELEGRAM_BOT_TOKEN) s.token = process.env.TELEGRAM_BOT_TOKEN;
  if (!s.link_code) {
    s.link_code = crypto.randomBytes(6).toString("hex");
    await db.setSetting("bot", s);
  }
  return s;
}

export async function saveBot(patch: Partial<BotSettings>) {
  const cur = await getBot();
  const next = { ...cur, ...patch };
  await db.setSetting("bot", next);
  return next;
}
