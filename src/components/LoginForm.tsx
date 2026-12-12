"use client";

import { AlertCircle, Eye, EyeOff, Lock, LogIn, Loader2, ShieldCheck, Store, User, UserCog, Calculator } from "lucide-react";
import { useState } from "react";
import { cartActions } from "@/lib/cart";

const DEMO_ACCOUNTS = [
  { role: "Admin", name: "Budi Santoso", login: "admin", password: "admin123", icon: UserCog, desc: "Akses penuh seluruh modul" },
  { role: "Kasir", name: "Siti Rahma", login: "kasir", password: "kasir123", icon: Calculator, desc: "Layar POS, transaksi & pelanggan" },
];

export default function LoginForm({ mode }: { mode: "postgres" | "demo" }) {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(l: string, p: string) {
    if (loading) return;
    setError(null);
    if (!l.trim() || !p) {
      setError("Username/email dan password wajib diisi.");
      return;
    }
    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ login: l.trim(), password: p, remember }),
        credentials: "same-origin",
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => null)) as { error?: string; redirectTo?: string } | null;
      if (!res.ok) throw new Error(data?.error ?? "Login gagal. Silakan coba lagi.");
      cartActions.clear();
      window.location.replace(data?.redirectTo ?? "/dashboard");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") setError("Server tidak merespons. Periksa koneksi lalu coba lagi.");
      else setError(err instanceof Error ? err.message : "Terjadi kesalahan tak terduga.");
    } finally {
      clearTimeout(timer);
      setLoading(false); // selalu reset agar tombol tidak stuck di "Memproses..."
    }
  }

  function pickAccount(a: (typeof DEMO_ACCOUNTS)[number]) {
    setLogin(a.login);
    setPassword(a.password);
    void submit(a.login, a.password);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-blue-100 text-primary">
            <Store className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-primary">PT. Makmur Jaya</h1>
          <p className="mt-1 text-sm text-slate-600">Sistem Point of Sales Toko Kelontong</p>
        </div>

        <form
          className="mt-8 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(login, password);
          }}
          noValidate
        >
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{error}</span>
            </div>
          )}
          <div>
            <label htmlFor="login" className="mb-1.5 block text-sm font-medium">
              Email atau Username
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-600" />
              <input
                id="login"
                autoComplete="username"
                value={login}
                onChange={(e) => setLogin(e.target.value)}
                placeholder="kasir@makmurjaya.co.id"
                className="w-full rounded-lg border border-slate-300 py-3 pl-11 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-600" />
              <input
                id="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password Anda"
                className="w-full rounded-lg border border-slate-300 py-3 pl-11 pr-11 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-700"
              >
                {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-primary" />
            Ingat saya
          </label>
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Memproses...
              </>
            ) : (
              <>
                Masuk <LogIn className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {process.env.NODE_ENV !== "production" && (
          <div className="mt-6 border-t border-slate-200 pt-5">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Akun uji (klik untuk masuk)</p>
            <div className="grid grid-cols-2 gap-3">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  key={a.role}
                  type="button"
                  disabled={loading}
                  onClick={() => pickAccount(a)}
                  className="rounded-lg border border-slate-200 p-3 text-left transition-colors hover:border-primary hover:bg-blue-50 disabled:opacity-60"
                >
                  <a.icon className="mb-1.5 h-5 w-5 text-primary" />
                  <p className="text-sm font-semibold">{a.role}</p>
                  <p className="text-xs text-slate-600">{a.desc}</p>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {a.login} / {a.password}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-start gap-3 border-t border-slate-200 pt-5 text-sm text-slate-700">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <p>
            Hak akses sistem hanya diperuntukkan bagi <b>Admin</b> &amp; <b>Kasir</b> terdaftar PT. Makmur Jaya.
          </p>
        </div>
        {mode === "demo" && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Mode demo: <code>DATABASE_URL</code> belum diatur, data disimpan sementara di memori server dan hilang saat server restart.
          </p>
        )}
      </div>
      <p className="mt-6 text-xs text-slate-500">© 2025 PT. Makmur Jaya. Seluruh hak cipta dilindungi.</p>
    </main>
  );
}
