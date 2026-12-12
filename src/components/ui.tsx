"use client";

import { AlertCircle, CheckCircle2, Loader2, Lock, Pencil, Search, ShieldCheck, Trash2, User, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { Role, StockStatus } from "@/lib/types";

export const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";
export const selectCls = `${inputCls} w-auto shrink-0`;
export const lockedInputCls =
  "w-full rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 pr-10 text-sm font-medium text-slate-600 outline-none disabled:cursor-not-allowed";
export const thCls = "px-4 py-3 text-left text-xs font-semibold text-slate-600 whitespace-nowrap";
export const tdCls = "px-4 py-3 text-sm text-slate-700";

export type Tone = "primary" | "green" | "amber" | "red" | "slate";

const TONE_BG: Record<Tone, string> = {
  primary: "bg-blue-100 text-primary",
  green: "bg-green-100 text-secondary",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-red-100 text-red-700",
  slate: "bg-slate-100 text-slate-600",
};
const TONE_TEXT: Record<Tone, string> = {
  primary: "text-primary",
  green: "text-secondary",
  amber: "text-amber-800",
  red: "text-red-600",
  slate: "text-slate-900",
};

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-xl border border-slate-200 bg-white ${className}`}>{children}</div>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Kpi({
  label,
  value,
  icon,
  tone = "primary",
  valueTone = "slate",
  hint,
  badge,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  valueTone?: Tone;
  hint?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-slate-600">{label}</p>
        {icon && <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${TONE_BG[tone]}`}>{icon}</span>}
      </div>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
        <p className={`text-2xl font-bold tabular-nums sm:text-[28px] ${TONE_TEXT[valueTone]}`}>{value}</p>
        {badge}
      </div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </Card>
  );
}

export function Badge({ tone = "slate", className = "", children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${TONE_BG[tone]} ${className}`}>{children}</span>;
}

export function StockBadge({ status }: { status: StockStatus }) {
  const map: Record<StockStatus, [Tone, string, string]> = {
    aman: ["green", "Stok Aman", ""],
    menipis: ["amber", "Stok Menipis", " border border-tertiary/50 font-semibold"],
    habis: ["red", "Stok Habis", ""],
  };
  const [tone, label, extra] = map[status];
  return (
    <Badge tone={tone} className={extra}>
      {label}
    </Badge>
  );
}

export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return <Badge tone={isActive ? "green" : "slate"}>{isActive ? "Aktif" : "Nonaktif"}</Badge>;
}

export function RoleBadge({ role }: { role: Role }) {
  return role === "admin" ? (
    <Badge tone="primary">
      <ShieldCheck className="h-3 w-3" /> Admin
    </Badge>
  ) : (
    <Badge tone="green">
      <User className="h-3 w-3" /> Kasir
    </Badge>
  );
}

type BtnVariant = "primary" | "secondary" | "outline" | "danger" | "ghost" | "dangerOutline";
const BTN: Record<BtnVariant, string> = {
  primary: "bg-primary text-white hover:bg-primary-hover border border-primary",
  secondary: "bg-secondary text-white hover:bg-secondary-hover border border-secondary",
  outline: "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50",
  danger: "bg-red-600 text-white border border-red-600 hover:bg-red-700",
  dangerOutline: "bg-white text-red-600 border border-red-200 hover:bg-red-50",
  ghost: "bg-transparent text-slate-600 border border-transparent hover:bg-slate-100",
};

export function buttonCls(variant: BtnVariant = "primary", size: "sm" | "md" | "lg" = "md", className = ""): string {
  const sz = size === "sm" ? "px-3 py-1.5 text-xs" : size === "lg" ? "px-5 py-3 text-base" : "px-4 py-2 text-sm";
  return `inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${sz} ${BTN[variant]} ${className}`;
}

export function Button({
  variant = "primary",
  loading = false,
  size = "md",
  className = "",
  children,
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; loading?: boolean; size?: "sm" | "md" | "lg" }) {
  return (
    <button type="button" {...rest} disabled={disabled || loading} className={buttonCls(variant, size, className)}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export function EditButton({ onClick, label = "Edit", ariaLabel }: { onClick: () => void; label?: string; ariaLabel?: string }) {
  return (
    <Button size="sm" variant="outline" onClick={onClick} aria-label={ariaLabel}>
      <Pencil className="h-3.5 w-3.5" /> {label}
    </Button>
  );
}

export function DeleteButton({ onClick, label = "Hapus", ariaLabel }: { onClick: () => void; label?: string; ariaLabel?: string }) {
  return (
    <Button size="sm" variant="dangerOutline" onClick={onClick} aria-label={ariaLabel}>
      <Trash2 className="h-3.5 w-3.5" /> {label}
    </Button>
  );
}

export function TabPills<T extends string>({
  tabs,
  value,
  onChange,
  ariaLabel,
}: {
  tabs: { id: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={ariaLabel}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${value === t.id ? "bg-primary text-white shadow-sm" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">{children}</div>;
}

export function Field({ label, error, hint, locked = false, children }: { label: string; error?: string | null; hint?: string; locked?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-slate-700">{label}</span>
        {locked && (
          <Badge tone="slate" className="border border-dashed border-slate-300 bg-slate-50 uppercase tracking-wide">
            <Lock className="h-3 w-3" /> Terkunci
          </Badge>
        )}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export function LockedInput({ value }: { value: string }) {
  return (
    <span className="relative block">
      <input className={lockedInputCls} value={value} disabled readOnly aria-readonly="true" />
      <Lock className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    </span>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input className={`${inputCls} pl-9`} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  const w = size === "sm" ? "max-w-md" : size === "lg" ? "max-w-3xl" : "max-w-xl";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`my-auto w-full ${w} rounded-xl bg-white shadow-xl`}>
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-md p-1 text-slate-500 hover:bg-slate-100" aria-label="Tutup">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="no-print flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = "Hapus",
  onConfirm,
  onClose,
  loading,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
  loading?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button variant="danger" loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-slate-700">{message}</p>
    </Modal>
  );
}

export function Spinner({ label = "Memuat data..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
      <Loader2 className="h-4 w-4 animate-spin" /> {label}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      <span className="flex items-center gap-2">
        <AlertCircle className="h-4 w-4 shrink-0" /> {message}
      </span>
      {onRetry && (
        <Button size="sm" variant="dangerOutline" onClick={onRetry}>
          Coba lagi
        </Button>
      )}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="px-4 py-10 text-center text-sm text-slate-500">{children}</div>;
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

/* ---------------- Toast ---------------- */

type ToastType = "success" | "error";
const ToastCtx = createContext<(message: string, type?: ToastType) => void>(() => undefined);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; message: string; type: ToastType }[]>([]);
  const push = useCallback((message: string, type: ToastType = "success") => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, message, type }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="no-print pointer-events-none fixed bottom-4 right-4 z-[60] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2 rounded-lg border px-4 py-3 text-sm shadow-lg ${
              t.type === "success" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {t.type === "success" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
