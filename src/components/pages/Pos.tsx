"use client";

import { ArrowLeft, CheckCircle2, CircleAlert, Minus, PlusCircle, Plus, ScanBarcode, ShoppingCart, Trash2, User, Banknote, Plus as PlusIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, useApi } from "@/lib/api";
import { cartActions, cartTotals, useCart } from "@/lib/cart";
import { num, parseMoney, rupiah } from "@/lib/format";
import type { CategoryRow, CustomerRow, ProductRow, TransactionDetail } from "@/lib/types";
import { ReceiptModal } from "../Receipt";
import { Button, Card, ErrorBox, Field, inputCls, Modal, Spinner, StockBadge, thCls, tdCls, useToast, TableWrap } from "../ui";

function CustomerSelect({ customers, value, onChange }: { customers: CustomerRow[]; value: number | null; onChange: (v: number | null) => void }) {
  const def = customers.find((c) => c.isDefault);
  return (
    <div className="relative">
      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
      <select
        className={`${inputCls} appearance-none pl-9`}
        value={value ?? def?.id ?? ""}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
        aria-label="Pelanggan"
      >
        {!def && <option value="">Pelanggan Umum</option>}
        {customers
          .filter((c) => c.isActive)
          .map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
      </select>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layar POS                                                           */
/* ------------------------------------------------------------------ */

export function PosScreen({ initialQ = "" }: { initialQ?: string }) {
  const router = useRouter();
  const toast = useToast();
  const cart = useCart();
  const prods = useApi<{ items: ProductRow[] }>("/api/products");
  const cats = useApi<{ items: CategoryRow[] }>("/api/categories");
  const custs = useApi<{ items: CustomerRow[] }>("/api/customers");
  const [q, setQ] = useState(initialQ);
  const [catId, setCatId] = useState<number | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanValue, setScanValue] = useState("");
  const [scanMsg, setScanMsg] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const products = prods.data?.items;

  useEffect(() => {
    if (products) cartActions.sync(products);
  }, [products]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (products ?? []).filter(
      (p) =>
        p.isActive &&
        (catId === null || p.categoryId === catId) &&
        (!term || p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term) || p.barcode.toLowerCase().includes(term)),
    );
  }, [products, q, catId]);

  const totals = cartTotals(cart);

  function addProduct(p: ProductRow) {
    const r = cartActions.add(p);
    if (!r.ok) toast(r.message, "error");
  }

  function findExact(code: string): ProductRow | undefined {
    const c = code.trim().toLowerCase();
    if (!c) return undefined;
    return (products ?? []).find((p) => p.isActive && (p.sku.toLowerCase() === c || p.barcode.toLowerCase() === c));
  }

  function onSearchEnter() {
    const exact = findExact(q);
    if (exact) {
      addProduct(exact);
      setQ("");
    } else if (list.length === 1) {
      addProduct(list[0]);
      setQ("");
    }
  }

  function onScanSubmit(e: React.FormEvent) {
    e.preventDefault();
    const p = findExact(scanValue);
    if (!p) {
      setScanMsg(`SKU/barcode "${scanValue.trim()}" tidak ditemukan.`);
      return;
    }
    const r = cartActions.add(p);
    setScanMsg(r.ok ? `✓ ${p.name} ditambahkan.` : r.message);
    setScanValue("");
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="min-w-0">
        <div className="mb-4 flex gap-3">
          <div className="relative flex-1">
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), onSearchEnter())}
              placeholder="Cari nama produk atau scan barcode SKU (misal: 8991002101)"
              className={`${inputCls} py-2.5 pl-3`}
              aria-label="Cari produk"
            />
          </div>
          <Button variant="outline" onClick={() => (setScanOpen(true), setScanMsg(null))}>
            <ScanBarcode className="h-4 w-4" /> Scan SKU
          </Button>
        </div>

        <div className="mb-4 flex gap-2 overflow-x-auto border-b border-slate-200 pb-3">
          {[{ id: null as number | null, name: "Semua" }, ...(cats.data?.items.filter((c) => c.isActive) ?? [])].map((c) => (
            <button
              key={c.id ?? "all"}
              type="button"
              onClick={() => setCatId(c.id)}
              className={`shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                catId === c.id ? "bg-primary text-white shadow-sm" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {prods.loading && <Spinner />}
        {prods.error && <ErrorBox message={prods.error} onRetry={prods.reload} />}
        {products && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 2xl:grid-cols-4">
            {list.map((p) => {
              const out = p.stock <= 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={out}
                  onClick={() => addProduct(p)}
                  className={`flex min-h-[150px] flex-col rounded-xl border p-3 text-left transition-shadow ${
                    out ? "cursor-not-allowed border-slate-200 bg-slate-100 opacity-70" : "border-slate-200 bg-white hover:border-primary hover:shadow-md"
                  }`}
                  aria-label={out ? `${p.name} stok habis` : `Tambah ${p.name}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] text-slate-600 tabular-nums">{p.barcode || p.sku}</span>
                    <span className="flex flex-col items-end gap-0.5">
                      <StockBadge status={p.status} />
                      <span className="text-[11px] text-slate-600 tabular-nums">Sisa {num(p.stock)}</span>
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 flex-1 text-sm font-semibold text-slate-900">{p.name}</p>
                  <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                    <span className="text-base font-bold text-primary tabular-nums">{rupiah(p.price)}</span>
                    {!out && <PlusCircle className="h-5 w-5 text-primary" />}
                  </div>
                </button>
              );
            })}
            {list.length === 0 && <p className="col-span-full py-10 text-center text-sm text-slate-500">Produk tidak ditemukan.</p>}
          </div>
        )}
      </div>

      {/* Panel Keranjang */}
      <Card className="h-fit xl:sticky xl:top-20">
        <div className="flex items-center justify-between px-5 pt-5">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <ShoppingCart className="h-5 w-5 text-primary" /> Keranjang Belanja
          </h2>
          {cart.items.length > 0 && (
            <button type="button" onClick={() => cartActions.clear()} className="text-sm font-medium text-red-600 hover:underline">
              Kosongkan
            </button>
          )}
        </div>
        <div className="border-b border-slate-200 px-5 pb-4 pt-3">
          <p className="mb-1.5 text-xs text-slate-600">Pelanggan</p>
          <CustomerSelect customers={custs.data?.items ?? []} value={cart.customerId} onChange={(v) => cartActions.setCustomer(v)} />
        </div>

        <div className="max-h-[40vh] min-h-[120px] space-y-2 overflow-y-auto p-4">
          {cart.items.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Keranjang masih kosong. Pilih produk di sebelah kiri.</p>}
          {cart.items.map((i) => (
            <div key={i.productId} className="rounded-lg border border-slate-200 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{i.name}</p>
                  <p className="text-xs text-slate-600 tabular-nums">
                    {rupiah(i.price)} × {i.quantity}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button type="button" aria-label="Kurangi" onClick={() => cartActions.setQty(i.productId, i.quantity - 1)} className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 hover:bg-slate-50">
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold tabular-nums">{i.quantity}</span>
                  <button
                    type="button"
                    aria-label="Tambah"
                    disabled={i.quantity >= i.maxStock}
                    title={i.quantity >= i.maxStock ? `Maksimal stok tersedia: ${i.maxStock}` : undefined}
                    onClick={() => {
                      const r = cartActions.setQty(i.productId, i.quantity + 1);
                      if (!r.ok) toast(r.message, "error");
                    }}
                    className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-2 border-t border-slate-200 p-5">
          <div className="flex justify-between text-sm text-slate-600">
            <span>Total Item</span>
            <span className="tabular-nums">{num(totals.pieces)} item</span>
          </div>
          <div className="flex justify-between text-sm text-slate-600">
            <span>Subtotal</span>
            <span className="tabular-nums">{rupiah(totals.subtotal)}</span>
          </div>
          <div className="flex items-end justify-between border-t border-slate-200 pt-3">
            <span className="font-semibold">Total Bayar</span>
            <span className="text-3xl font-bold text-primary tabular-nums">{rupiah(totals.subtotal)}</span>
          </div>
          <Button variant="secondary" size="lg" className="w-full" disabled={cart.items.length === 0} onClick={() => router.push("/pos/checkout")}>
            <Banknote className="h-5 w-5" /> Proses Pembayaran Tunai
          </Button>
        </div>
      </Card>

      <Modal open={scanOpen} onClose={() => setScanOpen(false)} title="Scan SKU / Barcode" size="sm">
        <form onSubmit={onScanSubmit} className="space-y-3">
          <p className="text-sm text-slate-600">Arahkan barcode scanner (mode keyboard) ke kolom ini, atau ketik SKU/barcode lalu tekan Enter.</p>
          <input autoFocus value={scanValue} onChange={(e) => setScanValue(e.target.value)} placeholder="Contoh: 8991002101 atau BRS-001" className={inputCls} />
          {scanMsg && <p className={`text-sm ${scanMsg.startsWith("✓") ? "text-secondary" : "text-red-600"}`}>{scanMsg}</p>}
          <Button type="submit" className="w-full">
            Tambah ke Keranjang
          </Button>
        </form>
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Keranjang & Pembayaran Tunai                                        */
/* ------------------------------------------------------------------ */

export function CheckoutScreen() {
  const router = useRouter();
  const toast = useToast();
  const cart = useCart();
  const prods = useApi<{ items: ProductRow[] }>("/api/products");
  const custs = useApi<{ items: CustomerRow[] }>("/api/customers");
  const [paid, setPaid] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<TransactionDetail | null>(null);
  const [discText, setDiscText] = useState(cart.discountValue ? String(cart.discountValue) : "");

  useEffect(() => {
    if (prods.data) cartActions.sync(prods.data.items);
  }, [prods.data]);

  const t = cartTotals(cart);
  const paidNum = parseMoney(paid);
  const short = paidNum < t.total ? t.total - paidNum : 0;
  const change = paidNum >= t.total ? paidNum - t.total : 0;
  const canPay = cart.items.length > 0 && t.total >= 0 && paidNum >= t.total && !saving;

  function setDiscount(type: "nominal" | "percent", text: string) {
    let v = parseMoney(text);
    if (type === "percent" && v > 100) v = 100;
    setDiscText(v ? String(v) : "");
    cartActions.setDiscount(type, v);
  }

  async function pay() {
    if (!canPay) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api<{ item: TransactionDetail }>("/api/transactions", {
        method: "POST",
        body: {
          customerId: cart.customerId,
          items: cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          discountType: cart.discountType,
          discountValue: cart.discountValue,
          amountPaid: paidNum,
        },
      });
      cartActions.clear();
      setDone(res.item);
      toast(`Transaksi ${res.item.invoiceNo} berhasil disimpan.`);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Gagal menyimpan transaksi.";
      setError(msg);
      prods.reload(); // stok mungkin berubah
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <p className="mb-1 text-sm text-slate-600">
        <Link href="/pos" className="hover:underline">
          Kasir (POS)
        </Link>{" "}
        <span className="mx-1">›</span> <span className="font-medium text-primary">Keranjang Belanja &amp; Pembayaran</span>
      </p>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">Keranjang Belanja &amp; Pembayaran Tunai</h1>
        <span className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600">No. struk dibuat otomatis saat pembayaran</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <Card className="h-fit">
          <div className="flex items-center justify-between border-b border-slate-200 p-5">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <ShoppingCart className="h-5 w-5 text-primary" /> Daftar Barang Terpilih
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-primary">
                {t.itemCount} Item ({t.pieces} pcs)
              </span>
            </h2>
            <Link href="/pos" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50">
              <PlusIcon className="h-4 w-4" /> Tambah Barang
            </Link>
          </div>
          {cart.items.length === 0 ? (
            <div className="px-4 py-14 text-center text-sm text-slate-500">
              Keranjang kosong.{" "}
              <Link href="/pos" className="font-medium text-primary underline">
                <ArrowLeft className="inline h-3.5 w-3.5" /> Kembali ke Layar POS
              </Link>
            </div>
          ) : (
            <TableWrap>
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className={thCls}>Nama Barang</th>
                    <th className={`${thCls} text-right`}>Harga Satuan</th>
                    <th className={`${thCls} text-center`}>Kuantitas</th>
                    <th className={`${thCls} text-right`}>Subtotal</th>
                    <th className={thCls} />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {cart.items.map((i) => (
                    <tr key={i.productId}>
                      <td className={tdCls}>
                        <p className="font-semibold text-slate-900">{i.name}</p>
                        <p className="text-xs text-slate-600">
                          SKU: {i.sku} • {i.categoryName}
                        </p>
                      </td>
                      <td className={`${tdCls} text-right tabular-nums`}>{rupiah(i.price)}</td>
                      <td className={tdCls}>
                        <div className="flex items-center justify-center gap-1">
                          <button type="button" aria-label="Kurangi" onClick={() => cartActions.setQty(i.productId, i.quantity - 1)} className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 hover:bg-slate-50">
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="w-10 text-center text-sm font-semibold tabular-nums">{i.quantity}</span>
                          <button
                            type="button"
                            aria-label="Tambah"
                            disabled={i.quantity >= i.maxStock}
                            onClick={() => {
                              const r = cartActions.setQty(i.productId, i.quantity + 1);
                              if (!r.ok) toast(r.message, "error");
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-1 text-center text-xs text-slate-500 tabular-nums">Maks: {num(i.maxStock)}</p>
                      </td>
                      <td className={`${tdCls} text-right font-semibold text-slate-900 tabular-nums`}>{rupiah(i.price * i.quantity)}</td>
                      <td className={tdCls}>
                        <button type="button" aria-label={`Hapus ${i.name}`} onClick={() => cartActions.remove(i.productId)} className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>

        <Card className="h-fit p-5">
          <h2 className="flex items-center gap-2 border-b border-slate-200 pb-3 text-lg font-semibold">
            <Banknote className="h-5 w-5 text-primary" /> Ringkasan Pembayaran
          </h2>
          <div className="mt-4 space-y-4">
            <Field label="Pelanggan">
              <CustomerSelect customers={custs.data?.items ?? []} value={cart.customerId} onChange={(v) => cartActions.setCustomer(v)} />
            </Field>

            <Field label="Diskon Tambahan" hint={cart.discountType === "percent" ? "Persen bulat 0–100 dari subtotal." : "Nominal Rupiah, maksimal sebesar subtotal."}>
              <div className="flex gap-2">
                <div className="flex overflow-hidden rounded-lg border border-slate-300 text-sm font-medium">
                  {(["nominal", "percent"] as const).map((ty) => (
                    <button
                      key={ty}
                      type="button"
                      onClick={() => setDiscount(ty, discText)}
                      className={`px-3 py-2 tabular-nums transition-colors ${cart.discountType === ty ? "bg-primary text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
                    >
                      {ty === "nominal" ? "Rp" : "%"}
                    </button>
                  ))}
                </div>
                <input inputMode="numeric" value={discText} onChange={(e) => setDiscount(cart.discountType, e.target.value)} placeholder="0" className={`${inputCls} text-right tabular-nums`} aria-label="Nilai diskon" />
              </div>
            </Field>

            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex justify-between">
                <span>Subtotal Keseluruhan</span>
                <span className="tabular-nums">{rupiah(t.subtotal)}</span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Diskon</span>
                <span className="tabular-nums">- {rupiah(t.discountAmount)}</span>
              </div>
              <div className="flex items-end justify-between border-t border-slate-200 pt-3">
                <span className="font-semibold">Total Akhir</span>
                <span className="text-3xl font-bold text-primary tabular-nums">{rupiah(t.total)}</span>
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-sm font-medium text-slate-700">Metode Pembayaran</p>
              <div className="flex items-center gap-2 rounded-lg border-2 border-primary bg-blue-50 px-3 py-2 text-sm font-medium text-primary">
                <Banknote className="h-4 w-4" /> Tunai
                <span className="ml-auto text-xs font-normal text-slate-500">Hanya pembayaran tunai yang tersedia</span>
              </div>
            </div>

            <Field label="Uang Diterima (Rp)">
              <div className={`flex items-center rounded-lg border-2 px-3 ${short > 0 && paid ? "border-red-600" : "border-slate-300"} bg-white focus-within:border-primary`}>
                <span className="text-sm text-slate-600">Rp</span>
                <input
                  inputMode="numeric"
                  value={paid ? num(paidNum) : ""}
                  onChange={(e) => setPaid(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent px-2 py-2.5 text-right text-lg font-semibold tabular-nums outline-none"
                  aria-label="Uang diterima"
                />
              </div>
            </Field>
            {paid && short > 0 && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Uang diterima kurang dari total akhir (kurang {rupiah(short)}).</span>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <Button variant="outline" disabled={t.total <= 0} onClick={() => setPaid(String(t.total))}>
                Uang Pas
              </Button>
              <Button variant="outline" onClick={() => setPaid("50000")}>
                Rp 50.000
              </Button>
              <Button variant="outline" onClick={() => setPaid("100000")}>
                Rp 100.000
              </Button>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <span className="text-sm text-slate-700">Kembalian (Rp)</span>
              <span className="text-xl font-bold tabular-nums text-secondary">{rupiah(change)}</span>
            </div>
            {error && <ErrorBox message={error} />}
            <Button variant="secondary" size="lg" className="w-full" disabled={!canPay} loading={saving} onClick={pay}>
              <CheckCircle2 className="h-5 w-5" /> Selesaikan Pembayaran
            </Button>
          </div>
        </Card>
      </div>

      <ReceiptModal
        tx={done}
        title="Pembayaran Berhasil"
        onClose={() => {
          setDone(null);
          router.push("/pos");
        }}
      />
    </div>
  );
}
