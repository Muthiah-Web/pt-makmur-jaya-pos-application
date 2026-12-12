import { LaporanScreen } from "@/components/pages/Laporan";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function LaporanPage() {
  await requirePageUser(["admin"]);
  return <LaporanScreen />;
}
