import { ADMIN, ANY, readJson, route } from "@/server/http";
import { createProduct, listProducts } from "@/server/repo";

export const dynamic = "force-dynamic";

export const GET = route(ANY, async () => ({ items: await listProducts() }));

export const POST = route(ADMIN, async ({ req, user }) => ({ item: await createProduct(await readJson(req), user) }));
