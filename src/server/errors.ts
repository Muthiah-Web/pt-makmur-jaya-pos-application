export class AppError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>;
  } catch {
    /* ignore */
  }
  throw new AppError("Data permintaan tidak valid.", 400);
}

export function str(v: unknown, label: string, opts: { min?: number; max?: number; optional?: boolean } = {}): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) {
    if (opts.optional) return "";
    throw new AppError(`${label} wajib diisi.`);
  }
  if (opts.min && s.length < opts.min) throw new AppError(`${label} minimal ${opts.min} karakter.`);
  if (s.length > (opts.max ?? 200)) throw new AppError(`${label} maksimal ${opts.max ?? 200} karakter.`);
  return s;
}

/** Validasi bilangan bulat (dipakai untuk semua nilai Rupiah & stok: tidak ada desimal). */
export function int(v: unknown, label: string, opts: { min?: number; max?: number } = {}): number {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isInteger(n)) throw new AppError(`${label} harus berupa bilangan bulat.`);
  if (n < (opts.min ?? 0)) throw new AppError(`${label} tidak boleh kurang dari ${opts.min ?? 0}.`);
  if (n > (opts.max ?? 2_000_000_000)) throw new AppError(`${label} terlalu besar.`);
  return n;
}

export function bool(v: unknown, fallback = true): boolean {
  return typeof v === "boolean" ? v : fallback;
}
