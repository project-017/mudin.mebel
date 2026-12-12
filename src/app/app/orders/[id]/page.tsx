"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Check, Calendar, CreditCard, Copy, Box, MessageCircle, Clock, MapPin, XCircle } from "lucide-react";
import { useApp, haptic, openLink } from "@/components/app/AppProvider";
import { Btn, Loading, Page, Thumb, cx } from "@/components/app/ui";
import { fmtDate, money } from "@/lib/format";
import { STATUS_COLORS, STATUS_LABELS, UNIT_LABELS, type Order, type OrderStatus } from "@/lib/types";

const STEPS: OrderStatus[] = ["new", "confirmed", "in_production", "ready", "delivered"];
const STEP_TEXT: Record<string, string> = { new: "Ko'rib chiqilmoqda", confirmed: "Tasdiqlandi", in_production: "Tayyorlanmoqda", ready: "Tayyor", delivered: "Topshirildi" };

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const { boot, call } = useApp();
  const [o, setO] = useState<Order | null>(null);
  const [copied, setCopied] = useState(false);
  const load = useCallback(() => call<Order>(`/api/app/orders/${id}`).then(setO), [call, id]);
  useEffect(() => {
    if (!boot) return;
    load().catch(() => {});
    const t = setInterval(() => load().catch(() => {}), 15000);
    return () => clearInterval(t);
  }, [boot, load]);
  if (!boot || !o) return <Loading />;

  const tpl = boot.templates.find((t) => t.id === o.template_id);
  const stepIdx = STEPS.indexOf(o.status);
  const closed = o.status === "cancelled" || o.status === "rejected";
  const pm = boot.payments.find((p) => p.key === o.payment_method);
  const amount = Number(o.final_price || 0) - Number(o.paid_amount || 0);
  const canPay = !closed && o.status !== "new" && o.payment_status !== "paid" && amount > 0;
  let payUrl = "";
  if (canPay && pm?.key === "payme" && pm.merchant_id) payUrl = `https://checkout.paycom.uz/${btoa(`m=${pm.merchant_id};ac.order_id=${o.number};a=${amount * 100}`)}`;
  if (canPay && pm?.key === "click" && pm.merchant_id && pm.service_id) payUrl = `https://my.click.uz/services/pay?service_id=${pm.service_id}&merchant_id=${pm.merchant_id}&amount=${amount}&transaction_param=${o.number}`;

  return (
    <Page nav={false} className="pb-10">
      <div className="relative bg-gradient-to-b from-[#efe8dd] to-sand">
        {tpl && o.config ? <Thumb tpl={tpl} products={boot.products} sel={o.config} className="h-64" /> : o.preview ? (/* eslint-disable-next-line @next/next/no-img-element */<img src={o.preview} alt="" className="h-64 w-full object-cover" />) : <div className="h-32" />}
      </div>
      <div className="px-5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-stone">#{o.number}</span>
          <span className="rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ background: STATUS_COLORS[o.status] + "1f", color: STATUS_COLORS[o.status] }}>{STATUS_LABELS[o.status]}</span>
        </div>
        <h1 className="mt-1 font-display text-[1.6rem] leading-tight">{o.title}</h1>
        <p className="mt-1 text-xs text-stone">{fmtDate(o.created_at, true)}</p>

        {!closed ? (
          <div className="mt-5 rounded-3xl bg-white p-5">
            {STEPS.map((s, i) => {
              const doneStep = i <= stepIdx;
              return (
                <div key={s} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className={cx("grid h-7 w-7 place-items-center rounded-full border-2 transition", doneStep ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-black/10 bg-white")}>{doneStep && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
                    {i < STEPS.length - 1 && <span className={cx("h-7 w-0.5", i < stepIdx ? "bg-[var(--accent)]" : "bg-black/10")} />}
                  </div>
                  <div className="pt-0.5">
                    <p className={cx("text-[14px]", doneStep ? "font-bold" : "text-stone")}>{STEP_TEXT[s]}</p>
                    {s === "in_production" && o.stage && i <= stepIdx && <p className="text-[11px] text-stone">Bosqich: {o.stage}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 flex items-center gap-3 rounded-3xl bg-red-50 p-5 text-red-700"><XCircle className="h-6 w-6" /> <span className="font-semibold">{STATUS_LABELS[o.status]}</span></div>
        )}

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-3xl bg-white p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone"><CreditCard className="h-3.5 w-3.5" /> Narx</p>
            <p className="mt-1.5 font-display text-xl">{money(o.final_price ?? o.estimated_total, "")}</p>
            <p className="text-[11px] text-stone">{o.final_price != null ? "so'm · tasdiqlangan" : "so'm · taxminiy"}</p>
          </div>
          <div className="rounded-3xl bg-white p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone"><Calendar className="h-3.5 w-3.5" /> Muddat</p>
            <p className="mt-1.5 font-display text-xl">{o.deadline ? fmtDate(o.deadline).split(",")[0] : "—"}</p>
            <p className="text-[11px] text-stone">{o.deadline ? fmtDate(o.deadline).split(", ")[1] : "tasdiqlanmagan"}</p>
          </div>
        </div>

        {o.visit_time && <p className="mt-3 flex items-center gap-2 rounded-2xl bg-white p-4 text-sm"><Clock className="h-4 w-4 text-[var(--accent)]" /> Usta tashrifi: <b>{o.visit_time}</b></p>}
        {o.address && <p className="mt-3 flex items-center gap-2 rounded-2xl bg-white p-4 text-sm"><MapPin className="h-4 w-4 text-[var(--accent)]" /> {o.address}</p>}

        {canPay && (
          <div className="mt-4 rounded-3xl bg-coal p-5 text-white">
            <p className="text-sm text-white/60">To&apos;lov: {pm?.name || "—"}</p>
            <p className="font-display text-2xl">{money(amount)}</p>
            {o.payment_status === "partial" && <p className="text-xs text-white/60">Avans to&apos;langan: {money(o.paid_amount)}</p>}
            {payUrl ? (
              <Btn className="mt-4 w-full" onClick={() => { haptic("medium"); openLink(payUrl); }}>{pm?.name} orqali to&apos;lash</Btn>
            ) : pm?.details ? (
              <button onClick={() => { navigator.clipboard?.writeText(pm.details.replace(/[^\d]/g, "").length >= 16 ? pm.details.replace(/[^\d]/g, "").slice(0, 16) : pm.details); setCopied(true); haptic("success"); }} className="mt-4 flex w-full items-center justify-between rounded-2xl bg-white/10 px-4 py-3 text-left">
                <span className="text-sm">{pm.details}</span><span className="flex items-center gap-1 text-xs text-white/70"><Copy className="h-3.5 w-3.5" />{copied ? "Olindi" : "Nusxa"}</span>
              </button>
            ) : null}
          </div>
        )}
        {o.payment_status === "paid" && <p className="mt-4 rounded-2xl bg-emerald-50 p-4 text-center text-sm font-semibold text-emerald-700">✓ To&apos;lov qabul qilingan</p>}

        <div className="mt-4 rounded-3xl bg-white p-5">
          <p className="mb-3 font-display text-lg">Chek</p>
          <div className="space-y-2.5">
            {o.items.map((l, i) => (
              <div key={i} className="flex justify-between gap-3 text-[13px]">
                <div><p className="font-semibold">{l.name}</p><p className="text-[11px] text-stone">{l.qty} {UNIT_LABELS[l.unit]} × {money(l.price, "")}</p></div>
                <p className="shrink-0 font-semibold">{money(l.total, "")}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-between border-t border-dashed border-black/10 pt-3"><span className="font-bold">Taxminiy jami</span><span className="font-bold">{money(o.estimated_total)}</span></div>
        </div>

        <div className="mt-4 space-y-2">
          {tpl && <Link href={`/app/t/${tpl.id}?o=${o.id}`}><Btn variant="outline" className="w-full"><Box className="h-4 w-4" /> 3D&apos;da qayta ko&apos;rish</Btn></Link>}
          <Link href="/app/support"><Btn variant="soft" className="mt-2 w-full"><MessageCircle className="h-4 w-4" /> Savol berish</Btn></Link>
          {["new", "confirmed"].includes(o.status) && (
            <button onClick={async () => { if (confirm("Buyurtmani bekor qilasizmi?")) { await call(`/api/app/orders/${o.id}`, { body: { action: "cancel" } }); load(); } }} className="w-full py-3 text-sm font-semibold text-red-600">Buyurtmani bekor qilish</button>
          )}
        </div>
      </div>
    </Page>
  );
}
