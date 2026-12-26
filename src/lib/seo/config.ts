import { cases, casePath } from "../portfolio-cases";
import { siteUrl } from "../portfolio-seo";

export const origin = siteUrl;
export const sitePaths = [
  "/", "/blog", "/projeler", ...cases.map(({ slug }) => casePath(slug)),
  "/hakkimda", "/deneyim", "/iletisim",
] as const;

export function googleConfig() {
  const email = process.env.SEO_GOOGLE_CLIENT_EMAIL?.trim();
  const key = process.env.SEO_GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  const property = process.env.SEO_SEARCH_CONSOLE_PROPERTY?.trim() || "sc-domain:ibrahimhalilsezgin.com";
  if (!email || !key || !["sc-domain:ibrahimhalilsezgin.com", origin + "/"].includes(property)) return null;
  return { email, key, property };
}

export const hour = 3600000;
export const day = 24 * hour;

export function searchRange(now: number, days: number) {
  const last = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date(now));
  const midnight = Date.parse(last + "T00:00:00Z");
  const iso = (offset: number) => new Date(midnight - day * offset).toISOString().slice(0, 10);
  return { startDate: iso(days + 2), endDate: iso(3) };
}

export function reportWeek(now: number) {
  const local = new Date(now + 3 * hour);
  const hourOfDay = local.getUTCHours();
  return local.getUTCDay() === 1 && hourOfDay >= 9 && hourOfDay < 12
    ? local.toISOString().slice(0, 10)
    : null;
}
