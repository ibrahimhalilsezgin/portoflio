"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { marketPath, type MarketGroup, type MarketPackage } from "@/lib/market-packages";

const tabs: { key: "all" | MarketGroup; label: string }[] = [
  { key: "all", label: "Tümü" },
  { key: "randevu", label: "Randevulu Sistemler" },
  { key: "sepet", label: "WhatsApp Sepetli" },
];

export function MarketCatalog({ packages }: { packages: MarketPackage[] }) {
  const [filter, setFilter] = useState<"all" | MarketGroup>("all");
  const visible =
    filter === "all" ? packages : packages.filter((pkg) => pkg.group === filter);

  return (
    <section className="market-catalog" aria-label="Hazır web sitesi paketleri">
      <div className="sectionTitle">
        <h2>Sektör paketleri</h2>
        <div className="filters" role="group" aria-label="Paket türüne göre filtrele">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              aria-pressed={filter === tab.key}
              onClick={() => setFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {visible.map((pkg, idx) => {
        const liveHref = pkg.demoUrl || marketPath(pkg.slug);
        const isExternal = Boolean(pkg.demoUrl);
        return (
          <article className="work market-row" key={pkg.slug}>
            <a
              href={liveHref}
              target={isExternal ? "_blank" : undefined}
              rel={isExternal ? "noopener noreferrer" : undefined}
              className="plate market-plate"
              aria-label={pkg.name + " canlı demo"}
            >
              <Image
                src={pkg.image.src}
                alt={pkg.image.alt}
                width={1440}
                height={940}
                unoptimized
                loading={idx === 0 ? "eager" : "lazy"}
                fetchPriority={idx === 0 ? "high" : "auto"}
              />
            </a>
            <div className="caption">
              <small className="market-meta">
                {pkg.sector} · {pkg.groupLabel}
              </small>
              <h3>
                <a
                  href={liveHref}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer" : undefined}
                >
                  {pkg.name}
                </a>
              </h3>
              <p>{pkg.summary}</p>
              <small>{pkg.stack}</small>
              <div className="market-actions">
                <a
                  href={liveHref}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noopener noreferrer" : undefined}
                  className="market-primary"
                >
                  Canlı demoyu aç
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
                <Link prefetch={false} href={marketPath(pkg.slug)}>
                  Paket detayları
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
