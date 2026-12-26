import Link from "next/link";
import { notFound } from "next/navigation";
import { cases, casePath } from "@/lib/portfolio-cases";
import { personName, publicMetadata, siteUrl } from "@/lib/portfolio-seo";
import { CaseImage, CaseLinks, JsonLd, PageHeading } from "../../Folio";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;

export function generateStaticParams() {
  return cases.map(({ slug }) => ({ slug }));
}

async function getCase(params: Props["params"]) {
  const { slug } = await params;
  const project = cases.find((item) => item.slug === slug);
  if (!project) notFound();
  return project;
}

export async function generateMetadata({ params }: Props) {
  const project = await getCase(params);
  return publicMetadata(casePath(project.slug), project.seoTitle, project.summary, project.image?.src);
}

export default async function CasePage({ params }: Props) {
  const project = await getCase(params);
  const path = casePath(project.slug);
  return (
    <>
      <JsonLd value={{
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: project.seoTitle,
        description: project.summary,
        url: siteUrl + path,
        creator: { "@id": siteUrl + "/#person", name: personName },
        inLanguage: "tr-TR",
        ...(project.image && { image: siteUrl + project.image.src }),
      }} />
      <PageHeading items={[{ path: "/projeler", label: "Projeler" }, { path, label: project.name }]} title={project.seoTitle} lead={project.summary} />
      <article className="detail-copy">
        {project.image && <figure className="case-image"><CaseImage image={project.image} lead /></figure>}
        <p className="detail-focus">{project.focus.join(" · ")}</p>
        {project.sections.map(({ title, paragraphs }) => (
          <section key={title}>
            <h2>{title}</h2>
            {paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
        <div className="detail-related">
          {project.live && <a href={project.live}>Proje sitesini ziyaret et ↗</a>}
          <Link href="/iletisim" prefetch={false}>Benzer bir proje için iletişim ↗</Link>
        </div>
      </article>
      <section className="related-cases">
        <h2>Diğer projeler</h2>
        <CaseLinks projects={cases.filter(({ slug }) => slug !== project.slug)} />
      </section>
    </>
  );
}
