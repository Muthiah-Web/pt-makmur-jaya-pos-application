import { redirect } from "next/navigation";
import { getDbMode } from "@/db";
import LoginForm from "@/components/LoginForm";
import { getCurrentUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");
  return <LoginForm mode={getDbMode()} />;
}
