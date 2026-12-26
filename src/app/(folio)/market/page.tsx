import Link from "next/link";
import { defaults } from "@/lib/portfolio-data";
import { marketPackages, marketPath } from "@/lib/market-packages";
import { personName, publicMetadata, siteUrl } from "@/lib/portfolio-seo";
import { JsonLd, PageHeading } from "../Folio";
import { MarketCatalog } from "./MarketCatalog";

const title = "Hazır kurumsal web paketleri";
const description =
  "Klinik, oto servis, tadilat, market ve butikler için yönetim panelli, 6698 KVKK uyumlu, anahtar teslim kurulan PHP + MySQL web sitesi paketleri.";

export const metadata = publicMetadata(
  "/market",
  title,
  description,
  marketPackages[0]?.image.src,
);

export default function MarketPage() {
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: title,
    description,
    url: siteUrl + "/market",
    itemListElement: marketPackages.map((pkg, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: pkg.name,
      url: siteUrl + marketPath(pkg.slug),
    })),
    provider: { "@id": siteUrl + "/#person", name: personName },
  };

  return (
    <>
      <JsonLd value={itemListSchema} />
      <PageHeading
        items={[{ path: "/market", label: "Market" }]}
        title={title}
        lead={description}
      />

      <MarketCatalog packages={marketPackages} />

      <section className="market-process">
        <h2>Kurulum ve teslimat nasıl ilerler?</h2>
        <div className="market-steps">
          <div>
            <h3>1. Paket seçimi ve uyarlama</h3>
            <p>
              İşletmenizin sektörüne uygun paketi seçersiniz; logo, renk,
              telefon, WhatsApp hattı, hizmet veya ürün listeniz siteye işlenir.
            </p>
          </div>
          <div>
            <h3>2. Kendi alan adınıza kurulum</h3>
            <p>
              Site cPanel veya Plesk hostinginize PHP + MySQL altyapısıyla
              kurulur, SSL, dinamik sitemap ve 6698 KVKK sayfası yayına alınır.
            </p>
          </div>
          <div>
            <h3>3. Yönetim paneli ve yıllık bakım</h3>
            <p>
              Fiyat, fotoğraf, çalışma saati ve randevu saatlerini kendiniz
              güncellersiniz; isterseniz hosting ve teknik bakım yıllık planla
              devam eder.
            </p>
          </div>
        </div>
        <div className="detail-related">
          <a
            href={`mailto:${defaults.email}?subject=${encodeURIComponent("Kurumsal Web Paketi Teklif Talebi")}`}
          >
            E-posta ile kurulum teklifi iste ↗
          </a>
          <Link href="/iletisim" prefetch={false}>
            İletişim bilgileri ↗
          </Link>
        </div>
      </section>
    </>
  );
}
