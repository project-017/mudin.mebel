import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

/**
 * Ma'lumotlar qatlami.
 * SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY berilsa — Supabase (Postgres).
 * Aks holda — lokal JSON fayl (demo / test rejimi).
 */

export type Table =
  | "categories"
  | "products"
  | "templates"
  | "services"
  | "clients"
  | "orders"
  | "workers"
  | "tasks"
  | "broadcasts"
  | "support_messages"
  | "notifications";

export const TABLES: Table[] = [
  "categories", "products", "templates", "services", "clients", "orders",
  "workers", "tasks", "broadcasts", "support_messages", "notifications",
];

type Row = Record<string, unknown> & { id: string };
interface ListOpts {
  eq?: Record<string, unknown>;
  order?: [string, "asc" | "desc"];
  limit?: number;
  /** Supabase select ustunlari (masalan og'ir maydonlarni chiqarib tashlash uchun) */
  columns?: string;
}

/** Ro'yxatlar uchun buyurtma ustunlari — og'ir `preview` rasmisiz */
export const ORDER_LIST_COLUMNS =
  "id,number,client_id,type,template_id,service_id,title,config,items,estimated_total,cost_total,final_price,deadline,status,payment_method,payment_status,paid_amount,phone,address,note,visit_time,admin_note,worker_ids,stage,history,created_at,updated_at";

const SB_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const usingSupabase = !!(SB_URL && SB_KEY);

let sb: SupabaseClient | null = null;
function supa() {
  if (!sb) sb = createClient(SB_URL!, SB_KEY!, { auth: { persistSession: false } });
  return sb;
}

// ---------- JSON zaxira ----------
interface JsonDB {
  tables: Record<string, Row[]>;
  settings: Record<string, unknown>;
}
const g = globalThis as unknown as { __mmdb?: JsonDB };
const FILE = process.env.VERCEL
  ? "/tmp/mebel-mudin-db.json"
  : path.join(process.cwd(), ".data", "db.json");

function load(): JsonDB {
  if (g.__mmdb) return g.__mmdb;
  try {
    g.__mmdb = JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    g.__mmdb = { tables: {}, settings: {} };
  }
  for (const t of TABLES) g.__mmdb!.tables[t] ||= [];
  return g.__mmdb!;
}
let saveTimer: NodeJS.Timeout | null = null;
function save() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(path.dirname(FILE), { recursive: true });
      fs.writeFileSync(FILE, JSON.stringify(g.__mmdb));
    } catch (e) {
      console.error("DB save error", e);
    }
  }, 50);
}

function now() {
  return new Date().toISOString();
}
export function uid() {
  return crypto.randomUUID();
}

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export const db = {
  async list<T = Row>(table: Table, opts: ListOpts = {}): Promise<T[]> {
    if (usingSupabase) {
      let q = supa().from(table).select(opts.columns || "*");
      for (const [k, v] of Object.entries(opts.eq || {})) q = q.eq(k, v as never);
      if (opts.order) q = q.order(opts.order[0], { ascending: opts.order[1] === "asc" });
      if (opts.limit) q = q.limit(opts.limit);
      return check(await q) as T[];
    }
    let rows = [...load().tables[table]];
    for (const [k, v] of Object.entries(opts.eq || {})) rows = rows.filter((r) => r[k] === v);
    if (opts.order) {
      const [k, dir] = opts.order;
      rows.sort((a, b) => {
        const x = a[k] as never, y = b[k] as never;
        return (x < y ? -1 : x > y ? 1 : 0) * (dir === "asc" ? 1 : -1);
      });
    }
    if (opts.limit) rows = rows.slice(0, opts.limit);
    if (opts.columns) {
      const cols = opts.columns.split(",");
      rows = rows.map((r) => Object.fromEntries(cols.filter((c) => c in r).map((c) => [c, r[c]])) as Row);
    }
    return structuredClone(rows) as T[];
  },

  async get<T = Row>(table: Table, id: string): Promise<T | null> {
    if (usingSupabase) {
      const r = await supa().from(table).select("*").eq("id", id).maybeSingle();
      return check(r) as T | null;
    }
    const row = load().tables[table].find((r) => r.id === id);
    return row ? (structuredClone(row) as T) : null;
  },

  async findOne<T = Row>(table: Table, eq: Record<string, unknown>): Promise<T | null> {
    const rows = await db.list<T>(table, { eq, limit: 1 });
    return rows[0] || null;
  },

  async insert<T = Row>(table: Table, row: Record<string, unknown>): Promise<T> {
    const full = { id: uid(), created_at: now(), ...row };
    if (usingSupabase) {
      return check(await supa().from(table).insert(full).select("*").single()) as T;
    }
    load().tables[table].push(full as Row);
    save();
    return structuredClone(full) as T;
  },

  async insertMany(table: Table, rows: Record<string, unknown>[]) {
    if (!rows.length) return;
    const full = rows.map((r) => ({ id: uid(), created_at: now(), ...r }));
    if (usingSupabase) {
      check(await supa().from(table).insert(full));
      return;
    }
    load().tables[table].push(...(full as Row[]));
    save();
  },

  async update<T = Row>(table: Table, id: string, patch: Record<string, unknown>): Promise<T | null> {
    const { id: _ignore, ...rest } = patch;
    if (usingSupabase) {
      return check(await supa().from(table).update(rest).eq("id", id).select("*").maybeSingle()) as T | null;
    }
    const rows = load().tables[table];
    const i = rows.findIndex((r) => r.id === id);
    if (i < 0) return null;
    rows[i] = { ...rows[i], ...rest };
    save();
    return structuredClone(rows[i]) as T;
  },

  async updateWhere(table: Table, eq: Record<string, unknown>, patch: Record<string, unknown>) {
    if (usingSupabase) {
      let q = supa().from(table).update(patch);
      for (const [k, v] of Object.entries(eq)) q = q.eq(k, v as never);
      check(await q);
      return;
    }
    for (const r of load().tables[table]) {
      if (Object.entries(eq).every(([k, v]) => r[k] === v)) Object.assign(r, patch);
    }
    save();
  },

  async remove(table: Table, id: string) {
    if (usingSupabase) {
      check(await supa().from(table).delete().eq("id", id));
      return;
    }
    const d = load();
    d.tables[table] = d.tables[table].filter((r) => r.id !== id);
    save();
  },

  async clear(table: Table) {
    if (usingSupabase) {
      check(await supa().from(table).delete().neq("id", "00000000-0000-0000-0000-000000000000"));
      return;
    }
    load().tables[table] = [];
    save();
  },

  async count(table: Table, eq?: Record<string, unknown>) {
    if (usingSupabase) {
      let q = supa().from(table).select("id", { count: "exact", head: true });
      for (const [k, v] of Object.entries(eq || {})) q = q.eq(k, v as never);
      const r = await q;
      if (r.error) throw new Error(r.error.message);
      return r.count || 0;
    }
    return (await db.list(table, { eq })).length;
  },

  async getSetting<T>(key: string, def: T): Promise<T> {
    if (usingSupabase) {
      const r = await supa().from("settings").select("value").eq("key", key).maybeSingle();
      if (r.error) throw new Error(r.error.message);
      return (r.data?.value as T) ?? def;
    }
    const v = load().settings[key];
    return v === undefined ? def : (structuredClone(v) as T);
  },

  async setSetting(key: string, value: unknown) {
    if (usingSupabase) {
      check(await supa().from("settings").upsert({ key, value }));
      return;
    }
    load().settings[key] = value;
    save();
  },

  async nextSeq(name: string, start = 1000) {
    const cur = await db.getSetting<number>(`seq_${name}`, start);
    await db.setSetting(`seq_${name}`, cur + 1);
    return cur + 1;
  },
};
