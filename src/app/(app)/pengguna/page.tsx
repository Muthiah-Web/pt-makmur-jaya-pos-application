import { PenggunaScreen } from "@/components/pages/Pengguna";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function PenggunaPage() {
  const user = await requirePageUser(["admin"]);
  return <PenggunaScreen meId={user.id} />;
}
