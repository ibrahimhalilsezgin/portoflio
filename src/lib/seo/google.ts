import { importPKCS8, SignJWT } from "jose";
import { googleConfig, origin, searchRange } from "./config";

const tokenUrl = "https://oauth2.googleapis.com/token";
const api = "https://searchconsole.googleapis.com";
const requestOptions = { cache: "no-store", redirect: "error" } as const;

class GoogleStatus extends Error {
  constructor(readonly code: number) {
    super("Google API request failed");
  }
}

type Metric = { clicks: number; impressions: number; ctr: number; position: number };
type Query = Metric & { query: string };

function metric(row: Partial<Metric> | undefined): Metric | null {
  if (!row || ![row.clicks, row.impressions, row.ctr, row.position].every(value => typeof value === "number" && Number.isFinite(value))) return null;
  const { clicks, impressions, ctr, position } = row as Metric;
  return { clicks, impressions, ctr, position };
}

async function accessToken({ email, key }: NonNullable<ReturnType<typeof googleConfig>>) {
  const assertion = await new SignJWT({ scope: "https://www.googleapis.com/auth/webmasters.readonly" })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(email).setAudience(tokenUrl).setIssuedAt().setExpirationTime("5m")
    .sign(await importPKCS8(key, "RS256"));
  const r = await fetch(tokenUrl, {
    ...requestOptions, method: "POST", signal: AbortSignal.timeout(6000),
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion
    })
  });
  if (!r.ok) throw new GoogleStatus(r.status);
  const data = await r.json();
  if (typeof data.access_token !== "string") throw Error("Missing Google token");
  return data.access_token as string;
}

function unavailable(err: unknown) {
  const code = err instanceof GoogleStatus ? err.code : null;
  return {
    status: "unavailable" as const, code,
    detail: code === 403 ? "Google API etkinliğini ve mülk iznini kontrol et." :
      code === 429 ? "Google istek kotası doldu." :
      code === 400 || code === 401 ? "Google hizmet hesabını ve anahtarı kontrol et." :
      "Google veri isteği şu anda tamamlanamadı."
  };
}

export async function googleSearch(now = Date.now(), days = 28, withInspection = true) {
  const range = searchRange(now, days);
  const config = googleConfig();
  if (!config) return { status: "unconfigured" as const, range };
  try {
    const token = await accessToken(config);
    const post = async (url: string, fields: object) => {
      const r = await fetch(url, {
        ...requestOptions, method: "POST", signal: AbortSignal.timeout(9000),
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      if (!r.ok) throw new GoogleStatus(r.status);
      return r.json();
    };
    const url = api + "/webmasters/v3/sites/" + encodeURIComponent(config.property) + "/searchAnalytics/query";
    const base = { ...range, type: "web", dataState: "final" };
    const inspection = async () => {
      try {
        const result = await post(api + "/v1/urlInspection/index:inspect", {
          inspectionUrl: origin + "/", siteUrl: config.property, languageCode: "tr-TR"
        });
        const row = result.inspectionResult?.indexStatusResult;
        return { status: "ok" as const, verdict: stringValue(row?.verdict), coverage: stringValue(row?.coverageState), crawled: stringValue(row?.lastCrawlTime), canonical: stringValue(row?.googleCanonical) };
      } catch (err) {
        return unavailable(err);
      }
    };
    const [total, queries, index] = await Promise.all([
      post(url, { ...base, rowLimit: 1 }),
      post(url, { ...base, dimensions: ["query"], rowLimit: 10 }),
      withInspection ? inspection() : null
    ]);
    const top: Query[] = [];
    if (Array.isArray(queries.rows)) {
      for (const row of queries.rows.slice(0, 10)) {
        const query = stringValue(row.keys?.[0], 240);
        const stats = metric(row);
        if (query && stats) top.push({ query, ...stats });
      }
    }
    return { status: "ok" as const, range, totals: metric(total.rows?.[0]), queries: top, index };
  } catch (err) {
    return { ...unavailable(err), range };
  }
}

function stringValue(value: unknown, cap = 500) {
  return typeof value === "string" ? value.slice(0, cap) : null;
}

export async function mobilePerformance() {
  const key = process.env.SEO_PAGESPEED_API_KEY?.trim();
  if (!key) return { status: "unconfigured" as const };
  try {
    const url = new URL("https://pagespeedonline.googleapis.com/pagespeedonline/v5/runPagespeed");
    url.search = new URLSearchParams({ url: origin + "/", key, strategy: "mobile", category: "performance" }).toString();
    const r = await fetch(url, { ...requestOptions, signal: AbortSignal.timeout(35000) });
    if (!r.ok) throw new GoogleStatus(r.status);
    const data = await r.json();
    const field = data.loadingExperience?.metrics;
    const lab = data.lighthouseResult;
    const number = (x: unknown) => typeof x === "number" && Number.isFinite(x) ? x : null;
    return {
      status: "ok" as const,
      score: number(lab?.categories?.performance?.score),
      lcp: number(lab?.audits?.["largest-contentful-paint"]?.numericValue),
      cls: number(lab?.audits?.["cumulative-layout-shift"]?.numericValue),
      fieldLcp: number(field?.LARGEST_CONTENTFUL_PAINT_MS?.percentile),
      fieldInp: number(field?.INTERACTION_TO_NEXT_PAINT?.percentile),
      fieldCls: typeof field?.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile === "number"
        ? field.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100 : null,
      measured: stringValue(lab?.fetchTime),
    };
  } catch (err) {
    return unavailable(err);
  }
}
