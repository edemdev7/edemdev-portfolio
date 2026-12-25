"use client";
import type { MediaItem } from "@/lib/blog/queries";

const LIMIT = 3_800_000, SIDE = 2560;

/** Photos from a phone often weigh 5 to 12 MB. They are reduced here, before travelling: faster, and within Vercel's limit. */
async function shrink(file: File): Promise<Blob> {
  if (file.type === "image/gif" || (file.size <= 1_500_000 && file.type !== "image/heic")) return file;
  try {
    const image = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * k); canvas.height = Math.round(image.height * k);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    for (const quality of [0.88, 0.75, 0.6]) {
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", quality));
      if (blob && blob.size <= LIMIT) return blob.size < file.size ? blob : file;
    }
  } catch { /* the server will say what is wrong with it */ }
  return file;
}

export async function upload(file: File, progress?: (share: number) => void): Promise<MediaItem> {
  const body = await shrink(file);
  if (body.size > LIMIT + 200_000) throw new Error(file.type === "image/gif" ? "Ce GIF dépasse 4 Mo." : "Cette image dépasse 4 Mo.");
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest(); // fetch does not report how much has been sent
    xhr.open("POST", "/api/admin/media");
    xhr.setRequestHeader("X-Name", encodeURIComponent(file.name.slice(0, 120)));
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) progress?.(e.loaded / e.total); };
    xhr.onload = () => { const r = xhr.response as { ok?: boolean; media?: MediaItem; message?: string } | null; if (r?.ok && r.media) resolve(r.media); else reject(new Error(r?.message ?? "L'envoi a échoué. Réessayez.")); };
    xhr.onerror = () => reject(new Error("La connexion a été coupée pendant l'envoi. Réessayez."));
    xhr.send(body);
  });
}
export const ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif";
