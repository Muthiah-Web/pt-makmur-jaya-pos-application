"use client";

import { CircleAlert, CircleCheck, Package, Plus, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { api, useApi } from "@/lib/api";
import { num, parseMoney, rupiah } from "@/lib/format";
import type { CategoryRow, ProductRow } from "@/lib/types";
import { ActiveBadge, Button, Card, ConfirmModal, DeleteButton, EditButton, Empty, ErrorBox, Field, FilterBar, inputCls, Kpi, Modal, PageHeader, SearchInput, Spinner, StockBadge, TableWrap, tdCls, thCls, useToast, selectCls } from "../ui";

const PAGE_SIZE = 10;

interface FormState {
  id?: number;
  sku: string;
  barcode: string;
  name: string;
  categoryId: string;
  price: string;
  stock: string;
  minStock: string;
  unit: string;
  isActive: boolean;
}
const EMPTY: FormState = { sku: "", barcode: "", name: "", categoryId: "", price: "", stock: "0", minStock: "10", unit: "pcs", isActive: true };

export function ProdukScreen({ initialQ = "", openNew = false }: { initialQ?: string; openNew?: boolean }) {
  const toast = useToast();
  const prods = useApi<{ items: ProductRow[] }>("/api/products");
  const cats = useApi<{ items: CategoryRow[] }>("/api/categories");
  const [q, setQ] = useState(initialQ);
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState<ProductRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [autoDismissed, setAutoDismissed] = useState(false);

  const items = useMemo(() => prods.data?.items ?? [], [prods.data]);
  const categories = useMemo(() => cats.data?.items ?? [], [cats.data]);

  const autoForm: FormState | null =
    openNew && !autoDismissed && !form && categories.length ? { ...EMPTY, categoryId: String(categories.find((c) => c.isActive)?.id ?? "") } : null;
  const effectiveForm = form ?? autoForm;

  function closeForm() {
    setForm(null);
    setAutoDismissed(true);
  }

  const active = items.filter((p) => p.isActive);
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((p) => {
      if (term && !(p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term) || p.barcode.toLowerCase().includes(term))) return false;
      if (cat && String(p.categoryId) !== cat) return false;
      if (status === "nonaktif") return !p.isActive;
      if (status && (!p.isActive || p.status !== status)) return false;
      return true;
    });
  }, [items, q, cat, status]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const cur = Math.min(page, pages);
  const rows = filtered.slice((cur - 1) * PAGE_SIZE, cur * PAGE_SIZE);

  function openNewForm() {
    setFormError(null);
    setForm({ ...EMPTY, categoryId: String(categories.find((c) => c.isActive)?.id ?? "") });
  }
  function openEdit(p: ProductRow) {
    setFormError(null);
    setForm({
      id: p.id,
      sku: p.sku,
      barcode: p.barcode,
      name: p.name,
      categoryId: String(p.categoryId),
      price: String(p.price),
      stock: String(p.stock),
      minStock: String(p.minStock),
      unit: p.unit,
      isActive: p.isActive,
    });
  }

  async function save() {
    const current = effectiveForm;
    if (!current || saving) return;
    setFormError(null);
    if (!current.sku.trim() || !current.name.trim()) return setFormError("Kode/SKU dan nama produk wajib diisi.");
    if (!current.categoryId) return setFormError("Pilih kategori produk.");
    if (parseMoney(current.price) < 1) return setFormError("Harga jual harus lebih dari 0.");
    setSaving(true);
    try {
      const body = {
        sku: current.sku,
        barcode: current.barcode,
        name: current.name,
        categoryId: Number(current.categoryId),
        price: parseMoney(current.price),
        stock: parseMoney(current.stock),
        minStock: parseMoney(current.minStock),
        unit: current.unit,
        isActive: current.isActive,
      };
      if (current.id) await api(`/api/products/${current.id}`, { method: "PUT", body });
      else await api("/api/products", { method: "POST", body });
      toast(current.id ? "Produk berhasil diperbarui." : "Produk berhasil ditambahkan.");
      closeForm();
      prods.reload();
      cats.reload();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Gagal menyimpan produk.");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!del) return;
    setDeleting(true);
    try {
      await api(`/api/products/${del.id}`, { method: "DELETE" });
      toast("Produk dihapus.");
      setDel(null);
      prods.reload();
      cats.reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal menghapus produk.", "error");
      setDel(null);
    } finally {
      setDeleting(false);
    }
  }

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) =>
    setForm((f) => {
      const base = f ?? effectiveForm;
      return base ? { ...base, [k]: v } : f;
    });

  return (
    <>
      <PageHeader
        title="Manajemen Produk"
        subtitle="Kelola katalog barang, harga jual, dan ketersediaan stok toko kelontong PT. Makmur Jaya."
        actions={
          <Button onClick={openNewForm}>
            <Plus className="h-4 w-4" /> Tambah Produk
          </Button>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total Produk" value={num(items.length)} icon={<Package className="h-5 w-5" />} />
        <Kpi label="Stok Tersedia" value={num(active.filter((p) => p.status === "aman").length)} valueTone="green" tone="green" icon={<CircleCheck className="h-5 w-5" />} />
        <Kpi label="Stok Menipis" value={num(active.filter((p) => p.status === "menipis").length)} valueTone="amber" tone="amber" icon={<TriangleAlert className="h-5 w-5" />} />
        <Kpi label="Stok Habis" value={num(active.filter((p) => p.status === "habis").length)} valueTone="red" tone="red" icon={<CircleAlert className="h-5 w-5" />} />
      </div>

      <Card>
        <FilterBar>
          <SearchInput value={q} onChange={(v) => (setQ(v), setPage(1))} placeholder="Cari nama produk atau kode SKU..." className="min-w-[220px] flex-1" />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Kategori:
            <select className={selectCls} value={cat} onChange={(e) => (setCat(e.target.value), setPage(1))} aria-label="Filter kategori">
              <option value="">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Status:
            <select className={selectCls} value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} aria-label="Filter status stok">
              <option value="">Semua Status Stok</option>
              <option value="aman">Stok Aman</option>
              <option value="menipis">Stok Menipis</option>
              <option value="habis">Stok Habis</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </label>
        </FilterBar>
        {prods.loading && <Spinner />}
        {prods.error && (
          <div className="p-4">
            <ErrorBox message={prods.error} onRetry={prods.reload} />
          </div>
        )}
        {prods.data && (
          <>
            <TableWrap>
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className={thCls}>Kode/SKU</th>
                    <th className={thCls}>Nama Produk</th>
                    <th className={thCls}>Kategori</th>
                    <th className={`${thCls} text-right`}>Harga Jual (Rp)</th>
                    <th className={`${thCls} text-right`}>Stok</th>
                    <th className={thCls}>Status</th>
                    <th className={`${thCls} text-right`}>Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.map((p) => (
                    <tr key={p.id} className={p.isActive ? "" : "bg-slate-50 text-slate-500"}>
                      <td className={`${tdCls} tabular-nums`}>{p.sku}</td>
                      <td className={`${tdCls} font-medium text-slate-900`}>{p.name}</td>
                      <td className={tdCls}>{p.categoryName}</td>
                      <td className={`${tdCls} text-right tabular-nums`}>{rupiah(p.price)}</td>
                      <td className={`${tdCls} text-right tabular-nums ${p.stock === 0 ? "font-semibold text-red-600" : ""}`}>{num(p.stock)}</td>
                      <td className={tdCls}>{p.isActive ? <StockBadge status={p.status} /> : <ActiveBadge isActive={false} />}</td>
                      <td className={`${tdCls} whitespace-nowrap text-right`}>
                        <span className="inline-flex items-center gap-2">
                          <EditButton ariaLabel={`Edit ${p.name}`} onClick={() => openEdit(p)} />
                          <DeleteButton ariaLabel={`Hapus ${p.name}`} onClick={() => setDel(p)} />
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length === 0 && <Empty>Tidak ada produk yang cocok dengan filter.</Empty>}
            </TableWrap>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
              <span className="tabular-nums">
                Menampilkan {rows.length} dari {filtered.length} produk
              </span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>
                  Sebelumnya
                </Button>
                <span className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white tabular-nums">{cur}</span>
                <Button size="sm" variant="outline" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>
                  Berikutnya
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      <Modal
        open={!!effectiveForm}
        onClose={closeForm}
        title={effectiveForm?.id ? "Edit Produk" : "Tambah Produk"}
        footer={
          <>
            <Button variant="outline" onClick={closeForm}>
              Batal
            </Button>
            <Button loading={saving} onClick={save}>
              Simpan
            </Button>
          </>
        }
      >
        {effectiveForm && (
          <div className="grid gap-4 sm:grid-cols-2">
            {formError && (
              <div className="sm:col-span-2">
                <ErrorBox message={formError} />
              </div>
            )}
            <Field label="Kode/SKU">
              <input className={inputCls} value={effectiveForm.sku} onChange={(e) => set("sku", e.target.value)} placeholder="BRS-001" />
            </Field>
            <Field label="Barcode (opsional)">
              <input className={inputCls} value={effectiveForm.barcode} onChange={(e) => set("barcode", e.target.value)} placeholder="8991002101" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Nama Produk">
                <input className={inputCls} value={effectiveForm.name} onChange={(e) => set("name", e.target.value)} />
              </Field>
            </div>
            <Field label="Kategori">
              <select className={inputCls} value={effectiveForm.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                <option value="">Pilih kategori</option>
                {categories
                  .filter((c) => c.isActive || String(c.id) === effectiveForm.categoryId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </Field>
            <Field label="Harga Jual (Rp)" hint="Bilangan bulat Rupiah">
              <input className={`${inputCls} tabular-nums`} inputMode="numeric" value={effectiveForm.price ? num(parseMoney(effectiveForm.price)) : ""} onChange={(e) => set("price", e.target.value)} placeholder="0" />
            </Field>
            <Field label="Stok" hint={effectiveForm.id ? "Mengubah stok akan tercatat di Stock Logs." : undefined}>
              <input className={`${inputCls} tabular-nums`} inputMode="numeric" value={effectiveForm.stock} onChange={(e) => set("stock", String(parseMoney(e.target.value)))} />
            </Field>
            <Field label="Batas Stok Menipis">
              <input className={`${inputCls} tabular-nums`} inputMode="numeric" value={effectiveForm.minStock} onChange={(e) => set("minStock", String(parseMoney(e.target.value)))} />
            </Field>
            <Field label="Satuan">
              <input className={inputCls} value={effectiveForm.unit} onChange={(e) => set("unit", e.target.value)} placeholder="pcs" />
            </Field>
            <Field label="Status">
              <select className={inputCls} value={effectiveForm.isActive ? "1" : "0"} onChange={(e) => set("isActive", e.target.value === "1")}>
                <option value="1">Aktif (dijual)</option>
                <option value="0">Nonaktif</option>
              </select>
            </Field>
          </div>
        )}
      </Modal>
      <ConfirmModal
        open={!!del}
        title="Hapus Produk"
        message={`Hapus produk "${del?.name}"? Produk yang sudah pernah terjual tidak dapat dihapus (nonaktifkan saja).`}
        onConfirm={remove}
        onClose={() => setDel(null)}
        loading={deleting}
      />
    </>
  );
}
