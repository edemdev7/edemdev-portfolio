import "server-only";
import { revalidateTag } from "next/cache";

/** Every public page of the blog carries this mark. */
export const BLOG = "blog";
/** Called inside after(): the visitors' pages are refreshed without reloading the studio around an article being written. */
export const refreshBlog = () => revalidateTag(BLOG, { expire: 0 });
