import "server-only";
import { HttpError } from "./auth";
import { db } from "./db";
import { ensureSeeded } from "./seed";
import { getBot, getMiniApp } from "./settings";
import { verifyInitData } from "./telegram";
import type { Client } from "./types";

type Ctx = { params: Promise<Record<string, string>> };

export function handle(fn: (req: Request, ctx: Ctx) => Promise<Response>) {
  return async (req: Request, ctx: Ctx) => {
    try {
      await ensureSeeded();
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      console.error(e);
      return Response.json({ error: (e as Error).message || "Server xatosi" }, { status: 500 });
    }
  };
}

export const ok = (data: unknown = { ok: true }, status = 200) => Response.json(data, { status });

export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "Noto'g'ri so'rov");
  }
}

/** Mini app mijozini aniqlash: Telegram initData yoki brauzer demo rejimi */
export async function requireClient(req: Request): Promise<Client> {
  const initData = req.headers.get("x-tg-init-data") || "";
  const bot = await getBot();
  if (initData && bot.token) {
    const u = verifyInitData(initData, bot.token);
    if (!u) throw new HttpError(401, "Telegram ma'lumotlari tasdiqlanmadi");
    let c = await db.findOne<Client>("clients", { tg_id: u.id });
    if (!c) {
      c = await db.insert<Client>("clients", {
        tg_id: u.id, first_name: u.first_name, last_name: u.last_name || null, username: u.username || null,
      });
    } else if (c.first_name !== u.first_name || c.username !== (u.username || null)) {
      c = (await db.update<Client>("clients", c.id, { first_name: u.first_name, last_name: u.last_name || null, username: u.username || null }))!;
    }
    if (c.blocked) throw new HttpError(403, "Profil bloklangan");
    return c;
  }
  const s = await getMiniApp();
  if (!s.allow_browser_demo) throw new HttpError(401, "Ilovani Telegram orqali oching");
  const demoId = Number(req.headers.get("x-demo-id") || 0);
  if (!demoId || demoId > 0) throw new HttpError(401, "Demo identifikator yo'q");
  let c = await db.findOne<Client>("clients", { tg_id: demoId });
  if (!c) c = await db.insert<Client>("clients", { tg_id: demoId, first_name: "Mehmon", username: null });
  return c;
}
