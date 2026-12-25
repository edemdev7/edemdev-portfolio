"use client";

/** Most often the database: asleep, unreachable, or without its latest migration. The details stay in the server's log. */
export default function StudioError({ reset }: { error: Error; reset: () => void }) {
  return <main className="st-page"><h1 className="st-title">Le studio ne répond pas</h1><p className="mt-3 max-w-[60ch] text-soft">La base de données est injoignable ou n&apos;est pas à jour. Le site public, lui, continue de fonctionner.</p><button type="button" onClick={reset} className="btn btn-solid mt-6">Réessayer</button></main>;
}
