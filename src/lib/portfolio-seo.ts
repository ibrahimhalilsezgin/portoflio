import type { Metadata } from "next";

export const siteUrl = "https://ibrahimhalilsezgin.com";
export const personName = "İbrahim Halil Sezgin";

export function publicMetadata(path: string, title: string, description: string, image?: string): Metadata {
  const fullTitle = title + " | " + personName;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      locale: "tr_TR",
      siteName: personName,
      type: "website",
      images: image ? [{ url: image, width: 800, height: 524 }] : undefined,
    },
    twitter: {
      title: fullTitle,
      description,
      card: image ? "summary_large_image" : "summary",
      images: image ? [image] : undefined,
    },
  };
}

export function breadcrumb(items: { path: string; label: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [{ path: "/", label: "Ana sayfa" }, ...items].map(({ path, label }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: label,
      item: new URL(path, siteUrl).href,
    })),
  };
}
