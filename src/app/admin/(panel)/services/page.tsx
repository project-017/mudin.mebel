"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Hammer } from "lucide-react";
import { Badge, Button, Empty, Field, Input, Modal, PageHeader, Skeleton, Textarea, Toggle, cx, useToast } from "@/components/admin/ui";
import { Icon, ICON_KEYS } from "@/components/icons";
import { api } from "@/lib/client-api";
import { money } from "@/lib/format";
import type { RepairService } from "@/lib/types";

export default function ServicesPage() {
  const toast = useToast();
  const [rows, setRows] = useState<RepairService[] | null>(null);
  const [edit, setEdit] = useState<Partial<RepairService> | null>(null);
  const [saving, setSaving] = useState(false);
  const load = useCallback(() => api<RepairService[]>("/api/admin/crud/services").then(setRows), []);
  useEffect(() => { load().catch((e) => toast(e.message, "err")); }, [load, toast]);

  const save = async () => {
    if (!edit?.name) return;
    setSaving(true);
    try {
      if (edit.id) await api(`/api/admin/crud/services/${edit.id}`, { method: "PATCH", body: edit });
      else await api("/api/admin/crud/services", { body: { ...edit, sort: rows?.length || 0 } });
      setEdit(null);
      await load();
      toast("Saqlandi");
    } catch (e) { toast((e as Error).message, "err"); } finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader title="Usta xizmatlari" sub="Mini appdagi «Usta chaqirish» bo'limi: mebel ta'mirlash, yig'ish, o'rnatish va boshqa xizmatlar hamda boshlang'ich narxlar."
        actions={<Button onClick={() => setEdit({ name: "", description: "", price_from: 100000, icon: "wrench", visible: true })}><Plus className="h-4 w-4" /> Xizmat</Button>} />
      {!rows ? <Skeleton className="h-64" /> : rows.length === 0 ? (
        <Empty icon={<Hammer className="h-6 w-6" />} title="Xizmatlar yo'q" text="Mijozlar usta chaqira olishi uchun xizmat qo'shing." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((s) => (
            <div key={s.id} className="rounded-2xl border border-line bg-ink-2/80 p-5">
              <div className="flex items-start justify-between">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brass/10 text-brass"><Icon name={s.icon} className="h-6 w-6" /></span>
                <Badge color={s.visible ? "#2bb673" : "#8a8a8a"}>{s.visible ? "Ko'rinadi" : "Yashirin"}</Badge>
              </div>
              <h3 className="mt-4 font-semibold">{s.name}</h3>
              <p className="mt-1 text-sm text-mute">{s.description}</p>
              <p className="mt-3 font-display text-xl text-brass-2">{money(s.price_from)} <span className="font-sans text-xs text-mute">dan</span></p>
              <div className="mt-4 flex gap-1.5">
                <Button size="sm" variant="soft" className="flex-1" onClick={() => setEdit(s)}><Pencil className="h-3.5 w-3.5" /> Tahrirlash</Button>
                <Button size="sm" variant="ghost" onClick={async () => { if (confirm("O'chirilsinmi?")) { await api(`/api/admin/crud/services/${s.id}`, { method: "DELETE" }); load(); } }}><Trash2 className="h-3.5 w-3.5" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Xizmatni tahrirlash" : "Yangi xizmat"}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Bekor qilish</Button><Button loading={saving} onClick={save}>Saqlash</Button></>}>
        {edit && (
          <div className="space-y-4">
            <Field label="Nomi"><Input value={edit.name || ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Tavsif"><Textarea value={edit.description || ""} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <Field label="Narxi (dan, so'm)"><Input type="number" value={edit.price_from ?? ""} onChange={(e) => setEdit({ ...edit, price_from: Number(e.target.value) })} /></Field>
            <Field label="Ikonka">
              <div className="flex flex-wrap gap-2">
                {ICON_KEYS.map((k) => <button key={k} onClick={() => setEdit({ ...edit, icon: k })} className={cx("grid h-10 w-10 place-items-center rounded-xl border", edit.icon === k ? "border-brass bg-brass/15 text-brass" : "border-line text-mute")}><Icon name={k} className="h-5 w-5" /></button>)}
              </div>
            </Field>
            <Toggle checked={edit.visible !== false} onChange={(v) => setEdit({ ...edit, visible: v })} label="Mini appda ko'rinsin" />
          </div>
        )}
      </Modal>
    </div>
  );
}
