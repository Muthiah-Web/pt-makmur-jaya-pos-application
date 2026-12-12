import type { ReactNode } from "react";
import AppShell from "@/components/AppShell";
import { getDbMode } from "@/db";
import { countLowStock, getSettings } from "@/server/repo";
import { requirePageUser } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requirePageUser(); // belum login -> redirect /login
  const [lowStockCount, settings] = await Promise.all([countLowStock(), getSettings()]);
  return (
    <AppShell
      user={{ name: user.name, role: user.role, shift: user.shift }}
      lowStockCount={lowStockCount}
      mode={getDbMode()}
      storeName={settings.storeName}
    >
      {children}
    </AppShell>
  );
}
