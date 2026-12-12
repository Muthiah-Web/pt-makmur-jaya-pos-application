import { PosScreen } from "@/components/pages/Pos";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function PosPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requirePageUser();
  const { q } = await searchParams;
  return <PosScreen key={q ?? ""} initialQ={q ?? ""} />;
}
