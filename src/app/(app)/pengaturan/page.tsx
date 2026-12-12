import { PengaturanScreen } from "@/components/pages/Pengaturan";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function PengaturanPage() {
  await requirePageUser(["admin"]);
  return <PengaturanScreen />;
}
