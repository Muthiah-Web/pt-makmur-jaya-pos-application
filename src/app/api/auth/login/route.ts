import { AppError, handle, readJson } from "@/server/http";
import { str } from "@/server/errors";
import { authenticate } from "@/server/repo";
import { setSessionCookie } from "@/server/session";

export const dynamic = "force-dynamic";

export const POST = handle(async (req) => {
  const b = await readJson(req);
  const login = str(b.login, "Username atau email", { max: 120 });
  const password = typeof b.password === "string" ? b.password : "";
  if (!password) throw new AppError("Password wajib diisi.");
  const user = await authenticate(login, password);
  const proto = req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  await setSessionCookie(user.id, b.remember === true, proto === "https");
  return {
    user: { id: user.id, name: user.name, role: user.role },
    redirectTo: "/dashboard", // Dashboard Admin atau Dashboard Kasir ditentukan oleh role di halaman tsb.
  };
});
