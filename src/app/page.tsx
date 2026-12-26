import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUpRight, ArrowUp, MapPin } from "lucide-react";
import Image from "next/image";
import "@fontsource/newsreader/400.css";
import "@fontsource/newsreader/400-italic.css";
import dbConnect, { hasDatabase } from "@/lib/db";
import Profile from "@/models/Profile";
import Experience from "@/models/Experience";
import Project from "@/models/Project";
import Comment from "@/models/Comment";
import { Activity, Feedback, Navigation, WorkList } from "./ClientPage";
import "./portfolio.css";

export const revalidate = 3600;
const url = "https://ibrahimhalilsezgin.com";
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

const defaults = {
  name: "İbrahim Halil Sezgin",
  title: "Full Stack Developer",
  location: "İstanbul, Türkiye",
  bio: "Web uygulamaları geliştiriyorum. Jetconnect’te ekiplerin iş akışlarını otomatikleştirdim. wBox.me için WhatsApp mesajlarını işletmelerin kendi sistemlerine bağlayan bir API geliştirdim.",
  about:
    "Bir uygulamanın kullanıcı arayüzünden veritabanına kadar tüm katmanlarında çalışıyorum. wBox.me’de WhatsApp mesajlarını anlık olarak iletmek için WebSocket kullandım. Jetconnect’te n8n ve Apify ile veri toplama süreçlerini birbirine bağladım.",
  email: "ibrahimhalilsezgin@proton.me",
  githubUsername: "ibrahimhalilsezgin",
  githubUrl: "https://github.com/ibrahimhalilsezgin",
  linkedinUrl: "https://linkedin.com/in/ibrahimhalilsezgin",
};
const projects = [
  {
    title: "wBox.me",
    description:
      "İşletmelerin WhatsApp mesajlarını kendi uygulamalarından yönetmesini sağlayan API ve otomasyon platformu.",
    projectUrl: "https://wbox.me/",
    categories: ["saas", "api"],
  },
  {
    title: "Uzman Şirketim",
    description:
      "Yazılım ve tasarım ajansı için hizmetlerini ve müşteri projelerini sergileyen bir site geliştirdim.",
    projectUrl: "https://agency.uzmansirketim.com/tr",
    categories: ["web"],
  },
  {
    title: "Hür Gazete",
    description:
      "Yerel haberleri gündem, ekonomi ve spor gibi başlıklar altında bir araya getiren haber sitesini geliştirdim.",
    projectUrl: "https://hurgazete.com/",
    categories: ["web"],
  },
];
const jobs = [
  {
    year: "2026",
    role: "Full Stack Developer",
    company: "Jetconnect",
    description:
      "Node.js ve TypeScript ile web servisleri geliştirdim. n8n ve Apify ile veri toplama ve iş akışlarını otomatikleştirdim.",
  },
  {
    year: "2025 – 2026",
    role: "Yazılım stajyeri",
    company: "DOS INDUSTRIES",
    description:
      "Şirket içi süreçlere yönelik özel yazılımların tasarımında ve geliştirilmesinde görev aldım.",
  },
  {
    year: "2020 – 2025",
    role: "Bağımsız yazılım geliştirici",
    company: "Serbest çalışma",
    description:
      "Müşteriler için web uygulamaları, REST API’leri ve otomasyon çözümleri geliştirdim.",
  },
];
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
      Profile.findOne().lean(),
      Project.find().sort({ order: 1, createdAt: -1 }).lean(),
      Experience.find().sort({ order: 1, createdAt: -1 }).lean(),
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
      <a className="skip" href="#main">
        İçeriğe geç
      </a>
      <header>
        <div className="wrap bar">
          <a className="word" href="#top" aria-label={name + " ana sayfa"}>
            <svg
              viewBox="0 0 72 32"
              width="63"
              height="30"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.55"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M1 26h70M3 22h5v-5h5v5h4V10l6-9 6 9v12h4v-3h4v3h4V8l1-4 1 4v14h2a8 8 0 0 1 16 0h2V8l1-4 1 4v14h5M15 11h16m-15 4h14m23-1V9m-32 9v4m4-4v4M9 30h13m5 0h7m11 0h17" />
            </svg>
            {location}
          </a>
          <Navigation>
            <a href="#projects">Projeler</a>
            <a href="#experience">Deneyim</a>
            <a href="#about">Hakkımda</a>
            <Link prefetch={false} href="/blog">
              Blog
            </Link>
          </Navigation>
          <a href="#contact" className="contact">
            İletişim <ArrowUpRight size={17} />
          </a>
        </div>
      </header>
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
                        alt=""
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
                    {i !== 0 && (
                      <span>
                        Siteyi ziyaret et
                        <ArrowUpRight size={17} />
                      </span>
                    )}
                  </div>
                </>
              );
              return i === 0 ? (
                <article key={p.projectUrl} className="work archive">
                  {body}
                </article>
              ) : (
                <a
                  key={p.projectUrl + p.title}
                  className={cover ? "work" : "work archive"}
                  href={p.projectUrl}
                >
                  {body}
                </a>
              );
            })}
          </WorkList>
        </section>
        <section className="wrap folio-section split" id="experience">
          <h2>İş deneyimi</h2>
          <div>
            {experience.map((e) => {
              const local = jobs.find(
                (j) =>
                  j.company === e.company ||
                  (j === jobs[2] && e.company === "Self-employed"),
              );
              const translated =
                local &&
                /^(Building web applications|During my internship|Web development projects)/.test(
                  e.description,
                );
              return (
                <article key={e.company + e.year + e.role}>
                  <small>
                    {e.year
                      .replace("2026 - 2026", "2026")
                      .replace("Present", "Günümüz")}
                  </small>
                  <h3>
                    {e.company === "Self-employed"
                      ? "Serbest çalışma"
                      : e.company}
                  </h3>
                  <b>{translated ? local.role : e.role}</b>
                  <p>{translated ? local.description : e.description}</p>
                </article>
              );
            })}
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
