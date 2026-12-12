import { sql } from "drizzle-orm";
import type { Db } from "./index";
import {
  categories,
  customers,
  products,
  stockLogs,
  storeSettings,
  transactionItems,
  transactions,
  users,
} from "./schema";
import { hashPassword } from "../server/password";

const WIB = 7 * 3600 * 1000;
const DAY = 86400000;

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Awal hari (00:00 WIB) untuk `daysAgo` hari yang lalu, dalam epoch ms UTC. */
function startOfWibDay(daysAgo: number): number {
  const wibNow = Date.now() + WIB;
  const midnightWib = Math.floor(wibNow / DAY) * DAY;
  return midnightWib - WIB - daysAgo * DAY;
}

const CATEGORIES = [
  ["Sembako", "Beras, minyak goreng, gula pasir, tepung terigu, dan telur ayam."],
  ["Minuman", "Air mineral, teh kemasan, kopi, dan susu siap minum."],
  ["Makanan Instan", "Mi instan dan makanan siap saji kemasan."],
  ["Makanan Ringan", "Keripik, biskuit, wafer, dan camilan kemasan."],
  ["Bumbu Dapur", "Kecap, saus sambal, garam, penyedap rasa, dan bumbu instan."],
  ["Kebutuhan Rumah Tangga", "Tisu, baterai, korek api, dan perlengkapan rumah."],
  ["Produk Kebersihan", "Sabun, sampo, deterjen, dan pembersih."],
] as const;

// [sku, barcode, nama, kategori, harga, stok akhir, min stok, satuan]
const PRODUCTS: [string, string, string, string, number, number, number, string][] = [
  ["BRS-001", "8991002101", "Beras Ramos 5kg", "Sembako", 68500, 24, 10, "sak"],
  ["MYK-002", "8991002102", "Minyak Goreng Bimoli 2L", "Sembako", 36000, 5, 10, "pcs"],
  ["GUL-003", "8991002103", "Gula Pasir Gulaku 1kg", "Sembako", 17500, 0, 10, "pcs"],
  ["TLR-004", "8991002104", "Telur Ayam Negeri 1kg", "Sembako", 28000, 18, 8, "kg"],
  ["TPG-005", "8991002105", "Tepung Terigu Segitiga Biru 1kg", "Sembako", 14000, 30, 10, "pcs"],
  ["BRS-006", "8991002106", "Beras Pandan Wangi 5kg", "Sembako", 74500, 42, 10, "sak"],
  ["AQA-007", "8992003101", "Aqua Air Mineral 600ml", "Minuman", 4000, 48, 20, "btl"],
  ["TEH-008", "8992003102", "Teh Pucuk Harum 350ml", "Minuman", 4500, 4, 12, "btl"],
  ["KOP-009", "8992003103", "Kopi Kapal Api Special 165g", "Minuman", 15500, 15, 8, "pcs"],
  ["SUS-010", "8992003104", "Susu Ultra Milk Coklat 250ml", "Minuman", 6500, 36, 12, "pcs"],
  ["TEH-011", "8992003105", "Teh Celup Sariwangi 25s", "Minuman", 8500, 5, 10, "pcs"],
  ["IDM-012", "8993004101", "Indomie Goreng Original", "Makanan Instan", 3500, 60, 20, "pcs"],
  ["MIE-013", "8993004102", "Mie Sedaap Soto 75g", "Makanan Instan", 3200, 80, 20, "pcs"],
  ["SRM-014", "8993004103", "Sarimi Ayam Bawang", "Makanan Instan", 3000, 70, 20, "pcs"],
  ["CHT-015", "8993004104", "Chitato Sapi Panggang 68g", "Makanan Ringan", 11500, 0, 8, "pcs"],
  ["TRO-016", "8994005101", "Taro Net Seaweed 36g", "Makanan Ringan", 9000, 25, 8, "pcs"],
  ["ORE-017", "8994005102", "Oreo Original 133g", "Makanan Ringan", 9500, 22, 8, "pcs"],
  ["ROM-018", "8994005103", "Roma Kelapa 300g", "Makanan Ringan", 8000, 17, 8, "pcs"],
  ["KCP-019", "8995006101", "Kecap Manis Bango 520ml", "Bumbu Dapur", 23500, 5, 8, "btl"],
  ["SBL-020", "8995006102", "Saus Sambal ABC 335ml", "Bumbu Dapur", 14500, 20, 8, "btl"],
  ["GRM-021", "8995006103", "Garam Dapur Refina 250g", "Bumbu Dapur", 4500, 40, 10, "pcs"],
  ["ROY-022", "8995006104", "Royco Ayam 9g", "Bumbu Dapur", 1000, 100, 30, "bks"],
  ["BAT-023", "8996007101", "Baterai ABC Alkaline AA", "Kebutuhan Rumah Tangga", 14000, 20, 8, "pcs"],
  ["TSU-024", "8996007102", "Tisu Paseo 250 Sheet", "Kebutuhan Rumah Tangga", 16500, 14, 8, "pcs"],
  ["KRK-025", "8996007103", "Korek Api Tokai", "Kebutuhan Rumah Tangga", 2500, 50, 15, "pcs"],
  ["RNS-026", "8997008101", "Sabun Cuci Rinso Anti Noda 770g", "Produk Kebersihan", 24500, 12, 8, "pcs"],
  ["SNL-027", "8997008102", "Sunlight Jeruk Nipis 755ml", "Produk Kebersihan", 16000, 3, 8, "pcs"],
  ["LFB-028", "8997008103", "Sabun Lifebuoy Batang", "Produk Kebersihan", 4500, 35, 12, "pcs"],
  ["SNS-029", "8997008104", "Sampo Sunsilk 170ml", "Produk Kebersihan", 22000, 19, 8, "btl"],
];

const CUSTOMERS = [
  ["Pelanggan Umum", "", "Pelanggan default kasir (tanpa data pelanggan).", true],
  ["Ibu Ratna Sari", "081234567801", "Jl. Melati No. 12, Bandung", false],
  ["Bpk. Hendra Wijaya", "081234567802", "Jl. Kenanga No. 5, Bandung", false],
  ["Warung Berkah", "081234567803", "Jl. Raya Cibiru No. 88, Bandung", false],
  ["Ibu Maya Putri", "081234567804", "Jl. Anggrek No. 21, Bandung", false],
] as const;

/** Data demo (akun uji, katalog & transaksi contoh) hanya untuk pengembangan/staging eksplisit. */
function demoSeedAllowed(): boolean {
  const flag = process.env.ALLOW_DEMO_SEED?.trim().toLowerCase();
  if (flag === "0" || flag === "false" || flag === "no") return false;
  if (flag === "1" || flag === "true" || flag === "yes") return true;
  return process.env.NODE_ENV !== "production";
}

/** Seed minimal produksi: settings, pelanggan default, dan (bila env diatur) satu akun Admin. Tanpa data dummy. */
async function seedMinimalProduction(db: Db): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .insert(storeSettings)
      .values({
        id: 1,
        storeName: "PT. Makmur Jaya",
        phone: "",
        currency: "IDR",
        defaultCustomerName: "Pelanggan Umum",
        address: "",
        receiptFooter: "Terima kasih telah berbelanja di PT. Makmur Jaya.",
        isActive: true,
      })
      .onConflictDoNothing();

    const existingDefault = (await tx.execute(sql`select count(*)::int as n from customers where is_default = true`)) as unknown as { rows: { n: number }[] };
    if ((existingDefault.rows[0]?.n ?? 0) === 0) {
      await tx.insert(customers).values({
        name: "Pelanggan Umum",
        phone: "",
        address: "Pelanggan default kasir (tanpa data pelanggan).",
        isDefault: true,
        isActive: true,
      });
    }

    const password = process.env.SEED_ADMIN_PASSWORD?.trim();
    if (!password) {
      console.warn("[seed] Belum ada akun pengguna. Atur SEED_ADMIN_PASSWORD (dan opsional SEED_ADMIN_*) untuk membuat akun Admin pertama, lalu restart server.");
      return;
    }
    if (password.length < 12) {
      console.warn("[seed] SEED_ADMIN_PASSWORD minimal 12 karakter. Akun Admin pertama tidak dibuat.");
      return;
    }
    await tx.insert(users).values({
      name: process.env.SEED_ADMIN_NAME?.trim() || "Administrator",
      username: process.env.SEED_ADMIN_USERNAME?.trim() || "admin",
      email: process.env.SEED_ADMIN_EMAIL?.trim() || "admin@makmurjaya.co.id",
      passwordHash: hashPassword(password),
      role: "admin",
      shift: "Pagi",
      isActive: true,
    });
  });
}

export async function seedIfEmpty(db: Db): Promise<void> {
  const res = (await db.execute(sql`select count(*)::int as n from users`)) as unknown as { rows: { n: number }[] };
  if ((res.rows[0]?.n ?? 0) > 0) return;

  if (!demoSeedAllowed()) {
    await seedMinimalProduction(db);
    return;
  }

  await db.transaction(async (tx) => {
    // Akun uji (password hanya untuk demo; ganti setelah deploy).
    const userRows = await tx
      .insert(users)
      .values([
        {
          name: "Budi Santoso",
          username: "admin",
          email: "admin@makmurjaya.co.id",
          passwordHash: hashPassword("admin123"),
          role: "admin",
          shift: "Pagi",
          isActive: true,
        },
        {
          name: "Siti Rahma",
          username: "kasir",
          email: "kasir@makmurjaya.co.id",
          passwordHash: hashPassword("kasir123"),
          role: "kasir",
          shift: "Pagi",
          isActive: true,
        },
        {
          name: "Dewi Lestari",
          username: "kasir2",
          email: "dewi@makmurjaya.co.id",
          passwordHash: hashPassword("kasir123"),
          role: "kasir",
          shift: "Sore",
          isActive: false,
        },
      ])
      .returning({ id: users.id, username: users.username, name: users.name });
    const admin = userRows.find((u) => u.username === "admin")!;
    const kasir = userRows.find((u) => u.username === "kasir")!;

    await tx.insert(storeSettings).values({
      id: 1,
      storeName: "PT. Makmur Jaya",
      phone: "022-5551234",
      currency: "IDR",
      defaultCustomerName: "Pelanggan Umum",
      address: "Jl. Raya Makmur No. 1, Bandung, Jawa Barat",
      receiptFooter: "Terima kasih telah berbelanja di PT. Makmur Jaya. Barang yang sudah dibeli tidak dapat ditukar.",
      isActive: true,
    });

    const catRows = await tx
      .insert(categories)
      .values(CATEGORIES.map(([name, description]) => ({ name, description })))
      .returning({ id: categories.id, name: categories.name });
    const catId = new Map(catRows.map((c) => [c.name, c.id]));

    const custRows = await tx
      .insert(customers)
      .values(CUSTOMERS.map(([name, phone, address, isDefault]) => ({ name, phone, address, isDefault })))
      .returning({ id: customers.id, name: customers.name, isDefault: customers.isDefault });

    const prodRows = await tx
      .insert(products)
      .values(
        PRODUCTS.map(([sku, barcode, name, cat, price, stock, minStock, unit]) => ({
          sku,
          barcode,
          name,
          categoryId: catId.get(cat)!,
          price,
          stock,
          minStock,
          unit,
        })),
      )
      .returning({ id: products.id, sku: products.sku, name: products.name, price: products.price, categoryId: products.categoryId });
    const catName = new Map(catRows.map((c) => [c.id, c.name]));

    // ---- Riwayat penjualan 7 hari (deterministik) ----
    const rand = mulberry32(20250512);
    type Sale = {
      at: number;
      customerIdx: number;
      cashier: { id: number; name: string };
      items: { p: (typeof prodRows)[number]; qty: number }[];
      discountPct: number;
    };
    const sales: Sale[] = [];
    for (let d = 6; d >= 0; d--) {
      const count = d === 0 ? 6 : 6 + Math.floor(rand() * 5);
      for (let i = 0; i < count; i++) {
        let at: number;
        if (d === 0) at = Date.now() - (i * 19 + 7) * 60000;
        else at = startOfWibDay(d) + (8 * 60 + Math.floor(rand() * 12 * 60)) * 60000;
        const nItems = 1 + Math.floor(rand() * 4);
        const picked = new Set<number>();
        const items: Sale["items"] = [];
        while (items.length < nItems) {
          const idx = Math.floor(rand() * prodRows.length);
          if (picked.has(idx)) continue;
          picked.add(idx);
          items.push({ p: prodRows[idx], qty: 1 + Math.floor(rand() * 3) });
        }
        sales.push({
          at,
          customerIdx: rand() < 0.65 ? 0 : 1 + Math.floor(rand() * 4),
          cashier: rand() < 0.8 ? kasir : admin,
          items,
          discountPct: rand() < 0.1 ? 5 : 0,
        });
      }
    }
    sales.sort((a, b) => a.at - b.at);

    const seqPerDay = new Map<string, number>();
    const txValues = sales.map((s) => {
      const subtotal = s.items.reduce((a, it) => a + it.p.price * it.qty, 0);
      const discountAmount = Math.floor((subtotal * s.discountPct) / 100);
      const total = subtotal - discountAmount;
      const paid = Math.ceil(total / 5000) * 5000 + (rand() < 0.4 ? 5000 : 0);
      const dayKey = new Date(s.at + WIB).toISOString().slice(0, 10).replace(/-/g, "");
      const seq = (seqPerDay.get(dayKey) ?? 0) + 1;
      seqPerDay.set(dayKey, seq);
      const cust = custRows[s.customerIdx];
      return {
        invoiceNo: `MJ-${dayKey}-${String(seq).padStart(4, "0")}`,
        cashierId: s.cashier.id,
        cashierName: s.cashier.name,
        customerId: cust.id,
        customerName: cust.name,
        subtotal,
        discountType: "percent",
        discountValue: s.discountPct,
        discountAmount,
        total,
        paymentMethod: "tunai",
        amountPaid: paid,
        changeAmount: paid - total,
        status: "selesai",
        createdAt: new Date(s.at),
      };
    });

    const txRows = await tx
      .insert(transactions)
      .values(txValues)
      .returning({ id: transactions.id, invoiceNo: transactions.invoiceNo });
    const txId = new Map(txRows.map((r) => [r.invoiceNo, r.id]));

    const itemValues = sales.flatMap((s, i) =>
      s.items.map((it) => ({
        transactionId: txId.get(txValues[i].invoiceNo)!,
        productId: it.p.id,
        sku: it.p.sku,
        name: it.p.name,
        categoryName: catName.get(it.p.categoryId) ?? "",
        unitPrice: it.p.price,
        quantity: it.qty,
        subtotal: it.p.price * it.qty,
      })),
    );
    await tx.insert(transactionItems).values(itemValues);

    // ---- Stock log konsisten: stok awal -> penjualan & restock -> stok akhir ----
    const finalStock = new Map(PRODUCTS.map((p, i) => [prodRows[i].id, p[5]]));
    const restocks = [
      { sku: "BRS-006", qty: 30, daysAgo: 3, note: "Restock dari Supplier PT. Padi Makmur (SJ-8821)" },
      { sku: "AQA-007", qty: 48, daysAgo: 2, note: "Pengiriman rutin Distributor Tirta Jaya" },
      { sku: "SUS-010", qty: 24, daysAgo: 1, note: "Restock dari Supplier PT. Ultra Jaya" },
    ].map((r) => ({
      productId: prodRows.find((p) => p.sku === r.sku)!.id,
      qty: r.qty,
      at: startOfWibDay(r.daysAgo) + 9 * 3600000,
      note: r.note,
    }));

    type Ev = { at: number; productId: number; delta: number; note: string; txInvoice?: string; userId: number; userName: string };
    const events: Ev[] = [];
    sales.forEach((s, i) =>
      s.items.forEach((it) =>
        events.push({
          at: s.at,
          productId: it.p.id,
          delta: -it.qty,
          note: `Penjualan Kasir (POS) #${txValues[i].invoiceNo}`,
          txInvoice: txValues[i].invoiceNo,
          userId: s.cashier.id,
          userName: s.cashier.name,
        }),
      ),
    );
    restocks.forEach((r) =>
      events.push({ at: r.at, productId: r.productId, delta: r.qty, note: r.note, userId: admin.id, userName: admin.name }),
    );
    events.sort((a, b) => a.at - b.at);

    const net = new Map<number, number>();
    events.forEach((e) => net.set(e.productId, (net.get(e.productId) ?? 0) + e.delta));
    const running = new Map<number, number>();
    const logValues: (typeof stockLogs.$inferInsert)[] = [];
    const openAt = startOfWibDay(7) + 8 * 3600000;
    for (const p of prodRows) {
      const initial = finalStock.get(p.id)! - (net.get(p.id) ?? 0);
      running.set(p.id, initial);
      logValues.push({
        productId: p.id,
        type: "masuk",
        quantity: initial,
        stockBefore: 0,
        stockAfter: initial,
        note: "Stok awal",
        userId: admin.id,
        userName: admin.name,
        createdAt: new Date(openAt),
      });
    }
    for (const e of events) {
      const before = running.get(e.productId)!;
      const after = before + e.delta;
      running.set(e.productId, after);
      logValues.push({
        productId: e.productId,
        type: e.delta > 0 ? "masuk" : "keluar",
        quantity: Math.abs(e.delta),
        stockBefore: before,
        stockAfter: after,
        note: e.note,
        userId: e.userId,
        userName: e.userName,
        transactionId: e.txInvoice ? txId.get(e.txInvoice) : undefined,
        createdAt: new Date(e.at),
      });
    }
    // sisipkan dalam batch agar tidak melebihi batas parameter query
    for (let i = 0; i < logValues.length; i += 200) {
      await tx.insert(stockLogs).values(logValues.slice(i, i + 200));
    }
  });
}
