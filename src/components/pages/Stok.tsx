"use client";

import { ArrowDown, ArrowUp, CircleAlert, CircleCheck, History, Package, Plus, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { api, useApi } from "@/lib/api";
import { fmtDateTime, num } from "@/lib/format";
import type { CategoryRow, ProductRow, StockLogRow } from "@/lib/types";
import { Badge, Button, Card, Empty, ErrorBox, Field, inputCls, Kpi, Modal, PageHeader, Spinner, StockBadge, TableWrap, TabPills, tdCls, thCls, useToast, selectCls } from "../ui";

type Tab = "semua" | "aman" | "menipis" | "habis";

export function StokScreen({ initialRestockId }: { initialRestockId?: number }) {
  const toast = useToast();
  const prods = useApi<{ items: ProductRow[] }>("/api/products");
  const cats = useApi<{ items: CategoryRow[] }>("/api/categories");
  const logs = useApi<{ logs: StockLogRow[] }>("/api/stock");
  const [tab, setTab] = useState<Tab>("semua");
  const [cat, setCat] = useState("");
  const [modal, setModal] = useState<{ productId: string } | null>(null);
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [autoDismissed, setAutoDismissed] = useState(false);

  const active = useMemo(() => (prods.data?.items ?? []).filter((p) => p.isActive), [prods.data]);

  const autoModal: { productId: string } | null =
    initialRestockId && !autoDismissed && !modal && active.some((p) => p.id === initialRestockId) ? { productId: String(initialRestockId) } : null;
  const shownModal = modal ?? autoModal;

  function closeModal() {
    setModal(null);
    setAutoDismissed(true);
  }

  const count = (s: Tab) => (s === "semua" ? active.length : active.filter((p) => p.status === s).length);
  const rows = active.filter((p) => (tab === "semua" || p.status === tab) && (!cat || String(p.categoryId) === cat));
  const selected = active.find((p) => String(p.id) === shownModal?.productId);

  function openRestock(productId = "") {
    setQty("");
    setNote("");
    setErr(null);
    setModal({ productId });
  }

  async function save() {
    if (!shownModal || saving) return;
    setErr(null);
    const q = parseInt(qty, 10);
    if (!shownModal.productId) return setErr("Pilih produk yang akan di-restock.");
    if (!Number.isInteger(q) || q < 1) return setErr("Jumlah restock harus bilangan bulat minimal 1.");
    setSaving(true);
    try {
      await api("/api/stock", { method: "POST", body: { productId: Number(shownModal.productId), quantity: q, note } });
      toast("Restock berhasil dicatat.");
      closeModal();
      prods.reload();
      logs.reload();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Gagal menyimpan restock.");
    } finally {
      setSaving(false);
    }
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: "semua", label: "Semua" },
    { id: "aman", label: "Stok Aman" },
    { id: "menipis", label: "Stok Menipis" },
    { id: "habis", label: "Stok Habis" },
  ];

  return (
    <>
      <PageHeader
        title="Manajemen Stok"
        subtitle="Pantau ketersediaan barang, kelola batas minimum, dan catat restock harian PT. Makmur Jaya."
        actions={
          <Button onClick={() => openRestock()}>
            <Plus className="h-4 w-4" /> Restock Barang
          </Button>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total SKU Aktif" value={num(count("semua"))} icon={<Package className="h-5 w-5" />} />
        <Kpi label="Stok Aman" value={num(count("aman"))} valueTone="green" tone="green" icon={<CircleCheck className="h-5 w-5" />} />
        <Kpi label="Stok Menipis" value={num(count("menipis"))} valueTone="amber" tone="amber" icon={<TriangleAlert className="h-5 w-5" />} />
        <Kpi label="Stok Habis" value={num(count("habis"))} valueTone="red" tone="red" icon={<CircleAlert className="h-5 w-5" />} />
      </div>

      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <TabPills
            ariaLabel="Filter status stok"
            value={tab}
            onChange={setTab}
            tabs={tabs.map((t) => ({ id: t.id, label: t.id === "semua" ? `${t.label} (${num(count("semua"))})` : t.label }))}
          />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Kategori:
            <select className={selectCls} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter kategori">
              <option value="">Semua Kategori</option>
              {(cats.data?.items ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        {prods.loading && <Spinner />}
        {prods.error && (
          <div className="p-4">
            <ErrorBox message={prods.error} onRetry={prods.reload} />
          </div>
        )}
        {prods.data && (
          <TableWrap>
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className={thCls}>SKU</th>
                  <th className={thCls}>Nama Barang</th>
                  <th className={thCls}>Kategori</th>
                  <th className={`${thCls} text-right`}>Stok Saat Ini</th>
                  <th className={`${thCls} text-right`}>Min. Stok</th>
                  <th className={thCls}>Status</th>
                  <th className={`${thCls} text-right`}>Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td className={`${tdCls} tabular-nums`}>{p.sku}</td>
                    <td className={`${tdCls} font-medium text-slate-900`}>{p.name}</td>
                    <td className={tdCls}>{p.categoryName}</td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums ${p.status === "habis" ? "text-red-600" : p.status === "menipis" ? "text-amber-700" : ""}`}>
                      {num(p.stock)}
                    </td>
                    <td className={`${tdCls} text-right tabular-nums`}>{num(p.minStock)}</td>
                    <td className={tdCls}>
                      <StockBadge status={p.status} />
                    </td>
                    <td className={`${tdCls} text-right`}>
                      <Button size="sm" onClick={() => openRestock(String(p.id))}>
                        <Plus className="h-3.5 w-3.5" /> Restock
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <Empty>Tidak ada barang pada filter ini.</Empty>}
          </TableWrap>
        )}
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <History className="h-5 w-5 text-primary" /> Riwayat Pergerakan Stok (Stock Logs)
          </h2>
          <span className="text-sm text-slate-600">Menampilkan aktivitas masuk &amp; keluar terbaru</span>
        </div>
        {logs.loading && <Spinner />}
        {logs.error && (
          <div className="p-4">
            <ErrorBox message={logs.error} onRetry={logs.reload} />
          </div>
        )}
        {logs.data && (
          <TableWrap>
            <table className="w-full">
              <thead className="bg-slate-50">
                <tr>
                  <th className={thCls}>Tanggal</th>
                  <th className={thCls}>Nama Barang</th>
                  <th className={thCls}>Tipe</th>
                  <th className={`${thCls} text-right`}>Jumlah</th>
                  <th className={`${thCls} text-right`}>Stok Akhir</th>
                  <th className={thCls}>Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {logs.data.logs.map((l) => (
                  <tr key={l.id}>
                    <td className={`${tdCls} whitespace-nowrap tabular-nums`}>{fmtDateTime(l.createdAt)}</td>
                    <td className={`${tdCls} font-medium text-slate-900`}>{l.productName}</td>
                    <td className={tdCls}>
                      {l.type === "masuk" ? (
                        <Badge tone="green">
                          <ArrowDown className="mr-1 h-3 w-3" /> Masuk
                        </Badge>
                      ) : (
                        <Badge tone="red">
                          <ArrowUp className="mr-1 h-3 w-3" /> Keluar
                        </Badge>
                      )}
                    </td>
                    <td className={`${tdCls} text-right font-semibold tabular-nums ${l.type === "masuk" ? "text-secondary" : "text-red-600"}`}>
                      {l.type === "masuk" ? "+" : "-"}
                      {num(l.quantity)}
                    </td>
                    <td className={`${tdCls} text-right tabular-nums`}>{num(l.stockAfter)}</td>
                    <td className={tdCls}>{l.note || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {logs.data.logs.length === 0 && <Empty>Belum ada pergerakan stok.</Empty>}
          </TableWrap>
        )}
      </Card>

      <Modal
        open={!!shownModal}
        onClose={closeModal}
        title="Restock Barang"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Batal
            </Button>
            <Button loading={saving} onClick={save}>
              Simpan Restock
            </Button>
          </>
        }
      >
        {shownModal && (
          <div className="space-y-4">
            {err && <ErrorBox message={err} />}
            <Field label="Produk">
              <select className={inputCls} value={shownModal.productId} onChange={(e) => setModal({ productId: e.target.value })}>
                <option value="">Pilih produk</option>
                {active.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) — stok {p.stock}
                  </option>
                ))}
              </select>
            </Field>
            {selected && (
              <p className="text-sm text-slate-600">
                Stok saat ini: <b className="tabular-nums">{num(selected.stock)}</b> {selected.unit}
              </p>
            )}
            <Field label="Jumlah Masuk">
              <input className={`${inputCls} tabular-nums`} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, "").slice(0, 7))} placeholder="0" />
            </Field>
            <Field label="Catatan">
              <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Mis. Restock dari Supplier PT. Padi Makmur" maxLength={200} />
            </Field>
          </div>
        )}
      </Modal>
    </>
  );
}
