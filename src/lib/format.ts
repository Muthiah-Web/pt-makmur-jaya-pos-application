import type { StockStatus } from "./types";

/** Format integer Rupiah: 1500000 -> "Rp 1.500.000" (tanpa floating-point). */
export function rupiah(n: number | null | undefined): string {
  const v = Math.trunc(Number(n) || 0);
  const abs = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${v < 0 ? "-" : ""}Rp ${abs}`;
}

/** Format angka bulat dengan pemisah ribuan titik. */
export function num(n: number | null | undefined): string {
  const v = Math.trunc(Number(n) || 0);
  return (v < 0 ? "-" : "") + Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** Parse input uang menjadi integer non-negatif ("12.500" -> 12500). */
export function parseMoney(s: string): number {
  const digits = s.replace(/\D/g, "");
  if (!digits) return 0;
  const n = parseInt(digits.slice(0, 11), 10);
  return Number.isFinite(n) ? n : 0;
}

export function stockStatus(stock: number, minStock: number): StockStatus {
  if (stock <= 0) return "habis";
  if (stock <= minStock) return "menipis";
  return "aman";
}

const TZ = "Asia/Jakarta";

export function fmtDateTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const date = new Intl.DateTimeFormat("id-ID", { timeZone: TZ, day: "2-digit", month: "short", year: "numeric" }).format(d);
  const time = new Intl.DateTimeFormat("id-ID", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false })
    .format(d)
    .replace(".", ":");
  return `${date}, ${time}`;
}

export function fmtTime(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return (
    new Intl.DateTimeFormat("id-ID", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false })
      .format(d)
      .replace(".", ":") + " WIB"
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const MONTHS_LONG = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const DAYS_LONG = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/** "2025-05-12" -> "12 Mei 2025" */
export function fmtYmd(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function dayShort(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

/** Tanggal hari ini di WIB (YYYY-MM-DD). */
export function todayWib(offsetDays = 0): string {
  return new Date(Date.now() + 7 * 3600000 + offsetDays * 86400000).toISOString().slice(0, 10);
}

export function longDateWib(): string {
  const d = new Date(Date.now() + 7 * 3600000);
  return `${DAYS_LONG[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS_LONG[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function shiftLabel(shift: string): { name: string; hours: string } {
  if (shift.toLowerCase() === "sore") return { name: "Shift Sore", hours: "15:00 – 23:00 WIB" };
  return { name: "Shift Pagi", hours: "07:00 – 15:00 WIB" };
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}
