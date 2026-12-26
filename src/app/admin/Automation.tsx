"use client";
import { useEffect, useState } from "react";
import type { Config, Run } from "@/lib/editor/state";
import { feeds, categories } from "@/lib/editor/catalog";
export type BlogRow = {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImage: string;
  content: string;
  tags: string[];
  published: boolean;
  review?: string;
  sources?: { url: string; title: string }[];
};
type Dashboard = {
  telegram: "off" | "ready" | "incomplete";
  options: Config;
  ready: { groq: boolean; cf: boolean; cron: boolean; encryption: boolean };
  autoReady: boolean;
  unlock: number | null;
  pending: number;
  runs: Run[];
};
const time = (v: number) =>
  new Date(v).toLocaleString("tr-TR", { timeZone: "Europe/Istanbul" });
function toggle<T>(list: T[], val: T) {
  return list.includes(val) ? list.filter((v) => v !== val) : [...list, val];
}
const button =
  "border border-slate-300 rounded-lg px-4 py-2 text-sm font-semibold hover:bg-slate-100 disabled:opacity-50 cursor-pointer";
export default function Automation({
  onDirty,
  onPosts,
  openPosts,
}: {
  onDirty: (dirty: boolean) => void;
  onPosts: (posts: BlogRow[]) => void;
  openPosts: () => void;
}) {
  const [data, setData] = useState<Dashboard>();
  const [cfg, setCfg] = useState<Config>();
  const [busy, setBusy] = useState(false);
  const [message, note] = useState("");
  const [keys, setKeys] = useState<Record<string, string>>({});
  useEffect(() => {
    fetch("/api/settings")
      .then(async (r) => {
        if (!r.ok) throw Error();
        const d = await r.json();
        setData(d);
        setCfg(d.options);
      })
      .catch(() => note("Ayarlar alınamadı. Tekrar giriş yapın."));
  }, []);
  const unsaved = Boolean(
    cfg &&
    data &&
    (JSON.stringify(cfg) !== JSON.stringify(data.options) ||
      Object.values(keys).some(Boolean)),
  );
  useEffect(() => {
    onDirty(unsaved);
  }, [unsaved, onDirty]);
  if (!data || !cfg)
    return <p role="status">{message || "Ayarlar alınıyor…"}</p>;
  const change = (patch: Partial<Config>) => setCfg({ ...cfg, ...patch });
  const dirty = unsaved;
  async function act(action: string) {
    setBusy(true);
    note("İşlem sürüyor…");
    try {
      const saving = action === "save";
      const resp = await fetch(saving ? "/api/settings" : "/api/editor", {
        method: saving ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          saving
            ? {
                ...cfg,
                ...Object.fromEntries(
                  Object.entries(keys).filter(([, v]) => v),
                ),
              }
            : { action },
        ),
      });
      const result = await resp.json();
      if (!resp.ok) {
        note(result.message || result.error || "İşlem başarısız.");
        return;
      }
      if (saving) {
        setKeys({});
        setData(result);
        setCfg(result.options);
        note("Ayarlar kaydedildi.");
      } else {
        note(result.message);
        const fresh = await fetch("/api/settings");
        if (fresh.ok) setData(await fresh.json());
        const posts = await fetch("/api/blog?all=true");
        if (posts.ok) onPosts(await posts.json());
      }
    } catch {
      note("Bağlantı veya oturum hatası. İşlem geçmişini kontrol edin.");
    } finally {
      setBusy(false);
    }
  }
  const last = data.runs[0];
  return (
    <section className="automation space-y-6 [&_label]:flex [&_label]:items-center [&_label]:gap-2">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h2>Yayın planı</h2>
          <p>
            {data.options.enabled ? "Zamanlama açık" : "Zamanlama kapalı"} ·{" "}
            {data.options.automatic
              ? "Doğrulananları yayımla"
              : "Yalnızca taslak"}{" "}
            · İstanbul saati
          </p>
        </div>
        <button className={button} onClick={openPosts}>
          {data.pending} taslağı incele
        </button>
      </div>
      <p>
        {data.telegram === "ready"
          ? "Telegram onayı yapılandırıldı"
          : data.telegram === "incomplete"
            ? "Telegram kurulumu eksik"
            : "Telegram bağlı değil · npm run telegram:pair"}
      </p>
      <p>
        {last
          ? time(last.at) +
            " · " +
            last.total +
            " kayıt · " +
            last.repeats +
            " tekrar · " +
            last.eligible +
            " uygun konu"
          : "Henüz tarama yok."}
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          className={button}
          disabled={busy || dirty}
          onClick={() => act("scan")}
        >
          Şimdi tara
        </button>
        <button
          className={button}
          disabled={
            busy ||
            dirty ||
            !cfg.freeConfirmed ||
            !(data.ready.cf || data.ready.groq)
          }
          onClick={() => act("draft")}
        >
          Taslak oluştur
        </button>
      </div>
      <p className="text-sm">
        Elle oluşturulan taslak günlük bir hakkı kullanır. Tarama model
        çağırmaz. Saat veya kaynak değişiklikleri kaydettiğinizde uygulanır.{" "}
        {dirty ? "Önce değişiklikleri kaydedin." : ""}
      </p>
      <fieldset disabled={busy} className="space-y-5 text-sm">
        <legend className="text-lg font-semibold mb-3">
          Ücretsiz sağlayıcılar
        </legend>
        <p>
          Groq {data.ready.groq ? "anahtarı kayıtlı" : "eksik"} · Cloudflare AI{" "}
          {data.ready.cf ? "anahtarı kayıtlı" : "eksik"} · Cron sırrı{" "}
          {data.ready.cron ? "kayıtlı" : "eksik"}
        </p>
        {data.ready.encryption ? (
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              ["groq", "Groq API anahtarı"],
              ["account", "Cloudflare hesap kimliği"],
              ["cf", "Cloudflare AI belirteci"],
            ].map(([k, label]) => (
              <label key={k} className="flex-col !items-start">
                {label}
                <input
                  className="border border-slate-300 rounded-md p-2 w-full"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Değiştirmek için girin"
                  value={keys[k] || ""}
                  onChange={(e) => setKeys({ ...keys, [k]: e.target.value })}
                />
              </label>
            ))}
          </div>
        ) : (
          <p>
            Anahtarları sunucu ortamına ekleyin veya panelde saklamak için
            ENCRYPTION_KEY tanımlayın.
          </p>
        )}
        <label>
          <input
            type="checkbox"
            checked={cfg.freeConfirmed}
            onChange={(e) => change({ freeConfirmed: e.target.checked })}
          />
          Bağladığım tüm hesaplar ücretsiz planda. Ücretli plana bağlı anahtar
          kullanmıyorum.
        </label>
        <h3 className="text-lg font-semibold">Kaynaklar ve konular</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {feeds.map(([f]) => (
            <label key={f}>
              <input
                type="checkbox"
                checked={cfg.feeds.includes(f)}
                onChange={() => change({ feeds: toggle(cfg.feeds, f) })}
              />
              {f}
            </label>
          ))}
        </div>
        <div className="flex flex-wrap gap-4">
          {categories.map((name, i) => (
            <label key={name}>
              <input
                type="checkbox"
                checked={cfg.categories.includes(i)}
                onChange={() =>
                  change({ categories: toggle(cfg.categories, i) })
                }
              />
              {name}
            </label>
          ))}
        </div>
        <h3 className="text-lg font-semibold">Yayın planı</h3>
        <div className="flex flex-wrap gap-4">
          {cfg.times.map((v, i) => (
            <label key={i}>
              Saat {i + 1}
              <select
                className="border rounded p-2"
                value={v}
                onChange={(e) =>
                  change({
                    times: cfg.times.map((t, j) =>
                      j === i ? e.target.value : t,
                    ),
                  })
                }
              >
                {Array.from(
                  { length: 48 },
                  (_, j) =>
                    String(Math.floor(j / 2)).padStart(2, "0") +
                    ":" +
                    (j % 2 ? "30" : "00"),
                ).map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          ))}
          <button
            className={button}
            onClick={() =>
              change({
                times:
                  cfg.times.length === 2
                    ? cfg.times.slice(0, 1)
                    : [
                        ...cfg.times,
                        cfg.times[0] === "18:00" ? "09:00" : "18:00",
                      ],
              })
            }
          >
            {cfg.times.length === 2 ? "Günde bire indir" : "İkinci saat ekle"}
          </button>
        </div>
        <label>
          <input
            type="checkbox"
            checked={cfg.enabled}
            onChange={(e) => change({ enabled: e.target.checked })}
          />
          Yarım saatlik taramaları etkinleştir (Worker kurulumu gerekir)
        </label>
        <label>
          <input
            type="checkbox"
            disabled={!data.autoReady}
            checked={cfg.automatic}
            onChange={(e) => change({ automatic: e.target.checked })}
          />
          Birden fazla kaynaktan doğrulanan yazıları otomatik yayımla
        </label>
        <p>
          {data.telegram === "ready"
            ? "Taslaklar Telegram onayına gider. Otomatik yayın kapalı."
            : data.telegram === "incomplete"
              ? "Telegram kurulumu eksik. Yazılar taslak olarak saklanır."
              : data.autoReady
                ? "Tek kaynaklı yazılar ve haftalık özetler her zaman onay bekler."
                : data.unlock
                  ? "Onay dönemi bitişi · " + time(data.unlock)
                  : "İlk yedi gün tüm yazılar onay bekler."}
        </p>
        <button
          className="rounded-lg bg-emerald-900 text-white px-5 py-3"
          onClick={() => act("save")}
        >
          Ayarları kaydet
        </button>
      </fieldset>
      <p role="status" className="font-semibold">
        {message}
      </p>
      {last?.updates?.map((u) => (
        <p key={u.slug + u.url}>
          <a className="underline" href={"/blog/" + u.slug}>
            Mevcut yazı
          </a>{" "}
          için yeni kaynak ·{" "}
          <a
            className="underline"
            target="_blank"
            rel="noreferrer"
            href={u.url}
          >
            {u.title}
          </a>
        </p>
      ))}
      <h3 className="font-semibold">Son işlemler</h3>
      {data.runs.map((r) => (
        <details key={r.at}>
          <summary className="cursor-pointer">
            {time(r.at)} · {r.message}
          </summary>
          <p>
            {r.total} kayıt · {r.eligible} uygun · Erişilemeyen kaynaklar:{" "}
            {r.failed.join(", ") || "yok"}
          </p>
          {r.checks?.map((check, i) => (
            <p key={i}>{check}</p>
          ))}
          <p className="break-all">
            {r.models.join(" · ") || "Model kullanılmadı."}
          </p>
        </details>
      ))}
    </section>
  );
}
