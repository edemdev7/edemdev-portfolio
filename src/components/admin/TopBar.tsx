"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

const links = [
  { href: "/admin/blog", name: "Accueil", exact: true }, { href: "/admin/blog/articles", name: "Articles" }, { href: "/admin/blog/categories", name: "Catégories" },
  { href: "/admin/blog/medias", name: "Images" }, { href: "/admin/security", name: "Sécurité" },
];

export function TopBar({ locked = false }: { locked?: boolean }) {
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);
  // Keeps the session alive while the studio is used: once a day at most, the server extends it by a week.
  useEffect(() => {
    const renew = () => { if (!document.hidden) void authClient.getSession().catch(() => {}); };
    renew();
    document.addEventListener("visibilitychange", renew);
    return () => document.removeEventListener("visibilitychange", renew);
  }, []);
  const leave = async () => { setBusy(true); await authClient.signOut().catch(() => {}); window.location.assign("/admin/login"); };
  return (
    <header className="st-top">
      <div className="st-brand">
        <span className="wide text-[1.05rem] whitespace-nowrap">Blog Studio</span>
        {!locked && <nav aria-label="Studio">{links.map((l) => <Link key={l.href} href={l.href} aria-current={(l.exact ? pathname === l.href : pathname.startsWith(l.href)) ? "page" : undefined}>{l.name}</Link>)}</nav>}
      </div>
      <div className="flex items-center gap-5">
        <a href="/fr" className="link hidden py-2 sm:block">Voir le site</a>
        <button type="button" onClick={leave} disabled={busy} className="link py-2 whitespace-nowrap">Se déconnecter</button>
      </div>
    </header>
  );
}
