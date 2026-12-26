import { MetadataRoute } from "next";
import dbConnect, { hasDatabase } from "@/lib/db";
import BlogPost from "@/models/BlogPost";
import { cases, casePath } from "@/lib/portfolio-cases";
import { marketPackages, marketPath } from "@/lib/market-packages";
import { siteUrl as baseUrl } from "@/lib/portfolio-seo";

export const revalidate = 3600; // Cache for 1 hour

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let blogUrls: MetadataRoute.Sitemap = [];
  try {
    if (hasDatabase()) {
      await dbConnect();
      const posts = await BlogPost.find({ published: true }).select(
        "slug updatedAt createdAt",
      );

      blogUrls = posts.map((post) => ({
        url: `${baseUrl}/blog/${post.slug}`,
        lastModified: post.updatedAt || post.createdAt,
        changeFrequency: "weekly",
        priority: 0.8,
      }));
    }
  } catch (error) {
    console.error("Sitemap generation error:", error);
  }

  return [
    {
      url: baseUrl,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/blog`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    ...[
      "/projeler",
      ...cases.map(({ slug }) => casePath(slug)),
      "/market",
      ...marketPackages.map(({ slug }) => marketPath(slug)),
      "/hakkimda",
      "/deneyim",
      "/iletisim",
    ].map((path) => ({ url: baseUrl + path })),
    ...blogUrls,
  ];
}
