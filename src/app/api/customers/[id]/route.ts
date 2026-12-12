import { ANY, idParam, readJson, route } from "@/server/http";
import { customerHistory, updateCustomer } from "@/server/repo";

export const dynamic = "force-dynamic";

export const GET = route(ANY, async ({ user, params }) => ({
  items: await customerHistory(idParam(params), user.role === "kasir" ? user.id : undefined),
}));

export const PUT = route(ANY, async ({ req, params }) => ({ item: await updateCustomer(idParam(params), await readJson(req)) }));
