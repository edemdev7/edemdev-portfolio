import { BlobError } from "@vercel/blob";
import { getAdmin } from "@/lib/admin";
import { asMedia, listMedia } from "@/lib/blog/queries";
import { importImage, ImageRefused, MAX_BYTES } from "@/lib/media/import";
import { driver } from "@/lib/media/storage";

export const maxDuration = 60;
const no = (status: number, message: string) => Response.json({ ok: false, message }, { status, headers: { "Cache-Control": "no-store" } });
const allowed = async () => !!(await getAdmin())?.user.twoFactorEnabled;

export async function GET(req: Request) {
  if (!(await allowed())) return no(401, "Votre session a expiré.");
  const p = new URL(req.url).searchParams;
  return Response.json({ ok: true, ...(await listMedia({ q: p.get("q")?.slice(0, 80) ?? "", page: Number(p.get("page")) || 1 })) }, { headers: { "Cache-Control": "private, no-store" } });
}

/** One image, sent as the raw body. */
export async function POST(req: Request) {
  // Another site could make the browser send this with the session cookie: only the studio's own pages may.
  const origin = req.headers.get("origin");
  if (!origin || new URL(origin).host !== req.headers.get("host")) return no(403, "Origine refusée.");
  if (!(await allowed())) return no(401, "Votre session a expiré.");
  if (!driver()) return no(503, "Le stockage d'images n'est pas encore relié. Les étapes sont dans docs/BLOG.md.");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES) return no(413, "L'image dépasse 4 Mo.");
  try {
    let name = ""; try { name = decodeURIComponent(req.headers.get("x-name") ?? ""); } catch { /* unreadable name: the image matters more */ }
    return Response.json({ ok: true, media: asMedia(await importImage(Buffer.from(await req.arrayBuffer()), name)) });
  } catch (error) {
    if (error instanceof ImageRefused) return no(422, error.message);
    console.error("Image import", error);
    if (error instanceof BlobError) return no(502, "Vercel Blob a refusé l'image. Vérifiez que le stockage est relié au projet et créé en accès public (docs/BLOG.md).");
    return no(500, "L'image n'a pas pu être enregistrée. Réessayez dans un instant.");
  }
}
