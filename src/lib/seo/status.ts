import mongoose from "mongoose";
import { day, hour, googleConfig } from "./config";
import { telegramReady } from "../editor/telegram";
import { auditSite } from "./technical";
import { googleSearch, mobilePerformance } from "./google";

function collection<T>() {
  return mongoose.connection.db!.collection<{ _id: string; at: number; value: T }>("seo_snapshots");
}

async function cached<T>(id: string, ttl: number, load: () => Promise<T>) {
  const snapshots = collection<T>();
  const previous = await snapshots.findOne({ _id: id, at: { $gt: Date.now() - ttl } });
  if (previous) return { at: previous.at, value: previous.value };
  const value = await load();
  const at = Date.now();
  await snapshots.updateOne({ _id: id }, { $set: { at, value } }, { upsert: true });
  return { at, value };
}

export const technicalStatus = () => cached("technical", 15 * 60000, auditSite);
export const searchStatus = (days = 28) => {
  const config = googleConfig();
  return config ? cached("search-" + days + "-" + config.property, hour, () => googleSearch(Date.now(), days, days === 28))
    : googleSearch(Date.now(), days).then(value => ({ at: Date.now(), value }));
};
export const mobileStatus = () => process.env.SEO_PAGESPEED_API_KEY?.trim()
  ? cached("mobile", day, mobilePerformance)
  : mobilePerformance().then(value => ({ at: Date.now(), value }));
export async function status() {
  const [technical, search, mobile] = await Promise.all([technicalStatus(), searchStatus(), mobileStatus()]);
  return { technical, search, mobile, weekly: await reportStatus() };
}

async function reportStatus() {
  const row = await mongoose.connection.db!.collection<{ _id: string; at: number; state: string }>("seo_reports")
    .findOne({}, { sort: { at: -1 } });
  return {
    enabled: process.env.SEO_WEEKLY_REPORT !== "0",
    ready: telegramReady(),
    latest: row ? { at: row.at, state: row.state } : null,
  };
}

export type SeoStatus = Awaited<ReturnType<typeof status>>;
