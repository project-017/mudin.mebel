import { db } from "@/lib/db";
import { getBot } from "@/lib/settings";
import { tg } from "@/lib/telegram";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const found = await db.findOne("broadcasts", { image_file_id: id });
  if (!found) return new Response("Not found", { status: 404 });
  const bot = await getBot();
  if (!bot.token) return new Response("No bot", { status: 404 });
  try {
    const f = await tg<{ file_path: string }>(bot.token, "getFile", { file_id: id });
    const r = await fetch(`https://api.telegram.org/file/bot${bot.token}/${f.file_path}`);
    return new Response(r.body, { headers: { "content-type": r.headers.get("content-type") || "image/jpeg", "cache-control": "public, max-age=86400" } });
  } catch {
    return new Response("Error", { status: 502 });
  }
}
