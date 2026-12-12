import { ANY, readJson, route } from "@/server/http";
import { createCustomer, listCustomers } from "@/server/repo";

export const dynamic = "force-dynamic";

export const GET = route(ANY, async () => ({ items: await listCustomers() }));

export const POST = route(ANY, async ({ req }) => ({ item: await createCustomer(await readJson(req)) }));
