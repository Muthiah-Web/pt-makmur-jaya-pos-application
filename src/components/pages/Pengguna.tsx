"use client";

import { Check, Plus, ShieldCheck, User, UserCheck, Users, X } from "lucide-react";
import { useMemo, useState } from "react";
import { api, useApi } from "@/lib/api";
import { fmtDateTime, initials, num } from "@/lib/format";
import type { Role, UserRow } from "@/lib/types";
import { ActiveBadge, Badge, Button, Card, EditButton, Empty, ErrorBox, Field, FilterBar, Kpi, Modal, PageHeader, RoleBadge, SearchInput, Spinner, TableWrap, tdCls, thCls, useToast, selectCls, inputCls } from "../ui";

interface Form {
  id?: number;
  name: string;
  username: string;
  email: string;
  password: string;
  role: Role;
  shift: string;
  isActive: boolean;
}

export function PenggunaScreen({ meId }: { meId: number }) {
  const toast = useToast();
  const { data, error, loading, reload } = useApi<{ items: UserRow[] }>("/api/users");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const items = useMemo(() => data?.items ?? [], [data]);
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return items.filter(
      (u) =>
        (!t || u.name.toLowerCase().includes(t) || u.username.includes(t) || u.email.includes(t)) &&
        (!role || u.role === role) &&
        (!status || (status === "aktif" ? u.isActive : !u.isActive)),
    );
  }, [items, q, role, status]);

  async function save() {
    if (!form || saving) return;
    setFormError(null);
    if (!form.id && form.password.length < 6) return setFormError("Password minimal 6 karakter.");
    setSaving(true);
    try {
      const body = { ...form, password: form.password || undefined };
      if (form.id) await api(`/api/users/${form.id}`, { method: "PUT", body });
      else await api("/api/users", { method: "POST", body });
      toast(form.id ? "Pengguna diperbarui." : "Pengguna ditambahkan.");
      setForm(null);
      reload();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Gagal menyimpan pengguna.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Manajemen Pengguna"
        subtitle="Kelola akun Admin dan Kasir PT. Makmur Jaya beserta status aksesnya."
        actions={
          <Button onClick={() => (setFormError(null), setForm({ name: "", username: "", email: "", password: "", role: "kasir", shift: "Pagi", isActive: true }))}>
            <Plus className="h-4 w-4" /> Tambah Pengguna
          </Button>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total Pengguna" value={num(items.length)} icon={<Users className="h-5 w-5" />} />
        <Kpi label="Akun Aktif" value={num(items.filter((u) => u.isActive).length)} icon={<UserCheck className="h-5 w-5" />} tone="green" valueTone="green" />
        <Kpi label="Role Admin" value={num(items.filter((u) => u.role === "admin").length)} icon={<ShieldCheck className="h-5 w-5" />} tone="primary" valueTone="primary" />
        <Kpi label="Role Kasir" value={num(items.filter((u) => u.role === "kasir").length)} icon={<User className="h-5 w-5" />} tone="green" valueTone="green" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card>
          <FilterBar>
            <SearchInput value={q} onChange={setQ} placeholder="Cari nama, username, atau email..." className="min-w-[220px] flex-1" />
            <label className="flex items-center gap-2 text-sm text-slate-600">
              Role:
              <select className={selectCls} value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter role">
                <option value="">Semua Role</option>
                <option value="admin">Admin</option>
                <option value="kasir">Kasir</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              Status:
              <select className={selectCls} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
                <option value="">Semua Status</option>
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </label>
          </FilterBar>
          {loading && <Spinner />}
          {error && (
            <div className="p-4">
              <ErrorBox message={error} onRetry={reload} />
            </div>
          )}
          {data && (
            <TableWrap>
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className={thCls}>Nama Lengkap</th>
                    <th className={thCls}>Email / Username</th>
                    <th className={thCls}>Role</th>
                    <th className={thCls}>Status</th>
                    <th className={thCls}>Terakhir Login</th>
                    <th className={`${thCls} text-right`}>Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filtered.map((u) => (
                    <tr key={u.id}>
                      <td className={tdCls}>
                        <div className="flex items-center gap-3">
                          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${u.role === "admin" ? "bg-blue-100 text-primary" : "bg-green-100 text-secondary"}`}>{initials(u.name)}</span>
                          <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                            {u.name} {u.id === meId && <Badge tone="slate">Anda</Badge>}
                          </p>
                        </div>
                      </td>
                      <td className={tdCls}>
                        <p className="font-medium text-slate-800">{u.email}</p>
                        <p className="text-xs text-slate-500">@{u.username}</p>
                      </td>
                      <td className={tdCls}>
                        <RoleBadge role={u.role} />
                      </td>
                      <td className={tdCls}>
                        <ActiveBadge isActive={u.isActive} />
                      </td>
                      <td className={`${tdCls} whitespace-nowrap tabular-nums`}>{u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : "Belum pernah"}</td>
                      <td className={`${tdCls} text-right`}>
                        <EditButton
                          ariaLabel={`Edit ${u.name}`}
                          onClick={() => (setFormError(null), setForm({ id: u.id, name: u.name, username: u.username, email: u.email, password: "", role: u.role, shift: u.shift, isActive: u.isActive }))}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length === 0 && <Empty>Pengguna tidak ditemukan.</Empty>}
            </TableWrap>
          )}
        </Card>

        <Card className="h-fit p-5">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-primary" /> Ringkasan Hak Akses
          </h2>
          <p className="mb-4 text-sm text-slate-500">Dua tingkat akses pada POS PT. Makmur Jaya:</p>
          <div className="space-y-4 text-sm">
            <section className="rounded-xl border border-blue-100 bg-blue-50/60 p-4" aria-label="Hak akses Admin">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900">Admin</h3>
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">Akses Penuh</p>
                </div>
              </div>
              <ul className="mt-3 space-y-1.5 text-slate-700">
                {["Dashboard, Kasir (POS), Transaksi", "Kelola Produk, Kategori, dan Stok", "Laporan Penjualan & ekspor", "Kelola Pelanggan & Pengguna", "Pengaturan Toko"].map((x) => (
                  <li key={x} className="flex items-start gap-1.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-secondary" /> {x}
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-xl border border-green-100 bg-green-50/60 p-4" aria-label="Hak akses Kasir">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-white">
                  <User className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-semibold text-slate-900">Kasir</h3>
                  <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Akses Terbatas</p>
                </div>
              </div>
              <ul className="mt-3 space-y-1.5 text-slate-700">
                {["Dashboard Kasir & Layar POS", "Riwayat transaksi milik sendiri", "Kelola Pelanggan"].map((x) => (
                  <li key={x} className="flex items-start gap-1.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-secondary" /> {x}
                  </li>
                ))}
                <li className="flex items-start gap-1.5 text-slate-500">
                  <X className="mt-0.5 h-4 w-4 shrink-0 text-red-500" /> Tidak dapat membuka rute khusus Admin
                </li>
              </ul>
            </section>
            <p className="text-xs text-slate-500">Catatan: role dan status akun yang sedang Anda gunakan tidak dapat diubah dari formulir edit.</p>
          </div>
        </Card>
      </div>

      <Modal
        open={!!form}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit Pengguna" : "Tambah Pengguna"}
        footer={
          <>
            <Button variant="outline" onClick={() => setForm(null)}>
              Batal
            </Button>
            <Button loading={saving} onClick={save}>
              Simpan
            </Button>
          </>
        }
      >
        {form && (
          <div className="grid gap-4 sm:grid-cols-2">
            {formError && (
              <div className="sm:col-span-2">
                <ErrorBox message={formError} />
              </div>
            )}
            <div className="sm:col-span-2">
              <Field label="Nama Lengkap">
                <input className={inputCls} maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
            </div>
            <Field label="Username">
              <input className={inputCls} maxLength={50} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} autoComplete="off" />
            </Field>
            <Field label="Email">
              <input className={inputCls} type="email" maxLength={120} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="off" />
            </Field>
            <div className="sm:col-span-2">
              <Field label={form.id ? "Password Baru" : "Password"} hint={form.id ? "Kosongkan jika tidak ingin mengubah password." : "Minimal 6 karakter."}>
                <input className={inputCls} type="password" maxLength={128} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="new-password" />
              </Field>
            </div>
            <Field label="Role">
              <select className={inputCls} value={form.role} disabled={form.id === meId} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
                <option value="kasir">Kasir</option>
                <option value="admin">Admin</option>
              </select>
            </Field>
            <Field label="Shift">
              <select className={inputCls} value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
                <option value="Pagi">Pagi (07:00–15:00)</option>
                <option value="Sore">Sore (15:00–23:00)</option>
              </select>
            </Field>
            <Field label="Status">
              <select className={inputCls} value={form.isActive ? "1" : "0"} disabled={form.id === meId} onChange={(e) => setForm({ ...form, isActive: e.target.value === "1" })}>
                <option value="1">Aktif</option>
                <option value="0">Nonaktif</option>
              </select>
            </Field>
          </div>
        )}
      </Modal>
    </>
  );
}
