import { TransaksiScreen } from "@/components/pages/Transaksi";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function TransaksiPage() {
  const user = await requirePageUser();
  return <TransaksiScreen isAdmin={user.role === "admin"} />;
}
