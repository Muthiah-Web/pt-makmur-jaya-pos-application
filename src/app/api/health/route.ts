import { sql } from "drizzle-orm";
import { getDb, getDbMode } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, mode: getDbMode() });
  } catch (err) {
    console.error("[health]", err);
    return Response.json({ ok: false }, { status: 500 });
  }
}
