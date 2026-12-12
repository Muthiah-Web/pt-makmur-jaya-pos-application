import type { Role, SessionUser } from "@/lib/types";
import { AppError } from "./errors";
import { getCurrentUser } from "./session";

export { AppError, readJson } from "./errors";

function errorResponse(err: unknown): Response {
  if (err instanceof AppError) return Response.json({ error: err.message }, { status: err.status });
  console.error("[api] error:", err);
  return Response.json({ error: "Terjadi kesalahan pada server. Silakan coba lagi." }, { status: 500 });
}

type Ctx = { params: Promise<Record<string, string>> };

/** Bungkus handler dengan penanganan error -> JSON. */
export function handle(fn: (req: Request, ctx: Ctx) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx): Promise<Response> => {
    try {
      const out = await fn(req, ctx);
      return out instanceof Response ? out : Response.json(out);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

/** Handler terautentikasi + pembatasan role (RBAC ditegakkan di sisi server). */
export function route(
  roles: Role[],
  fn: (c: { req: Request; user: SessionUser; params: Record<string, string> }) => Promise<unknown>,
) {
  return handle(async (req, ctx) => {
    const user = await getCurrentUser();
    if (!user) throw new AppError("Sesi berakhir. Silakan masuk kembali.", 401);
    if (!roles.includes(user.role)) throw new AppError("Anda tidak memiliki akses ke fitur ini.", 403);
    const params = ctx?.params ? await ctx.params : {};
    return fn({ req, user, params });
  });
}

export const ADMIN: Role[] = ["admin"];
export const ANY: Role[] = ["admin", "kasir"];

export function idParam(params: Record<string, string>): number {
  const n = Number(params.id);
  if (!Number.isInteger(n) || n <= 0) throw new AppError("ID tidak valid.", 400);
  return n;
}
