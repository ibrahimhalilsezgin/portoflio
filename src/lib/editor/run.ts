import { telegramEnabled, sendDraft } from "./telegram";
import { randomUUID } from "node:crypto";
import BlogPost from "@/models/BlogPost";
import {
  autoReady,
  collections,
  config,
  type ConfigRow,
  type Run,
} from "./state";
import { categories, istanbul, slugify, week, weights } from "./catalog";
import { scan, similar, type Topic } from "./news";
import { createArticle, EditorialError } from "./ai";
export type Action = "tick" | "scan" | "draft";
export function nextSlot(
  c: ConfigRow,
  now: Date,
  used: string[],
  manual: boolean,
) {
  const { day, clock } = istanbul(now);
  return [...c.times]
    .sort()
    .map((time) => day + "@" + time)
    .find(
      (slot) => (manual || slot <= day + "@" + clock) && !used.includes(slot),
    );
}
export async function run(action: Action, now = new Date()) {
  const at = now.getTime(),
    c = await config();
  if (action === "tick" && !c.enabled) return { message: "Otomasyon kapalı." };
  const { locks, runs } = collections();
  const owner = randomUUID();
  try {
    const acquired = await locks.findOneAndUpdate(
      { _id: "blog", until: { $lte: at } },
      { $set: { until: at + 300000, owner } },
      { upsert: true, returnDocument: "after" },
    );
    if (!acquired) throw Error();
  } catch (e) {
    if ((e as { code?: number }).code === 11000)
      return { message: "Başka bir tarama sürüyor." };
    throw e;
  }
  const log: Run = {
    at,
    total: 0,
    repeats: 0,
    eligible: 0,
    failed: [],
    models: [],
    message: "",
  };
  let publishedSlug = "";
  try {
    const { stats, topics } = await scan(c.feeds, c.categories, at);
    Object.assign(log, stats);
    const { day, sunday } = istanbul(now);
    const history = await runs
      .find({ at: { $gte: at - 86400000 }, candidate: { $exists: true } })
      .toArray();
    const attempts = history.filter((a) => a.at >= at - 6 * 3600000);
    const recent = await BlogPost.find({
      $or: [
        { createdAt: { $gte: new Date(at - week * 5) } },
        { autoSlot: { $regex: "^" + day } },
      ],
    })
      .select("title sources autoSlot category topic slug published")
      .sort({ createdAt: 1 });
    const used = [
      ...new Set(
        [
          ...recent.map((p) => p.autoSlot),
          ...history.map((r) => r.slot),
        ].filter(
          (s): s is string => typeof s === "string" && s.startsWith(day),
        ),
      ),
    ];
    const slot = nextSlot(c, now, used, action === "draft");
    const digest =
      action === "tick" &&
      sunday &&
      slot?.endsWith([...c.times].sort().at(-1)!);
    const eligible = topics.filter(
      (t) =>
        t.score >= 70 &&
        (t.items[0].official || t.items.length > 1) &&
        t.items.reduce((n, i) => n + i.summary.length, 0) >= 650,
    );
    // New sources for an existing article are sent to the editor, never silently overwritten.
    log.updates = [];
    for (const t of eligible) {
      const old = recent.find(
        (p) =>
          p.published &&
          p.sources?.some((s: { title: string; url: string }) =>
            t.items.some((i) => similar(s.title, i.title) || s.url === i.url),
          ),
      );
      if (!old) continue;
      const item = t.items.find(
        (i) =>
          !old.sources.some((s: { url: string }) => s.url === i.url) &&
          i.date >
            Math.max(...old.sources.map((s: { date: number }) => s.date || 0)),
      );
      if (item)
        log.updates.push({ slug: old.slug, title: item.title, url: item.url });
    }
    const fresh = eligible.filter(
      (t) =>
        !attempts.some((a) => a.candidate === t.key) &&
        !recent.some(
          (p) =>
            p.topic === t.key ||
            t.items.some(
              (i) =>
                similar(i.title, p.title) ||
                p.sources?.some(
                  (s: { url: string; title: string }) =>
                    s.url === i.url || similar(s.title, i.title),
                ),
            ),
        ),
    );
    log.repeats += eligible.length - fresh.length;
    log.eligible = fresh.length;
    if (!stats.total)
      throw new EditorialError(
        "Son yedi gün için haber bulunamadı. Kaynak durumlarını kontrol edin.",
      );
    if (
      action === "scan" ||
      !slot ||
      used.length >= Math.min(c.times.length, 2)
    ) {
      log.message =
        action === "draft"
          ? "Günlük taslak sınırına ulaşıldı."
          : "Tarama tamamlandı.";
      return log;
    }
    const recentAuto = recent.filter((p) => p.autoSlot).slice(-20);
    function priority(t: Topic) {
      const cat = t.items[0].category;
      const balance =
        (weights[cat] / 100) * (recentAuto.length + 1) -
        recentAuto.filter((p) => p.category === categories[cat]).length;
      return (
        t.score +
        (t.score >= 85 ? 15 : 0) +
        Math.min(8, Math.max(-8, balance * 3))
      );
    }
    fresh.sort((a, b) => priority(b) - priority(a));
    let topic = fresh[0];
    if (digest && eligible.length >= 3) {
      const distinct = eligible
        .filter(
          (t, i) =>
            eligible.findIndex(
              (x) => x.items[0].source === t.items[0].source,
            ) === i,
        )
        .slice(0, 4);
      if (distinct.length >= 3)
        topic = {
          key: "week-" + day,
          score: 85,
          items: distinct.map((t) => t.items[0]),
        };
    }
    if (digest && topic?.key !== "week-" + day)
      throw new EditorialError(
        "Haftalık özet için üç farklı kaynak bekleniyor.",
      );
    if (!topic)
      throw new EditorialError("Yeni ve yeterince desteklenen bir konu yok.");
    const weekly = topic.key.startsWith("week-");
    if (attempts.filter((a) => a.candidate === topic.key).length >= 2)
      throw new EditorialError("Konu daha sonra tekrar değerlendirilecek.");
    if (attempts.length >= 4)
      throw new EditorialError(
        "Ücretsiz kota için otomatik denemeler beklemede.",
      );
    log.candidate = topic.key;
    const kind = weekly
      ? "Haftanın teknoloji gelişmeleri"
      : slot === day + "@" + [...c.times].sort()[0]
        ? "Güncel gelişme ve etkisi"
        : "Uygulamalı teknik rehber";
    const checks: string[] = [];
    log.checks = checks;
    const { draft, verdict } = await createArticle(
      c,
      topic,
      kind,
      log.models,
      checks,
    );
    if (recent.some((p) => similar(p.title, draft.title)))
      throw new EditorialError("Başlık daha önce işlendi.");
    const latest = await config();
    if (
      c.revision !== latest.revision ||
      !(await locks.findOne({ _id: "blog", owner, until: { $gt: Date.now() } }))
    )
      throw new EditorialError(
        "Ayar veya çalışma kilidi değişti. İşlem iptal edildi.",
      );
    const published =
      !telegramEnabled() &&
      action === "tick" &&
      c.enabled &&
      c.automatic &&
      autoReady(c, at) &&
      !weekly &&
      topic.items.length > 1 &&
      verdict.independent &&
      topic.items.some((i) => i.official);
    const slug =
      (slugify(draft.title) || "teknoloji") + "-" + topic.key.slice(-8);
    const sources = topic.items
      .slice(0, 4)
      .map(({ url, source, title, date }) => ({ url, source, title, date }));
    const post = await BlogPost.create({
      ...draft,
      slug,
      sources,
      autoSlot: slot,
      topic: topic.key,
      category: weekly ? "Haftalık" : categories[topic.items[0].category],
      published,
      publishedAt: published ? now : undefined,
      review: verdict.reason,
      coverImage: "/api/cover?slug=" + slug,
    });
    log.slot = slot;
    if (published) publishedSlug = slug;
    log.message = (published ? "Yayımlandı: " : "Taslak hazır: ") + draft.title;
    if (!published && telegramEnabled()) {
      try {
        await sendDraft(String(post._id));
        log.message += " · Telegram’a gönderildi.";
      } catch {
        log.message +=
          " · Telegram’a gönderilemedi. Yazılar bölümünden tekrar dene.";
      }
    }
    return { ...log, publishedSlug };
  } catch (e) {
    log.message =
      e instanceof EditorialError
        ? e.message
        : (e as { code?: number }).code === 11000
          ? "Bu konu veya saat zaten işlendi."
          : "İşleme hatası. Kayıt ve bağlantı ayarlarını kontrol edin.";
    return { ...log, error: true };
  } finally {
    try {
      await runs.insertOne(log);
      await runs.deleteMany({ at: { $lt: at - 4 * week } });
    } finally {
      await locks.deleteOne({ _id: "blog", owner });
    }
  }
}
