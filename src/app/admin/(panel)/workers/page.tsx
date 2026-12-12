"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, UserCog, Phone, KeyRound, ListTodo, Send, ExternalLink, CheckCircle2 } from "lucide-react";
import { Badge, Button, Empty, Field, Input, Modal, PageHeader, Select, Skeleton, Textarea, Toggle, cx, useToast } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import { fmtDate } from "@/lib/format";
import type { Order, Task, Worker } from "@/lib/types";

const ROLES = ["Usta-yig'uvchi", "Dizayner-o'lchovchi", "O'rnatuvchi", "Kesuvchi (raskroy)", "Bo'yoqchi", "Haydovchi", "Menejer"];
const COLORS = ["#c58b5c", "#7b6a8c", "#4f6a8a", "#6f8a73", "#b0634a", "#d29a5a", "#5f8f99"];
type W = Omit<Worker, "password_hash"> & { password?: string };

export default function WorkersPage() {
  const toast = useToast();
  const [rows, setRows] = useState<W[] | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [edit, setEdit] = useState<Partial<W> | null>(null);
  const [taskFor, setTaskFor] = useState<W | null>(null);
  const [newTask, setNewTask] = useState({ title: "", due: "", order_id: "", note: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [w, t, o] = await Promise.all([api<W[]>("/api/admin/crud/workers"), api<Task[]>("/api/admin/crud/tasks"), api<Order[]>("/api/admin/orders")]);
    setRows(w);
    setTasks(t);
    setOrders(o);
  }, []);
  useEffect(() => { load().catch((e) => toast(e.message, "err")); }, [load, toast]);

  const save = async () => {
    if (!edit) return;
    setSaving(true);
    try {
      if (edit.id) await api(`/api/admin/crud/workers/${edit.id}`, { method: "PATCH", body: edit });
      else await api("/api/admin/crud/workers", { body: edit });
      setEdit(null);
      await load();
      toast("Ishchi profili saqlandi");
    } catch (e) { toast((e as Error).message, "err"); } finally { setSaving(false); }
  };

  const addTask = async () => {
    if (!taskFor || !newTask.title) return;
    setSaving(true);
    try {
      await api("/api/admin/crud/tasks", { body: { ...newTask, worker_id: taskFor.id, status: "todo" } });
      setNewTask({ title: "", due: "", order_id: "", note: "" });
      await load();
      toast("Vazifa qo'shildi");
    } catch (e) { toast((e as Error).message, "err"); } finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader title="Ishchilar" sub="Har bir ishchi uchun alohida kabinet (login va parol bilan). Ishchilar o'zlariga biriktirilgan buyurtmalar va vazifalarni ko'radi, bosqichlarni yangilaydi."
        actions={<>
          <a href="/worker/login" target="_blank" className="inline-flex h-10 items-center gap-2 rounded-xl border border-line px-4 text-sm font-semibold hover:bg-white/5"><ExternalLink className="h-4 w-4" /> Ishchi kabineti</a>
          <Button onClick={() => setEdit({ full_name: "", role: ROLES[0], color: COLORS[0], active: true, login: "", password: "" })}><Plus className="h-4 w-4" /> Ishchi qo&apos;shish</Button>
        </>} />
      {!rows ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-64" />)}</div> : rows.length === 0 ? (
        <Empty icon={<UserCog className="h-6 w-6" />} title="Ishchilar yo'q" text="Ishchi qo'shing — unga alohida kabinet ochiladi." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((w) => {
            const my = tasks.filter((t) => t.worker_id === w.id);
            const done = my.filter((t) => t.status === "done").length;
            const active = orders.filter((o) => o.worker_ids?.includes(w.id) && !["delivered", "cancelled", "rejected"].includes(o.status)).length;
            return (
              <div key={w.id} className={cx("relative overflow-hidden rounded-3xl border border-line bg-ink-2/80", !w.active && "opacity-60")}>
                <div className="h-20" style={{ background: `linear-gradient(120deg, ${w.color}55, transparent)` }} />
                <div className="-mt-10 px-5 pb-5">
                  <div className="flex items-end justify-between">
                    <span className="grid h-20 w-20 place-items-center rounded-3xl border-4 border-ink-2 font-display text-3xl text-ink shadow-xl" style={{ background: w.color }}>{w.full_name[0]}</span>
                    <Badge color={w.active ? "#2bb673" : "#8a8a8a"}>{w.active ? "Faol" : "Nofaol"}</Badge>
                  </div>
                  <h3 className="mt-3 font-display text-xl">{w.full_name}</h3>
                  <p className="text-sm text-brass">{w.role}</p>
                  {w.bio && <p className="mt-2 line-clamp-2 text-xs text-mute">{w.bio}</p>}
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-white/[.04] py-2.5"><p className="font-display text-lg">{active}</p><p className="text-[10px] uppercase tracking-wider text-mute">Faol ish</p></div>
                    <div className="rounded-xl bg-white/[.04] py-2.5"><p className="font-display text-lg">{my.length - done}</p><p className="text-[10px] uppercase tracking-wider text-mute">Vazifa</p></div>
                    <div className="rounded-xl bg-white/[.04] py-2.5"><p className="font-display text-lg">{done}</p><p className="text-[10px] uppercase tracking-wider text-mute">Bajarildi</p></div>
                  </div>
                  <div className="mt-4 space-y-1.5 text-xs text-mute">
                    <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" /> {w.phone || "—"}</p>
                    <p className="flex items-center gap-2"><KeyRound className="h-3.5 w-3.5" /> Login: <span className="font-mono text-cream">{w.login}</span></p>
                    <p className="flex items-center gap-2"><Send className="h-3.5 w-3.5" /> Telegram: {w.tg_chat_id ? <span className="text-[#2bb673]">ulangan</span> : "ulanmagan"}</p>
                  </div>
                  <div className="mt-5 flex gap-1.5">
                    <Button size="sm" variant="soft" className="flex-1" onClick={() => setTaskFor(w)}><ListTodo className="h-3.5 w-3.5" /> Vazifalar</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEdit({ ...w, password: "" })}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" onClick={async () => { if (confirm(`${w.full_name} o'chirilsinmi?`)) { await api(`/api/admin/crud/workers/${w.id}`, { method: "DELETE" }); load(); } }}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Ishchi profilini tahrirlash" : "Yangi ishchi"}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Bekor qilish</Button><Button loading={saving} onClick={save}>Saqlash</Button></>}>
        {edit && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="To'liq ismi" className="sm:col-span-2"><Input value={edit.full_name || ""} onChange={(e) => setEdit({ ...edit, full_name: e.target.value })} /></Field>
            <Field label="Lavozimi">
              <Select value={ROLES.includes(edit.role || "") ? edit.role : "__"} onChange={(e) => setEdit({ ...edit, role: e.target.value === "__" ? "" : e.target.value })}>
                {ROLES.map((r) => <option key={r}>{r}</option>)}
                <option value="__">Boshqa...</option>
              </Select>
            </Field>
            <Field label="Telefon"><Input value={edit.phone || ""} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} placeholder="+998" /></Field>
            {!ROLES.includes(edit.role || "") && <Field label="Lavozim nomi" className="sm:col-span-2"><Input value={edit.role || ""} onChange={(e) => setEdit({ ...edit, role: e.target.value })} /></Field>}
            <Field label="Login (kabinetga kirish)"><Input value={edit.login || ""} onChange={(e) => setEdit({ ...edit, login: e.target.value })} /></Field>
            <Field label={edit.id ? "Yangi parol (ixtiyoriy)" : "Parol"} hint="Kamida 6 belgi"><Input value={edit.password || ""} onChange={(e) => setEdit({ ...edit, password: e.target.value })} /></Field>
            <Field label="Profil rangi" className="sm:col-span-2">
              <div className="flex gap-2">{COLORS.map((c) => <button key={c} onClick={() => setEdit({ ...edit, color: c })} className={cx("h-8 w-8 rounded-full border-2", edit.color === c ? "border-white" : "border-transparent")} style={{ background: c }} />)}</div>
            </Field>
            <Field label="Bio / tajriba" className="sm:col-span-2"><Textarea value={edit.bio || ""} onChange={(e) => setEdit({ ...edit, bio: e.target.value })} className="min-h-[60px]" /></Field>
            <Field label="Ish haqi bo'yicha izoh (faqat admin)" className="sm:col-span-2"><Input value={edit.salary_note || ""} onChange={(e) => setEdit({ ...edit, salary_note: e.target.value })} placeholder="Masalan: har bir buyurtmadan 10%" /></Field>
            <Toggle checked={edit.active !== false} onChange={(v) => setEdit({ ...edit, active: v })} label="Faol (kabinetga kira oladi)" />
          </div>
        )}
      </Modal>

      <Modal open={!!taskFor} onClose={() => setTaskFor(null)} wide title={`${taskFor?.full_name} — vazifalar`}>
        {taskFor && (
          <div className="space-y-6">
            <div className="grid gap-3 rounded-2xl border border-line bg-white/[.02] p-4 sm:grid-cols-2">
              <Field label="Yangi vazifa" className="sm:col-span-2"><Input value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} placeholder="Masalan: Chilonzordagi oshxonani o'lchash" /></Field>
              <Field label="Muddat"><Input type="date" value={newTask.due} onChange={(e) => setNewTask({ ...newTask, due: e.target.value })} /></Field>
              <Field label="Buyurtma (ixtiyoriy)">
                <Select value={newTask.order_id} onChange={(e) => setNewTask({ ...newTask, order_id: e.target.value })}>
                  <option value="">—</option>
                  {orders.filter((o) => !["delivered", "cancelled", "rejected"].includes(o.status)).map((o) => <option key={o.id} value={o.id}>#{o.number} {o.title}</option>)}
                </Select>
              </Field>
              <div className="sm:col-span-2 flex justify-end"><Button loading={saving} onClick={addTask} disabled={!newTask.title}><Plus className="h-4 w-4" /> Vazifa berish</Button></div>
            </div>
            <div className="space-y-2">
              {tasks.filter((t) => t.worker_id === taskFor.id).map((t) => (
                <div key={t.id} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3">
                  <CheckCircle2 className={cx("h-5 w-5", t.status === "done" ? "text-[#2bb673]" : t.status === "doing" ? "text-[#9b6bff]" : "text-mute/40")} />
                  <div className="min-w-0 flex-1">
                    <p className={cx("text-sm font-medium", t.status === "done" && "text-mute line-through")}>{t.title}</p>
                    <p className="text-xs text-mute">{t.due ? `Muddat: ${fmtDate(t.due)}` : "Muddatsiz"}{t.note ? ` · ${t.note}` : ""}</p>
                  </div>
                  <Badge color={t.status === "done" ? "#2bb673" : t.status === "doing" ? "#9b6bff" : "#a1978b"}>{t.status === "done" ? "Bajarildi" : t.status === "doing" ? "Jarayonda" : "Kutilmoqda"}</Badge>
                  <button onClick={async () => { await api(`/api/admin/crud/tasks/${t.id}`, { method: "DELETE" }); load(); }} className="text-mute hover:text-cream"><Trash2 className="h-4 w-4" /></button>
                </div>
              ))}
              {tasks.filter((t) => t.worker_id === taskFor.id).length === 0 && <p className="py-6 text-center text-sm text-mute">Vazifalar yo&apos;q</p>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
