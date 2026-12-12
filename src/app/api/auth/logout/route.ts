import { handle } from "@/server/http";
import { clearSessionCookie } from "@/server/session";

export const dynamic = "force-dynamic";

export const POST = handle(async () => {
  await clearSessionCookie();
  return { ok: true };
});
