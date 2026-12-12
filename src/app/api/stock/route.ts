import { ADMIN, readJson, route } from "@/server/http";
import { listStockLogs, restock } from "@/server/repo";

export const dynamic = "force-dynamic";

export const GET = route(ADMIN, async () => ({ logs: await listStockLogs(60) }));

export const POST = route(ADMIN, async ({ req, user }) => ({ item: await restock(await readJson(req), user) }));
