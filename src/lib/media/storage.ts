import "server-only";
import { del, put } from "@vercel/blob";
import { createReadStream } from "node:fs";
import { mkdir, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, normalize, sep } from "node:path";
import { Readable } from "node:stream";

/**
 * Where images live. Articles only know a key such as blog/3f…/1280.webp, so moving to a VPS means copying the files
 * and changing STORAGE_DRIVER, nothing else.
 *
 *   blob    Vercel Blob
 *   local   a folder of this machine (MEDIA_DIR), served by /media: development, or a VPS
 */
type Driver = "blob" | "local";
const env = process.env;

export function driver(): Driver | null {
  if (env.STORAGE_DRIVER === "blob" || env.STORAGE_DRIVER === "local") return env.STORAGE_DRIVER;
  if (env.BLOB_READ_WRITE_TOKEN || env.BLOB_STORE_ID) return "blob";
  return env.VERCEL ? null : "local"; // a disk on Vercel is erased all the time
}

const root = () => env.MEDIA_DIR || join(/* turbopackIgnore: true */ process.cwd(), ".data", "media");
function local(key: string) {
  const file = normalize(join(root(), key));
  if (!file.startsWith(normalize(root()) + sep)) throw new Error("Path outside the media folder");
  return file;
}

function base() {
  if (env.MEDIA_BASE_URL) return env.MEDIA_BASE_URL.replace(/\/$/, "");
  if (driver() !== "blob") return "/media";
  const store = (env.BLOB_STORE_ID?.replace(/^store_/, "") || env.BLOB_READ_WRITE_TOKEN?.split("_")[3] || "").toLowerCase();
  return `https://${store}.public.blob.vercel-storage.com`;
}
export const mediaUrl = (key: string) => `${base()}/${key}`;

const YEAR = 31_536_000;
export async function store(key: string, data: Buffer, contentType: string) {
  if (driver() === "blob") { await put(key, data, { access: "public", contentType, cacheControlMaxAge: YEAR, addRandomSuffix: false, allowOverwrite: true }); return; }
  await mkdir(dirname(local(key)), { recursive: true });
  await writeFile(local(key), data);
}
export async function discard(keys: string[]) {
  if (driver() === "blob") { await del(keys.map(mediaUrl)); return; }
  await Promise.all(keys.map((k) => rm(local(k), { force: true })));
}

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg" };
/** Answers /media in local mode. Keys are made by the import, so anything unusual is refused. */
export async function serve(key: string) {
  if (driver() !== "local" || !/^blog\/[0-9a-f-]{36}\/\w+\.(webp|jpg)$/.test(key)) return null;
  try {
    const file = local(key), { size } = await stat(file);
    return new Response(Readable.toWeb(createReadStream(file)) as ReadableStream, { headers: { "Content-Type": TYPES[key.split(".").pop()!]!, "Content-Length": String(size), "Cache-Control": `public, max-age=${YEAR}, immutable` } });
  } catch { return null; }
}
