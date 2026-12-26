import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, ArrowUp, MapPin } from "lucide-react";
import Image from "next/image";
import "@fontsource/newsreader/latin-400.css";
import "@fontsource/newsreader/latin-ext-400.css";
import "@fontsource/newsreader/latin-400-italic.css";
import "@fontsource/newsreader/latin-ext-400-italic.css";
import dbConnect, { hasDatabase } from "@/lib/db";
import Project from "@/models/Project";
import Comment from "@/models/Comment";
import { Activity, Feedback, WorkList } from "./ClientPage";
import { PortfolioHeader } from "./PortfolioHeader";
import { defaults, projects, jobs } from "@/lib/portfolio-data";
import { getProfile, getExperience } from "@/lib/portfolio-db";
import { caseByProject, casePath } from "@/lib/portfolio-cases";
import { marketPackages, marketPath } from "@/lib/market-packages";
import { siteUrl as url } from "@/lib/portfolio-seo";
import "./portfolio.css";

export const revalidate = 3600;
const title = "İbrahim Halil Sezgin | Full Stack Developer, İstanbul";
const description =
  "İstanbul’da web uygulamaları, API entegrasyonları ve iş akışı otomasyonları geliştiren İbrahim Halil Sezgin’in projeleri, iş deneyimi ve iletişim bilgileri.";
export const metadata: Metadata = {
  robots: {
    index: true,
    follow: true,
    googleBot: { "max-image-preview": "large" },
  },
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    url,
    locale: "tr_TR",
    type: "website",
    siteName: "İbrahim Halil Sezgin",
  },
  twitter: { card: "summary", title, description },
};

type Note = { name: string; role: string; content: string; _id: string };
type Data = {
  profile: typeof defaults;
  work: typeof projects;
  experience: typeof jobs;
  comments: Note[];
};
async function portfolio(): Promise<Data> {
  const fallback = {
    profile: defaults,
    work: projects,
    experience: jobs,
    comments: [],
  };
  if (!hasDatabase()) return fallback;
  try {
    await dbConnect();
    const [person, work, experience, comments] = await Promise.all([
      getProfile(),
      Project.find().sort({ order: 1, createdAt: -1 }).lean(),
      getExperience(),
      Comment.find({ approved: true }).sort({ createdAt: -1 }).lean(),
    ]);
    return JSON.parse(
      JSON.stringify({
        profile: { ...defaults, ...person },
        work: work.length ? work : projects,
        experience: experience.length ? experience : jobs,
        comments,
      }),
    );
  } catch {
    console.warn("Portföy için yerel içerik kullanılıyor.");
    return fallback;
  }
}
const covers = ["", "uzman", "gazete"];
const captions = [
  "WhatsApp API · WebSocket",
  "Kurumsal web sitesi",
  "Haber platformu",
];
function projectIndex(link: string) {
  return projects.findIndex(
    (p) => p.projectUrl.split("/")[2] === link?.split("/")[2],
  );
}
export default async function Page() {
  const { profile, work, experience, comments } = await portfolio();
  const ordered = work
    .filter(
      (p) =>
        !/^retro\s*(?:wave|wawe|radio)\s*3d$/i.test(p.title.trim()) &&
        !/^https?:\/\/radio\.ibrahimhalilsezgin\.com(?:[/?#]|$)/i.test(
          p.projectUrl,
        ),
    )
    .sort(
      (a, b) =>
        Number(projectIndex(a.projectUrl) === 0) -
        Number(projectIndex(b.projectUrl) === 0),
    );
  const name = profile.name.replace(/^Ibrahim/, "İbrahim");
  const bio = /^Building (end-to-end|modern)/.test(profile.bio)
    ? defaults.bio
    : profile.bio;
  const about = profile.about.startsWith("I specialize in building")
    ? defaults.about
    : profile.about;
  const role = profile.title.replace("Full-Stack", "Full Stack");
  const location = profile.location.replace(
    "Istanbul, Turkey",
    "İstanbul, Türkiye",
  );
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": url + "/#site",
        name,
        url,
        inLanguage: "tr-TR",
      },
      {
        "@type": "ProfilePage",
        name,
        url,
        description: bio,
        inLanguage: "tr-TR",
        isPartOf: { "@id": url + "/#site" },
        mainEntity: { "@id": url + "/#person" },
      },
      {
        "@type": "Person",
        "@id": url + "/#person",
        name,
        url,
        jobTitle: role,
        description: bio,
        sameAs: [profile.githubUrl, profile.linkedinUrl],
        knowsAbout: ["Web uygulaması geliştirme", "API entegrasyonu", "İş akışı otomasyonu", "WebSocket", "TypeScript"],
        homeLocation: { "@type": "Place", name: location },
      },
    ],
  };
  return (
    <div className="portfolio" id="top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <PortfolioHeader name={name} location={location} />
      <main id="main">
        <section className="wrap intro">
          <h1>
            {name.substring(0, name.lastIndexOf(" "))}{" "}
            <em>{name.substring(name.lastIndexOf(" ") + 1)}</em>
          </h1>
          <div className="identity">
            <p className="bio">
              <strong>{role}.</strong> {bio}
            </p>
            <div className="direct">
              <a href={"mailto:" + profile.email}>
                {profile.email}
                <ArrowUpRight size={16} />
              </a>
              <div>
                <a href={profile.linkedinUrl} rel="me">
                  LinkedIn
                </a>
                <a href={profile.githubUrl} rel="me">
                  GitHub
                </a>
              </div>
            </div>
          </div>
        </section>
        <section className="wrap folio-section" id="projects">
          <WorkList categories={ordered.map((p) => p.categories || [])}>
            {ordered.map((p) => {
              const i = projectIndex(p.projectUrl);
              const study = caseByProject(p.projectUrl);
              const cover = covers[i];
              const local = projects[i];
              const text =
                local &&
                /^(Real-time messaging|A modern and scalable|The agency provides)/.test(
                  p.description,
                )
                  ? local.description
                  : p.description;
              const heading =
                local &&
                ["agency.uzmansirketim.com", "hurgazete.com"].includes(p.title)
                  ? local.title
                  : p.title;
              const body = (
                <>
                  {cover && (
                    <div className="plate">
                      <Image
                        src={"/assets/" + cover + ".webp"}
                        alt={study?.image?.alt || heading}
                        width={800}
                        height={524}
                        unoptimized
                        loading={p === ordered[0] ? "eager" : "lazy"}
                        fetchPriority={p === ordered[0] ? "high" : "auto"}
                      />
                    </div>
                  )}
                  <div className="caption">
                    <h3>{heading}</h3>
                    <p>{text}</p>
                    {captions[i] && <small>{captions[i]}</small>}
                    {
                      <span>
                        {study ? "Projeyi incele" : "Siteyi ziyaret et"}
                        <ArrowUpRight size={17} aria-hidden="true" />
                      </span>
                    }
                  </div>
                </>
              );
              const className = cover ? "work" : "work archive";
              return study ? (
                <Link key={p.projectUrl + p.title} prefetch={false} className={className} href={casePath(study.slug)}>
                  {body}
                </Link>
              ) : (
                <a
                  key={p.projectUrl + p.title}
                  className={className}
                  href={p.projectUrl}
                >
                  {body}
                </a>
              );
            })}
          </WorkList>
          <Link className="detail-link" href="/projeler" prefetch={false}>Proje sayfaları ↗</Link>
        </section>
        <section className="wrap folio-section" id="market">
          <div className="sectionTitle">
            <h2>Market</h2>
            <Link prefetch={false} href="/market">
              Tüm paketler ↗
            </Link>
          </div>
          {marketPackages.map((pkg) => {
            const liveHref = pkg.demoUrl || marketPath(pkg.slug);
            return (
              <a
                key={pkg.slug}
                className="work"
                href={liveHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div className="plate">
                  <Image
                    src={pkg.image.src}
                    alt={pkg.image.alt}
                    width={1440}
                    height={940}
                    unoptimized
                    loading="lazy"
                  />
                </div>
                <div className="caption">
                  <h3>{pkg.name}</h3>
                  <p>{pkg.summary}</p>
                  <small>{pkg.stack}</small>
                  <span>
                    Canlı demoyu aç
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </span>
                </div>
              </a>
            );
          })}
          <Link className="detail-link" href="/market" prefetch={false}>
            Market sayfası ve paket detayları ↗
          </Link>
        </section>
        <section className="wrap folio-section split" id="experience">
          <div>
            <h2>İş deneyimi</h2>
            <Link className="detail-link" href="/deneyim" prefetch={false}>Deneyim sayfası ↗</Link>
          </div>
          <div>
            {experience.map((job) => (
              <article key={job.company + job.year + job.role}>
                <small>{job.year}</small>
                <h3>{job.company}</h3>
                <b>{job.role}</b>
                <p>{job.description}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="wrap folio-section split" id="about">
          <div>
            <h2>Hakkımda</h2>
            <p className="location">
              <MapPin size={17} />
              {location}
            </p>
          </div>
          <div>
            <p>{about}</p>
            <h3 id="stack">Kullandığım teknolojiler</h3>
            <p>
              TypeScript, React, Next.js, Node.js, MongoDB, MySQL, Docker, n8n
              ve Apify.
            </p>
            <Link className="detail-link" href="/hakkimda" prefetch={false}>Çalışma alanlarım ↗</Link>
            <Activity username={profile.githubUsername} />
            {comments.map((c) => (
              <blockquote key={c._id}>
                <p>{c.content}</p>
                <cite>
                  {c.name} {c.role}
                </cite>
              </blockquote>
            ))}
            {hasDatabase() && (
              <details>
                <summary>Yorum bırak</summary>
                <Feedback />
              </details>
            )}
          </div>
        </section>
      </main>
      <footer id="contact">
        <div className="wrap folio-section">
          <h2>İletişim</h2>
          <p>İş fırsatları ve proje teklifleri için bana ulaşabilirsiniz.</p>
          <Link className="detail-link" href="/iletisim" prefetch={false}>İletişim bilgileri ↗</Link>
          <a className="address" href={"mailto:" + profile.email}>
            {profile.email}
            <ArrowUpRight />
          </a>
          <div className="foot">
            <a href={profile.linkedinUrl} rel="me">
              LinkedIn ↗
            </a>
            <a href={profile.githubUrl} rel="me">
              GitHub ↗
            </a>
            <a href="https://buymeacoffee.com/ibrahimhalilsezgin">
              Destek ol ↗
            </a>
            <a href="#top" aria-label="Başa dön">
              <ArrowUp />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
