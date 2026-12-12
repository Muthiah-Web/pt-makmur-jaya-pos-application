"use client";

import {
  Bell,
  Calculator,
  ChartColumn,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  Search,
  Settings,
  Shapes,
  Store,
  UserCog,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { cartActions } from "@/lib/cart";
import { initials, shiftLabel } from "@/lib/format";
import type { Role } from "@/lib/types";
import { ToastProvider } from "./ui";

type Icon = typeof LayoutDashboard;
const ADMIN_MENU: { href: string; label: string; icon: Icon }[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pos", label: "Kasir (POS)", icon: Calculator },
  { href: "/produk", label: "Produk", icon: Package },
  { href: "/kategori", label: "Kategori", icon: Shapes },
  { href: "/stok", label: "Stok", icon: Warehouse },
  { href: "/transaksi", label: "Transaksi", icon: Receipt },
  { href: "/laporan", label: "Laporan", icon: ChartColumn },
  { href: "/pelanggan", label: "Pelanggan", icon: Users },
  { href: "/pengguna", label: "Pengguna", icon: UserCog },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings },
];
const KASIR_MENU: typeof ADMIN_MENU = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pos", label: "Layar POS", icon: Calculator },
  { href: "/transaksi", label: "Riwayat Transaksi", icon: Receipt },
  { href: "/pelanggan", label: "Pelanggan", icon: Users },
];

export default function AppShell({
  user,
  lowStockCount,
  mode,
  storeName,
  children,
}: {
  user: { name: string; role: Role; shift: string };
  lowStockCount: number;
  mode: "postgres" | "demo";
  storeName: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pop, setPop] = useState<"bell" | "store" | null>(null);
  const [q, setQ] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const menu = user.role === "admin" ? ADMIN_MENU : KASIR_MENU;

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* tetap lanjut ke halaman login */
    } finally {
      cartActions.clear();
      window.location.replace("/login");
    }
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const term = encodeURIComponent(q.trim());
    router.push(user.role === "admin" ? `/produk?q=${term}` : `/pos?q=${term}`);
    setQ("");
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-white">
          <Store className="h-5 w-5" />
        </span>
        <div className="leading-tight">
          <p className="text-[15px] font-bold text-primary">{storeName}</p>
          <p className="text-xs text-slate-600">Toko Kelontong &amp; POS</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {menu.map((m) => {
          const active = pathname === m.href || pathname.startsWith(m.href + "/");
          const Icon = m.icon;
          return (
            <Link
              key={m.href}
              href={m.href}
              onClick={() => setOpen(false)}
              aria-current={active ? "page" : undefined}
              className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active ? "bg-blue-50 text-primary" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {active && <span className="absolute inset-y-1 left-0 w-1 rounded-r bg-primary" />}
              <Icon className="h-5 w-5" />
              {m.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-slate-200 p-3">
        <button
          type="button"
          onClick={logout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
        >
          <LogOut className="h-5 w-5" /> {loggingOut ? "Keluar..." : "Keluar"}
        </button>
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="min-h-screen">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white print:hidden lg:block">{sidebar}</aside>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden print:hidden">
            <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
            <aside className="absolute inset-y-0 left-0 w-64 border-r border-slate-200 bg-white">
              <button type="button" className="absolute right-2 top-2 rounded p-1 text-slate-500" onClick={() => setOpen(false)} aria-label="Tutup menu">
                <X className="h-5 w-5" />
              </button>
              {sidebar}
            </aside>
          </div>
        )}

        <div className="lg:pl-64">
          <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 print:hidden sm:px-6">
            <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu">
              <Menu className="h-5 w-5" />
            </button>
            <form onSubmit={submitSearch} className="relative hidden max-w-xl flex-1 sm:block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={user.role === "admin" ? "Cari produk, SKU, atau transaksi..." : "Cari produk, barcode, atau no. nota..."}
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </form>
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <Link href="/pos" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover">
                <Calculator className="h-4 w-4" /> <span className="hidden sm:inline">Buka Kasir</span>
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPop(pop === "bell" ? null : "bell")}
                  className="relative rounded-lg p-2 text-slate-700 hover:bg-slate-100"
                  aria-label="Notifikasi"
                >
                  <Bell className="h-5 w-5" />
                  {lowStockCount > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-600" />}
                </button>
                {pop === "bell" && (
                  <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-lg">
                    <p className="mb-1 font-semibold">Notifikasi</p>
                    {lowStockCount > 0 ? (
                      <p className="text-slate-600">
                        <span className="font-semibold text-red-600">{lowStockCount} produk</span> berstatus stok menipis/habis.{" "}
                        {user.role === "admin" && (
                          <Link href="/stok" onClick={() => setPop(null)} className="font-medium text-primary underline">
                            Lihat stok
                          </Link>
                        )}
                      </p>
                    ) : (
                      <p className="text-slate-600">Tidak ada peringatan stok.</p>
                    )}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPop(pop === "store" ? null : "store")}
                  className="rounded-lg p-2 text-slate-700 hover:bg-slate-100"
                  aria-label="Info toko"
                >
                  <Store className="h-5 w-5" />
                </button>
                {pop === "store" && (
                  <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-lg">
                    <p className="font-semibold">{storeName}</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 text-secondary">
                      <span className="h-2 w-2 rounded-full bg-secondary" /> Toko Aktif
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Database: {mode === "postgres" ? "PostgreSQL (DATABASE_URL terhubung)" : "Mode demo in-memory (DATABASE_URL belum diatur)"}
                    </p>
                  </div>
                )}
              </div>

              <span className="hidden h-8 w-px bg-slate-200 sm:block" />
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-primary">{initials(user.name)}</span>
                <div className="hidden leading-tight sm:block">
                  <p className="text-sm font-semibold">{user.name}</p>
                  <p className="text-xs text-slate-600">{user.role === "admin" ? "Admin Toko" : `Kasir ${shiftLabel(user.shift).name}`}</p>
                </div>
              </div>
            </div>
          </header>
          <main className="p-4 sm:p-6" onClick={() => pop && setPop(null)}>
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
