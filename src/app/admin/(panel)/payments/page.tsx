"use client";
import { useEffect, useState } from "react";
import { Save, CreditCard, Plus, Trash2, Banknote, Wallet } from "lucide-react";
import { Button, Card, Field, Input, PageHeader, Skeleton, Toggle, useToast } from "@/components/admin/ui";
import { api } from "@/lib/client-api";
import type { PaymentMethod } from "@/lib/types";

export default function PaymentsPage() {
  const toast = useToast();
  const [list, setList] = useState<PaymentMethod[] | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => { api<{ payments: PaymentMethod[] }>("/api/admin/settings").then((r) => setList(r.payments)); }, []);
  const upd = (i: number, p: Partial<PaymentMethod>) => setList((l) => l!.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const save = async () => {
    setSaving(true);
    try { await api("/api/admin/settings", { method: "PATCH", body: { payments: list } }); toast("To'lov usullari saqlandi"); }
    catch (e) { toast((e as Error).message, "err"); } finally { setSaving(false); }
  };
  if (!list) return <Skeleton className="h-96" />;
  return (
    <div>
      <PageHeader title="To'lov usullari" sub="Mijoz buyurtma berishda tanlaydigan to'lov usullari. Click va Payme uchun merchant ma'lumotlarini kiritsangiz, mijozga tasdiqlangan buyurtma uchun to'lov havolasi chiqadi."
        actions={<>
          <Button variant="outline" onClick={() => setList([...list, { key: "custom_" + Date.now(), name: "Yangi usul", enabled: true, details: "" }])}><Plus className="h-4 w-4" /> Usul qo&apos;shish</Button>
          <Button loading={saving} onClick={save}><Save className="h-4 w-4" /> Saqlash</Button>
        </>} />
      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((p, i) => (
          <Card key={p.key}>
            <div className="mb-4 flex items-center gap-4">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brass/10 text-brass">{p.key === "cash" ? <Banknote className="h-6 w-6" /> : p.key === "installment" ? <Wallet className="h-6 w-6" /> : <CreditCard className="h-6 w-6" />}</span>
              <Input value={p.name} onChange={(e) => upd(i, { name: e.target.value })} className="flex-1 font-semibold" />
              <Toggle checked={p.enabled} onChange={(v) => upd(i, { enabled: v })} />
              {p.key.startsWith("custom_") && <button onClick={() => setList(list.filter((_, j) => j !== i))} className="text-mute hover:text-cream"><Trash2 className="h-4 w-4" /></button>}
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Mijozga ko'rinadigan izoh / rekvizit" className="sm:col-span-2"><Input value={p.details} onChange={(e) => upd(i, { details: e.target.value })} placeholder={p.key === "card" ? "8600 .... .... .... — F.I.Sh" : ""} /></Field>
              {(p.key === "click" || p.key === "payme") && (
                <Field label="Merchant ID"><Input value={p.merchant_id || ""} onChange={(e) => upd(i, { merchant_id: e.target.value })} /></Field>
              )}
              {p.key === "click" && <Field label="Service ID"><Input value={p.service_id || ""} onChange={(e) => upd(i, { service_id: e.target.value })} /></Field>}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
