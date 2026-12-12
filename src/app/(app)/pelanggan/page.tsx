import { PelangganScreen } from "@/components/pages/Pelanggan";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function PelangganPage() {
  await requirePageUser();
  return <PelangganScreen />;
}
