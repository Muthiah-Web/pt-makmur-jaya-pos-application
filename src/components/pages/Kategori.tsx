"use client";

import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { api, useApi } from "@/lib/api";
import { num } from "@/lib/format";
import type { CategoryRow } from "@/lib/types";
import { ActiveBadge, Button, Card, ConfirmModal, DeleteButton, EditButton, Empty, ErrorBox, Field, FilterBar, inputCls, Kpi, Modal, PageHeader, SearchInput, Spinner, TableWrap, tdCls, thCls, useToast, selectCls } from "../ui";

interface Form {
  id?: number;
  name: string;
  description: string;
  isActive: boolean;
}

export function KategoriScreen() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi<{ items: CategoryRow[] }>("/api/categories");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<CategoryRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const items = useMemo(() => data?.items ?? [], [data]);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return items.filter(
      (c) => (!t || c.name.toLowerCase().includes(t) || c.description.toLowerCase().includes(t)) && (!status || (status === "aktif" ? c.isActive : !c.isActive)),
    );
  }, [items, q, status]);
  const totalProducts = items.reduce((a, c) => a + c.productCount, 0);
  const top = items.reduce<CategoryRow | null>((a, c) => (!a || c.productCount > a.productCount ? c : a), null);

  async function save() {
    if (!form || saving) return;
    setFormError(null);
    if (!form.name.trim()) return setFormError("Nama kategori wajib diisi.");
    setSaving(true);
    try {
      const body = { name: form.name, description: form.description, isActive: form.isActive };
      if (form.id) await api(`/api/categories/${form.id}`, { method: "PUT", body });
      else await api("/api/categories", { method: "POST", body });
      toast(form.id ? "Kategori diperbarui." : "Kategori ditambahkan.");
      setForm(null);
      reload();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Gagal menyimpan kategori.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!del) return;
    setDeleting(true);
    try {
      await api(`/api/categories/${del.id}`, { method: "DELETE" });
      toast("Kategori dihapus.");
      reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus kategori.", "error");
    } finally {
      setDeleting(false);
      setDel(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Manajemen Kategori"
        subtitle="Kelola pengelompokan produk toko kelontong untuk memudahkan kasir dan pelaporan stok."
        actions={
          <Button onClick={() => (setFormError(null), setForm({ name: "", description: "", isActive: true }))}>
            <Plus className="h-4 w-4" /> Tambah Kategori
          </Button>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total Kategori" value={num(items.length)} />
        <Kpi label="Kategori Aktif" value={num(items.filter((c) => c.isActive).length)} valueTone="green" />
        <Kpi label="Total Produk Terdaftar" value={num(totalProducts)} />
        <Kpi label="Kategori Terpadat" value={top ? `${top.name} (${top.productCount})` : "-"} valueTone="primary" />
      </div>

      <Card>
        <FilterBar>
          <SearchInput value={q} onChange={setQ} placeholder="Cari nama kategori atau deskripsi..." className="min-w-[220px] flex-1" />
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
                  <th className={thCls}>Nama Kategori</th>
                  <th className={thCls}>Deskripsi Singkat</th>
                  <th className={`${thCls} text-right`}>Jumlah Produk</th>
                  <th className={thCls}>Status</th>
                  <th className={`${thCls} text-right`}>Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((c) => (
                  <tr key={c.id}>
                    <td className={`${tdCls} font-semibold text-slate-900`}>{c.name}</td>
                    <td className={`${tdCls} max-w-md`}>{c.description || "-"}</td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums`}>{num(c.productCount)}</td>
                    <td className={tdCls}>
                      <ActiveBadge isActive={c.isActive} />
                    </td>
                    <td className={`${tdCls} whitespace-nowrap text-right`}>
                      <span className="inline-flex items-center gap-2">
                        <EditButton ariaLabel={`Edit ${c.name}`} onClick={() => (setFormError(null), setForm({ id: c.id, name: c.name, description: c.description, isActive: c.isActive }))} />
                        <DeleteButton ariaLabel={`Hapus ${c.name}`} onClick={() => setDel(c)} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <Empty>Kategori tidak ditemukan.</Empty>}
          </TableWrap>
        )}
      </Card>

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit Kategori" : "Tambah Kategori"}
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
            <Field label="Nama Kategori">
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Deskripsi Singkat">
              <textarea className={inputCls} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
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
      <ConfirmModal
        open={!!del}
        title="Hapus Kategori"
        message={`Hapus kategori "${del?.name}"? Kategori yang masih memiliki produk tidak dapat dihapus.`}
        onConfirm={remove}
        onClose={() => setDel(null)}
        loading={deleting}
      />
    </>
  );
}
