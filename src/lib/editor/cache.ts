import { revalidatePath } from "next/cache";
export function refreshBlog(...slugs: string[]) {
  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
  for (const slug of new Set(slugs)) if (slug) revalidatePath("/blog/" + slug);
}
