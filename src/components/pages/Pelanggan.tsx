"use client";

import { History, Plus, Receipt, User, Users, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { api, useApi } from "@/lib/api";
import { fmtDateTime, initials, num, rupiah } from "@/lib/format";
import type { CustomerRow, TransactionRow } from "@/lib/types";
import { ActiveBadge, Badge, Button, Card, EditButton, Empty, ErrorBox, Field, FilterBar, inputCls, Kpi, Modal, PageHeader, SearchInput, Spinner, TableWrap, tdCls, thCls, useToast, selectCls } from "../ui";

interface Form {
  id?: number;
  name: string;
  phone: string;
  address: string;
  isActive: boolean;
}

export function PelangganScreen() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi<{ items: CustomerRow[] }>("/api/customers");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [hist, setHist] = useState<CustomerRow | null>(null);
  const history = useApi<{ items: TransactionRow[] }>(hist ? `/api/customers/${hist.id}` : null);

  const items = useMemo(() => data?.items ?? [], [data]);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return items.filter(
      (c) =>
        (!t || c.name.toLowerCase().includes(t) || c.phone.includes(t)) &&
        (!status || (status === "aktif" ? c.isActive : !c.isActive)),
    );
  }, [items, q, status]);

  async function save() {
    if (!form || saving) return;
    setFormError(null);
    if (!form.name.trim()) return setFormError("Nama pelanggan wajib diisi.");
    setSaving(true);
    try {
      const body = { name: form.name, phone: form.phone, address: form.address, isActive: form.isActive };
      if (form.id) await api(`/api/customers/${form.id}`, { method: "PUT", body });
      else await api("/api/customers", { method: "POST", body });
      toast(form.id ? "Data pelanggan diperbarui." : "Pelanggan ditambahkan.");
      setForm(null);
      reload();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Gagal menyimpan pelanggan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Manajemen Pelanggan"
        subtitle="Kelola data pelanggan dan lihat riwayat transaksi mereka."
        actions={
          <Button onClick={() => (setFormError(null), setForm({ name: "", phone: "", address: "", isActive: true }))}>
            <Plus className="h-4 w-4" /> Tambah Pelanggan
          </Button>
        }
      />
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Kpi label="Total Pelanggan Terdaftar" value={num(items.length)} icon={<Users className="h-5 w-5" />} />
        <Kpi label="Transaksi Pelanggan Bulan Ini" value={num(items.reduce((a, c) => a + c.transactionCount, 0))} tone="green" valueTone="green" icon={<Receipt className="h-5 w-5" />} />
        <Kpi label="Total Belanja Pelanggan" value={rupiah(items.reduce((a, c) => a + c.totalSpent, 0))} tone="amber" valueTone="amber" icon={<Wallet className="h-5 w-5" />} />
      </div>

      <Card>
        <FilterBar>
          <SearchInput value={q} onChange={setQ} placeholder="Cari nama atau nomor telepon..." className="min-w-[220px] flex-1" />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Status:
            <select className={selectCls} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
              <option value="">Semua Status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </label>
        </FilterBar>
        {loading && <Spinner />}
        {error && (
          <div className="p-4">
            <ErrorBox message={error} onRetry={reload} />
          </div>
        )}
        {data && (
          <TableWrap>
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className={thCls}>Nama</th>
                  <th className={thCls}>Telepon</th>
                  <th className={thCls}>Alamat</th>
                  <th className={`${thCls} text-right`}>Transaksi</th>
                  <th className={`${thCls} text-right`}>Total Belanja</th>
                  <th className={thCls}>Status</th>
                  <th className={`${thCls} text-right`}>Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((c) => (
                  <tr key={c.id} className={c.isDefault ? "bg-blue-50/70" : undefined}>
                    <td className={`${tdCls} font-semibold text-slate-900`}>
                      <span className="flex items-center gap-3">
                        {c.isDefault ? (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-white">
                            <User className="h-5 w-5" />
                          </span>
                        ) : (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">{initials(c.name)}</span>
                        )}
                        <span className="flex flex-wrap items-center gap-2">
                          {c.name}
                          {c.isDefault && <Badge tone="primary">Default</Badge>}
                        </span>
                      </span>
                    </td>
                    <td className={`${tdCls} whitespace-nowrap tabular-nums`}>{c.phone || "-"}</td>
                    <td className={`${tdCls} max-w-xs`}>{c.isDefault ? "-" : c.address || "-"}</td>
                    <td className={`${tdCls} text-right tabular-nums`}>{num(c.transactionCount)}</td>
                    <td className={`${tdCls} text-right font-medium tabular-nums`}>{rupiah(c.totalSpent)}</td>
                    <td className={tdCls}>{c.isActive ? <span className="text-slate-400">—</span> : <ActiveBadge isActive={false} />}</td>
                    <td className={`${tdCls} whitespace-nowrap text-right`}>
                      <span className="inline-flex items-center gap-2">
                        <Button size="sm" variant="outline" onClick={() => setHist(c)}>
                          <History className="h-3.5 w-3.5" /> Riwayat
                        </Button>
                        {!c.isDefault && (
                          <EditButton ariaLabel={`Edit ${c.name}`} onClick={() => (setFormError(null), setForm({ id: c.id, name: c.name, phone: c.phone, address: c.address, isActive: c.isActive }))} />
                        )}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <Empty>Pelanggan tidak ditemukan.</Empty>}
          </TableWrap>
        )}
      </Card>

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit Pelanggan" : "Tambah Pelanggan"}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setForm(null)}>
              Batal
            </Button>
            <Button loading={saving} onClick={save}>
              Simpan
            </Button>
          </>
        }
      >
        {form && (
          <div className="space-y-4">
            {formError && <ErrorBox message={formError} />}
            <Field label="Nama Pelanggan">
              <input className={inputCls} maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Nomor Telepon">
              <input className={inputCls} inputMode="tel" maxLength={30} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Alamat">
              <textarea className={inputCls} rows={2} maxLength={300} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </Field>
            <Field label="Status">
              <select className={inputCls} value={form.isActive ? "1" : "0"} onChange={(e) => setForm({ ...form, isActive: e.target.value === "1" })}>
                <option value="1">Aktif</option>
                <option value="0">Nonaktif</option>
              </select>
            </Field>
          </div>
        )}
      </Modal>

      <Modal open={!!hist} onClose={() => setHist(null)} title={`Riwayat Transaksi — ${hist?.name ?? ""}`} size="lg">
        {history.loading && <Spinner />}
        {history.error && <ErrorBox message={history.error} />}
        {history.data && (
          <TableWrap>
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className={thCls}>Nomor Nota</th>
                  <th className={thCls}>Tanggal</th>
                  <th className={thCls}>Kasir</th>
                  <th className={`${thCls} text-right`}>Item</th>
                  <th className={`${thCls} text-right`}>Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {history.data.items.map((t) => (
                  <tr key={t.id}>
                    <td className={`${tdCls} font-semibold text-primary tabular-nums`}>#{t.invoiceNo}</td>
                    <td className={`${tdCls} tabular-nums`}>{fmtDateTime(t.createdAt)}</td>
                    <td className={tdCls}>{t.cashierName}</td>
                    <td className={`${tdCls} text-right tabular-nums`}>{num(t.itemCount)}</td>
                    <td className={`${tdCls} text-right font-medium tabular-nums`}>{rupiah(t.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {history.data.items.length === 0 && <Empty>Belum ada transaksi.</Empty>}
          </TableWrap>
        )}
      </Modal>
    </>
  );
}
