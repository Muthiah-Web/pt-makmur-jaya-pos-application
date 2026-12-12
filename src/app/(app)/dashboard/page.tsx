import { AdminDashboardView, KasirDashboardView } from "@/components/pages/Dashboards";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requirePageUser();
  return user.role === "admin" ? <AdminDashboardView /> : <KasirDashboardView name={user.name} />;
}
