import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role, SessionUser } from "@/lib/types";
import { getUserById } from "./repo";

export const SESSION_COOKIE = "mj_session";

const DEV_SECRET = "makmur-jaya-dev-secret-ganti-di-produksi";

function secret(): string {
  const value = process.env.SESSION_SECRET?.trim();
  if (process.env.NODE_ENV === "production") {
    if (!value || value === DEV_SECRET || value.length < 32) {
      throw new Error("SESSION_SECRET produksi wajib diatur (acak, minimal 32 karakter, bukan nilai default pengembangan).");
    }
    return value;
  }
  return value || DEV_SECRET;
}

function sign(data: string): string {
  return createHmac("sha256", secret()).update(data).digest("base64url");
}

export function createToken(userId: number, ttlSeconds: number): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: Math.floor(Date.now() / 1000) + ttlSeconds })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readToken(token: string | undefined): number | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { uid: number; exp: number };
    if (!data.uid || data.exp < Date.now() / 1000) return null;
    return data.uid;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: number, remember: boolean, secure: boolean) {
  const ttl = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 12;
  const jar = await cookies();
  jar.set(SESSION_COOKIE, createToken(userId, ttl), {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    ...(remember ? { maxAge: ttl } : {}),
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

/** Pengguna aktif dari cookie sesi (diverifikasi ulang ke database: akun nonaktif otomatis ditolak). */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const uid = readToken(jar.get(SESSION_COOKIE)?.value);
  if (!uid) return null;
  const u = await getUserById(uid);
  if (!u || !u.isActive) return null;
  return { id: u.id, name: u.name, username: u.username, email: u.email, role: u.role, shift: u.shift };
}

/** Guard untuk halaman (server component): redirect bila belum login / bukan role yang diizinkan. */
export async function requirePageUser(roles?: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (roles && !roles.includes(user.role)) redirect("/dashboard");
  return user;
}
