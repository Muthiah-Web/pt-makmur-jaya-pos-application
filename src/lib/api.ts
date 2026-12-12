"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cartActions } from "./cart";

export async function api<T>(url: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url, {
      method: init.method ?? "GET",
      headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      credentials: "same-origin",
      signal: controller.signal,
    });
    const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
    if (res.status === 401 && !url.startsWith("/api/auth/")) {
      cartActions.clear();
      window.location.replace("/login");
      throw new Error("Sesi berakhir. Silakan masuk kembali.");
    }
    if (!res.ok) throw new Error(data?.error ?? `Permintaan gagal (${res.status}).`);
    return data as T;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw new Error("Server tidak merespons. Coba lagi.");
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** Hook ambil data GET; reload() untuk memuat ulang. */
export function useApi<T>(url: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(url !== null);
  const [tick, setTick] = useState(0);
  const seq = useRef(0);

  useEffect(() => {
    if (url === null) return;
    const id = ++seq.current;
    let alive = true;
    api<T>(url)
      .then((d) => {
        if (alive && id === seq.current) {
          setData(d);
          setError(null);
        }
      })
      .catch((e: Error) => {
        if (alive && id === seq.current) setError(e.message);
      })
      .finally(() => {
        if (alive && id === seq.current) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [url, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, reload, setData };
}
