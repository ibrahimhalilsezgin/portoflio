import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { breadcrumb } from "@/lib/portfolio-seo";
import { casePath, type CaseStudy } from "@/lib/portfolio-cases";

type Crumb = { path: string; label: string };

export function JsonLd({ value }: { value: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify(value).replace(/</g, "\\u003c"),
  }} />;
}

export function PageHeading({ items, title, lead }: { items: Crumb[]; title: string; lead: string }) {
  return (
    <header className="detail-heading">
      <JsonLd value={breadcrumb(items)} />
      <nav aria-label="Sayfa konumu" className="breadcrumbs">
        <ol>
          <li><Link prefetch={false} href="/">Ana sayfa</Link></li>
          {items.map((item, index) => (
            <li key={item.path}>
              {index === items.length - 1 ? <span aria-current="page">{item.label}</span> : <Link prefetch={false} href={item.path}>{item.label}</Link>}
            </li>
          ))}
        </ol>
      </nav>
      <h1>{title}</h1>
      <p>{lead}</p>
    </header>
  );
}

export function CaseImage({ image, lead = false }: { image: NonNullable<CaseStudy["image"]>; lead?: boolean }) {
  return <Image src={image.src} alt={image.alt} width={800} height={524}
    loading={lead ? "eager" : "lazy"} fetchPriority={lead ? "high" : "auto"} unoptimized />;
}

export function CaseLinks({ projects }: { projects: CaseStudy[] }) {
  return (
    <ul className="case-links">
      {projects.map((project) => (
        <li key={project.slug}>
          <Link href={casePath(project.slug)} prefetch={false}>
            <span><strong>{project.name}</strong><small>{project.kind}</small></span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
