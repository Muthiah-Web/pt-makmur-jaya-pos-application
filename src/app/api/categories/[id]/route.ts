import { ADMIN, idParam, readJson, route } from "@/server/http";
import { deleteCategory, updateCategory } from "@/server/repo";

export const dynamic = "force-dynamic";

export const PUT = route(ADMIN, async ({ req, params }) => ({ item: await updateCategory(idParam(params), await readJson(req)) }));

export const DELETE = route(ADMIN, async ({ params }) => deleteCategory(idParam(params)));
