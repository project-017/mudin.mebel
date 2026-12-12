import "server-only";
import { HttpError, hashPassword } from "./auth";
import { db, type Table } from "./db";
import type { Worker } from "./types";

export const TABLE_ORDER: Partial<Record<Table, [string, "asc" | "desc"]>> = {
  categories: ["sort", "asc"],
  products: ["created_at", "desc"],
  templates: ["sort", "asc"],
  services: ["sort", "asc"],
  workers: ["created_at", "asc"],
  clients: ["created_at", "desc"],
  tasks: ["created_at", "desc"],
};

const FIELDS: Partial<Record<Table, string[]>> = {
  categories: ["name", "slug", "icon", "color", "description", "sort", "visible"],
  products: ["name", "type", "unit", "cost_price", "sale_price", "color", "finish", "sku", "stock", "active"],
  templates: ["category_id", "name", "kind", "description", "base_price", "config", "popular", "visible", "sort"],
  services: ["name", "description", "price_from", "icon", "visible", "sort"],
  workers: ["full_name", "phone", "role", "login", "active", "color", "bio", "salary_note"],
  clients: ["blocked", "phone", "first_name"],
  tasks: ["order_id", "worker_id", "title", "status", "due", "note"],
};

const NUM = new Set(["sort", "cost_price", "sale_price", "stock", "base_price", "price_from"]);

export function sanitizeWorker(w: Worker) {
  const { password_hash: _p, ...rest } = w;
  return rest;
}

export async function cleanRow(t: Table, input: Record<string, unknown>, creating: boolean, id?: string) {
  const out: Record<string, unknown> = {};
  for (const f of FIELDS[t] || []) {
    if (!(f in input)) continue;
    let v = input[f];
    if (NUM.has(f)) v = v === "" || v == null ? null : Number(v);
    if (typeof v === "string") v = v.trim();
    if ((f === "due" || f === "order_id") && v === "") v = null;
    out[f] = v;
  }
  if (t === "workers") {
    if (out.login != null) {
      out.login = String(out.login).toLowerCase().replace(/[^a-z0-9_.-]/g, "");
      if (!out.login) throw new HttpError(400, "Login noto'g'ri");
      const ex = await db.findOne<Worker>("workers", { login: out.login });
      if (ex && ex.id !== id) throw new HttpError(400, "Bu login band");
    }
    const pw = String(input.password || "");
    if (pw) {
      if (pw.length < 6) throw new HttpError(400, "Parol kamida 6 belgi bo'lsin");
      out.password_hash = hashPassword(pw);
    } else if (creating) throw new HttpError(400, "Parolni kiriting");
    if (creating && !out.full_name) throw new HttpError(400, "Ism kiriting");
    if (creating && out.active == null) out.active = true;
  }
  if (creating && ["categories", "products", "templates", "services"].includes(t) && !out.name) throw new HttpError(400, "Nomini kiriting");
  return out;
}
