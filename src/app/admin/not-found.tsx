import Link from "next/link";

export default function NotFound() {
  return <main className="st-page"><h1 className="st-title">Cette page n&apos;existe pas</h1><p className="mt-3 text-soft">L&apos;adresse est peut-être incomplète.</p><Link href="/admin/blog" className="btn btn-solid mt-6">Revenir au studio</Link></main>;
}
