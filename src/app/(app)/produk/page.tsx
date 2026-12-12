import { ProdukScreen } from "@/components/pages/Produk";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function ProdukPage({ searchParams }: { searchParams: Promise<{ q?: string; baru?: string }> }) {
  await requirePageUser(["admin"]);
  const { q, baru } = await searchParams;
  return <ProdukScreen key={`${q ?? ""}-${baru ?? ""}`} initialQ={q ?? ""} openNew={baru === "1"} />;
}
