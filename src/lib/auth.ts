import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import type { AdminAccount, Worker } from "./types";

let SECRET = process.env.AUTH_SECRET || "";
/** AUTH_SECRET berilmasa — bazada bir martalik tasodifiy kalit yaratiladi */
async function ensureSecret() {
  if (SECRET) return SECRET;
  let s = await db.getSetting<string>("auth_secret", "");
  if (!s) {
    s = crypto.randomBytes(32).toString("hex");
    await db.setSetting("auth_secret", s);
  }
  SECRET = s;
  return SECRET;
}
const COOKIE = "mm_session";

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pw, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(pw: string, stored?: string | null) {
  if (!stored) return false;
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const h = crypto.scryptSync(pw, salt, 32);
  const b = Buffer.from(hash, "hex");
  return b.length === h.length && crypto.timingSafeEqual(h, b);
}

interface Session {
  role: "admin" | "worker";
  id: string;
  exp: number;
}

function sign(data: string) {
  if (!SECRET) throw new Error("secret not loaded");
  return crypto.createHmac("sha256", SECRET).update(data).digest("base64url");
}

export function makeToken(s: Omit<Session, "exp">, days = 30) {
  const payload = Buffer.from(JSON.stringify({ ...s, exp: Date.now() + days * 864e5 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readToken(tok?: string | null): Session | null {
  if (!tok) return null;
  const [payload, sig] = tok.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (expected.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    if (s.exp < Date.now()) return null;
    return s;
  } catch {
    return null;
  }
}

export async function setSession(s: Omit<Session, "exp">) {
  await ensureSecret();
  const c = await cookies();
  c.set(COOKIE + "_" + s.role, makeToken(s), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 86400,
  });
}

export async function clearSession(role: "admin" | "worker") {
  const c = await cookies();
  c.delete(COOKIE + "_" + role);
}

export async function getSession(role: "admin" | "worker") {
  await ensureSecret();
  const c = await cookies();
  const s = readToken(c.get(COOKIE + "_" + role)?.value);
  return s && s.role === role ? s : null;
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function requireAdmin() {
  const s = await getSession("admin");
  if (!s) throw new HttpError(401, "Avtorizatsiya talab qilinadi");
  return s;
}

export async function requireWorker(): Promise<Worker> {
  const s = await getSession("worker");
  if (!s) throw new HttpError(401, "Avtorizatsiya talab qilinadi");
  const w = await db.get<Worker>("workers", s.id);
  if (!w || !w.active) throw new HttpError(401, "Profil faol emas");
  return w;
}

export async function getAdminAccount(): Promise<AdminAccount> {
  return db.getSetting<AdminAccount>("admin_account", {
    login: "imradjabov",
    password_hash: hashPassword("zdrrgb12"),
  });
}
