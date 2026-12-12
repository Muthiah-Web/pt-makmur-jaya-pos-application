"use client";

import { useSyncExternalStore } from "react";
import type { ProductRow } from "./types";

export interface CartItem {
  productId: number;
  sku: string;
  name: string;
  categoryName: string;
  price: number;
  quantity: number;
  maxStock: number;
}

export interface CartState {
  items: CartItem[];
  customerId: number | null;
  discountType: "nominal" | "percent";
  discountValue: number;
}

const KEY = "mj_cart_v1";
const EMPTY: CartState = { items: [], customerId: null, discountType: "nominal", discountValue: 0 };

let state: CartState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function parse(raw: string | null): CartState {
  if (!raw) return EMPTY;
  try {
    const p = JSON.parse(raw) as Partial<CartState>;
    return {
      items: Array.isArray(p.items) ? p.items : [],
      customerId: typeof p.customerId === "number" ? p.customerId : null,
      discountType: p.discountType === "percent" ? "percent" : "nominal",
      discountValue: Number.isInteger(p.discountValue) ? (p.discountValue as number) : 0,
    };
  } catch {
    return EMPTY;
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    state = parse(localStorage.getItem(KEY));
  } catch {
    state = EMPTY;
  }
}

function commit(next: CartState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* penyimpanan penuh / diblokir: tetap jalan di memori */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      state = parse(e.newValue);
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useCart(): CartState {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state;
    },
    () => EMPTY,
  );
}

export type CartResult = { ok: true } | { ok: false; message: string };

export const cartActions = {
  add(p: ProductRow, qty = 1): CartResult {
    load();
    if (!p.isActive) return { ok: false, message: `${p.name} nonaktif dan tidak dapat dijual.` };
    if (p.stock <= 0) return { ok: false, message: `Stok ${p.name} habis. Penjualan diblokir.` };
    const existing = state.items.find((i) => i.productId === p.id);
    const nextQty = (existing?.quantity ?? 0) + qty;
    if (nextQty > p.stock) return { ok: false, message: `Kuantitas melebihi stok tersedia (${p.stock}) untuk ${p.name}.` };
    const items = existing
      ? state.items.map((i) => (i.productId === p.id ? { ...i, quantity: nextQty, maxStock: p.stock, price: p.price } : i))
      : [
          ...state.items,
          { productId: p.id, sku: p.sku, name: p.name, categoryName: p.categoryName, price: p.price, quantity: qty, maxStock: p.stock },
        ];
    commit({ ...state, items });
    return { ok: true };
  },
  setQty(productId: number, qty: number): CartResult {
    load();
    const it = state.items.find((i) => i.productId === productId);
    if (!it) return { ok: true };
    if (qty <= 0) {
      commit({ ...state, items: state.items.filter((i) => i.productId !== productId) });
      return { ok: true };
    }
    if (qty > it.maxStock) {
      return { ok: false, message: `Kuantitas melebihi stok tersedia (${it.maxStock}) untuk ${it.name}.` };
    }
    commit({ ...state, items: state.items.map((i) => (i.productId === productId ? { ...i, quantity: qty } : i)) });
    return { ok: true };
  },
  remove(productId: number) {
    load();
    commit({ ...state, items: state.items.filter((i) => i.productId !== productId) });
  },
  clear() {
    load();
    commit(EMPTY);
  },
  setCustomer(customerId: number | null) {
    load();
    commit({ ...state, customerId });
  },
  setDiscount(discountType: "nominal" | "percent", discountValue: number) {
    load();
    commit({ ...state, discountType, discountValue });
  },
  /** Sinkronkan harga/stok keranjang dengan data terbaru dari server. */
  sync(products: ProductRow[]) {
    load();
    const map = new Map(products.map((p) => [p.id, p]));
    const items = state.items
      .map((i) => {
        const p = map.get(i.productId);
        if (!p || !p.isActive || p.stock <= 0) return null;
        return { ...i, name: p.name, price: p.price, maxStock: p.stock, quantity: Math.min(i.quantity, p.stock) };
      })
      .filter((x): x is CartItem => x !== null);
    if (JSON.stringify(items) !== JSON.stringify(state.items)) commit({ ...state, items });
  },
};

export function calcDiscount(subtotal: number, type: "nominal" | "percent", value: number): number {
  const v = Math.max(0, Math.trunc(value) || 0);
  if (type === "percent") return Math.floor((subtotal * Math.min(v, 100)) / 100);
  return Math.min(v, subtotal);
}

export function cartTotals(c: CartState) {
  const subtotal = c.items.reduce((a, i) => a + i.price * i.quantity, 0);
  const discountAmount = calcDiscount(subtotal, c.discountType, c.discountValue);
  return {
    subtotal,
    discountAmount,
    total: subtotal - discountAmount,
    itemCount: c.items.length,
    pieces: c.items.reduce((a, i) => a + i.quantity, 0),
  };
}
