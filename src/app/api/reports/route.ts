import { todayWib } from "@/lib/format";
import { ADMIN, route } from "@/server/http";
import { salesReport } from "@/server/repo";

export const dynamic = "force-dynamic";

export const GET = route(ADMIN, async ({ req }) => {
  const sp = new URL(req.url).searchParams;
  return salesReport(sp.get("from") || todayWib(), sp.get("to") || todayWib());
});
