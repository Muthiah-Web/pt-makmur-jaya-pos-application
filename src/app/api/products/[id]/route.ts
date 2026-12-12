import { ADMIN, idParam, readJson, route } from "@/server/http";
import { deleteProduct, updateProduct } from "@/server/repo";

export const dynamic = "force-dynamic";

export const PUT = route(ADMIN, async ({ req, user, params }) => ({
  item: await updateProduct(idParam(params), await readJson(req), user),
}));

export const DELETE = route(ADMIN, async ({ params }) => deleteProduct(idParam(params)));
