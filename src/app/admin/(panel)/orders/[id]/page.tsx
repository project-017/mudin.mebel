"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, Phone, MapPin, Clock, Trash2, XCircle, Hammer, PackageCheck, Truck, DoorOpen, Ruler, MessageCircle, Send, CreditCard } from "lucide-react";
import { Badge, Button, Card, Field, Input, Select, Skeleton, StatusBadge, Textarea, cx, useToast, Modal } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import { fmtDate, money } from "@/lib/format";
import { SLOT_LABELS, UNIT_LABELS, STATUS_COLORS, type Client, type Order, type Product, type Task, type Template, type Worker, type OrderStatus } from "@/lib/types";
import { KINDS } from "@/lib/furniture/kinds";

const Scene = dynamic(() => import("@/components/three/Scene"), { ssr: false, loading: () => <div className="skeleton-dark h-full w-full" /> });

type Full = Order & { client: Client | null; tasks: Task[] };
const STAGES = ["O'lchov", "Dizayn", "Material xaridi", "Kesish", "Kromka", "Yig'ish", "Bo'yash", "Yetkazish", "O'rnatish"];
const PAY_NAMES: Record<string, string> = { cash: "Naqd pul", card: "Karta orqali", click: "Click", payme: "Payme", uzum: "Uzum Bank", installment: "Muddatli to'lov" };

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [o, setO] = useState<Full | null>(null);
  const [tpl, setTpl] = useState<Template | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [form, setForm] = useState({ final_price: "", deadline: "", admin_note: "", payment_status: "unpaid", paid_amount: "", stage: "", visit_time: "" });
  const [saving, setSaving] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [reject, setReject] = useState<{ status: OrderStatus; reason: string } | null>(null);

  const load = useCallback(async () => {
    const r = await api<Full>(`/api/admin/orders/${id}`);
    setO(r);
    setForm({
      final_price: String(r.final_price ?? Math.round((r.estimated_total || 0) / 10000) * 10000),
      deadline: r.deadline || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      admin_note: r.admin_note || "", payment_status: r.payment_status || "unpaid", paid_amount: String(r.paid_amount || ""),
      stage: r.stage || "", visit_time: r.visit_time || "",
    });
    return r;
  }, [id]);

  useEffect(() => {
    load().then(async (r) => {
      const [w, p] = await Promise.all([api<Worker[]>("/api/admin/crud/workers"), api<Product[]>("/api/admin/crud/products")]);
      setWorkers(w);
      setProducts(p);
      if (r.template_id) {
        const ts = await api<Template[]>("/api/admin/crud/templates");
        setTpl(ts.find((t) => t.id === r.template_id) || null);
      }
    }).catch((e) => toast(e.message, "err"));
  }, [load, toast]);

  const save = async (patch: Record<string, unknown>, label: string, msg = "Saqlandi") => {
    setSaving(label);
    try {
      await api(`/api/admin/orders/${id}`, { method: "PATCH", body: patch });
      await load();
      toast(msg);
    } catch (e) {
      toast((e as Error).message, "err");
    } finally {
      setSaving("");
    }
  };

  const costSum = useMemo(() => (o?.items || []).reduce((s, l) => s + (l.cost != null ? l.cost * l.qty : 0), 0), [o]);

  if (!o) return <div className="space-y-4"><Skeleton className="h-10 w-80" /><Skeleton className="h-[420px]" /></div>;

  const price = Number(form.final_price || 0);
  const profit = price - costSum;
  const isNew = o.status === "new";

  return (
    <div>
      <Link href="/admin/orders" className="mb-5 inline-flex items-center gap-2 text-sm text-mute hover:text-cream"><ArrowLeft className="h-4 w-4" /> Buyurtmalar</Link>
      <div className="mb-7 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-3">
            <span className="font-display text-4xl text-brass">#{o.number}</span>
            <StatusBadge status={o.status} />
            {o.type === "repair" && <Badge color="#6aa6ff">Usta chaqirish</Badge>}
          </div>
          <h1 className="font-display text-2xl text-cream sm:text-3xl">{o.title}</h1>
          <p className="mt-1 text-sm text-mute">Qabul qilingan: {fmtDate(o.created_at, true)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {o.status === "confirmed" && <Button variant="soft" loading={saving === "prod"} onClick={() => save({ status: "in_production" }, "prod", "Tayyorlanmoqda — mijozga xabar yuborildi")}><Hammer className="h-4 w-4" /> Ishlab chiqarishga</Button>}
          {o.status === "in_production" && <Button variant="soft" loading={saving === "ready"} onClick={() => save({ status: "ready" }, "ready", "Tayyor — mijozga xabar yuborildi")}><PackageCheck className="h-4 w-4" /> Tayyor</Button>}
          {o.status === "ready" && <Button variant="soft" loading={saving === "del"} onClick={() => save({ status: "delivered", payment_status: "paid", paid_amount: o.final_price }, "del", "Topshirildi")}><Truck className="h-4 w-4" /> Topshirildi</Button>}
          {!["cancelled", "rejected", "delivered"].includes(o.status) && (
            <Button variant="outline" onClick={() => setReject({ status: isNew ? "rejected" : "cancelled", reason: "" })}><XCircle className="h-4 w-4" /> {isNew ? "Rad etish" : "Bekor qilish"}</Button>
          )}
          <Button variant="ghost" onClick={async () => { if (confirm("Buyurtmani butunlay o'chirasizmi?")) { await api(`/api/admin/orders/${id}`, { method: "DELETE" }); router.replace("/admin/orders"); } }}><Trash2 className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {o.type === "furniture" && (
            <Card pad={false} title={<span className="flex items-center gap-2"><Ruler className="h-4 w-4 text-brass" /> Mijoz yig'gan mebel</span>} action={tpl && o.config ? <Button size="sm" variant="soft" onClick={() => setOpen(!open)}><DoorOpen className="h-3.5 w-3.5" /> {open ? "Yopish" : "Eshiklarni ochish"}</Button> : null}>
              <div className="relative h-[380px] overflow-hidden rounded-b-2xl">
                {tpl && o.config && products.length ? (
                  <Scene kind={tpl.kind} selection={o.config} config={tpl.config} products={products} open={open} showDims className="h-full w-full" />
                ) : o.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={o.preview} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full place-items-center text-sm text-mute">3D ko&apos;rinish mavjud emas</div>
                )}
                {o.config && (
                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    {tpl && <span className="rounded-full bg-black/55 px-3 py-1 text-xs backdrop-blur">{KINDS[tpl.kind].label}</span>}
                    <span className="rounded-full bg-black/55 px-3 py-1 text-xs backdrop-blur">{o.config.w}×{o.config.h}×{o.config.d} mm</span>
                  </div>
                )}
              </div>
            </Card>
          )}

          <Card title="Chek — mahsulotlar va narxlar" pad={false}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[11px] uppercase tracking-wider text-mute">
                    <th className="px-5 py-3 font-semibold">Mahsulot</th>
                    <th className="px-3 py-3 text-right font-semibold">Miqdor</th>
                    <th className="px-3 py-3 text-right font-semibold">Kelish</th>
                    <th className="px-3 py-3 text-right font-semibold">Sotuv</th>
                    <th className="px-5 py-3 text-right font-semibold">Jami</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line/70">
                  {o.items.map((l, i) => (
                    <tr key={i}>
                      <td className="px-5 py-3">
                        <span className="block font-medium">{l.name}</span>
                        <span className="text-xs text-mute">{l.slot === "service" ? "Xizmat" : SLOT_LABELS[l.slot as keyof typeof SLOT_LABELS]}</span>
                      </td>
                      <td className="px-3 py-3 text-right whitespace-nowrap text-mute">{l.qty} {UNIT_LABELS[l.unit]}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap text-mute">{l.cost != null ? money(l.cost, "") : "—"}</td>
                      <td className="px-3 py-3 text-right whitespace-nowrap text-mute">{money(l.price, "")}</td>
                      <td className="px-5 py-3 text-right whitespace-nowrap font-semibold">{money(l.total, "")}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-line">
                  <tr><td colSpan={4} className="px-5 pt-4 text-right whitespace-nowrap text-mute">Taxminiy summa (mijozga ko&apos;rsatilgan)</td><td className="px-5 pt-4 text-right whitespace-nowrap font-semibold">{money(o.estimated_total)}</td></tr>
                  <tr><td colSpan={4} className="px-5 py-1 text-right whitespace-nowrap text-mute">Materiallar kelish narxi</td><td className="px-5 py-1 text-right whitespace-nowrap text-mute">{money(costSum)}</td></tr>
                  <tr><td colSpan={4} className="px-5 pb-4 pt-1 text-right whitespace-nowrap text-mute">Kutilayotgan foyda (yakuniy narx bo&apos;yicha)</td><td className={cx("px-5 pb-4 pt-1 text-right whitespace-nowrap font-display text-lg", profit >= 0 ? "text-[#2bb673]" : "text-[#e5484d]")}>{money(profit)}</td></tr>
                </tfoot>
              </table>
            </div>
          </Card>

          <Card title="Tarix">
            <ol className="relative space-y-5 border-l border-line pl-6">
              {[...o.history].reverse().map((h, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[29px] top-1 h-3 w-3 rounded-full border-2 border-ink-2" style={{ background: h.status === "note" ? "#a1978b" : STATUS_COLORS[h.status as OrderStatus] }} />
                  <p className="text-sm font-medium">{h.text}</p>
                  <p className="text-xs text-mute">{fmtDate(h.at, true)}{h.by ? ` · ${h.by}` : ""}</p>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          {(isNew || o.status === "confirmed") && (
            <Card className={cx(isNew && "border-brass/40 bg-gradient-to-b from-brass/[.08] to-transparent")} title={isNew ? "✨ Buyurtmani tasdiqlash" : "Narx va muddat"}>
              {isNew && <p className="mb-4 text-sm text-mute">Tayyorlay olsangiz, yakuniy narx va tayyor bo&apos;lish muddatini belgilang. Tasdiqlaganingizda mijozga Telegram bot orqali xabar boradi.</p>}
              <div className="space-y-4">
                <Field label="Yakuniy narx (so'm)" hint={`Taxminiy: ${money(o.estimated_total)}`}>
                  <Input type="number" value={form.final_price} onChange={(e) => setForm({ ...form, final_price: e.target.value })} />
                </Field>
                <Field label={o.type === "repair" ? "Bajarish sanasi" : "Tayyor bo'lish muddati"}>
                  <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
                </Field>
                {o.type === "repair" && (
                  <Field label="Usta tashrif vaqti">
                    <Input value={form.visit_time} onChange={(e) => setForm({ ...form, visit_time: e.target.value })} placeholder="Masalan: Ertaga 14:00" />
                  </Field>
                )}
                {isNew ? (
                  <Button size="lg" className="w-full" loading={saving === "confirm"} onClick={() => save({ status: "confirmed", final_price: Number(form.final_price), deadline: form.deadline, visit_time: form.visit_time }, "confirm", "Tasdiqlandi — mijozga xabar yuborildi ✅")}>
                    <CheckCircle2 className="h-5 w-5" /> Tasdiqlash va mijozga yuborish
                  </Button>
                ) : (
                  <Button className="w-full" variant="soft" loading={saving === "price"} onClick={() => save({ final_price: Number(form.final_price), deadline: form.deadline, visit_time: form.visit_time }, "price")}>Saqlash</Button>
                )}
              </div>
            </Card>
          )}

          <Card title="Mijoz">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-brass/80 to-walnut font-bold text-ink">{(o.client?.first_name || "?")[0]}</span>
              <div>
                <p className="font-semibold">{o.client?.first_name} {o.client?.last_name || ""}</p>
                <p className="text-xs text-mute">{o.client?.username ? "@" + o.client.username : "Telegram foydalanuvchi"}</p>
              </div>
            </div>
            <div className="space-y-2.5 text-sm">
              <p className="flex items-center gap-2.5"><Phone className="h-4 w-4 text-mute" /> <a href={`tel:${o.phone}`} className="hover:text-brass">{o.phone || "—"}</a></p>
              <p className="flex items-start gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-mute" /> {o.address || "—"}</p>
              {o.visit_time && <p className="flex items-center gap-2.5"><Clock className="h-4 w-4 text-mute" /> {o.visit_time}</p>}
              <p className="flex items-center gap-2.5"><CreditCard className="h-4 w-4 text-mute" /> {PAY_NAMES[o.payment_method || ""] || o.payment_method || "—"}</p>
              {o.note && <p className="rounded-xl bg-white/[.04] p-3 text-mute">&ldquo;{o.note}&rdquo;</p>}
            </div>
            {o.client && <Link href={`/admin/support?c=${o.client.id}`} className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-line py-2.5 text-sm font-semibold hover:bg-white/5"><MessageCircle className="h-4 w-4" /> Mijozga yozish</Link>}
          </Card>

          <Card title="Ishchilar va bosqich">
            <p className="mb-3 text-xs text-mute">Ishchini belgilang — unga vazifa yaratiladi va Telegramga xabar boradi.</p>
            <div className="mb-5 space-y-2">
              {workers.filter((w) => w.active).map((w) => {
                const on = o.worker_ids.includes(w.id);
                return (
                  <button key={w.id} disabled={!!saving}
                    onClick={() => save({ worker_ids: on ? o.worker_ids.filter((x) => x !== w.id) : [...o.worker_ids, w.id] }, "w", on ? "Ishchi olib tashlandi" : "Ishchi biriktirildi")}
                    className={cx("flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition", on ? "border-brass/50 bg-brass/10" : "border-line hover:bg-white/[.03]")}>
                    <span className="grid h-8 w-8 place-items-center rounded-full text-xs font-bold text-ink" style={{ background: w.color }}>{w.full_name[0]}</span>
                    <span className="flex-1"><span className="block text-sm font-semibold">{w.full_name}</span><span className="text-xs text-mute">{w.role}</span></span>
                    <span className={cx("grid h-5 w-5 place-items-center rounded-md border", on ? "border-brass bg-brass text-ink" : "border-line")}>{on && <CheckCircle2 className="h-3.5 w-3.5" />}</span>
                  </button>
                );
              })}
              {workers.length === 0 && <Link href="/admin/workers" className="text-sm text-brass">+ Ishchi qo&apos;shish</Link>}
            </div>
            <Field label="Ishlab chiqarish bosqichi">
              <div className="flex flex-wrap gap-1.5">
                {STAGES.map((s) => (
                  <button key={s} onClick={() => save({ stage: s }, "stage", "Bosqich yangilandi")} className={cx("rounded-lg px-2.5 py-1.5 text-xs font-medium transition", o.stage === s ? "bg-brass text-ink" : "bg-white/5 text-mute hover:text-cream")}>{s}</button>
                ))}
              </div>
            </Field>
            {o.tasks.length > 0 && (
              <div className="mt-5 space-y-2 border-t border-line pt-4">
                {o.tasks.map((t) => {
                  const w = workers.find((x) => x.id === t.worker_id);
                  return (
                    <div key={t.id} className="flex items-center justify-between text-sm">
                      <span className="text-mute">{w?.full_name || "—"}</span>
                      <Badge color={t.status === "done" ? "#2bb673" : t.status === "doing" ? "#9b6bff" : "#a1978b"}>{t.status === "done" ? "Bajarildi" : t.status === "doing" ? "Jarayonda" : "Kutilmoqda"}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          <Card title="To'lov va izoh">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Field label="To'lov holati">
                  <Select value={form.payment_status} onChange={(e) => setForm({ ...form, payment_status: e.target.value })}>
                    <option value="unpaid">To&apos;lanmagan</option>
                    <option value="partial">Qisman (avans)</option>
                    <option value="paid">To&apos;langan</option>
                  </Select>
                </Field>
                <Field label="To'langan summa">
                  <Input type="number" value={form.paid_amount} onChange={(e) => setForm({ ...form, paid_amount: e.target.value })} />
                </Field>
              </div>
              <Field label="Ichki izoh (mijoz ko'rmaydi)">
                <Textarea value={form.admin_note} onChange={(e) => setForm({ ...form, admin_note: e.target.value })} />
              </Field>
              <Button variant="soft" className="w-full" loading={saving === "pay"} onClick={() => save({ payment_status: form.payment_status, paid_amount: Number(form.paid_amount || 0), admin_note: form.admin_note }, "pay")}>
                <Send className="h-4 w-4" /> Saqlash
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <Modal open={!!reject} onClose={() => setReject(null)} title={reject?.status === "rejected" ? "Buyurtmani rad etish" : "Buyurtmani bekor qilish"}
        footer={<>
          <Button variant="ghost" onClick={() => setReject(null)}>Ortga</Button>
          <Button variant="danger" loading={saving === "rej"} onClick={async () => { await save({ status: reject!.status, reason: reject!.reason }, "rej", "Mijozga xabar yuborildi"); setReject(null); }}>Tasdiqlash</Button>
        </>}>
        <Field label="Sabab (mijozga yuboriladi)">
          <Textarea value={reject?.reason || ""} onChange={(e) => setReject((r) => r && { ...r, reason: e.target.value })} placeholder="Masalan: Hozircha bu materialni yetkazib bera olmaymiz" />
        </Field>
      </Modal>
    </div>
  );
}
