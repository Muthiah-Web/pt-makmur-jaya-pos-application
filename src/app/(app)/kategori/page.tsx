import { KategoriScreen } from "@/components/pages/Kategori";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function KategoriPage() {
  await requirePageUser(["admin"]);
  return <KategoriScreen />;
}
