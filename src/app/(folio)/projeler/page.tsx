import Link from "next/link";
import { cases } from "@/lib/portfolio-cases";
import { publicMetadata } from "@/lib/portfolio-seo";
import { CaseLinks, PageHeading } from "../Folio";

const title = "Yazılım projeleri";
const description = "İbrahim Halil Sezgin’in WhatsApp API entegrasyonu, haber platformu ve kurumsal web sitesi projeleri.";
export const metadata = publicMetadata("/projeler", title, description);

export default function ProjectsPage() {
  return (
    <>
      <PageHeading items={[{ path: "/projeler", label: "Projeler" }]} title={title} lead={description} />
      <CaseLinks projects={cases} />
      <div className="detail-related">
        <Link href="/deneyim" prefetch={false}>İş deneyimim ↗</Link>
        <Link href="/iletisim" prefetch={false}>Projeniz için iletişim ↗</Link>
      </div>
    </>
  );
}
