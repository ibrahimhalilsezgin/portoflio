import Link from "next/link";
import { getProfile } from "@/lib/portfolio-db";
import { publicMetadata, siteUrl } from "@/lib/portfolio-seo";
import { JsonLd, PageHeading } from "../Folio";

const path = "/hakkimda";
const title = "Hakkımda";
export const metadata = publicMetadata(path, title, "İstanbul’da web uygulamaları, API entegrasyonları ve iş akışı otomasyonları geliştiren İbrahim Halil Sezgin hakkında.");

export default async function AboutPage() {
  const profile = await getProfile();
  return (
    <>
      <JsonLd value={{
        "@context": "https://schema.org",
        "@type": "AboutPage",
        url: siteUrl + path,
        mainEntity: { "@id": siteUrl + "/#person", name: profile.name },
      }} />
      <PageHeading items={[{ path, label: title }]} title={profile.name + " hakkında"} lead={profile.title + " · " + profile.location} />
      <div className="detail-copy">
        <p>{profile.about}</p>
        <section>
          <h2>Kullandığım teknolojiler</h2>
          <p>Web arayüzleri için React ve Next.js, servisler için Node.js ve TypeScript kullanıyorum. Çalıştığım araçlar arasında MongoDB, MySQL, Docker, n8n ve Apify da var.</p>
        </section>
        <div className="detail-related">
          <Link href="/deneyim" prefetch={false}>İş deneyimim ↗</Link>
          <Link href="/projeler" prefetch={false}>Yazılım projelerim ↗</Link>
          <Link href="/blog" prefetch={false}>Teknoloji yazılarım ↗</Link>
        </div>
      </div>
    </>
  );
}
