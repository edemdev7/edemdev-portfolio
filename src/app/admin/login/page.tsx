import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdmin } from "@/lib/admin";
import { studioReady } from "@/lib/auth";

export const metadata: Metadata = { title: "Connexion" };
export const dynamic = "force-dynamic";

/** Only a path inside the studio: a link cannot send Edem to another site after signing in. */
const inside = (v: unknown) => (typeof v === "string" && /^\/admin(\/[\w\-/]*)?$/.test(v) && !v.startsWith("/admin/login") ? v : "/admin/blog");

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = inside((await searchParams).next);
  if (await getAdmin()) redirect(next);
  return (
    <div className="gate">
      <div className="gate-view" aria-hidden><div className="star-field" /><div className="moon" /><div className="shore" /><div className="water" /><p className="wide text-xl">EDEMDEV</p></div>
      <main className="gate-form"><div>
        <h1 className="st-title">Blog Studio</h1>
        {studioReady() ? <LoginForm next={next} /> : <p className="mt-5 text-soft">Le studio n&apos;est pas encore relié à sa base de données. Les étapes sont dans <strong className="text-ink">docs/BLOG.md</strong>.</p>}
      </div></main>
    </div>
  );
}
