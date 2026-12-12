"use client";

import { RotateCcw, Save, Store } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, useApi } from "@/lib/api";
import type { StoreSettings, TransactionDetail } from "@/lib/types";
import { ReceiptView } from "../Receipt";
import { Badge, Button, Card, ErrorBox, Field, LockedInput, inputCls, PageHeader, Spinner, useToast } from "../ui";

type Form = Pick<StoreSettings, "storeName" | "phone" | "address" | "receiptFooter">;

const fromSettings = (s: StoreSettings): Form => ({ storeName: s.storeName, phone: s.phone, address: s.address, receiptFooter: s.receiptFooter });

export function PengaturanScreen() {
  const router = useRouter();
  const { data, error, loading, reload } = useApi<{ item: StoreSettings }>("/api/settings");
  const saved = data?.item;

  return (
    <>
      <PageHeader
        title="Pengaturan Toko"
        subtitle="Kelola informasi toko yang tampil pada struk dan pengaturan dasar POS."
        actions={
          <span className="inline-flex items-center gap-2 rounded-full bg-green-100 px-3 py-1.5 text-sm font-medium text-secondary">
            <span className="h-2 w-2 rounded-full bg-secondary" /> Toko Aktif
          </span>
        }
      />
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {saved && (
        <SettingsEditor
          key={[saved.storeName, saved.phone, saved.address, saved.receiptFooter].join("|")}
          saved={saved}
          onSaved={() => {
            reload();
            router.refresh();
          }}
        />
      )}
    </>
  );
}

function SettingsEditor({ saved, onSaved }: { saved: StoreSettings; onSaved: () => void }) {
  const toast = useToast();
  const [form, setForm] = useState<Form>(() => fromSettings(saved));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const dirty = form.storeName !== saved.storeName || form.phone !== saved.phone || form.address !== saved.address || form.receiptFooter !== saved.receiptFooter;

  async function save() {
    if (saving) return;
    setFormError(null);
    if (!form.storeName.trim()) return setFormError("Nama toko wajib diisi.");
    setSaving(true);
    try {
      await api("/api/settings", { method: "PUT", body: form });
      toast("Pengaturan toko disimpan.");
      onSaved();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Gagal menyimpan pengaturan.");
    } finally {
      setSaving(false);
    }
  }

  const sampleTx: TransactionDetail = {
    id: 0,
    invoiceNo: "MJ-20250512-0001",
    createdAt: "2025-05-12T10:30:00+07:00",
    cashierName: "Kasir (Contoh)",
    customerName: saved.defaultCustomerName,
    subtotal: 82500,
    discountAmount: 0,
    discountType: "nominal",
    discountValue: 0,
    total: 82500,
    amountPaid: 100000,
    changeAmount: 17500,
    paymentMethod: "tunai",
    itemCount: 5,
    status: "selesai",
    items: [
      { id: 1, sku: "BRS-001", name: "Beras Ramos 5kg", categoryName: "Sembako", unitPrice: 68500, quantity: 1, subtotal: 68500 },
      { id: 2, sku: "MI-001", name: "Indomie Goreng Original", categoryName: "Mie Instan", unitPrice: 3500, quantity: 4, subtotal: 14000 },
    ],
  };
  const previewSettings: StoreSettings = { ...saved, storeName: form.storeName || "Nama Toko", phone: form.phone, address: form.address, receiptFooter: form.receiptFooter };

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_380px]">
      <Card className="p-5 sm:p-6">
        <div className="mb-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Store className="h-5 w-5 text-primary" /> Informasi Umum Toko
          </h2>
          <p className="mt-1 text-sm text-slate-500">Field yang dapat diubah langsung memengaruhi isi struk belanja pelanggan.</p>
        </div>

        {formError && (
          <div className="mb-4">
            <ErrorBox message={formError} />
          </div>
        )}

        <div className="space-y-4">
          <Field label="Nama Toko" hint={`Tampil sebagai judul struk. (${form.storeName.length}/80)`}>
            <input className={inputCls} value={form.storeName} maxLength={80} onChange={(e) => setForm({ ...form, storeName: e.target.value })} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nomor Telepon" hint={`Opsional, tampil pada struk. (${form.phone.length}/30)`}>
              <input className={inputCls} inputMode="tel" maxLength={30} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Mata Uang" locked hint="Seluruh nilai disimpan sebagai integer Rupiah.">
              <LockedInput value="Rupiah (Rp)" />
            </Field>
          </div>

          <Field label="Pelanggan Default" locked hint="Selalu tersedia sebagai pilihan awal di kasir.">
            <LockedInput value={saved.defaultCustomerName} />
          </Field>

          <Field label="Alamat Lengkap Toko" hint={`${form.address.length}/300 karakter`}>
            <textarea className={inputCls} rows={3} maxLength={300} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>

          <Field label="Catatan Kaki Struk" hint={`${form.receiptFooter.length}/300 karakter`}>
            <textarea className={inputCls} rows={3} maxLength={300} value={form.receiptFooter} onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })} />
          </Field>
        </div>

        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className={`mb-3 text-xs ${dirty ? "font-medium text-tertiary" : "text-slate-500"}`} role="status">
            {dirty ? "Ada perubahan yang belum disimpan." : "Tidak ada perubahan."}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              disabled={!dirty || saving}
              onClick={() => {
                setForm(fromSettings(saved));
                setFormError(null);
              }}
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
            <Button loading={saving} disabled={!dirty} className="w-full sm:w-auto" onClick={save}>
              <Save className="h-4 w-4" /> Simpan Perubahan
            </Button>
          </div>
        </div>
      </Card>

      <Card className="h-fit p-5 sm:p-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Pratinjau Struk</h2>
          <Badge tone="primary">Live</Badge>
        </div>
        <div className="mx-auto max-w-[340px] rounded-lg border border-dashed border-slate-300 bg-white p-3">
          <ReceiptView tx={sampleTx} settings={previewSettings} />
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">Tata letak mengikuti struk asli; item dan nominal hanya contoh.</p>
      </Card>
    </div>
  );
}
