import Image from "next/image";
import { cache } from "react";
import dbConnect, { hasDatabase } from "@/lib/db";
import BlogPost from "@/models/BlogPost";
import Link from "next/link";
import CopyCode from "../CopyCode";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { notFound } from "next/navigation";

export const revalidate = 3600;

const SITE_URL = "https://ibrahimhalilsezgin.com";

const getPost = cache(async function getPost(slug: string) {
  try {
    if (hasDatabase()) {
      await dbConnect();
      return await BlogPost.findOne({
        slug,
        published: true,
      });
    }
  } catch {}
  return null;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  const post = await getPost(resolvedParams.slug);
  if (!post) return { title: "Blog Post" };

  const url = `${SITE_URL}/blog/${post.slug}`;
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url,
      type: "article",
      publishedTime: (post.publishedAt || post.createdAt)?.toISOString(),
      modifiedTime: post.updatedAt?.toISOString(),
      authors: ["İbrahim Halil Sezgin"],
      tags: post.tags,
      images: post.coverImage
        ? [{ url: post.coverImage, alt: post.title }]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: post.coverImage ? [post.coverImage] : [],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  const post = await getPost(resolvedParams.slug);
  if (!post) {
    notFound();
  }

  const published: Date = post.publishedAt || post.createdAt;
  const headings: { id: string; text: string }[] = [];
  let code = false;
  post.content.split("\n").forEach((line: string, i: number) => {
    if (/^\s*(?:`{3}|~~~)/.test(line)) code = !code;
    if (!code && /^##\s+/.test(line))
      headings.push({
        id: "bolum-" + (i + 1),
        text: line.slice(3).replace(/[*_`]/g, ""),
      });
  });
  const related = await BlogPost.find({
    published: true,
    _id: { $ne: post._id },
    $or: [
      { tags: { $in: post.tags || [] } },
      ...(post.category ? [{ category: post.category }] : []),
    ],
  })
    .sort({ createdAt: -1 })
    .limit(3)
    .select("title slug");
  // BlogPosting JSON-LD — critical for GEO and Google rich results
  const blogPostingLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    url: `${SITE_URL}/blog/${post.slug}`,
    datePublished: post.publishedAt || post.createdAt,
    dateModified: post.updatedAt || post.createdAt,
    author: {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: "İbrahim Halil Sezgin",
      url: SITE_URL,
    },
    publisher: {
      "@type": "Person",
      "@id": `${SITE_URL}/#person`,
      name: "İbrahim Halil Sezgin",
      url: SITE_URL,
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/blog/${post.slug}`,
    },
    inLanguage: "tr-TR",
    keywords: post.tags?.join(", "),
    ...(post.coverImage && { image: new URL(post.coverImage, SITE_URL).href }),
  };

  // BreadcrumbList for this blog post
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Ana Sayfa", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: `${SITE_URL}/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: `${SITE_URL}/blog/${post.slug}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([blogPostingLd, breadcrumbLd]).replace(
            /</g,
            "\\u003c",
          ),
        }}
      />
      <article className="article">
        <header className="top">
          <Link href="/blog">← Tüm yazılar</Link>
          <Link href="/">İbrahim Halil Sezgin</Link>
        </header>
        <h1>{post.title}</h1>
        <p className="introText">{post.excerpt}</p>
        <div className="byline">
          <Link href="/">İbrahim Halil Sezgin</Link>
          <time dateTime={published.toISOString()}>
            {published.toLocaleDateString("tr-TR", {
              dateStyle: "long",
              timeZone: "Europe/Istanbul",
            })}
          </time>
          <span>
            {Math.ceil(post.content.trim().split(/\s+/).length / 220)} dk okuma
          </span>
          {post.tags?.map((tag: string) => (
            <Link key={tag} href={"/blog?konu=" + encodeURIComponent(tag)}>
              {tag}
            </Link>
          ))}
        </div>
        {post.coverImage && (
          <Image
            src={post.coverImage}
            width={1200}
            height={675}
            unoptimized
            alt=""
            className="hero"
            loading="eager"
          />
        )}
        {headings.length > 1 && (
          <details className="contents" open>
            <summary>İçindekiler</summary>
            <ol>
              {headings.map((h) => (
                <li key={h.id}>
                  <a href={"#" + h.id}>{h.text}</a>
                </li>
              ))}
            </ol>
          </details>
        )}
        <div className="prose prose-slate max-w-none">
          <ReactMarkdown
            skipHtml
            remarkPlugins={[remarkGfm]}
            components={{
              pre: ({ children }) => <CopyCode>{children}</CopyCode>,
              h2: ({ children, node }) => (
                <h2 id={"bolum-" + node?.position?.start.line}>{children}</h2>
              ),
              a: ({ children, href }) => (
                <a rel="noopener noreferrer" href={href}>
                  {children}
                </a>
              ),
            }}
          >
            {post.content}
          </ReactMarkdown>
        </div>
        {post.sources?.length > 0 && (
          <section className="endmatter">
            <h2>Kaynaklar</h2>
            <p className="introText">
              Bu yazı aşağıdaki yayınlardan yararlanılarak yapay zekâ desteğiyle
              hazırlandı.
            </p>
            <ul>
              {post.sources.map(
                (s: { source: string; title: string; url: string }) => (
                  <li key={s.url}>
                    <a href={s.url} rel="noreferrer">
                      {s.source} · {s.title} ↗
                    </a>
                  </li>
                ),
              )}
            </ul>
          </section>
        )}
        {related.length > 0 && (
          <section className="endmatter">
            <h2>İlgili yazılar</h2>
            <ul>
              {related.map((p) => (
                <li key={p.slug}>
                  <Link href={"/blog/" + p.slug}>{p.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <footer className="endmatter">
          <Link href="/">İbrahim Halil Sezgin</Link> · Full Stack Developer
        </footer>
      </article>
    </>
  );
}
