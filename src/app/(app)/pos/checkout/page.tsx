import { CheckoutScreen } from "@/components/pages/Pos";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  await requirePageUser();
  return <CheckoutScreen />;
}
