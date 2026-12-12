import { ANY, idParam, route } from "@/server/http";
import { getTransactionDetail } from "@/server/repo";

export const dynamic = "force-dynamic";

export const GET = route(ANY, async ({ user, params }) => ({
  item: await getTransactionDetail(idParam(params), user.role === "kasir" ? user.id : undefined),
}));
