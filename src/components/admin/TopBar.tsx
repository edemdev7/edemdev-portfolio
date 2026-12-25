"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

const links = [{ href: "/admin/blog", name: "Articles" }, { href: "/admin/security", name: "Sécurité" }];

export function TopBar({ locked = false }: { locked?: boolean }) {
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);
  const leave = async () => { setBusy(true); await authClient.signOut().catch(() => {}); window.location.assign("/admin/login"); };
  return (
    <header className="st-top">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <span className="wide text-[1.05rem]">Blog Studio</span>
        {!locked && <nav aria-label="Studio">{links.map((l) => <Link key={l.href} href={l.href} aria-current={pathname.startsWith(l.href) ? "page" : undefined}>{l.name}</Link>)}</nav>}
      </div>
      <div className="flex items-center gap-5">
        <a href="/fr" className="link hidden py-2 sm:block">Voir le site</a>
        <button type="button" onClick={leave} disabled={busy} className="link py-2 whitespace-nowrap">Se déconnecter</button>
      </div>
    </header>
  );
}
