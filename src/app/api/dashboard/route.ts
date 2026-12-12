import { ANY, route } from "@/server/http";
import { adminDashboard, kasirDashboard } from "@/server/repo";

export const dynamic = "force-dynamic";

export const GET = route(ANY, async ({ user }) => (user.role === "admin" ? adminDashboard() : kasirDashboard(user)));
