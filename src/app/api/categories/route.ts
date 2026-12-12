import { ADMIN, ANY, readJson, route } from "@/server/http";
import { createCategory, listCategories } from "@/server/repo";

export const dynamic = "force-dynamic";

export const GET = route(ANY, async () => ({ items: await listCategories() }));

export const POST = route(ADMIN, async ({ req }) => ({ item: await createCategory(await readJson(req)) }));
