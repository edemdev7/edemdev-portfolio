import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth, studioReady } from "./auth";

/** The signed-in administrator, checked against the database, or null. */
export const getAdmin = cache(async () => {
  if (!studioReady()) return null;
  // Only reads. Changing a cookie during an action would reload the page around an article being written: TopBar renews the session.
  const found = await auth().api.getSession({ headers: await headers(), query: { disableRefresh: true } });
  return found?.user.role === "admin" ? found : null;
});

/**
 * To call first in every page, action and route of the studio. A layout or the proxy is not enough: neither runs before
 * each server action. Opens nothing until the second factor is active, except the page that activates it.
 */
export async function requireAdmin({ beforeTwoFactor = false } = {}) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (!beforeTwoFactor && !admin.user.twoFactorEnabled) redirect("/admin/security");
  return admin;
}
