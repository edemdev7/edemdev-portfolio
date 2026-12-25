import type { ReactNode } from "react";
import { TopBar } from "@/components/admin/TopBar";
import { requireAdmin } from "@/lib/admin";

export default async function StudioLayout({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <><TopBar /><main className="st-page">{children}</main></>;
}
