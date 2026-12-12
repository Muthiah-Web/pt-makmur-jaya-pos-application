"use client";

import { Download, Printer } from "lucide-react";
import { useApi } from "@/lib/api";
import { downloadBlob } from "@/lib/csv";
import { fmtDateTime, num, rupiah } from "@/lib/format";
import type { StoreSettings, TransactionDetail } from "@/lib/types";
import { Button, Modal } from "./ui";

export function ReceiptView({ tx, settings }: { tx: TransactionDetail; settings: StoreSettings | null }) {
  return (
    <div className="print-area mx-auto w-full max-w-[320px] bg-white px-2 font-mono text-[12px] leading-relaxed text-slate-900 tabular-nums">
      <div className="text-center">
        <p className="text-sm font-bold">{settings?.storeName ?? "PT. Makmur Jaya"}</p>
        {settings?.address && <p>{settings.address}</p>}
        {settings?.phone && <p>Telp. {settings.phone}</p>}
      </div>
      <hr className="my-2 border-dashed border-slate-400" />
      <p>No. Nota : {tx.invoiceNo}</p>
      <p>Tanggal  : {fmtDateTime(tx.createdAt)}</p>
      <p>Kasir    : {tx.cashierName}</p>
      <p>Pelanggan: {tx.customerName}</p>
      <hr className="my-2 border-dashed border-slate-400" />
      {tx.items.map((i) => (
        <div key={i.id} className="mb-1">
          <p>{i.name}</p>
          <p className="flex justify-between">
            <span>
              {num(i.quantity)} x {num(i.unitPrice)}
            </span>
            <span>{num(i.subtotal)}</span>
          </p>
        </div>
      ))}
      <hr className="my-2 border-dashed border-slate-400" />
      <p className="flex justify-between"><span>Subtotal</span><span>{rupiah(tx.subtotal)}</span></p>
      {tx.discountAmount > 0 && (
        <p className="flex justify-between">
          <span>Diskon{tx.discountType === "percent" ? ` (${tx.discountValue}%)` : ""}</span>
          <span>-{rupiah(tx.discountAmount)}</span>
        </p>
      )}
      <p className="flex justify-between text-sm font-bold"><span>TOTAL</span><span>{rupiah(tx.total)}</span></p>
      <p className="flex justify-between"><span>Tunai</span><span>{rupiah(tx.amountPaid)}</span></p>
      <p className="flex justify-between"><span>Kembalian</span><span>{rupiah(tx.changeAmount)}</span></p>
      <hr className="my-2 border-dashed border-slate-400" />
      <p className="text-center">{settings?.receiptFooter || "Terima kasih telah berbelanja."}</p>
    </div>
  );
}

export function receiptText(tx: TransactionDetail, s: StoreSettings | null): string {
  const w = 32;
  const line = (l: string, r: string) => l + " ".repeat(Math.max(1, w - l.length - r.length)) + r;
  const out: string[] = [];
  out.push(s?.storeName ?? "PT. Makmur Jaya");
  if (s?.address) out.push(s.address);
  if (s?.phone) out.push(`Telp. ${s.phone}`);
  out.push("-".repeat(w), `No. Nota : ${tx.invoiceNo}`, `Tanggal  : ${fmtDateTime(tx.createdAt)}`, `Kasir    : ${tx.cashierName}`, `Pelanggan: ${tx.customerName}`, "-".repeat(w));
  for (const i of tx.items) {
    out.push(i.name, line(`${i.quantity} x ${num(i.unitPrice)}`, num(i.subtotal)));
  }
  out.push("-".repeat(w), line("Subtotal", rupiah(tx.subtotal)));
  if (tx.discountAmount > 0) out.push(line("Diskon", `-${rupiah(tx.discountAmount)}`));
  out.push(line("TOTAL", rupiah(tx.total)), line("Tunai", rupiah(tx.amountPaid)), line("Kembalian", rupiah(tx.changeAmount)), "-".repeat(w));
  out.push(s?.receiptFooter || "Terima kasih telah berbelanja.");
  return out.join("\r\n");
}

export function ReceiptModal({ tx, onClose, title = "Struk Pembayaran" }: { tx: TransactionDetail | null; onClose: () => void; title?: string }) {
  const { data } = useApi<{ item: StoreSettings }>(tx ? "/api/settings" : null);
  const settings = data?.item ?? null;
  return (
    <Modal
      open={!!tx}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        tx && (
          <>
            <Button variant="outline" onClick={() => downloadBlob(`struk-${tx.invoiceNo}.txt`, new Blob([receiptText(tx, settings)], { type: "text/plain;charset=utf-8" }))}>
              <Download className="h-4 w-4" /> Unduh Struk
            </Button>
            <Button onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Cetak
            </Button>
          </>
        )
      }
    >
      {tx && <ReceiptView tx={tx} settings={settings} />}
    </Modal>
  );
}
