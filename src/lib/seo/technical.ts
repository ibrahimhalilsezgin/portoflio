import { origin, sitePaths } from "./config";

async function fetchPage(path: string) {
  const res = await fetch(origin + path, {
    redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(6000),
    headers: { "User-Agent": "Twitterbot" },
  });
  // Keep the audit bounded even if a server returns an unexpectedly large page.
  const reader = res.body?.getReader();
  const decoder = new TextDecoder();
  let html = "";
  let size = 0;
  if (reader) {
    try {
      while (size < 1024 * 1024) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        html += decoder.decode(value, { stream: true });
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    html += decoder.decode();
  }
  return { html, status: res.status, robots: res.headers.get("x-robots-tag") ?? "" };
}

export function inspectPage(path: string, html: string, header: string, sitemap: string[]) {
  const head = html.match(/<head[\s>][\s\S]*?<\/head>/i)?.[0] ?? "";
  const attr = (tag: string, name: string) => tag.match(new RegExp("\\s" + name + "=[\"']([^\"']*)[\"']", "i"))?.[1] ?? "";
  const links = head.match(/<link\b[^>]*>/gi) ?? [];
  const tags = head.match(/<meta\b[^>]*>/gi) ?? [];
  const canonical = links.find(tag => attr(tag, "rel").toLowerCase() === "canonical");
  const expected = origin + (path === "/" ? "" : path);
  return {
    title: Boolean(head.match(/<title>\s*[^<\s][^<]*<\/title>/i)),
    description: tags.some(tag => attr(tag, "name").toLowerCase() === "description" && Boolean(attr(tag, "content").trim())),
    canonical: canonical ? attr(canonical, "href").replace(/\/$/, "") === expected : false,
    h1: (html.match(/<h1[\s>]/gi) ?? []).length,
    noindex: /\bnoindex\b/i.test(header) || tags.some(tag => ["robots", "googlebot"].includes(attr(tag, "name").toLowerCase()) && /\bnoindex\b/i.test(attr(tag, "content"))),
    sitemap: sitemap.some(url => url.replace(/\/$/, "") === expected)
  };
}

export async function auditSite() {
  const [map, robots, ...responses] = await Promise.allSettled([
    fetchPage("/sitemap.xml"), fetchPage("/robots.txt"), ...sitePaths.map(fetchPage)
  ]);
  const mapStatus = map.status === "fulfilled" ? map.value.status : null;
  const robotStatus = robots.status === "fulfilled" ? robots.value.status : null;
  const sitemap = map.status === "fulfilled" && mapStatus === 200
    ? [...map.value.html.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map(m => m[1]) : [];
  return {
    mapStatus, robotStatus,
    sitemapDeclared: robots.status === "fulfilled" && robotStatus === 200 && robots.value.html.split(/\r?\n/).some(line => /^sitemap:\s*/i.test(line) && line.replace(/^sitemap:\s*/i, "").trim() === origin + "/sitemap.xml"),
    indexedCandidates: sitemap.length,
    pages: responses.map((p, i) => ({
      path: sitePaths[i], status: p.status === "fulfilled" ? p.value.status : null,
      checks: p.status === "fulfilled" && p.value.status === 200
        ? inspectPage(sitePaths[i], p.value.html, p.value.robots, sitemap)
        : null
    }))
  };
}
