import Link from "next/link";
import { getExperience } from "@/lib/portfolio-db";
import { publicMetadata } from "@/lib/portfolio-seo";
import { PageHeading } from "../Folio";

const path = "/deneyim";
const title = "Yazılım geliştirme deneyimi";
const description = "İbrahim Halil Sezgin’in Jetconnect, DOS INDUSTRIES ve bağımsız yazılım geliştirme deneyimi.";
export const metadata = publicMetadata(path, title, description);

export default async function ExperiencePage() {
  const jobs = await getExperience();
  return (
    <>
      <PageHeading items={[{ path, label: "Deneyim" }]} title={title} lead={description} />
      <div className="detail-copy experience-list">
        {jobs.map((job) => (
          <article key={[job.company, job.year, job.role].join("|")}>
            <p className="detail-focus">{job.year} · {job.role}</p>
            <h2>{job.company}</h2>
            <p>{job.description}</p>
          </article>
        ))}
        <div className="detail-related">
          <Link href="/projeler" prefetch={false}>Yazılım projelerimi incele ↗</Link>
          <Link href="/iletisim" prefetch={false}>İş fırsatları için iletişim ↗</Link>
        </div>
      </div>
    </>
  );
}
