import { ADMIN, idParam, readJson, route } from "@/server/http";
import { updateUser } from "@/server/repo";

export const dynamic = "force-dynamic";

export const PUT = route(ADMIN, async ({ req, user, params }) => ({
  item: await updateUser(idParam(params), await readJson(req), user),
}));
