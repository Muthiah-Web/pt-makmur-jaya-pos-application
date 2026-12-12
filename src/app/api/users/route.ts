import { ADMIN, readJson, route } from "@/server/http";
import { createUser, listUsers } from "@/server/repo";

export const dynamic = "force-dynamic";

export const GET = route(ADMIN, async () => ({ items: await listUsers() }));

export const POST = route(ADMIN, async ({ req }) => ({ item: await createUser(await readJson(req)) }));
