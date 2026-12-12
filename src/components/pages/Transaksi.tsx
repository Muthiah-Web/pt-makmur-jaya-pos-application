"use client";

import { Banknote, Download, Receipt, ShoppingBasket } from "lucide-react";
import { useEffect, useState } from "react";
import { api, useApi } from "@/lib/api";
import { downloadCsv } from "@/lib/csv";
import { fmtDateTime, num, rupiah } from "@/lib/format";
import type { TransactionDetail, TransactionRow } from "@/lib/types";
import { ReceiptModal } from "../Receipt";
import { Badge, Button, Card, Empty, ErrorBox, inputCls, Kpi, PageHeader, SearchInput, Spinner, TableWrap, tdCls, thCls, useToast } from "../ui";

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function TransaksiScreen({ isAdmin }: { isAdmin: boolean }) {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const dq = useDebounced(q);
  const params = new URLSearchParams();
  if (dq.trim()) params.set("q", dq.trim());
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const { data, error, loading, reload } = useApi<{ items: TransactionRow[] }>(`/api/transactions?${params.toString()}`);
  const [detail, setDetail] = useState<TransactionDetail | null>(null);
  const [opening, setOpening] = useState<number | null>(null);

  const items = data?.items ?? [];
  const total = items.reduce((a, t) => a + t.total, 0);
  const avg = items.length ? Math.floor(total / items.length) : 0;

  async function open(id: number) {
    setOpening(id);
    try {
      const r = await api<{ item: TransactionDetail }>(`/api/transactions/${id}`);
      setDetail(r.item);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Gagal memuat detail transaksi.", "error");
    } finally {
      setOpening(null);
    }
  }

  function exportCsv() {
    if (!items.length) return toast("Tidak ada data untuk diekspor.", "error");
    downloadCsv("riwayat-transaksi.csv", [
      ["Nomor Nota", "Tanggal/Waktu", "Kasir", "Pelanggan", "Jumlah Item", "Subtotal (Rp)", "Diskon (Rp)", "Total (Rp)", "Bayar Tunai (Rp)", "Kembalian (Rp)"],
      ...items.map((t) => [t.invoiceNo, fmtDateTime(t.createdAt), t.cashierName, t.customerName, t.itemCount, t.subtotal, t.discountAmount, t.total, t.amountPaid, t.changeAmount]),
    ]);
  }

  return (
    <>
      <PageHeader
        title="Riwayat Transaksi"
        subtitle={`Daftar transaksi selesai, rincian pembayaran tunai, dan cetak ulang struk belanja PT. Makmur Jaya.${isAdmin ? "" : " (Hanya transaksi Anda)"}`}
        actions={
          <Button variant="outline" onClick={exportCsv}>
            <Download className="h-4 w-4" /> Ekspor CSV
          </Button>
        }
      />
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Kpi label="Total Transaksi Selesai" value={`${num(items.length)} Transaksi`} icon={<Receipt className="h-5 w-5" />} />
        <Kpi label="Total Pendapatan Tunai" value={rupiah(total)} icon={<Banknote className="h-5 w-5" />} tone="green" />
        <Kpi label="Rata-rata Nilai Belanja" value={rupiah(avg)} icon={<ShoppingBasket className="h-5 w-5" />} tone="slate" />
      </div>

      <Card className="mb-6 p-4">
        <div className="grid gap-3 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
          <label className="block text-sm text-slate-700">
            Cari Nomor Nota / Kasir / Pelanggan
            <SearchInput value={q} onChange={setQ} placeholder="Contoh: MJ-20250512-0001, Budi, atau Pelanggan Umum" className="mt-1" />
          </label>
          <label className="block text-sm text-slate-700">
            Dari Tanggal
            <input type="date" className={`${inputCls} mt-1`} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="block text-sm text-slate-700">
            Sampai Tanggal
            <input type="date" className={`${inputCls} mt-1`} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
          </label>
          <Button variant="outline" onClick={() => (setQ(""), setFrom(""), setTo(""))}>
            Reset Filter
          </Button>
        </div>
      </Card>

      <Card>
        {loading && <Spinner />}
        {error && (
          <div className="p-4">
            <ErrorBox message={error} onRetry={reload} />
          </div>
        )}
        {data && (
          <>
            <TableWrap>
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className={thCls}>Nomor Nota</th>
                    <th className={thCls}>Tanggal/Waktu</th>
                    <th className={thCls}>Kasir</th>
                    <th className={thCls}>Pelanggan</th>
                    <th className={`${thCls} text-right`}>Total (Rp)</th>
                    <th className={`${thCls} text-right`}>Bayar Tunai (Rp)</th>
                    <th className={`${thCls} text-right`}>Kembalian (Rp)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {items.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className={tdCls}>
                        <button type="button" onClick={() => open(t.id)} disabled={opening === t.id} className="font-semibold text-primary tabular-nums hover:underline">
                          #{t.invoiceNo}
                        </button>
                      </td>
                      <td className={`${tdCls} whitespace-nowrap tabular-nums`}>{fmtDateTime(t.createdAt)}</td>
                      <td className={tdCls}>{t.cashierName}</td>
                      <td className={tdCls}>{t.customerName}</td>
                      <td className={`${tdCls} text-right font-semibold text-slate-900 tabular-nums`}>{rupiah(t.total)}</td>
                      <td className={`${tdCls} text-right tabular-nums`}>{rupiah(t.amountPaid)}</td>
                      <td className={`${tdCls} text-right text-secondary tabular-nums`}>{rupiah(t.changeAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {items.length === 0 && <Empty>Tidak ada transaksi yang cocok dengan filter.</Empty>}
            </TableWrap>
            <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
              <span className="tabular-nums">Menampilkan {items.length} transaksi (maks. 500 terbaru)</span>
              <Badge tone="green">Semua Transaksi Selesai</Badge>
            </div>
          </>
        )}
      </Card>
      <ReceiptModal tx={detail} onClose={() => setDetail(null)} title={detail ? `Detail Transaksi #${detail.invoiceNo}` : "Detail Transaksi"} />
    </>
  );
}
