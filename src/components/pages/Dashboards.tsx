"use client";

import { ArrowRight, Banknote, Calculator, Calendar, ChevronRight, ClipboardList, FileText, PackagePlus, Plus, Receipt, TriangleAlert, UserCog, Wallet, Zap, Package, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useApi } from "@/lib/api";
import { cartActions } from "@/lib/cart";
import { dayShort, fmtTime, longDateWib, num, rupiah, shiftLabel } from "@/lib/format";
import type { AdminDashboard, KasirDashboard } from "@/lib/types";
import { Badge, buttonCls, Card, ErrorBox, Kpi, PageHeader, Spinner, StockBadge, thCls, tdCls, useToast, TableWrap, Empty } from "../ui";

function jt(v: number): string {
  if (v < 1_000_000) return num(v);
  const tenths = Math.round(v / 100_000);
  return `${Math.floor(tenths / 10)},${tenths % 10} jt`;
}

export function AdminDashboardView() {
  const { data, error, loading, reload } = useApi<AdminDashboard>("/api/dashboard");

  return (
    <>
      <PageHeader
        title="Dashboard Admin"
        subtitle="Ringkasan operasional harian dan status inventaris PT. Makmur Jaya."
        actions={
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
            <Calendar className="h-4 w-4 text-secondary" /> {longDateWib()}
          </span>
        }
      />
      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi
              label="Omzet Hari Ini"
              value={rupiah(data.todayRevenue)}
              icon={<Banknote className="h-5 w-5" />}
              badge={
                data.yesterdayRevenue > 0 ? (
                  <Badge tone={data.todayRevenue >= data.yesterdayRevenue ? "green" : "red"}>
                    {data.todayRevenue >= data.yesterdayRevenue ? "+" : ""}
                    {Math.round(((data.todayRevenue - data.yesterdayRevenue) * 100) / data.yesterdayRevenue)}%
                  </Badge>
                ) : undefined
              }
              hint="dibanding kemarin"
            />
            <Kpi label="Jumlah Transaksi" value={num(data.todayCount)} icon={<Receipt className="h-5 w-5" />} tone="green" hint="Struk selesai hari ini" />
            <Kpi
              label="Produk Stok Menipis"
              value={num(data.lowStockCount)}
              icon={<TriangleAlert className="h-5 w-5" />}
              tone="amber"
              badge={<Badge tone="amber">Perlu Restock</Badge>}
              hint={`${num(data.outOfStockCount)} produk stok habis`}
            />
            <Kpi label="Total Produk Aktif" value={num(data.activeProducts)} icon={<Package className="h-5 w-5" />} tone="slate" hint="SKU tersedia di katalog" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-6 lg:col-span-2">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Penjualan 7 Hari Terakhir</h2>
                  <p className="text-sm text-slate-600">Total omzet harian dalam Rupiah (jt)</p>
                </div>
                <span className="flex items-center gap-2 text-xs text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-sm bg-primary" /> Omzet Harian
                </span>
              </div>
              <SalesChart chart={data.chart} />
              <ChartLabels chart={data.chart} />
            </Card>

            <Card className="p-6">
              <h2 className="text-lg font-semibold">Pintasan Cepat</h2>
              <p className="mb-4 text-sm text-slate-600">Akses langsung modul utama admin</p>
              <div className="space-y-3">
                {[
                  { href: "/produk?baru=1", t: "Tambah Produk", d: "Input SKU & harga baru", icon: Plus, c: "bg-blue-100 text-primary" },
                  { href: "/stok", t: "Restock Barang", d: "Catat pasokan supplier", icon: PackagePlus, c: "bg-amber-100 text-amber-800" },
                  { href: "/laporan", t: "Laporan Penjualan", d: "Rekap harian & bulanan", icon: FileText, c: "bg-green-100 text-secondary" },
                  { href: "/pengguna", t: "Kelola Pengguna", d: "Atur akses kasir & staf", icon: UserCog, c: "bg-slate-100 text-slate-600" },
                ].map((s) => (
                  <Link key={s.t} href={s.href} className="flex items-center gap-3 rounded-lg border border-slate-200 p-3 transition-colors hover:border-primary hover:bg-slate-50">
                    <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${s.c}`}>
                      <s.icon className="h-5 w-5" />
                    </span>
                    <span className="flex-1">
                      <span className="block text-sm font-semibold">{s.t}</span>
                      <span className="block text-xs text-slate-600">{s.d}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  </Link>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-6">
              <div>
                <h2 className="text-lg font-semibold">Aktivitas &amp; Stok Kritis</h2>
                <p className="text-sm text-slate-600">Daftar barang toko kelontong yang memerlukan perhatian segera</p>
              </div>
              <Link href="/stok" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                Lihat Semua Stok <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <TableWrap>
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className={thCls}>Nama Produk</th>
                    <th className={thCls}>Kategori</th>
                    <th className={`${thCls} text-right`}>Harga Jual</th>
                    <th className={`${thCls} text-right`}>Sisa Stok</th>
                    <th className={thCls}>Status</th>
                    <th className={`${thCls} text-right`}>Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.critical.map((p) => (
                    <tr key={p.id}>
                      <td className={`${tdCls} font-medium text-slate-900`}>{p.name}</td>
                      <td className={tdCls}>{p.categoryName}</td>
                      <td className={`${tdCls} text-right tabular-nums`}>{rupiah(p.price)}</td>
                      <td className={`${tdCls} text-right tabular-nums ${p.stock === 0 ? "font-semibold text-red-600" : ""}`}>
                        {num(p.stock)} {p.unit}
                      </td>
                      <td className={tdCls}>
                        <StockBadge status={p.status} />
                      </td>
                      <td className={`${tdCls} text-right`}>
                        <Link href={`/stok?restock=${p.id}`} className={buttonCls("primary", "sm")}>
                          Restock
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {data.critical.length === 0 && <Empty>Semua stok aman. 🎉</Empty>}
            </TableWrap>
          </Card>
        </div>
      )}
    </>
  );
}

function SalesChart({ chart }: { chart: AdminDashboard["chart"] }) {
  const max = Math.max(1, ...chart.map((c) => c.revenue));
  return (
    <div className="mt-6 flex h-64 items-end gap-3 border-b border-slate-200 pb-0 sm:gap-5">
      {chart.map((c, i) => {
        const last = i === chart.length - 1;
        const h = Math.max(2, Math.round((c.revenue / max) * 100));
        return (
          <div key={c.date} className="flex h-full flex-1 flex-col items-center justify-end" title={`${c.date}: ${rupiah(c.revenue)} (${c.count} transaksi)`}>
            <span className="mb-1 text-[11px] font-medium text-slate-600 tabular-nums">{jt(c.revenue)}</span>
            <div className={`w-full rounded-t-md ${last ? "bg-primary" : "bg-blue-100"}`} style={{ height: `${h}%`, maxHeight: "85%" }} />
          </div>
        );
      })}
    </div>
  );
}

export function ChartLabels({ chart }: { chart: AdminDashboard["chart"] }) {
  return (
    <div className="mt-2 flex gap-3 sm:gap-5">
      {chart.map((c, i) => (
        <span key={c.date} className={`flex-1 text-center text-xs ${i === chart.length - 1 ? "font-semibold text-primary" : "text-slate-600"}`}>
          {i === chart.length - 1 ? "Hari Ini" : dayShort(c.date)}
        </span>
      ))}
    </div>
  );
}

export function KasirDashboardView({ name }: { name: string }) {
  const { data, error, loading, reload } = useApi<KasirDashboard>("/api/dashboard");
  const toast = useToast();
  const sh = shiftLabel(data?.shift ?? "Pagi");

  return (
    <div className="space-y-6">
      <Card className="flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-secondary">
            <span className="h-2 w-2 rounded-full bg-secondary" /> {sh.name} Aktif • {sh.hours}
          </span>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Selamat Bertugas, {name}</h1>
          <p className="mt-1 max-w-xl text-sm text-slate-600">Pantau ringkasan penjualan shift hari ini dan mulai transaksi pelanggan dengan cepat.</p>
        </div>
        <Link href="/pos" className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-hover">
          <Calculator className="h-5 w-5" /> Buka Layar POS / Mulai Transaksi Baru
        </Link>
      </Card>

      {loading && <Spinner />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <Kpi label="Total Penjualan Shift" value={rupiah(data.todayRevenue)} icon={<Banknote className="h-5 w-5" />} hint={<span className="inline-flex items-center gap-1 text-secondary"><TrendingUp className="h-3.5 w-3.5" /> Tercatat hari ini</span>} />
            <Kpi label="Transaksi Selesai" value={num(data.todayCount)} icon={<Receipt className="h-5 w-5" />} tone="green" hint="Nota berhasil diproses" />
            <Kpi label="Metode Tunai" value={`${data.cashPercent}%`} icon={<Wallet className="h-5 w-5" />} tone="slate" hint="Seluruh pembayaran lunas tunai" />
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-2">
              <div className="flex items-center justify-between border-b border-slate-200 p-5">
                <div>
                  <h2 className="text-lg font-semibold">Produk Cepat / Populer</h2>
                  <p className="text-sm text-slate-600">Item paling sering dibeli di toko kelontong</p>
                </div>
                <Zap className="h-5 w-5 text-slate-500" />
              </div>
              <ul className="divide-y divide-slate-200">
                {data.popular.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-primary">
                      <Package className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{p.name}</p>
                      <p className="text-xs text-slate-600">
                        {p.categoryName} • Stok: {num(p.stock)}
                      </p>
                    </div>
                    <span className="text-sm font-medium tabular-nums">{rupiah(p.price)}</span>
                    <button
                      type="button"
                      aria-label={`Tambah ${p.name} ke keranjang`}
                      disabled={p.stock <= 0}
                      onClick={() => {
                        const r = cartActions.add(p);
                        toast(r.ok ? `${p.name} ditambahkan ke keranjang.` : r.message, r.ok ? "success" : "error");
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-primary hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="lg:col-span-3">
              <div className="flex items-center justify-between border-b border-slate-200 p-5">
                <div>
                  <h2 className="text-lg font-semibold">Status Transaksi Terakhir</h2>
                  <p className="text-sm text-slate-600">Riwayat nota terbaru Anda</p>
                </div>
                <Link href="/transaksi" className="text-sm font-medium text-primary hover:underline">
                  Lihat Semua
                </Link>
              </div>
              <TableWrap>
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className={thCls}>Nomor Nota</th>
                      <th className={thCls}>Waktu</th>
                      <th className={thCls}>Pelanggan</th>
                      <th className={`${thCls} text-right`}>Total</th>
                      <th className={thCls}>Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {data.recent.map((t) => (
                      <tr key={t.id}>
                        <td className={`${tdCls} font-semibold text-primary tabular-nums`}>#{t.invoiceNo}</td>
                        <td className={`${tdCls} tabular-nums`}>{fmtTime(t.createdAt)}</td>
                        <td className={tdCls}>{t.customerName}</td>
                        <td className={`${tdCls} text-right font-medium tabular-nums`}>{rupiah(t.total)}</td>
                        <td className={tdCls}>
                          <Badge tone="green">Lunas</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.recent.length === 0 && (
                  <Empty>
                    <ClipboardList className="mx-auto mb-2 h-6 w-6 text-slate-400" />
                    Belum ada transaksi. Mulai transaksi pertama Anda.
                  </Empty>
                )}
              </TableWrap>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
