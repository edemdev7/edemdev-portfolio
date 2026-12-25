import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import sharp, { type Metadata } from "sharp";
import { db, schema } from "@/db";
import { discard, store } from "./storage";

export const MAX_BYTES = 4_000_000; // a Vercel function receives 4.5 MB at most
const MAX_SIDE = 2560, WIDTHS = [480, 960, 1600];
const FORMATS = new Set(["jpeg", "png", "webp", "gif", "heif"]); // heif is how the library names AVIF

export class ImageRefused extends Error {}

/**
 * Nothing sent is ever stored as it came. The bytes are decoded, whatever the name or the announced type says, then drawn
 * again as WebP: a file that is not really an image stops here, and hidden data (place, device, scripts) is left behind.
 */
export async function importImage(bytes: Buffer, name: string) {
  if (!bytes.length) throw new ImageRefused("Le fichier est vide.");
  if (bytes.length > MAX_BYTES) throw new ImageRefused("L'image dépasse 4 Mo.");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const [known] = await db().select().from(schema.media).where(eq(schema.media.sha256, sha256)).limit(1);
  if (known) return known;

  const open = (animated: boolean) => sharp(bytes, { animated, limitInputPixels: 60_000_000, failOn: "error" });
  let meta: Metadata;
  try { meta = await open(true).metadata(); } catch { throw new ImageRefused("Ce fichier n'est pas une image lisible."); }
  if (!FORMATS.has(meta.format ?? "") || (meta.format === "heif" && meta.compression !== "av1")) throw new ImageRefused("Format refusé. Utilisez JPEG, PNG, WebP, AVIF ou GIF.");
  const animated = (meta.pages ?? 1) > 1;
  if (animated && (meta.pages ?? 1) > 300) throw new ImageRefused("Cette animation est trop longue.");

  const id = randomUUID(), folder = `blog/${id}`, done: string[] = [];
  try {
    const draw = async (width: number, file: string) => {
      const { data, info } = await open(animated).rotate().resize({ width, height: animated ? undefined : MAX_SIDE, fit: "inside", withoutEnlargement: true }).webp({ quality: 82, effort: 4 }).toBuffer({ resolveWithObject: true })
        .catch((error: unknown) => { console.warn("Image refused", String(error)); throw new ImageRefused("Cette image est abîmée ou trop grande."); });
      const key = `${folder}/${file}.webp`;
      await store(key, data, "image/webp");
      done.push(key);
      return { key, width: info.width, height: info.pageHeight ?? info.height, bytes: data.length };
    };
    const full = await draw(animated ? 1280 : MAX_SIDE, "full");
    const sizes = animated ? [] : await Promise.all(WIDTHS.filter((w) => w < full.width).map((w) => draw(w, String(w))));
    const [row] = await db().insert(schema.media).values({
      id, key: full.key, mime: "image/webp", width: full.width, height: full.height, bytes: full.bytes, sha256,
      sizes: sizes.map(({ key, width, bytes: b }) => ({ key, width, bytes: b })), originalName: name.replace(/[^\p{L}\p{N} ._()-]/gu, "").slice(0, 120),
    }).returning();
    return row!;
  } catch (error) {
    if (done.length) await discard(done).catch(() => {});
    throw error;
  }
}
