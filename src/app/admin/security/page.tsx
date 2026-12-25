import type { Metadata } from "next";
import { Security } from "@/components/admin/Security";
import { TopBar } from "@/components/admin/TopBar";
import { requireAdmin } from "@/lib/admin";

export const metadata: Metadata = { title: "Sécurité" };

export default async function SecurityPage() {
  const { user } = await requireAdmin({ beforeTwoFactor: true });
  return <><TopBar locked={!user.twoFactorEnabled} /><main className="st-page"><Security active={!!user.twoFactorEnabled} email={user.email} /></main></>;
}
