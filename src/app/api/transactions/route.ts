import { ANY, readJson, route } from "@/server/http";
import { createTransaction, listTransactions, parseCheckout } from "@/server/repo";

export const dynamic = "force-dynamic";

// Admin melihat semua transaksi; Kasir hanya transaksi miliknya sendiri.
export const GET = route(ANY, async ({ req, user }) => {
  const sp = new URL(req.url).searchParams;
  const items = await listTransactions({
    q: sp.get("q") ?? undefined,
    from: sp.get("from") || undefined,
    to: sp.get("to") || undefined,
    cashierId: user.role === "kasir" ? user.id : undefined,
  });
  return { items };
});

export const POST = route(ANY, async ({ req, user }) => {
  const input = parseCheckout(await readJson(req));
  return { item: await createTransaction(input, user) };
});
