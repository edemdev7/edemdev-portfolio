import { serve } from "@/lib/media/storage";

/** Images kept on this machine (STORAGE_DRIVER=local). With Vercel Blob, addresses point there and this never answers. */
export async function GET(_: Request, { params }: { params: Promise<{ key: string[] }> }) {
  return (await serve((await params).key.join("/"))) ?? new Response("Not found", { status: 404 });
}
