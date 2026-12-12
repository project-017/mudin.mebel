"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { LogOut, ListTodo, Package, UserRound, Phone, MapPin, Clock, Send, Box, CheckCircle2, PlayCircle, Circle, KeyRound, Hammer, CalendarDays, MessageSquarePlus } from "lucide-react";
import { Badge, Button, Card, Field, Input, Modal, Skeleton, StatusBadge, Textarea, ToastProvider, cx, useToast } from "@/components/admin/ui";
import { Logo } from "@/components/icons";
import { api } from "@/lib/client-api";
import { fmtDate, money } from "@/lib/format";
import { UNIT_LABELS, type Order, type PublicProduct, type Task, type Template, type Worker } from "@/lib/types";

const Scene = dynamic(() => import("@/components/three/Scene"), { ssr: false, loading: () => <div className="skeleton-dark h-full w-full" /> });
const STAGES = ["O'lchov", "Dizayn", "Material xaridi", "Kesish", "Kromka", "Yig'ish", "Bo'yash", "Yetkazish", "O'rnatish"];

type WOrder = Order & { client: { first_name: string; phone?: string | null } | null };
interface Data { me: Omit<Worker, "password_hash">; tasks: Task[]; orders: WOrder[]; tg_link: string; templates: Template[]; products: PublicProduct[] }

function WorkerApp() {
  const router = useRouter();
  const toast = useToast();
  const [d, setD] = useState<Data | null>(null);
  const [tab, setTab] = useState<"tasks" | "orders" | "profile">("tasks");
  const [view3d, setView3d] = useState<WOrder | null>(null);
  const [note, setNote] = useState<{ id: string; text: string } | null>(null);
  const [prof, setProf] = useState({ phone: "", bio: "", current: "", password: "" });

  const load = useCallback(async () => {
    try {
      const r = await api<Data>("/api/worker");
      setD(r);
      setProf((p) => ({ ...p, phone: r.me.phone || "", bio: r.me.bio || "" }));
    } catch {
      router.replace("/worker/login");
    }
  }, [router]);
  useEffect(() => {
    load();
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);

  const open3d = (o: WOrder) => setView3d(o);

  const setTask = async (t: Task, status: Task["status"]) => {
    await api(`/api/worker/tasks/${t.id}`, { method: "PATCH", body: { status } });
    toast(status === "done" ? "Bajarildi ✓ — adminga xabar yuborildi" : "Yangilandi");
    load();
  };
  const setStage = async (o: WOrder, stage: string) => {
    await api(`/api/worker/orders/${o.id}`, { method: "PATCH", body: { stage } });
    toast("Bosqich yangilandi");
    load();
  };

  if (!d) return <div className="grid min-h-screen place-items-center bg-ink"><div className="h-10 w-10 animate-spin rounded-full border-2 border-sage/20 border-t-sage" /></div>;
  const me = d.me;
  const todo = d.tasks.filter((t) => t.status !== "done");
  const active = d.orders.filter((o) => !["delivered", "cancelled", "rejected"].includes(o.status));

  return (
    <div className="min-h-screen bg-ink text-cream">
      <div className="pointer-events-none fixed inset-0" style={{ background: `radial-gradient(900px 500px at 85% -10%, ${me.color}22, transparent), radial-gradient(700px 400px at 0% 100%, rgba(143,179,154,.08), transparent)` }} />
      <header className="sticky top-0 z-20 border-b border-line bg-ink/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/worker" className="text-cream"><Logo /></Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-right sm:block"><span className="block text-sm font-semibold">{me.full_name}</span><span className="block text-[11px] text-mute">{me.role}</span></span>
            <span className="grid h-9 w-9 place-items-center rounded-full font-bold text-ink" style={{ background: me.color }}>{me.full_name[0]}</span>
            <button onClick={async () => { await api("/api/auth/logout", { body: { role: "worker" } }); router.replace("/worker/login"); }} className="grid h-9 w-9 place-items-center rounded-lg text-mute hover:bg-white/5 hover:text-cream"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <section className="fade-up relative overflow-hidden rounded-3xl border border-line bg-ink-2/80 p-6 sm:p-8">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full opacity-30 blur-3xl" style={{ background: me.color }} />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
            <span className="grid h-24 w-24 shrink-0 place-items-center rounded-[28px] font-display text-5xl text-ink shadow-2xl" style={{ background: me.color }}>{me.full_name[0]}</span>
            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-[.2em]" style={{ color: me.color }}>Ishchi kabineti</p>
              <h1 className="mt-1 font-display text-4xl tracking-tight">{me.full_name}</h1>
              <p className="mt-1 text-mute">{me.role}{me.bio ? ` · ${me.bio}` : ""}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[[todo.length, "Vazifa"], [active.length, "Faol ish"], [d.tasks.filter((t) => t.status === "done").length, "Bajarildi"]].map(([v, l]) => (
                <div key={l as string} className="rounded-2xl border border-line bg-white/[.03] px-4 py-3"><p className="font-display text-2xl">{v}</p><p className="text-[10px] uppercase tracking-wider text-mute">{l}</p></div>
              ))}
            </div>
          </div>
        </section>

        <div className="mt-6 flex gap-1.5 rounded-2xl border border-line bg-ink-2/70 p-1.5 sm:w-fit">
          {([["tasks", "Vazifalarim", ListTodo], ["orders", "Buyurtmalar", Package], ["profile", "Profil", UserRound]] as const).map(([k, l, I]) => (
            <button key={k} onClick={() => setTab(k)} className={cx("flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition sm:flex-none", tab === k ? "bg-white/10 text-cream" : "text-mute hover:text-cream")}><I className="h-4 w-4" /> {l}</button>
          ))}
        </div>

        {tab === "tasks" && (
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {([["todo", "Kutilmoqda", Circle, "#a1978b"], ["doing", "Jarayonda", PlayCircle, "#9b6bff"], ["done", "Bajarildi", CheckCircle2, "#2bb673"]] as const).map(([st, label, I, col]) => (
              <div key={st} className="rounded-3xl border border-line bg-ink-2/60 p-4">
                <p className="mb-4 flex items-center gap-2 px-1 text-sm font-semibold"><I className="h-4 w-4" style={{ color: col }} /> {label} <span className="ml-auto rounded-md bg-white/5 px-2 text-xs text-mute">{d.tasks.filter((t) => t.status === st).length}</span></p>
                <div className="space-y-3">
                  {d.tasks.filter((t) => t.status === st).map((t) => (
                    <div key={t.id} className="rounded-2xl border border-line bg-ink-3 p-4">
                      <p className={cx("font-semibold", st === "done" && "text-mute line-through")}>{t.title}</p>
                      {t.due && <p className="mt-1 flex items-center gap-1.5 text-xs text-mute"><CalendarDays className="h-3.5 w-3.5" /> {fmtDate(t.due)}</p>}
                      {t.note && <p className="mt-2 text-xs text-mute">{t.note}</p>}
                      <div className="mt-3 flex gap-1.5">
                        {st !== "doing" && st !== "done" && <Button size="sm" variant="soft" onClick={() => setTask(t, "doing")}><PlayCircle className="h-3.5 w-3.5" /> Boshlash</Button>}
                        {st !== "done" && <Button size="sm" onClick={() => setTask(t, "done")} className="!bg-sage !text-ink"><CheckCircle2 className="h-3.5 w-3.5" /> Bajarildi</Button>}
                        {st === "done" && <Button size="sm" variant="ghost" onClick={() => setTask(t, "todo")}>Qaytarish</Button>}
                      </div>
                    </div>
                  ))}
                  {d.tasks.filter((t) => t.status === st).length === 0 && <p className="py-8 text-center text-xs text-mute">Bo&apos;sh</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "orders" && (
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {d.orders.length === 0 && <p className="col-span-full rounded-3xl border border-dashed border-line py-16 text-center text-mute">Sizga hali buyurtma biriktirilmagan</p>}
            {d.orders.map((o) => (
              <Card key={o.id} className="overflow-hidden" pad={false}>
                <div className="flex items-start justify-between gap-3 border-b border-line p-5">
                  <div className="min-w-0">
                    <p className="font-display text-2xl" style={{ color: me.color }}>#{o.number}</p>
                    <p className="truncate font-semibold">{o.title}</p>
                    {o.deadline && <p className="mt-1 text-xs text-mute">Muddat: <b className="text-cream">{fmtDate(o.deadline)}</b></p>}
                  </div>
                  <StatusBadge status={o.status} />
                </div>
                <div className="space-y-2 p-5 text-sm">
                  <p className="flex items-center gap-2"><UserRound className="h-4 w-4 text-mute" /> {o.client?.first_name || "—"}</p>
                  <p className="flex items-center gap-2"><Phone className="h-4 w-4 text-mute" /> <a href={`tel:${o.phone}`} className="hover:underline">{o.phone || "—"}</a></p>
                  <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-mute" /> {o.address || "—"}</p>
                  {o.visit_time && <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-mute" /> {o.visit_time}</p>}
                  {o.note && <p className="rounded-xl bg-white/[.04] p-3 text-xs text-mute">&ldquo;{o.note}&rdquo;</p>}
                  <details className="rounded-xl border border-line px-3 py-2">
                    <summary className="cursor-pointer text-xs font-semibold text-mute">Materiallar ro&apos;yxati ({o.items.length})</summary>
                    <div className="mt-2 space-y-1.5">
                      {o.items.map((l, i) => <div key={i} className="flex justify-between text-xs"><span>{l.name}</span><span className="text-mute">{l.qty} {UNIT_LABELS[l.unit]}</span></div>)}
                    </div>
                  </details>
                </div>
                <div className="border-t border-line p-5">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-mute"><Hammer className="h-3.5 w-3.5" /> Bosqich</p>
                  <div className="flex flex-wrap gap-1.5">
                    {STAGES.map((s) => <button key={s} onClick={() => setStage(o, s)} className={cx("rounded-lg px-2.5 py-1.5 text-xs font-medium", o.stage === s ? "text-ink" : "bg-white/5 text-mute hover:text-cream")} style={o.stage === s ? { background: me.color } : undefined}>{s}</button>)}
                  </div>
                  <div className="mt-4 flex gap-2">
                    {o.config && o.template_id && <Button size="sm" variant="soft" onClick={() => open3d(o)}><Box className="h-3.5 w-3.5" /> 3D ko&apos;rish</Button>}
                    <Button size="sm" variant="ghost" onClick={() => setNote({ id: o.id, text: "" })}><MessageSquarePlus className="h-3.5 w-3.5" /> Izoh</Button>
                    <span className="ml-auto self-center text-xs text-mute">{money(o.final_price ?? o.estimated_total)}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {tab === "profile" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <Card title="Ma'lumotlarim">
              <div className="space-y-4">
                <Field label="Telefon"><Input value={prof.phone} onChange={(e) => setProf({ ...prof, phone: e.target.value })} /></Field>
                <Field label="O'zim haqimda"><Textarea value={prof.bio} onChange={(e) => setProf({ ...prof, bio: e.target.value })} /></Field>
                <Button onClick={async () => { await api("/api/worker/account", { method: "PATCH", body: { phone: prof.phone, bio: prof.bio } }); toast("Saqlandi"); load(); }}>Saqlash</Button>
              </div>
            </Card>
            <div className="space-y-6">
              <Card title={<span className="flex items-center gap-2"><Send className="h-4 w-4 text-sage" /> Telegram bildirishnomalari</span>}>
                {me.tg_chat_id ? <Badge color="#2bb673">Telegram ulangan</Badge> : d.tg_link ? (
                  <div>
                    <p className="mb-4 text-sm text-mute">Yangi ish biriktirilganda Telegramga xabar olish uchun havolani oching va Start bosing.</p>
                    <a href={d.tg_link} target="_blank"><Button className="!bg-sage !text-ink"><Send className="h-4 w-4" /> Telegramni ulash</Button></a>
                  </div>
                ) : <p className="text-sm text-mute">Admin hali botni ulamagan.</p>}
              </Card>
              <Card title={<span className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-sage" /> Parolni o&apos;zgartirish</span>}>
                <div className="space-y-4">
                  <Field label="Joriy parol"><Input type="password" value={prof.current} onChange={(e) => setProf({ ...prof, current: e.target.value })} /></Field>
                  <Field label="Yangi parol"><Input type="password" value={prof.password} onChange={(e) => setProf({ ...prof, password: e.target.value })} /></Field>
                  <Button onClick={async () => { try { await api("/api/worker/account", { method: "PATCH", body: { current: prof.current, password: prof.password } }); toast("Parol yangilandi"); setProf({ ...prof, current: "", password: "" }); } catch (e) { toast((e as Error).message, "err"); } }} disabled={!prof.current || !prof.password}>Yangilash</Button>
                </div>
              </Card>
            </div>
          </div>
        )}
      </main>

      <Modal open={!!view3d} onClose={() => setView3d(null)} wide title={view3d ? `#${view3d.number} — 3D` : ""}>
        {view3d && (() => {
          const t = d.templates.find((x) => x.id === view3d.template_id);
          return t && view3d.config ? (
            <div className="h-[60vh] overflow-hidden rounded-2xl"><Scene kind={t.kind} selection={view3d.config} config={t.config} products={d.products} showDims className="h-full w-full" /></div>
          ) : <Skeleton className="h-[60vh]" />;
        })()}
      </Modal>

      <Modal open={!!note} onClose={() => setNote(null)} title="Buyurtmaga izoh"
        footer={<Button onClick={async () => { await api(`/api/worker/orders/${note!.id}`, { method: "PATCH", body: { note: note!.text } }); toast("Izoh yuborildi"); setNote(null); load(); }} disabled={!note?.text}>Yuborish</Button>}>
        <Textarea value={note?.text || ""} onChange={(e) => setNote((n) => n && { ...n, text: e.target.value })} placeholder="Masalan: Mijoz fasad rangini o'zgartirmoqchi..." />
      </Modal>
    </div>
  );
}

export default function Page() {
  return <ToastProvider><WorkerApp /></ToastProvider>;
}
