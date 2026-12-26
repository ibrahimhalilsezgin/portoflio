"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { SeoStatus } from "@/lib/seo/status";

const dateTime = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});
const numbers = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });
const number = (value: number | null) => value === null ? "—" : numbers.format(value);
const percent = (value: number) => "%" + number(value * 100);
const check = (value?: boolean) => value === undefined ? "—" : value ? "Var" : "Eksik";

export default function Seo({ load }: { load: () => Promise<SeoStatus> }) {
  const [data, setData] = useState<SeoStatus>();
  const [error, setError] = useState("");
  const [request, setRequest] = useState(0);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    let cancelled = false;
    load().then(
      (value) => {
        if (cancelled) return;
        setData(value);
        setBusy(false);
      },
      () => {
        if (cancelled) return;
        setError("SEO verileri alınamadı. Yeniden deneyebilirsiniz.");
        setBusy(false);
      },
    );
    return () => { cancelled = true; };
  }, [load, request]);

  const technical = data?.technical.value;
  const search = data?.search.value;
  const mobile = data?.mobile.value;
  const latest = data?.weekly.latest;
  return (
    <div className="seo-dashboard" aria-busy={busy}>
      <div className="seo-controls">
        <button className="solid" disabled={busy} onClick={() => {
          setBusy(true);
          setError("");
          setRequest(request + 1);
        }}>
          <RefreshCw size={17} aria-hidden="true" /> Yenile
        </button>
        {busy && <p role="status">SEO verileri yükleniyor…</p>}
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      {technical && (
        <section>
          <h2>Teknik kontroller</h2>
          <p>Son tarama · {dateTime.format(data.technical.at)}</p>
          <p>Site haritası · {technical.mapStatus ?? "Erişilemedi"} · {number(technical.indexedCandidates)} URL</p>
          <p>Robots.txt · {technical.robotStatus ?? "Erişilemedi"} · Site haritası bildirimi {technical.sitemapDeclared ? "var" : "eksik"}</p>
          <div className="seo-table" tabIndex={0} role="region" aria-label="Sayfa kontrolleri">
            <table>
              <thead><tr>
                <th scope="col">Sayfa</th><th scope="col">HTTP</th><th scope="col">Başlık</th><th scope="col">Açıklama</th>
                <th scope="col">Canonical</th><th scope="col">H1</th><th scope="col">Noindex</th><th scope="col">Site haritası</th>
              </tr></thead>
              <tbody>{technical.pages.map(({ path, status, checks }) => (
                <tr key={path}>
                  <th scope="row"><a href={path}>{path}</a></th>
                  <td>{status ?? "Erişilemedi"}</td>
                  <td>{check(checks?.title)}</td><td>{check(checks?.description)}</td><td>{check(checks?.canonical)}</td>
                  <td>{checks?.h1 ?? "—"}</td><td>{checks ? (checks.noindex ? "Var" : "Yok") : "—"}</td>
                  <td>{check(checks?.sitemap)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      )}
      {search && (
        <section>
          <h2>Google Search Console</h2>
          {search.status === "unconfigured" && <p>Bağlantı bekleniyor. Search Console mülkü için hizmet hesabı ayarları gerekli.</p>}
          {search.status === "unavailable" && <p>{search.detail}</p>}
          {search.status === "ok" && (
            <>
              <p>{search.range.startDate} – {search.range.endDate} · Google Web Araması</p>
              {search.totals ? (
                <dl className="seo-values">
                  <div><dt>Tıklama</dt><dd>{number(search.totals.clicks)}</dd></div>
                  <div><dt>Gösterim</dt><dd>{number(search.totals.impressions)}</dd></div>
                  <div><dt>Tıklama oranı</dt><dd>{percent(search.totals.ctr)}</dd></div>
                  <div><dt>Ortalama konum</dt><dd>{number(search.totals.position)}</dd></div>
                </dl>
              ) : <p>Seçili tarihlerde Google veri döndürmedi.</p>}
              {search.queries.length > 0 && (
                <>
                  <h3>Öne çıkan sorgular</h3>
                  <div className="seo-table" tabIndex={0} role="region" aria-label="Öne çıkan sorgular">
                    <table>
                      <thead><tr><th scope="col">Sorgu</th><th scope="col">Tıklama</th><th scope="col">Gösterim</th><th scope="col">Tıklama oranı</th><th scope="col">Ortalama konum</th></tr></thead>
                      <tbody>{search.queries.map((row) => (
                        <tr key={row.query}><th scope="row">{row.query}</th><td>{number(row.clicks)}</td><td>{number(row.impressions)}</td><td>{percent(row.ctr)}</td><td>{number(row.position)}</td></tr>
                      ))}</tbody>
                    </table>
                  </div>
                </>
              )}
              {search.index?.status === "ok" && (
                <>
                  <h3>Ana sayfa · Google dizini</h3>
                  <p>{search.index.coverage || search.index.verdict || "Google dizin durumu döndürmedi."}</p>
                  {search.index.canonical && <p>Google’ın seçtiği adres · {search.index.canonical}</p>}
                  {search.index.crawled && <p>Son tarama · {dateTime.format(new Date(search.index.crawled))}</p>}
                </>
              )}
              {search.index?.status === "unavailable" && <p>Google dizin denetimi · {search.index.detail}</p>}
            </>
          )}
        </section>
      )}
      {mobile && (
        <section>
          <h2>Mobil performans</h2>
          {mobile.status === "unconfigured" && <p>Panelde ölçüm için PageSpeed Insights API anahtarı gerekli.</p>}
          {mobile.status === "unavailable" && <p>PageSpeed Insights ölçümü alınamadı.</p>}
          {mobile.status === "ok" && (
            <>
              <h3>Ana sayfa · Lighthouse laboratuvar ölçümü</h3>
              <dl className="seo-values">
                <div><dt>Performans / 100</dt><dd>{number(mobile.score === null ? null : mobile.score * 100)}</dd></div>
                <div><dt>LCP · ms</dt><dd>{number(mobile.lcp)}</dd></div>
                <div><dt>CLS</dt><dd>{number(mobile.cls)}</dd></div>
              </dl>
              <h3>CrUX · Gerçek ziyaretçi verisi, 75. yüzdelik</h3>
              {[mobile.fieldLcp, mobile.fieldInp, mobile.fieldCls].every((item) => item === null) ? (
                <p>PageSpeed Insights bu sayfa için CrUX verisi döndürmedi.</p>
              ) : (
                <dl className="seo-values">
                  <div><dt>LCP · ms</dt><dd>{number(mobile.fieldLcp)}</dd></div>
                  <div><dt>INP · ms</dt><dd>{number(mobile.fieldInp)}</dd></div>
                  <div><dt>CLS</dt><dd>{number(mobile.fieldCls)}</dd></div>
                </dl>
              )}
            </>
          )}
          <p><a href="https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fibrahimhalilsezgin.com%2F&form_factor=mobile">PageSpeed Insights’ta mobil ölçüm aç ↗</a></p>
        </section>
      )}
      {data && (
        <section>
          <h2>Haftalık Telegram özeti</h2>
          <p>{!data.weekly.enabled ? "Kapalı." : data.weekly.ready
            ? "Pazartesi 09.00–12.00, Türkiye saati." : "Telegram kurulumu bekleniyor."}</p>
          {latest ? <p>{dateTime.format(latest.at)} · {latest.state === "sent" ? "Gönderildi" :
            latest.state === "uncertain" || latest.state === "sending" ? "Teslimat doğrulanamadı" : "Hazırlanıyor"}</p>
            : <p>Henüz rapor kaydı yok.</p>}
        </section>
      )}
    </div>
  );
}
