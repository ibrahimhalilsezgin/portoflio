import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import dbConnect, { hasDatabase } from "@/lib/db";
import BlogPost from "@/models/BlogPost";

type Query = {
  searchParams: Promise<{ q?: string; konu?: string; sayfa?: string }>;
};
function params(input: Awaited<Query["searchParams"]>) {
  return {
    q: String(input.q || "")
      .trim()
      .slice(0, 80),
    konu: String(input.konu || "").slice(0, 90),
    page: Math.min(10000, Math.max(1, parseInt(input.sayfa || "1", 10) || 1)),
  };
}
export async function generateMetadata({
  searchParams,
}: Query): Promise<Metadata> {
  const { q, konu, page } = params(await searchParams);
  const title =
    "Teknoloji ve yazılım yazıları" + (page > 1 ? " · " + page : "");
  const description =
    "İbrahim Halil Sezgin’in web geliştirme, yapay zekâ, bulut ve yazılım güvenliği üzerine Türkçe yazıları.";
  const canonical = page > 1 ? "/blog?sayfa=" + page : "/blog";
  return {
    title,
    description,
    alternates: { canonical },
    robots: q || konu ? { index: false, follow: true } : undefined,
    openGraph: { title, description, url: canonical, type: "website" },
  };
}
export default async function Blog({ searchParams }: Query) {
  const { q, konu, page } = params(await searchParams);
  let posts: {
    slug: string;
    title: string;
    category?: string;
    tags: string[];
    excerpt: string;
    createdAt: Date;
    publishedAt?: Date;
    coverImage?: string;
    minutes: number;
  }[] = [];
  let labels: string[] = [];
  let offline = false;
  if (hasDatabase()) {
    try {
      await dbConnect();
      const pattern = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const match = {
        published: true,
        ...(konu ? { $or: [{ category: konu }, { tags: konu }] } : {}),
        ...(q
          ? {
              $and: [
                {
                  $or: ["title", "excerpt", "tags", "content"].map((k) => ({
                    [k]: { $regex: pattern, $options: "i" },
                  })),
                },
              ],
            }
          : {}),
      };
      const [rows, cats, tags] = await Promise.all([
        BlogPost.aggregate([
          { $match: match },
          {
            $addFields: {
              sortDate: { $ifNull: ["$publishedAt", "$createdAt"] },
            },
          },
          { $sort: { sortDate: -1, _id: -1 } },
          { $skip: (page - 1) * 8 },
          { $limit: 9 },
          {
            $project: {
              slug: 1,
              title: 1,
              category: 1,
              tags: 1,
              excerpt: 1,
              createdAt: 1,
              publishedAt: 1,
              coverImage: 1,
              minutes: {
                $ceil: {
                  $divide: [{ $size: { $split: ["$content", " "] } }, 220],
                },
              },
            },
          },
        ]),
        BlogPost.distinct("category", { published: true }),
        BlogPost.distinct("tags", { published: true }),
      ]);
      posts = rows;
      labels = [...new Set<string>([...cats, ...tags])].filter(Boolean).sort();
    } catch {
      offline = true;
    }
  }
  const link = (n: number) =>
    "/blog?" + new URLSearchParams({ q, konu, sayfa: String(n) });
  return (
    <div className="sheet">
      <header className="top">
        <Link href="/">← İbrahim Halil Sezgin</Link>
        <Link href="/iletisim">İletişim ↗</Link>
      </header>
      <h1 className="index-title">Yazılar</h1>
      <p className="introText">
        Web geliştirme, yapay zekâ ve yazılım dünyasındaki değişiklikler üzerine
        notlar.
      </p>
      <div className="tools">
        <form action="/blog">
          <input
            name="q"
            aria-label="Yazılarda ara"
            placeholder="Yazılarda ara"
            maxLength={80}
            defaultValue={q}
          />
          <select name="konu" aria-label="Konu" defaultValue={konu}>
            <option value="">Tüm konular</option>
            {labels.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <button>Ara</button>
        </form>
        {(q || konu) && <Link href="/blog">Filtreleri temizle</Link>}
      </div>
      <div>
        {posts.slice(0, 8).map((p, i) => (
          <Link key={p.slug} className="result" href={"/blog/" + p.slug}>
            <Image
              width={1200}
              height={675}
              alt=""
              unoptimized
              loading={i ? "lazy" : "eager"}
              src={
                p.coverImage || "/api/cover?slug=" + encodeURIComponent(p.slug)
              }
            />
            <div>
              <small>
                {p.category || p.tags?.[0] || "Teknoloji"} ·{" "}
                {new Date(p.publishedAt || p.createdAt).toLocaleDateString(
                  "tr-TR",
                  { dateStyle: "long", timeZone: "Europe/Istanbul" },
                )}{" "}
                · {p.minutes} dk
              </small>
              <h2>{p.title}</h2>
              <p>{p.excerpt}</p>
            </div>
          </Link>
        ))}
      </div>
      {!posts.length && (
        <p className="py-12">
          {offline
            ? "Yazılar şu anda yüklenemiyor."
            : q || konu || page > 1
              ? "Bu aramada yazı bulunamadı."
              : "Henüz yayımlanmış bir yazı yok."}
        </p>
      )}
      <nav className="pages">
        {page > 1 && <Link href={link(page - 1)}>← Önceki</Link>}
        {posts.length > 8 && <Link href={link(page + 1)}>Sonraki →</Link>}
      </nav>
    </div>
  );
}
