import Link from "next/link";
import { getProfile } from "@/lib/portfolio-db";
import { publicMetadata, siteUrl } from "@/lib/portfolio-seo";
import { JsonLd, PageHeading } from "../Folio";

const path = "/iletisim";
const title = "İletişim";
const description = "Web uygulaması, API entegrasyonu, otomasyon projeleri ve iş fırsatları için İbrahim Halil Sezgin’e ulaşın.";
export const metadata = publicMetadata(path, title, description);

export default async function ContactPage() {
  const profile = await getProfile();
  return (
    <>
      <JsonLd value={{
        "@context": "https://schema.org",
        "@type": "ContactPage",
        url: siteUrl + path,
        mainEntity: { "@id": siteUrl + "/#person", name: profile.name },
      }} />
      <PageHeading items={[{ path, label: title }]} title={title} lead={description} />
      <div className="detail-copy">
        <address className="contact-details">
          <a href={"mailto:" + profile.email}>{profile.email}</a>
          <p>{profile.location}</p>
          <div className="detail-related">
            <a href={profile.linkedinUrl} rel="me">LinkedIn ↗</a>
            <a href={profile.githubUrl} rel="me">GitHub ↗</a>
          </div>
        </address>
        <section>
          <h2>Proje teklifleri</h2>
          <p>Geliştirmek istediğiniz uygulamayı, varsa mevcut sistemlerinizi ve hedef tarihlerinizi e-postada paylaşabilirsiniz.</p>
          <Link href="/projeler" prefetch={false}>Önceki projelerimi incele ↗</Link>
        </section>
      </div>
    </>
  );
}
