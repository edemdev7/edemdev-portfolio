import type { Metadata } from "next";
import { MediaPage } from "@/components/admin/Media";
import { requireAdmin } from "@/lib/admin";
import { listMedia } from "@/lib/blog/queries";
import { driver } from "@/lib/media/storage";

export const metadata: Metadata = { title: "Images" };

export default async function Medias() {
  await requireAdmin();
  const where = driver();
  const notice = !where ? "Le stockage d'images n'est pas encore relié à Vercel. Les étapes sont dans docs/BLOG.md."
    : where === "local" && !process.env.STORAGE_DRIVER ? "Les images importées ici restent sur cet ordinateur : elles ne s'afficheront pas sur le site en ligne. Pour les partager, reliez Vercel Blob (docs/BLOG.md)." : undefined;
  return <><h1 className="st-title mb-8">Images</h1><MediaPage first={await listMedia({})} notice={notice} /></>;
}
