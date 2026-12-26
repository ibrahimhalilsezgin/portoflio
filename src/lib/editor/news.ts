import Parser from "rss-parser";
import { feeds, week } from "./catalog";
import { createHash } from "node:crypto";
export type Story = {
  title: string;
  url: string;
  source: string;
  category: number;
  official: boolean;
  summary: string;
  date: number;
};
export type Topic = { key: string; score: number; items: Story[] };
export function clean(s: string) {
  return s
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
export function canonical(s: string) {
  const u = new URL(s);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.hostname === "localhost" ||
    u.href.length > 600
  )
    throw Error("url");
  u.hash = "";
  for (const key of [...u.searchParams.keys()])
    if (/^(utm_|fbclid|gclid|ref$)/i.test(key)) u.searchParams.delete(key);
  return u.href.replace(/\/$/, "");
}
const parser = new Parser();
export async function readFeed(
  feed: (typeof feeds)[number],
  now: number,
): Promise<Story[]> {
  const [source, url, category, official] = feed;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(7000),
    cache: "no-store",
    headers: {
      "User-Agent": "IHS-Portfolio-RSS/1.0 (+https://ibrahimhalilsezgin.com)",
    },
  });
  if (!res.ok || !res.body) throw Error("rss");
  const reader = res.body.getReader();
  let size = 0;
  const parts: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 4_000_000) {
      await reader.cancel();
      throw Error("size");
    }
    parts.push(value);
  }
  const xml = Buffer.concat(parts).toString();
  if (/<!ENTITY/i.test(xml)) throw Error("xml");
  const result = await parser.parseString(xml);
  return result.items.slice(0, 35).flatMap((item) => {
    try {
      const date = Date.parse(item.isoDate || item.pubDate || "");
      const title = clean(item.title || "").slice(0, 200);
      if (
        !title ||
        !item.link ||
        !Number.isFinite(date) ||
        date > now + 300000 ||
        now - date > week
      )
        return [];
      const summary = clean(
        item["content:encodedSnippet"] ||
          item.contentSnippet ||
          item.summary ||
          item.content ||
          "",
      ).slice(0, 2600);
      return [
        {
          source,
          url: canonical(item.link),
          category,
          official,
          date,
          title,
          summary,
        },
      ];
    } catch {
      return [];
    }
  });
}
function tokens(s: string) {
  return new Set(
    s
      .toLowerCase()
      .match(/[\p{L}\d][\p{L}\d.+#-]*/gu)
      ?.filter(
        (t) =>
          t.length > 2 &&
          !/^(with|for|the|and|how|new|from|why|what|this|your|now|are|its|has|into|more|that|will|news|out|launches|announces|release|bir|ile|için)$/.test(
            t,
          ),
      ),
  );
}
export function similar(a: string, b: string) {
  const x = tokens(a),
    y = tokens(b);
  const overlap = [...x].filter((t) => y.has(t)).length;
  return (
    a.toLowerCase() === b.toLowerCase() ||
    (overlap >= 3 && overlap / Math.max(x.size, y.size) >= 0.55)
  );
}
export function groupStories(stories: Story[], now: number): Topic[] {
  const groups: Topic[] = [];
  for (const item of [...stories].sort(
    (a, b) =>
      Number(b.official) - Number(a.official) ||
      b.summary.length - a.summary.length,
  )) {
    const found = groups.find(
      (g) =>
        g.items.some((i) => i.url === item.url) ||
        similar(g.items[0].title, item.title),
    );
    if (found) {
      if (
        found.items.every(
          (i) =>
            i.url !== item.url &&
            i.source !== item.source &&
            new URL(i.url).hostname !== new URL(item.url).hostname,
        )
      )
        found.items.push(item);
      continue;
    }
    groups.push({
      key: createHash("sha256").update(item.url).digest("hex"),
      score: 0,
      items: [item],
    });
  }
  for (const g of groups) {
    const a = g.items[0],
      text = (a.title + " " + a.summary.slice(0, 280)).toLowerCase();
    const match =
      /\b(api|developers?|javascript|node\.js|react|next\.js|typescript|web|cloud|ai|openai|software|automation|security|database|llm|model|github|docker|python|linux|vulnerability|coding|browser|infrastructure|agents?)\b/.test(
        text,
      );
    const practical =
      /\b(guide|release|update|introducing|available|migration|how|build|launch|vulnerability|fix|performance|patch|deploy|version|support|developers?)\b/.test(
        text,
      );
    g.score =
      (match ? 30 : 8) +
      Math.max(0, 20 - Math.floor((now - a.date) / 86400000) * 3) +
      (a.official ? 20 : g.items.length > 1 ? 17 : 10) +
      (practical ? 20 : 9) +
      (g.items.length > 1 ? 10 : 6);
  }
  return groups.sort((a, b) => b.score - a.score);
}
export async function scan(ids: string[], cats: number[], now: number) {
  const results = await Promise.allSettled(
    feeds
      .filter((f) => ids.includes(f[0]) && cats.includes(f[2]))
      .map(async (f) => ({ feed: f[0], items: await readFeed(f, now) })),
  );
  const stories = results.flatMap((r) =>
    r.status === "fulfilled" ? r.value.items : [],
  );
  const good = results.flatMap((r) =>
    r.status === "fulfilled" ? [r.value.feed] : [],
  );
  const topics = groupStories(stories, now);
  return {
    topics,
    stats: {
      total: stories.length,
      repeats: stories.length - topics.length,
      failed: feeds
        .filter(
          (f) =>
            ids.includes(f[0]) && cats.includes(f[2]) && !good.includes(f[0]),
        )
        .map((f) => f[0]),
    },
  };
}
