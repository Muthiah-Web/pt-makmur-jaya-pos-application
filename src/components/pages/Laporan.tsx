"use client";

import { Banknote, Calendar, ChartColumn, Download, Printer, Receipt, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { useApi } from "@/lib/api";
import { downloadCsv } from "@/lib/csv";
import { fmtYmd, num, rupiah, todayWib } from "@/lib/format";
import type { ReportData } from "@/lib/types";
import { Button, Card, Empty, ErrorBox, inputCls, Kpi, PageHeader, Spinner, TableWrap, TabPills, tdCls, thCls, useToast, selectCls } from "../ui";

type Period = "hari" | "7hari" | "bulan" | "custom";

function range(p: Period, cFrom: string, cTo: string): { from: string; to: string } {
  const today = todayWib();
  if (p === "hari") return { from: today, to: today };
  if (p === "7hari") return { from: todayWib(-6), to: today };
  if (p === "bulan") return { from: today.slice(0, 8) + "01", to: today };
  return { from: cFrom || today, to: cTo || today };
}

export function LaporanScreen() {
  const toast = useToast();
  const [period, setPeriod] = useState<Period>("bulan");
  const [cFrom, setCFrom] = useState(todayWib(-6));
  const [cTo, setCTo] = useState(todayWib());
  const [tab, setTab] = useState<"harian" | "item">("harian");
  const [filter, setFilter] = useState("");
  const r = range(period, cFrom, cTo);
  const invalid = r.from > r.to;
  const { data, error, loading, reload } = useApi<ReportData>(invalid ? null : `/api/reports?from=${r.from}&to=${r.to}`);

  const t = filter.trim().toLowerCase();
  const daily = useMemo(() => (data?.daily ?? []).filter((d) => !t || d.date.includes(t) || fmtYmd(d.date).toLowerCase().includes(t)), [data, t]);
  const perItem = useMemo(() => (data?.perItem ?? []).filter((i) => !t || i.name.toLowerCase().includes(t) || i.sku.toLowerCase().includes(t) || i.category.toLowerCase().includes(t)), [data, t]);

  function exportCsv() {
    if (!data) return;
    if (tab === "harian") {
      downloadCsv(`laporan-harian_${data.from}_${data.to}.csv`, [
        ["Tanggal", "Jumlah Transaksi", "Item Terjual", "Rata-rata Transaksi (Rp)", "Total Pendapatan (Rp)"],
        ...daily.map((d) => [d.date, d.count, d.items, d.average, d.revenue]),
      ]);
    } else {
      downloadCsv(`laporan-per-item_${data.from}_${data.to}.csv`, [
        ["SKU", "Nama Barang", "Kategori", "Qty Terjual", "Jumlah Transaksi", "Pendapatan Kotor (Rp)"],
        ...perItem.map((i) => [i.sku, i.name, i.category, i.qty, i.txCount, i.revenue]),
      ]);
    }
    toast("File CSV diunduh (dapat dibuka di Excel).");
  }

  const periods: { id: Period; label: string }[] = [
    { id: "hari", label: "Hari Ini" },
    { id: "7hari", label: "7 Hari Terakhir" },
    { id: "bulan", label: "Bulan Ini" },
    { id: "custom", label: "Custom" },
  ];

  return (
    <>
      <PageHeader
        title="Laporan Penjualan"
        subtitle="Ringkasan performa penjualan harian dan per item untuk PT. Makmur Jaya"
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={!data}>
              <Download className="h-4 w-4" /> Ekspor Excel/CSV
            </Button>
            <Button onClick={() => window.print()} disabled={!data}>
              <Printer className="h-4 w-4" /> Cetak Laporan
            </Button>
          </>
        }
      />

      <Card className="no-print mb-6 flex flex-wrap items-center gap-3 p-4">
        <TabPills
          ariaLabel="Periode laporan"
          value={period}
          onChange={setPeriod}
          tabs={periods.map((p) => ({ id: p.id, label: p.label, icon: p.id === "custom" ? <Calendar className="h-4 w-4" /> : undefined }))}
        />
        {period === "custom" && (
          <div className="flex flex-wrap items-center gap-2">
            <input type="date" className={`${selectCls} tabular-nums`} value={cFrom} max={cTo} onChange={(e) => setCFrom(e.target.value)} aria-label="Dari tanggal" />
            <span className="text-slate-500">s/d</span>
            <input type="date" className={`${selectCls} tabular-nums`} value={cTo} min={cFrom} onChange={(e) => setCTo(e.target.value)} aria-label="Sampai tanggal" />
          </div>
        )}
        <span className="ml-auto flex items-center gap-2 text-sm text-slate-600 tabular-nums">
          <Calendar className="h-4 w-4" /> Periode: {fmtYmd(r.from)} – {fmtYmd(r.to)}
        </span>
      </Card>
      {invalid && <ErrorBox message="Tanggal awal tidak boleh setelah tanggal akhir." />}
      {loading && !invalid && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}

      {data && (
        <div className="print-area space-y-6">
          <div className="hidden print:block">
            <h2 className="text-xl font-bold">Laporan Penjualan — PT. Makmur Jaya</h2>
            <p className="text-sm">
              Periode: {fmtYmd(data.from)} – {fmtYmd(data.to)}
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <Kpi label="Total Pendapatan" value={rupiah(data.summary.revenue)} icon={<Banknote className="h-5 w-5" />} tone="green" hint="Setelah diskon transaksi" />
            <Kpi label="Total Transaksi" value={num(data.summary.count)} icon={<Receipt className="h-5 w-5" />} hint={`${num(data.summary.itemsSold)} item terjual`} />
            <Kpi label="Rata-rata Nilai Transaksi" value={rupiah(data.summary.average)} icon={<ChartColumn className="h-5 w-5" />} tone="amber" />
          </div>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
              <TabPills
                ariaLabel="Jenis rekap laporan"
                value={tab}
                onChange={setTab}
                tabs={[
                  { id: "harian", label: "Rekap Penjualan Harian" },
                  { id: "item", label: "Rekap Penjualan Per Item" },
                ]}
              />
              <div className="no-print relative">
                <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input className={`${inputCls} w-64 pl-9`} placeholder="Filter data tabel..." value={filter} onChange={(e) => setFilter(e.target.value)} />
              </div>
            </div>
            <TableWrap>
              {tab === "harian" ? (
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className={thCls}>Tanggal</th>
                      <th className={`${thCls} text-right`}>Jumlah Transaksi</th>
                      <th className={`${thCls} text-right`}>Item Terjual</th>
                      <th className={`${thCls} text-right`}>Rata-rata Transaksi</th>
                      <th className={`${thCls} text-right`}>Total Pendapatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {daily.map((d) => (
                      <tr key={d.date}>
                        <td className={tdCls}>{fmtYmd(d.date)}</td>
                        <td className={`${tdCls} text-right tabular-nums`}>{num(d.count)}</td>
                        <td className={`${tdCls} text-right tabular-nums`}>{num(d.items)}</td>
                        <td className={`${tdCls} text-right tabular-nums`}>{rupiah(d.average)}</td>
                        <td className={`${tdCls} text-right font-semibold text-slate-900 tabular-nums`}>{rupiah(d.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className={thCls}>SKU</th>
                      <th className={thCls}>Nama Barang</th>
                      <th className={thCls}>Kategori</th>
                      <th className={`${thCls} text-right`}>Qty Terjual</th>
                      <th className={`${thCls} text-right`}>Jml Transaksi</th>
                      <th className={`${thCls} text-right`}>Pendapatan Kotor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {perItem.map((i) => (
                      <tr key={i.sku}>
                        <td className={`${tdCls} tabular-nums`}>{i.sku}</td>
                        <td className={`${tdCls} font-medium text-slate-900`}>{i.name}</td>
                        <td className={tdCls}>{i.category}</td>
                        <td className={`${tdCls} text-right tabular-nums`}>{num(i.qty)}</td>
                        <td className={`${tdCls} text-right tabular-nums`}>{num(i.txCount)}</td>
                        <td className={`${tdCls} text-right font-semibold text-slate-900 tabular-nums`}>{rupiah(i.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {(tab === "harian" ? daily.length : perItem.length) === 0 && <Empty>Tidak ada data penjualan pada periode/filter ini.</Empty>}
            </TableWrap>
            {tab === "item" && <p className="border-t border-slate-200 px-4 py-2 text-xs text-slate-500">Pendapatan kotor per item dihitung sebelum diskon tambahan pada transaksi.</p>}
          </Card>
        </div>
      )}
    </>
  );
}
