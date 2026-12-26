"use client";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  NotebookPen,
  CalendarClock,
  MessageSquare,
  Layers,
  BriefcaseBusiness,
  UserRound,
  LogOut,
  ArrowUpRight,
  ArrowRight,
  Menu,
  X,
  Plus,
  Trash2,
  ChevronRight,
  Search,
  ChartNoAxesCombined,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Automation from "./Automation";
import Seo from "./Seo";

const sections = [
  ["home", "Genel bakış", LayoutDashboard],
  ["blog", "Yazılar", NotebookPen],
  ["settings", "Blog otomasyonu", CalendarClock],
  ["seo", "SEO", ChartNoAxesCombined],
  ["comment", "Yorumlar", MessageSquare],
  ["project", "Projeler", Layers],
  ["experience", "Deneyim", BriefcaseBusiness],
  ["profile", "Profil", UserRound],
] as const;
type Page = (typeof sections)[number][0];
type Entity = Exclude<Page, "home" | "settings" | "seo">;
type Row = {
  _id: string;
  title?: string;
  name?: string;
  company?: string;
  role?: string;
  email?: string;
  excerpt?: string;
  content?: string;
  createdAt?: string;
  year?: string;
  description?: string;
  published?: boolean;
  approved?: boolean;
  review?: string;
  sources?: { title: string; url: string }[];
};
type Records = Record<Entity, Row[]>;
type Status = {
  pending: number;
  options: { enabled: boolean; automatic: boolean };
  ready: { groq: boolean; cf: boolean; cron: boolean };
  runs: { at: number; eligible: number; total: number }[];
};
const fields = {
  profile: {
    name: "Ad soyad",
    title: "Meslek",
    location: "Konum",
    email: "Herkese açık e-posta",
    githubUsername: "GitHub kullanıcı adı",
    githubUrl: "GitHub adresi",
    linkedinUrl: "LinkedIn adresi",
    bio: "Kısa tanıtım",
    about: "Hakkımda",
  },
  blog: {
    title: "Başlık",
    slug: "Sayfa adresi (boşsa otomatik)",
    tags: "Etiketler (virgülle ayırın)",
    coverImage: "Kapak adresi (boşsa otomatik)",
    excerpt: "Özet",
    content: "İçerik (Markdown)",
  },
  project: {
    title: "Proje adı",
    projectUrl: "Proje adresi",
    imageUrl: "Görsel adresi",
    categories: "Kategoriler (virgülle ayırın)",
    featuredText: "Vurgu metni",
    order: "Sıra",
    description: "Açıklama",
  },
  experience: {
    company: "Şirket",
    role: "Görev",
    year: "Dönem",
    order: "Sıra",
    description: "Açıklama",
  },
  comment: {},
};
const createNames = {
  blog: "Yeni yazı",
  experience: "Deneyim ekle",
  project: "Proje ekle",
  profile: "Profil",
  comment: "Yorum",
};
const empty: Records = {
  blog: [],
  profile: [],
  comment: [],
  experience: [],
  project: [],
};
const when = (v?: string | number) =>
  v
    ? new Date(v).toLocaleDateString("tr-TR", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Europe/Istanbul",
      })
    : "";
function title(row: Row) {
  return row.title || row.company || row.name;
}
async function api(path: string, method = "GET", body?: unknown) {
  const r = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (r.status === 401) {
    window.location.replace("/admin");
    throw Error("Oturum süresi doldu.");
  }
  if (!r.ok)
    throw Error("İşlem tamamlanamadı. Alanları ve bağlantıyı kontrol edin.");
  return r.json();
}
const loadSeo = () => api("seo");

export default function Panel({ email }: { email: string }) {
  const [page, setPage] = useState<Page>("home"),
    [rows, setRows] = useState(empty),
    [status, setStatus] = useState<Status>();
  const [err, fail] = useState(""),
    [notice, tell] = useState(""),
    [busy, wait] = useState(false),
    [loading, load] = useState(true);
  const [menu, show] = useState(false),
    [query, search] = useState(""),
    [filter, select] = useState("all");
  const [editor, edit] = useState<Row | null>(null),
    [preview, peek] = useState(false),
    [dirty, mark] = useState(false);
  const kind: Entity = page === "home" || page === "settings" || page === "seo" ? "blog" : page;
  const selected = editor || (page === "profile" ? rows.profile[0] : null);
  const drafts = rows.blog.filter((r) => !r.published),
    pending = rows.comment.filter((r) => !r.approved);
  const last = status?.runs[0];
  async function refresh() {
    const [blog, comment, project, experience, profile, settings] =
      await Promise.all(
        [
          "blog?all=true",
          "comment?all=true",
          "project",
          "experience",
          "profile",
          "settings",
        ].map((path) => api(path)),
      );
    setRows({ blog, comment, project, experience, profile: [profile] });
    setStatus(settings);
  }
  useEffect(() => {
    Promise.resolve()
      .then(refresh)
      .catch((e) => fail(e.message))
      .finally(() => load(false));
  }, []);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function go(p: Page, row: Row | null = null, f = "all") {
    if (
      busy ||
      (dirty &&
        !confirm("Kaydedilmemiş değişiklikleri bırakmak istiyor musunuz?"))
    )
      return;
    if (page === "settings" && p !== page)
      void refresh().catch((e) => fail(e.message));
    edit(row);
    setPage(p);
    show(false);
    search("");
    select(f);
    fail("");
    tell("");
    peek(false);
    mark(false);
    window.scrollTo(0, 0);
  }
  async function execute(task: () => Promise<void>) {
    if (busy) return;
    wait(true);
    fail("");
    tell("");
    try {
      await task();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function logout() {
    if (dirty && !confirm("Kaydedilmemiş değişikliklerden çıkılsın mı?"))
      return;
    await api("auth/login", "DELETE");
    mark(false);
    window.location.replace("/admin");
  }
  async function save(form: HTMLFormElement) {
    const data: Record<string, unknown> = Object.fromEntries(
      new FormData(form),
    );
    for (const key of ["tags", "categories"])
      if (key in data)
        data[key] = String(data[key])
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
    if (kind === "blog") data.published = data.published === "on";
    if ("order" in data) data.order = Number(data.order || 0);
    const id = kind === "profile" ? "" : selected?._id;
    await api(
      kind + (id ? "/" + id : ""),
      id || kind === "profile" ? "PUT" : "POST",
      data,
    );
    mark(false);
    edit(null);
    peek(false);
    tell("Kaydedildi.");
    select("all");
    search("");
    window.scrollTo(0, 0);
    await refresh();
  }
  const matches = rows[kind].filter(
    (r) =>
      (filter === "all" ||
        (filter === "published") === Boolean(r.approved || r.published)) &&
      [title(r), r.role, r.content, r.description, r.excerpt]
        .join(" ")
        .toLocaleLowerCase("tr")
        .includes(query.toLocaleLowerCase("tr")),
  );
  const metrics = [
    [
      "blog",
      "Yayındaki yazılar",
      rows.blog.length - drafts.length,
      "published",
    ],
    ["blog", "Taslaklar", drafts.length, "pending"],
    ["comment", "Bekleyen yorumlar", pending.length, "pending"],
  ] as const;
  const [body, setBody] = useState("");
  return (
    <div className="console">
      <div className="mobilebar">
        <button
          aria-label="Menü"
          aria-expanded={menu}
          onClick={() => show(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
        İbrahim Halil Sezgin
      </div>
      <aside className={menu ? "visible-nav" : ""}>
        <div className="signature">
          İbrahim Halil
          <br />
          <em>Sezgin</em>
        </div>
        <nav aria-label="Yönetim">
          {sections.map(([key, label, Icon]) => (
            <button
              key={key}
              aria-current={key === page ? "page" : undefined}
              onClick={() => go(key)}
            >
              <Icon size={18} />
              {label}
              {key === "comment" && pending.length > 0 && (
                <b>{pending.length}</b>
              )}
            </button>
          ))}
        </nav>
        <div className="account">
          <p>{email}</p>
          <button onClick={() => execute(logout)}>
            <LogOut size={17} />
            Çıkış yap
          </button>
        </div>
      </aside>
      <main className="desk">
        <header>
          <span>Portföy yönetimi</span>
          <a href="/" target="_blank" rel="noreferrer">
            Siteyi görüntüle <ArrowUpRight size={16} />
          </a>
        </header>
        <div className="heading">
          <h1>
            {editor
              ? editor._id
                ? "Düzenle"
                : createNames[kind]
              : sections.find((s) => s[0] === page)?.[1]}
          </h1>
          {!selected && page !== "comment" && page !== "settings" && page !== "seo" && (
            <button className="solid" onClick={() => go(kind, { _id: "" })}>
              <Plus size={18} />
              {createNames[kind]}
            </button>
          )}
        </div>
        {err && (
          <p role="alert" className="err">
            {err}
          </p>
        )}
        {notice && (
          <p className="success" role="status">
            {notice}
          </p>
        )}
        {loading ? (
          <p>Yükleniyor…</p>
        ) : page === "home" ? (
          <>
            <div className="metrics">
              {metrics.map(([p, label, n, f]) => (
                <button key={label} onClick={() => go(p, null, f)}>
                  <span>
                    {label}
                    <ArrowUpRight size={17} />
                  </span>
                  <strong>{n}</strong>
                </button>
              ))}
            </div>
            <div className="overview">
              <section>
                <h2>Son yazılar</h2>
                {rows.blog.length === 0 && (
                  <p>
                    Henüz yazı yok. Yeni bir yazı oluşturabilir veya haber
                    taramasını başlatabilirsiniz.
                  </p>
                )}
                {rows.blog.slice(0, 6).map((r) => (
                  <button
                    key={r._id}
                    className="recent"
                    onClick={() => go("blog", r)}
                  >
                    <span>
                      {r.title}
                      <small>
                        {when(r.createdAt)} ·{" "}
                        {r.published ? "Yayında" : "Taslak"}
                      </small>
                    </span>
                    <ChevronRight size={17} />
                  </button>
                ))}
                <button className="jump" onClick={() => go("blog")}>
                  Tüm yazılar <ArrowRight size={16} />
                </button>
              </section>
              <section className="schedule">
                <h2>Otomasyon</h2>
                <p>
                  {status?.options.enabled ? "Tarama açık" : "Tarama kapalı"} ·{" "}
                  {status?.options.automatic ? "Otomatik yayın" : "Manuel onay"}
                </p>
                {last ? (
                  <p>
                    Son tarama · {when(last.at)}
                    <br />
                    {last.total} kayıttan {last.eligible} uygun konu
                  </p>
                ) : (
                  <p>Henüz tarama yapılmadı.</p>
                )}
                <p>
                  Groq · {status?.ready.groq ? "Kayıtlı" : "Eksik"}
                  <br />
                  Cloudflare AI · {status?.ready.cf ? "Kayıtlı" : "Eksik"}
                  <br />
                  Cron sırrı · {status?.ready.cron ? "Kayıtlı" : "Eksik"}
                </p>
                <button className="jump" onClick={() => go("settings")}>
                  Ayarları aç <ArrowRight size={16} />
                </button>
              </section>
            </div>
          </>
        ) : page === "seo" ? (
          <Seo load={loadSeo} />
        ) : page === "settings" ? (
          <Automation
            onDirty={mark}
            onPosts={(blog) => setRows({ ...rows, blog })}
            openPosts={() => go("blog", null, "pending")}
          />
        ) : selected ? (
          <form
            className="record"
            key={kind + selected._id}
            onChange={() => mark(true)}
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              void execute(() => save(form));
            }}
          >
            {page === "profile" && (
              <p className="wide">
                İletişim adresi portföyde görünür. Yönetici giriş adresi ayrı
                tutulur.
              </p>
            )}
            {selected.review && (
              <p className="wide">Editör notu · {selected.review}</p>
            )}
            {selected.sources?.length ? (
              <div className="wide">
                <h2>Kaynaklar</h2>
                {selected.sources.map((s) => (
                  <p key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer">
                      {s.title} ↗
                    </a>
                  </p>
                ))}
              </div>
            ) : null}
            {Object.entries(fields[kind]).map(([key, label]) => {
              const value = (selected as unknown as Record<string, unknown>)[
                key
              ];
              const common = {
                name: key,
                required: ![
                  "tags",
                  "slug",
                  "coverImage",
                  "categories",
                  "featuredText",
                  "order",
                ].includes(key),
                defaultValue: Array.isArray(value)
                  ? value.join(", ")
                  : String(value ?? ""),
              };
              const long = [
                "content",
                "excerpt",
                "description",
                "bio",
                "about",
              ].includes(key);
              return (
                <label key={key} className={long ? "wide" : ""}>
                  {label}
                  {long ? (
                    <textarea
                      {...common}
                      onChange={
                        key === "content"
                          ? (e) => setBody(e.target.value)
                          : undefined
                      }
                      rows={key === "content" ? 15 : 4}
                    />
                  ) : (
                    <input
                      {...common}
                      type={
                        key === "email"
                          ? "email"
                          : key === "order"
                            ? "number"
                            : /^(githubUrl|linkedinUrl|projectUrl)$/.test(key)
                              ? "url"
                              : "text"
                      }
                    />
                  )}
                </label>
              );
            })}
            {kind === "blog" && (
              <div className="wide">
                <button
                  type="button"
                  className="line"
                  onClick={(e) => {
                    setBody(
                      String(
                        new FormData(e.currentTarget.form!).get("content"),
                      ),
                    );
                    peek(!preview);
                  }}
                >
                  {preview ? "Önizlemeyi kapat" : "Önizleme"}
                </button>
                {preview && (
                  <article className="prose py-6">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      skipHtml
                      disallowedElements={["img"]}
                    >
                      {body}
                    </ReactMarkdown>
                  </article>
                )}
                <label className="publish">
                  <input
                    name="published"
                    type="checkbox"
                    defaultChecked={selected.published}
                  />
                  Kaydedince sitede yayımla
                </label>
              </div>
            )}
            <div className="wide actions">
              <button className="solid" disabled={busy}>
                {busy ? "Kaydediliyor…" : "Kaydet"}
              </button>
              {editor && (
                <button type="button" className="line" onClick={() => go(kind)}>
                  Vazgeç
                </button>
              )}
            </div>
          </form>
        ) : (
          <>
            <div className="list-tools">
              <label>
                <Search size={17} />
                <input
                  type="search"
                  aria-label="Ara"
                  placeholder="Ara"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              {(kind === "blog" || kind === "comment") && (
                <select
                  aria-label="Durum"
                  value={filter}
                  onChange={(e) => select(e.target.value)}
                >
                  <option value="all">Tümü</option>
                  <option value="published">Yayında</option>
                  <option value="pending">
                    {page === "blog" ? "Taslaklar" : "Onay bekleyenler"}
                  </option>
                </select>
              )}
            </div>
            {!matches.length && (
              <p className="no-data">Görüntülenecek kayıt yok.</p>
            )}
            {matches.map((r) => (
              <div key={r._id} className="row">
                <div>
                  <h3>{title(r)}</h3>
                  <small>
                    {when(r.createdAt)}{" "}
                    {kind === "blog"
                      ? r.published
                        ? " · Yayında"
                        : " · Taslak"
                      : kind === "comment"
                        ? r.approved
                          ? " · Yayında"
                          : " · Onay bekliyor"
                        : r.year}
                  </small>
                  <p>
                    {kind === "blog"
                      ? r.excerpt
                      : kind === "comment"
                        ? r.content
                        : r.role || r.description}
                  </p>
                </div>
                <div className="actions">
                  {kind === "blog" && !r.published && (
                    <button
                      className="line"
                      disabled={busy}
                      onClick={() =>
                        execute(async () => {
                          const res = await api("editor", "POST", {
                            action: "telegram",
                            id: r._id,
                          });
                          if (res.error) throw Error(res.message);
                          tell(res.message);
                        })
                      }
                    >
                      Telegram’a gönder
                    </button>
                  )}
                  {kind === "comment" ? (
                    <button
                      className="line"
                      onClick={() =>
                        execute(async () => {
                          await api("comment/" + r._id, "PUT", {
                            approved: !r.approved,
                          });
                          await refresh();
                        })
                      }
                    >
                      {r.approved ? "Gizle" : "Onayla"}
                    </button>
                  ) : (
                    <button className="line" onClick={() => go(kind, r)}>
                      {kind === "blog" ? "İncele" : "Düzenle"}
                    </button>
                  )}
                  <button
                    className="remove"
                    aria-label={title(r) + " kaydını sil"}
                    onClick={() => {
                      if (
                        confirm("“" + title(r) + "” kalıcı olarak silinsin mi?")
                      )
                        void execute(async () => {
                          await api(kind + "/" + r._id, "DELETE");
                          await refresh();
                        });
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          </>
        )}
      </main>
    </div>
  );
}
