import { and, eq, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/db";
import { categories, customers, products, stockLogs, storeSettings, transactionItems, transactions, users } from "@/db/schema";
import { stockStatus, todayWib } from "@/lib/format";
import type {
  AdminDashboard,
  CategoryRow,
  CheckoutInput,
  CustomerRow,
  KasirDashboard,
  ProductRow,
  ReportData,
  Role,
  SessionUser,
  StockLogRow,
  StoreSettings,
  TransactionDetail,
  TransactionRow,
  UserRow,
} from "@/lib/types";
import { AppError, bool, int, str } from "./errors";
import { hashPassword, verifyPassword } from "./password";

type Runner = { execute(q: SQL): Promise<unknown> };

async function rows<T>(runner: Runner, q: SQL): Promise<T[]> {
  const r = (await runner.execute(q)) as { rows: T[] };
  return r.rows;
}

/** Normalisasi timestamp hasil query raw (Date atau string Postgres "YYYY-MM-DD HH:MM:SS.ffffff+00") ke ISO-8601. */
const iso = (v: unknown): string => {
  if (v instanceof Date) return v.toISOString();
  const s = String(v);
  const m = s.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})(?:\.(\d+))?(Z|[+-]\d{2}(?::?\d{2})?)?$/);
  if (!m) return s;
  const ms = (m[3] ?? "0").slice(0, 3).padEnd(3, "0");
  let tz = m[4] ?? "Z";
  if (tz !== "Z") tz = `${tz[0]}${tz.slice(1, 3)}:${tz.length > 3 ? tz.slice(-2) : "00"}`;
  const d = new Date(`${m[1]}T${m[2]}.${ms}${tz}`);
  return Number.isNaN(d.getTime()) ? s : d.toISOString();
};
const n = (v: unknown): number => Number(v) || 0;
const WIB_DATE = (col: string) => sql.raw(`(${col} at time zone 'Asia/Jakarta')::date`);

function checkYmd(v: string, label: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) throw new AppError(`${label} tidak valid (format YYYY-MM-DD).`);
  return v;
}

/* ------------------------------------------------------------------ */
/* Pengguna & autentikasi                                              */
/* ------------------------------------------------------------------ */

function mapUser(u: typeof users.$inferSelect): UserRow {
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email,
    role: u.role as Role,
    shift: u.shift,
    isActive: u.isActive,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  };
}

export async function getUserById(id: number): Promise<UserRow | null> {
  const db = await getDb();
  const [u] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return u ? mapUser(u) : null;
}

export async function authenticate(login: string, password: string): Promise<UserRow> {
  const db = await getDb();
  const l = login.trim().toLowerCase();
  const [u] = await db
    .select()
    .from(users)
    .where(sql`lower(${users.username}) = ${l} or lower(${users.email}) = ${l}`)
    .limit(1);
  if (!u || !verifyPassword(password, u.passwordHash)) throw new AppError("Username/email atau password salah.", 401);
  if (!u.isActive) throw new AppError("Akun Anda nonaktif. Hubungi Admin PT. Makmur Jaya untuk mengaktifkan kembali.", 403);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, u.id));
  return mapUser(u);
}

export async function listUsers(): Promise<UserRow[]> {
  const db = await getDb();
  const all = await db.select().from(users).orderBy(users.id);
  return all.map(mapUser);
}

function parseRole(v: unknown): Role {
  if (v === "admin" || v === "kasir") return v;
  throw new AppError("Role harus Admin atau Kasir.");
}

function parseUserBase(b: Record<string, unknown>) {
  const username = str(b.username, "Username", { min: 3, max: 30 }).toLowerCase();
  if (!/^[a-z0-9._-]+$/.test(username)) throw new AppError("Username hanya boleh huruf, angka, titik, strip, dan garis bawah.");
  const email = str(b.email, "Email", { max: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError("Format email tidak valid.");
  const shift = b.shift === "Sore" ? "Sore" : "Pagi";
  return { name: str(b.name, "Nama lengkap", { max: 80 }), username, email, role: parseRole(b.role), shift, isActive: bool(b.isActive) };
}

async function ensureUserUnique(username: string, email: string, exceptId?: number) {
  const db = await getDb();
  const dup = await db
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(sql`(lower(${users.username}) = ${username} or lower(${users.email}) = ${email})`);
  const other = dup.find((d) => d.id !== exceptId);
  if (other) throw new AppError("Username atau email sudah digunakan pengguna lain.", 409);
}

export async function createUser(b: Record<string, unknown>): Promise<UserRow> {
  const base = parseUserBase(b);
  const password = str(b.password, "Password", { min: 6, max: 100 });
  await ensureUserUnique(base.username, base.email);
  const db = await getDb();
  const [u] = await db.insert(users).values({ ...base, passwordHash: hashPassword(password) }).returning();
  return mapUser(u);
}

export async function updateUser(id: number, b: Record<string, unknown>, actor: SessionUser): Promise<UserRow> {
  const base = parseUserBase(b);
  const db = await getDb();
  const [cur] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!cur) throw new AppError("Pengguna tidak ditemukan.", 404);
  if (id === actor.id && (base.role !== cur.role || !base.isActive)) {
    throw new AppError("Anda tidak dapat menonaktifkan akun sendiri atau mengubah role sendiri.", 400);
  }
  if (cur.role === "admin" && cur.isActive && (base.role !== "admin" || !base.isActive)) {
    const [{ c }] = await rows<{ c: number }>(
      db,
      sql`select count(*)::int as c from users where role = 'admin' and is_active = true and id <> ${id}`,
    ).then((r) => r);
    if (c < 1) throw new AppError("Minimal harus ada satu Admin aktif.", 400);
  }
  await ensureUserUnique(base.username, base.email, id);
  const patch: Partial<typeof users.$inferInsert> = { ...base };
  if (typeof b.password === "string" && b.password.trim() !== "") {
    patch.passwordHash = hashPassword(str(b.password, "Password", { min: 6, max: 100 }));
  }
  const [u] = await db.update(users).set(patch).where(eq(users.id, id)).returning();
  return mapUser(u);
}

/* ------------------------------------------------------------------ */
/* Pengaturan toko                                                     */
/* ------------------------------------------------------------------ */

export async function getSettings(): Promise<StoreSettings> {
  const db = await getDb();
  const [s] = await db.select().from(storeSettings).where(eq(storeSettings.id, 1)).limit(1);
  return {
    storeName: s?.storeName ?? "PT. Makmur Jaya",
    phone: s?.phone ?? "",
    currency: "IDR",
    defaultCustomerName: s?.defaultCustomerName ?? "Pelanggan Umum",
    address: s?.address ?? "",
    receiptFooter: s?.receiptFooter ?? "",
    isActive: s?.isActive ?? true,
  };
}

export async function updateSettings(b: Record<string, unknown>): Promise<StoreSettings> {
  const db = await getDb();
  const values = {
    storeName: str(b.storeName, "Nama toko", { max: 80 }),
    phone: str(b.phone, "Nomor telepon", { max: 30, optional: true }),
    address: str(b.address, "Alamat toko", { max: 300, optional: true }),
    receiptFooter: str(b.receiptFooter, "Catatan kaki struk", { max: 300, optional: true }),
    updatedAt: new Date(),
  };
  await db
    .insert(storeSettings)
    .values({ id: 1, ...values })
    .onConflictDoUpdate({ target: storeSettings.id, set: values });
  return getSettings();
}

/* ------------------------------------------------------------------ */
/* Kategori                                                            */
/* ------------------------------------------------------------------ */

export async function listCategories(): Promise<CategoryRow[]> {
  const db = await getDb();
  const r = await rows<CategoryRow>(
    db,
    sql`select c.id, c.name, c.description, c.is_active as "isActive", count(p.id)::int as "productCount"
        from categories c left join products p on p.category_id = c.id
        group by c.id order by c.name`,
  );
  return r;
}

function parseCategory(b: Record<string, unknown>) {
  return {
    name: str(b.name, "Nama kategori", { max: 60 }),
    description: str(b.description, "Deskripsi", { max: 200, optional: true }),
    isActive: bool(b.isActive),
  };
}

export async function createCategory(b: Record<string, unknown>) {
  const v = parseCategory(b);
  const db = await getDb();
  const dup = await db.select({ id: categories.id }).from(categories).where(sql`lower(${categories.name}) = ${v.name.toLowerCase()}`);
  if (dup.length) throw new AppError("Nama kategori sudah ada.", 409);
  const [c] = await db.insert(categories).values(v).returning();
  return c;
}

export async function updateCategory(id: number, b: Record<string, unknown>) {
  const v = parseCategory(b);
  const db = await getDb();
  const dup = await db.select({ id: categories.id }).from(categories).where(sql`lower(${categories.name}) = ${v.name.toLowerCase()}`);
  if (dup.some((d) => d.id !== id)) throw new AppError("Nama kategori sudah ada.", 409);
  const [c] = await db.update(categories).set(v).where(eq(categories.id, id)).returning();
  if (!c) throw new AppError("Kategori tidak ditemukan.", 404);
  return c;
}

export async function deleteCategory(id: number) {
  const db = await getDb();
  const [{ c }] = await rows<{ c: number }>(db, sql`select count(*)::int as c from products where category_id = ${id}`);
  if (c > 0) throw new AppError(`Kategori masih memiliki ${c} produk. Pindahkan produk atau nonaktifkan kategori.`, 409);
  await db.delete(categories).where(eq(categories.id, id));
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Produk & stok                                                       */
/* ------------------------------------------------------------------ */

const PRODUCT_SELECT = sql`p.id, p.sku, p.barcode, p.name, p.category_id as "categoryId", c.name as "categoryName",
  p.price, p.stock, p.min_stock as "minStock", p.unit, p.is_active as "isActive"`;

function mapProduct(r: Omit<ProductRow, "status">): ProductRow {
  return { ...r, price: n(r.price), stock: n(r.stock), minStock: n(r.minStock), status: stockStatus(n(r.stock), n(r.minStock)) };
}

export async function listProducts(): Promise<ProductRow[]> {
  const db = await getDb();
  const r = await rows<Omit<ProductRow, "status">>(
    db,
    sql`select ${PRODUCT_SELECT} from products p join categories c on c.id = p.category_id order by p.name`,
  );
  return r.map(mapProduct);
}

async function getProduct(runner: Runner, id: number): Promise<ProductRow | null> {
  const r = await rows<Omit<ProductRow, "status">>(
    runner,
    sql`select ${PRODUCT_SELECT} from products p join categories c on c.id = p.category_id where p.id = ${id}`,
  );
  return r[0] ? mapProduct(r[0]) : null;
}

function parseProduct(b: Record<string, unknown>) {
  return {
    sku: str(b.sku, "Kode/SKU", { max: 40 }).toUpperCase(),
    barcode: str(b.barcode, "Barcode", { max: 40, optional: true }),
    name: str(b.name, "Nama produk", { max: 120 }),
    categoryId: int(b.categoryId, "Kategori", { min: 1 }),
    price: int(b.price, "Harga jual", { min: 1, max: 1_000_000_000 }),
    stock: int(b.stock, "Stok", { min: 0, max: 1_000_000 }),
    minStock: int(b.minStock ?? 10, "Batas stok menipis", { min: 0, max: 1_000_000 }),
    unit: str(b.unit, "Satuan", { max: 20, optional: true }) || "pcs",
    isActive: bool(b.isActive),
  };
}

export async function createProduct(b: Record<string, unknown>, user: SessionUser): Promise<ProductRow> {
  const v = parseProduct(b);
  const db = await getDb();
  const id = await db.transaction(async (tx) => {
    const [cat] = await tx.select({ id: categories.id }).from(categories).where(eq(categories.id, v.categoryId));
    if (!cat) throw new AppError("Kategori tidak ditemukan.");
    const dup = await tx.select({ id: products.id }).from(products).where(eq(products.sku, v.sku));
    if (dup.length) throw new AppError(`Kode/SKU "${v.sku}" sudah digunakan.`, 409);
    const [p] = await tx.insert(products).values(v).returning({ id: products.id });
    if (v.stock > 0) {
      await tx.insert(stockLogs).values({
        productId: p.id,
        type: "masuk",
        quantity: v.stock,
        stockBefore: 0,
        stockAfter: v.stock,
        note: "Stok awal produk baru",
        userId: user.id,
        userName: user.name,
      });
    }
    return p.id;
  });
  return (await getProduct(await getDb(), id))!;
}

export async function updateProduct(id: number, b: Record<string, unknown>, user: SessionUser): Promise<ProductRow> {
  const v = parseProduct(b);
  const db = await getDb();
  await db.transaction(async (tx) => {
    const [cur] = await tx.select().from(products).where(eq(products.id, id)).for("update");
    if (!cur) throw new AppError("Produk tidak ditemukan.", 404);
    const dup = await tx.select({ id: products.id }).from(products).where(eq(products.sku, v.sku));
    if (dup.some((d) => d.id !== id)) throw new AppError(`Kode/SKU "${v.sku}" sudah digunakan.`, 409);
    await tx.update(products).set({ ...v, updatedAt: new Date() }).where(eq(products.id, id));
    if (v.stock !== cur.stock) {
      const diff = v.stock - cur.stock;
      await tx.insert(stockLogs).values({
        productId: id,
        type: diff > 0 ? "masuk" : "keluar",
        quantity: Math.abs(diff),
        stockBefore: cur.stock,
        stockAfter: v.stock,
        note: "Penyesuaian stok manual (edit produk)",
        userId: user.id,
        userName: user.name,
      });
    }
  });
  return (await getProduct(db, id))!;
}

export async function deleteProduct(id: number) {
  const db = await getDb();
  const [{ c }] = await rows<{ c: number }>(db, sql`select count(*)::int as c from transaction_items where product_id = ${id}`);
  if (c > 0) throw new AppError("Produk sudah pernah terjual sehingga tidak dapat dihapus. Nonaktifkan produk melalui menu Edit.", 409);
  const res = await db.delete(products).where(eq(products.id, id)).returning({ id: products.id });
  if (!res.length) throw new AppError("Produk tidak ditemukan.", 404);
  return { ok: true };
}

export async function restock(b: Record<string, unknown>, user: SessionUser): Promise<ProductRow> {
  const productId = int(b.productId, "Produk", { min: 1 });
  const qty = int(b.quantity, "Jumlah restock", { min: 1, max: 1_000_000 });
  const note = str(b.note, "Catatan", { max: 200, optional: true }) || "Restock barang";
  const db = await getDb();
  await db.transaction(async (tx) => {
    const r = await rows<{ stock: number }>(
      tx,
      sql`update products set stock = stock + ${qty}, updated_at = now() where id = ${productId} returning stock`,
    );
    if (!r.length) throw new AppError("Produk tidak ditemukan.", 404);
    const after = n(r[0].stock);
    await tx.insert(stockLogs).values({
      productId,
      type: "masuk",
      quantity: qty,
      stockBefore: after - qty,
      stockAfter: after,
      note,
      userId: user.id,
      userName: user.name,
    });
  });
  return (await getProduct(db, productId))!;
}

export async function listStockLogs(limit = 60): Promise<StockLogRow[]> {
  const db = await getDb();
  const r = await rows<StockLogRow>(
    db,
    sql`select l.id, l.product_id as "productId", p.name as "productName", p.sku, l.type, l.quantity,
        l.stock_before as "stockBefore", l.stock_after as "stockAfter", l.note, l.user_name as "userName", l.created_at as "createdAt"
        from stock_logs l join products p on p.id = l.product_id
        order by l.created_at desc, l.id desc limit ${limit}`,
  );
  return r.map((x) => ({ ...x, createdAt: iso(x.createdAt) }));
}

export async function countLowStock(): Promise<number> {
  const db = await getDb();
  const [r] = await rows<{ c: number }>(db, sql`select count(*)::int as c from products where is_active = true and stock <= min_stock`);
  return r?.c ?? 0;
}

/* ------------------------------------------------------------------ */
/* Pelanggan                                                           */
/* ------------------------------------------------------------------ */

export async function listCustomers(): Promise<CustomerRow[]> {
  const db = await getDb();
  const r = await rows<CustomerRow>(
    db,
    sql`select c.id, c.name, c.phone, c.address, c.is_default as "isDefault", c.is_active as "isActive",
        count(t.id)::int as "transactionCount", coalesce(sum(t.total), 0)::bigint as "totalSpent"
        from customers c left join transactions t on t.customer_id = c.id and t.status = 'selesai'
        group by c.id order by c.is_default desc, c.name`,
  );
  return r.map((x) => ({ ...x, totalSpent: n(x.totalSpent) }));
}

function parseCustomer(b: Record<string, unknown>) {
  return {
    name: str(b.name, "Nama pelanggan", { max: 80 }),
    phone: str(b.phone, "Nomor telepon", { max: 30, optional: true }),
    address: str(b.address, "Alamat", { max: 200, optional: true }),
    isActive: bool(b.isActive),
  };
}

export async function createCustomer(b: Record<string, unknown>) {
  const v = parseCustomer(b);
  const db = await getDb();
  const [c] = await db.insert(customers).values(v).returning();
  return c;
}

export async function updateCustomer(id: number, b: Record<string, unknown>) {
  const v = parseCustomer(b);
  const db = await getDb();
  const [cur] = await db.select().from(customers).where(eq(customers.id, id));
  if (!cur) throw new AppError("Pelanggan tidak ditemukan.", 404);
  if (cur.isDefault) throw new AppError('"Pelanggan Umum" adalah pelanggan default dan tidak dapat diubah.', 400);
  const [c] = await db.update(customers).set(v).where(eq(customers.id, id)).returning();
  return c;
}

export async function customerHistory(id: number, cashierScope?: number): Promise<TransactionRow[]> {
  return listTransactions({ customerId: id, ...(cashierScope ? { cashierId: cashierScope } : {}), limit: 100 });
}

/* ------------------------------------------------------------------ */
/* Transaksi                                                           */
/* ------------------------------------------------------------------ */

const TX_SELECT = sql.raw(`t.id, t.invoice_no as "invoiceNo", t.created_at as "createdAt", t.cashier_name as "cashierName",
  t.customer_name as "customerName", t.subtotal, t.discount_amount as "discountAmount", t.total,
  t.amount_paid as "amountPaid", t.change_amount as "changeAmount", t.status,
  coalesce((select sum(quantity) from transaction_items ti where ti.transaction_id = t.id), 0)::int as "itemCount"`);

function mapTx(r: TransactionRow): TransactionRow {
  return {
    ...r,
    createdAt: iso(r.createdAt),
    subtotal: n(r.subtotal),
    discountAmount: n(r.discountAmount),
    total: n(r.total),
    amountPaid: n(r.amountPaid),
    changeAmount: n(r.changeAmount),
    itemCount: n(r.itemCount),
  };
}

export async function listTransactions(f: {
  q?: string;
  from?: string;
  to?: string;
  cashierId?: number;
  customerId?: number;
  limit?: number;
}): Promise<TransactionRow[]> {
  const db = await getDb();
  const conds: SQL[] = [sql`t.status = 'selesai'`];
  if (f.q?.trim()) {
    const like = `%${f.q.trim().replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
    conds.push(sql`(t.invoice_no ilike ${like} or t.cashier_name ilike ${like} or t.customer_name ilike ${like})`);
  }
  if (f.from) conds.push(sql`${WIB_DATE("t.created_at")} >= ${checkYmd(f.from, "Tanggal awal")}::date`);
  if (f.to) conds.push(sql`${WIB_DATE("t.created_at")} <= ${checkYmd(f.to, "Tanggal akhir")}::date`);
  if (f.cashierId) conds.push(sql`t.cashier_id = ${f.cashierId}`);
  if (f.customerId) conds.push(sql`t.customer_id = ${f.customerId}`);
  const r = await rows<TransactionRow>(
    db,
    sql`select ${TX_SELECT} from transactions t where ${sql.join(conds, sql` and `)} order by t.created_at desc, t.id desc limit ${f.limit ?? 500}`,
  );
  return r.map(mapTx);
}

export async function getTransactionDetail(id: number, cashierScope?: number): Promise<TransactionDetail> {
  const db = await getDb();
  const [t] = await db.select().from(transactions).where(eq(transactions.id, id));
  if (!t || (cashierScope && t.cashierId !== cashierScope)) throw new AppError("Transaksi tidak ditemukan.", 404);
  const items = await db.select().from(transactionItems).where(eq(transactionItems.transactionId, id)).orderBy(transactionItems.id);
  return {
    id: t.id,
    invoiceNo: t.invoiceNo,
    createdAt: t.createdAt.toISOString(),
    cashierName: t.cashierName,
    customerName: t.customerName,
    subtotal: t.subtotal,
    discountAmount: t.discountAmount,
    discountType: t.discountType === "percent" ? "percent" : "nominal",
    discountValue: t.discountValue,
    total: t.total,
    amountPaid: t.amountPaid,
    changeAmount: t.changeAmount,
    paymentMethod: t.paymentMethod,
    status: t.status,
    itemCount: items.reduce((a, i) => a + i.quantity, 0),
    items: items.map((i) => ({
      id: i.id,
      sku: i.sku,
      name: i.name,
      categoryName: i.categoryName,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      subtotal: i.subtotal,
    })),
  };
}

export function parseCheckout(b: Record<string, unknown>): CheckoutInput {
  if (!Array.isArray(b.items) || b.items.length === 0) throw new AppError("Keranjang masih kosong.");
  if (b.items.length > 200) throw new AppError("Jumlah item terlalu banyak.");
  const items = b.items.map((raw) => {
    const it = (raw ?? {}) as Record<string, unknown>;
    return { productId: int(it.productId, "Produk", { min: 1 }), quantity: int(it.quantity, "Kuantitas", { min: 1, max: 100000 }) };
  });
  const discountType = b.discountType === "percent" ? "percent" : "nominal";
  const discountValue = int(b.discountValue ?? 0, "Diskon", { min: 0, max: discountType === "percent" ? 100 : 1_000_000_000 });
  const customerId = b.customerId == null || b.customerId === "" ? null : int(b.customerId, "Pelanggan", { min: 1 });
  return { customerId, items, discountType, discountValue, amountPaid: int(b.amountPaid, "Uang diterima", { min: 0 }) };
}

/**
 * Simpan transaksi + kurangi stok + catat stock log dalam SATU transaksi database.
 * Jika stok tidak cukup atau uang kurang, seluruh perubahan di-rollback.
 */
export async function createTransaction(input: CheckoutInput, user: SessionUser): Promise<TransactionDetail> {
  const db = await getDb();
  const merged = new Map<number, number>();
  for (const it of input.items) merged.set(it.productId, (merged.get(it.productId) ?? 0) + it.quantity);

  const txId = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(72727402)`);

    let customer: { id: number; name: string } | undefined;
    if (input.customerId) {
      [customer] = await tx
        .select({ id: customers.id, name: customers.name })
        .from(customers)
        .where(and(eq(customers.id, input.customerId), eq(customers.isActive, true)));
      if (!customer) throw new AppError("Pelanggan tidak ditemukan atau nonaktif.");
    } else {
      [customer] = await tx.select({ id: customers.id, name: customers.name }).from(customers).where(eq(customers.isDefault, true));
    }

    const lines: { productId: number; sku: string; name: string; categoryName: string; unitPrice: number; quantity: number; stockBefore: number }[] = [];
    for (const [productId, qty] of [...merged.entries()].sort((a, b) => a[0] - b[0])) {
      // UPDATE atomik bersyarat: stok tidak pernah menjadi negatif; harga diambil dari database (bukan dari klien).
      const r = await rows<{ sku: string; name: string; price: number; stock: number; categoryName: string }>(
        tx,
        sql`with u as (
              update products set stock = stock - ${qty}, updated_at = now()
              where id = ${productId} and is_active = true and stock >= ${qty}
              returning sku, name, price, stock, category_id
            )
            select u.sku, u.name, u.price, u.stock, c.name as "categoryName" from u join categories c on c.id = u.category_id`,
      );
      if (!r.length) {
        const p = await getProduct(tx, productId);
        if (!p || !p.isActive) throw new AppError("Salah satu produk tidak ditemukan atau sudah nonaktif.", 409);
        throw new AppError(`Stok "${p.name}" tidak mencukupi (tersisa ${p.stock}, diminta ${qty}).`, 409);
      }
      lines.push({
        productId,
        sku: r[0].sku,
        name: r[0].name,
        categoryName: r[0].categoryName,
        unitPrice: n(r[0].price),
        quantity: qty,
        stockBefore: n(r[0].stock) + qty,
      });
    }

    const subtotal = lines.reduce((a, l) => a + l.unitPrice * l.quantity, 0);
    const discountAmount =
      input.discountType === "percent"
        ? Math.floor((subtotal * Math.min(input.discountValue, 100)) / 100)
        : Math.min(input.discountValue, subtotal);
    const total = subtotal - discountAmount;
    if (input.amountPaid < total) {
      throw new AppError(`Uang diterima kurang dari total akhir (kurang ${total - input.amountPaid}).`, 400);
    }

    const today = todayWib().replace(/-/g, "");
    const [{ c }] = await rows<{ c: number }>(
      tx,
      sql`select count(*)::int as c from transactions where ${WIB_DATE("created_at")} = ${todayWib()}::date`,
    );
    const invoiceNo = `MJ-${today}-${String(c + 1).padStart(4, "0")}`;

    const [t] = await tx
      .insert(transactions)
      .values({
        invoiceNo,
        cashierId: user.id,
        cashierName: user.name,
        customerId: customer?.id ?? null,
        customerName: customer?.name ?? "Pelanggan Umum",
        subtotal,
        discountType: input.discountType,
        discountValue: input.discountValue,
        discountAmount,
        total,
        paymentMethod: "tunai",
        amountPaid: input.amountPaid,
        changeAmount: input.amountPaid - total,
        status: "selesai",
      })
      .returning({ id: transactions.id });

    await tx.insert(transactionItems).values(
      lines.map((l) => ({
        transactionId: t.id,
        productId: l.productId,
        sku: l.sku,
        name: l.name,
        categoryName: l.categoryName,
        unitPrice: l.unitPrice,
        quantity: l.quantity,
        subtotal: l.unitPrice * l.quantity,
      })),
    );
    await tx.insert(stockLogs).values(
      lines.map((l) => ({
        productId: l.productId,
        type: "keluar",
        quantity: l.quantity,
        stockBefore: l.stockBefore,
        stockAfter: l.stockBefore - l.quantity,
        note: `Penjualan Kasir (POS) #${invoiceNo}`,
        userId: user.id,
        userName: user.name,
        transactionId: t.id,
      })),
    );
    return t.id;
  });

  return getTransactionDetail(txId);
}

/* ------------------------------------------------------------------ */
/* Laporan & dashboard                                                 */
/* ------------------------------------------------------------------ */

export async function salesReport(fromIn: string, toIn: string): Promise<ReportData> {
  const from = checkYmd(fromIn, "Tanggal awal");
  const to = checkYmd(toIn, "Tanggal akhir");
  if (from > to) throw new AppError("Tanggal awal tidak boleh setelah tanggal akhir.");
  const db = await getDb();
  const range = sql`t.status = 'selesai' and ${WIB_DATE("t.created_at")} between ${from}::date and ${to}::date`;

  const daily = await rows<{ date: string; count: number; items: number; revenue: string }>(
    db,
    sql`select to_char(${WIB_DATE("t.created_at")}, 'YYYY-MM-DD') as date, count(*)::int as count,
        coalesce(sum(i.qty), 0)::int as items, coalesce(sum(t.total), 0)::bigint as revenue
        from transactions t
        left join (select transaction_id, sum(quantity) as qty from transaction_items group by transaction_id) i on i.transaction_id = t.id
        where ${range} group by 1 order by 1 desc`,
  );
  const perItem = await rows<{ sku: string; name: string; category: string; qty: number; revenue: string; txCount: number }>(
    db,
    sql`select ti.sku, ti.name, ti.category_name as category, sum(ti.quantity)::int as qty,
        sum(ti.subtotal)::bigint as revenue, count(distinct ti.transaction_id)::int as "txCount"
        from transaction_items ti join transactions t on t.id = ti.transaction_id
        where ${range} group by ti.sku, ti.name, ti.category_name order by sum(ti.subtotal) desc`,
  );

  const dailyOut = daily.map((d) => {
    const revenue = n(d.revenue);
    return { date: d.date, count: n(d.count), items: n(d.items), revenue, average: d.count ? Math.floor(revenue / n(d.count)) : 0 };
  });
  const revenue = dailyOut.reduce((a, d) => a + d.revenue, 0);
  const count = dailyOut.reduce((a, d) => a + d.count, 0);
  return {
    from,
    to,
    summary: {
      revenue,
      count,
      average: count ? Math.floor(revenue / count) : 0,
      itemsSold: dailyOut.reduce((a, d) => a + d.items, 0),
    },
    daily: dailyOut,
    perItem: perItem.map((p) => ({ ...p, qty: n(p.qty), revenue: n(p.revenue), txCount: n(p.txCount) })),
  };
}

export async function adminDashboard(): Promise<AdminDashboard> {
  const db = await getDb();
  const today = todayWib();
  const from = todayWib(-6);
  const chart = await rows<{ date: string; revenue: string; count: number }>(
    db,
    sql`select to_char(d::date, 'YYYY-MM-DD') as date, coalesce(sum(t.total), 0)::bigint as revenue, count(t.id)::int as count
        from generate_series(${from}::date, ${today}::date, interval '1 day') d
        left join transactions t on ${WIB_DATE("t.created_at")} = d::date and t.status = 'selesai'
        group by d order by d`,
  );
  const chartOut = chart.map((c) => ({ date: c.date, revenue: n(c.revenue), count: n(c.count) }));
  const [stats] = await rows<{ active: number; low: number; out: number }>(
    db,
    sql`select count(*) filter (where is_active)::int as active,
        count(*) filter (where is_active and stock > 0 and stock <= min_stock)::int as low,
        count(*) filter (where is_active and stock <= 0)::int as out from products`,
  );
  const critical = await rows<Omit<ProductRow, "status">>(
    db,
    sql`select ${PRODUCT_SELECT} from products p join categories c on c.id = p.category_id
        where p.is_active = true and p.stock <= p.min_stock order by p.stock asc, p.name limit 8`,
  );
  const last = chartOut[chartOut.length - 1];
  const prev = chartOut[chartOut.length - 2];
  return {
    role: "admin",
    todayRevenue: last?.revenue ?? 0,
    yesterdayRevenue: prev?.revenue ?? 0,
    todayCount: last?.count ?? 0,
    lowStockCount: n(stats?.low),
    outOfStockCount: n(stats?.out),
    activeProducts: n(stats?.active),
    chart: chartOut,
    critical: critical.map(mapProduct),
  };
}

export async function kasirDashboard(user: SessionUser): Promise<KasirDashboard> {
  const db = await getDb();
  const today = todayWib();
  const [t] = await rows<{ revenue: string; count: number; cash: number }>(
    db,
    sql`select coalesce(sum(total), 0)::bigint as revenue, count(*)::int as count,
        count(*) filter (where payment_method = 'tunai')::int as cash
        from transactions t where t.status = 'selesai' and t.cashier_id = ${user.id}
        and ${WIB_DATE("t.created_at")} = ${today}::date`,
  );
  const popular = await rows<Omit<ProductRow, "status">>(
    db,
    sql`select ${PRODUCT_SELECT} from products p join categories c on c.id = p.category_id
        left join (select product_id, sum(quantity) as q from transaction_items group by product_id) s on s.product_id = p.id
        where p.is_active = true order by coalesce(s.q, 0) desc, p.name limit 6`,
  );
  const recent = await listTransactions({ cashierId: user.id, limit: 5 });
  const count = n(t?.count);
  return {
    role: "kasir",
    shift: user.shift,
    todayRevenue: n(t?.revenue),
    todayCount: count,
    cashPercent: count ? Math.round((n(t?.cash) / count) * 100) : 0,
    popular: popular.map(mapProduct),
    recent,
  };
}
