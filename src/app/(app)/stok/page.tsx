import { StokScreen } from "@/components/pages/Stok";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function StokPage({ searchParams }: { searchParams: Promise<{ restock?: string }> }) {
  await requirePageUser(["admin"]);
  const { restock } = await searchParams;
  const id = Number(restock);
  return <StokScreen initialRestockId={Number.isInteger(id) && id > 0 ? id : undefined} />;
}
