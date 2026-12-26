import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { defaults } from "@/lib/portfolio-data";
import { marketPackages, marketPath } from "@/lib/market-packages";
import { personName, publicMetadata, siteUrl } from "@/lib/portfolio-seo";
import { JsonLd, PageHeading } from "../../Folio";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return marketPackages.map(({ slug }) => ({ slug }));
}

async function getPackage(params: Props["params"]) {
  const { slug } = await params;
  const pkg = marketPackages.find((item) => item.slug === slug);
  if (!pkg) notFound();
  return pkg;
}

export async function generateMetadata({ params }: Props) {
  const pkg = await getPackage(params);
  return publicMetadata(
    marketPath(pkg.slug),
    pkg.seoTitle,
    pkg.summary,
    pkg.image.src,
  );
}

export default async function MarketDetailPage({ params }: Props) {
  const pkg = await getPackage(params);
  const path = marketPath(pkg.slug);
  const others = marketPackages.filter((item) => item.slug !== pkg.slug);

  return (
    <>
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: pkg.seoTitle,
          description: pkg.summary,
          serviceType: pkg.sector,
          url: siteUrl + path,
          image: siteUrl + pkg.image.src,
          provider: { "@id": siteUrl + "/#person", name: personName },
          areaServed: "TR",
        }}
      />

      <PageHeading
        items={[
          { path: "/market", label: "Market" },
          { path, label: pkg.name },
        ]}
        title={pkg.name}
        lead={pkg.summary}
      />

      <article className="detail-copy market-detail">
        <figure className="case-image">
          <Image
            src={pkg.image.src}
            alt={pkg.image.alt}
            width={1440}
            height={940}
            loading="eager"
            fetchPriority="high"
            unoptimized
          />
        </figure>

        <p className="detail-focus">{pkg.stack}</p>

        <section>
          <h2>Pakette neler var?</h2>
          <ul className="market-feature-list">
            {pkg.highlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {pkg.sections.map(({ title, paragraphs }) => (
          <section key={title}>
            <h2>{title}</h2>
            {paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </section>
        ))}

        <div className="detail-related">
          {pkg.demoUrl && (
            <a href={pkg.demoUrl} target="_blank" rel="noopener noreferrer">
              Canlı demoyu incele ↗
            </a>
          )}
          <a
            href={`mailto:${defaults.email}?subject=${encodeURIComponent(pkg.name + " - Kurulum Teklifi")}`}
          >
            Bu paket için kurulum teklifi iste ↗
          </a>
          <Link href="/iletisim" prefetch={false}>
            İletişim sayfası ↗
          </Link>
        </div>
      </article>

      <section className="related-cases">
        <h2>Diğer sektör paketleri</h2>
        <ul className="case-links">
          {others.map((item) => (
            <li key={item.slug}>
              <Link href={marketPath(item.slug)} prefetch={false}>
                <span>
                  <strong>{item.name}</strong>
                  <small>
                    {item.sector} · {item.groupLabel}
                  </small>
                </span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
