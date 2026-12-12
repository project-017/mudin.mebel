import { handle, ok, body } from "@/lib/api";
import { requireAdmin, HttpError } from "@/lib/auth";
import { db } from "@/lib/db";
import { getBot, saveBot } from "@/lib/settings";
import { siteUrl, tg, webhookSecret } from "@/lib/telegram";

export const GET = handle(async () => {
  await requireAdmin();
  const b = await getBot();
  let info: Record<string, unknown> | null = null;
  if (b.token) {
    try { info = await tg(b.token, "getWebhookInfo"); } catch (e) { info = { error: (e as Error).message }; }
  }
  return ok({
    connected: !!b.token, username: b.username, name: b.name, webhook_ok: b.webhook_ok,
    token_hint: b.token ? b.token.slice(0, 6) + "…" + b.token.slice(-4) : "", admins: b.admin_chat_ids.length,
    admin_link: b.username ? `https://t.me/${b.username}?start=admin_${b.link_code}` : "", info, site: await siteUrl(),
  });
});

export const POST = handle(async (req) => {
  await requireAdmin();
  const b = await body<{ token: string; site?: string }>(req);
  const token = String(b.token || "").trim();
  if (!/^\d+:[\w-]{30,}$/.test(token)) throw new HttpError(400, "Token formati noto'g'ri (BotFather bergan tokenni kiriting)");
  let me: { username: string; first_name: string };
  try { me = await tg(token, "getMe"); } catch { throw new HttpError(400, "Token yaroqsiz — BotFather'dan qayta tekshiring"); }
  const origin = (b.site || new URL(req.url).origin).replace(/\/$/, "");
  if (!process.env.NEXT_PUBLIC_SITE_URL) await db.setSetting("site_url", origin);
  const site = await siteUrl();
  let webhook_ok = false;
  let warning = "";
  if (site.startsWith("https://")) {
    await tg(token, "setWebhook", {
      url: `${site}/api/telegram/webhook`, secret_token: webhookSecret(token),
      allowed_updates: ["message", "callback_query"], drop_pending_updates: true,
    });
    await tg(token, "setChatMenuButton", { menu_button: { type: "web_app", text: "🛋 Mebel", web_app: { url: `${site}/app` } } });
    await tg(token, "setMyCommands", { commands: [
      { command: "start", description: "Bosh menyu" },
      { command: "orders", description: "Buyurtmalarim" },
      { command: "help", description: "Yordam" },
    ] });
    webhook_ok = true;
  } else {
    warning = "Sayt HTTPS emas — webhook va mini app faqat Vercel'dagi HTTPS manzilda ishlaydi. Token saqlandi.";
  }
  const saved = await saveBot({ token, username: me.username, name: me.first_name, webhook_ok });
  return ok({ ok: true, username: saved.username, webhook_ok, warning });
});

export const DELETE = handle(async () => {
  await requireAdmin();
  const b = await getBot();
  if (b.token) { try { await tg(b.token, "deleteWebhook"); } catch {} }
  await saveBot({ token: "", username: "", name: "", webhook_ok: false });
  return ok();
});
