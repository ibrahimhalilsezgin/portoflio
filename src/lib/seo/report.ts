import mongoose from "mongoose";
import { sendTelegramText, telegramReady } from "../editor/telegram";
import { origin, reportWeek } from "./config";
import { searchStatus, technicalStatus } from "./status";

export async function weeklySeoReport(now = Date.now()) {
  const week = reportWeek(now);
  if (!week || process.env.SEO_WEEKLY_REPORT === "0" || !telegramReady()) return;
  const rows = mongoose.connection.db!.collection<{ _id: string; at: number; state: string }>("seo_reports");
  try {
    await rows.updateOne(
      { _id: week, state: "preparing", at: { $lt: now - 5 * 60_000 } },
      { $set: { state: "preparing", at: now } },
      { upsert: true },
    );
  } catch (err) {
    if ((err as { code?: number }).code === 11000) return;
    throw err;
  }
  let attempted = false;
  try {
    const [technical, search] = await Promise.all([technicalStatus(), searchStatus(7)]);
    const t = technical.value;
    const s = search.value;
    const pagesOk = t.pages.filter(page => page.status === 200).length;
    const format = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
    const lines = [
      "Haftalık SEO özeti",
      s.range.startDate + " – " + s.range.endDate + " · Google Arama",
      pagesOk + "/" + t.pages.length + " sayfa HTTP 200",
      "Site haritası · " + (t.mapStatus === 200 ? t.indexedCandidates + " URL" : "erişilemiyor"),
      "Robots.txt · " + (t.robotStatus === 200 && t.sitemapDeclared ? "site haritası tanımlı" : "kontrol gerekiyor"),
    ];
    const attention = t.pages.filter(({ status, checks }) => status !== 200 || !checks ||
      !checks.title || !checks.description || !checks.canonical || checks.h1 !== 1 || checks.noindex || !checks.sitemap);
    if (attention.length) lines.push("Kontrol gereken sayfalar · " + attention.map(page => page.path).join(", "));
    if (s.status === "ok" && s.totals) {
      const a = s.totals;
      lines.push(
        format(a.clicks) + " tıklama · " + format(a.impressions) + " gösterim",
        "%" + format(a.ctr * 100) + " tıklama oranı · " + format(a.position) + " ort. konum",
        ...s.queries.slice(0, 3).map(x => x.query.replace(/\s+/g, " ").slice(0, 80) + " · " + format(x.clicks) + " tıklama")
      );
    } else {
      lines.push(s.status === "unconfigured" ? "Search Console bağlantısı bekleniyor." :
        s.status === "unavailable" ? s.detail : "Seçili tarihlerde Google verisi yok.");
    }
    lines.push(origin + "/admin");
    const claim = await rows.updateOne({ _id: week, at: now, state: "preparing" }, { $set: { state: "sending" } });
    if (!claim.modifiedCount) return;
    attempted = true;
    await sendTelegramText(lines.join("\n"));
    await rows.updateOne({ _id: week, at: now }, { $set: { state: "sent" } });
  } catch (err) {
    // A network timeout may follow a delivered message. Keep the claim after attempting delivery.
    if (attempted) await rows.updateOne({ _id: week, at: now }, { $set: { state: "uncertain" } });
    else await rows.deleteOne({ _id: week, at: now, state: "preparing" });
    throw err;
  }
}
