import { ADMIN, ANY, readJson, route } from "@/server/http";
import { getSettings, updateSettings } from "@/server/repo";

export const dynamic = "force-dynamic";

export const GET = route(ANY, async () => ({ item: await getSettings() }));

export const PUT = route(ADMIN, async ({ req }) => ({ item: await updateSettings(await readJson(req)) }));
