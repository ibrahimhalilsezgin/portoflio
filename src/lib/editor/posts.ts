import { z } from "zod";
import { slugify } from "./catalog";
export function blogData(input: unknown, previous?: Date) {
  const data = z
    .object({
      title: z.string().trim().min(1).max(240),
      excerpt: z.string().trim().min(1).max(1200),
      content: z.string().trim().min(1).max(150000),
      published: z.boolean().default(false),
      slug: z.string().default(""),
      tags: z.array(z.string().max(100)).max(25).default([]),
      coverImage: z
        .string()
        .regex(/^(?:https:\/\/|\/(?!\/)|$)/)
        .default(""),
    })
    .parse(input);
  const slug = slugify(data.slug || data.title);
  if (!slug) throw Error("slug");
  const coverImage =
    data.coverImage.startsWith("/api/cover?") || !data.coverImage
      ? "/api/cover?slug=" + slug
      : data.coverImage;
  return {
    ...data,
    slug,
    coverImage,
    ...(data.published ? { publishedAt: previous || new Date() } : {}),
  };
}
