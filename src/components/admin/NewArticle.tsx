"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createArticle } from "@/lib/blog/actions";

export function NewArticle({ className = "sbtn sbtn-main" }: { className?: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <button type="button" disabled={busy} className={className} onClick={() => start(async () => {
        const r = await createArticle().catch(() => null);
        if (r?.ok) router.push(`/admin/blog/articles/${r.id}`); else setError(r?.message ?? "Pas de réponse. Vérifiez votre connexion.");
      })}>{busy ? "Création…" : "Écrire un article"}</button>
      {error && <span role="alert" className="text-[#ffb3c4]">{error}</span>}
    </span>
  );
}
