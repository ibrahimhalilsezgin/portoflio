import mongoose from "mongoose";
import { z } from "zod";
import { encrypt, decrypt } from "@/lib/crypto";
import { feeds, slots, week } from "./catalog";
export const options = z
  .object({
    enabled: z.boolean(),
    automatic: z.boolean(),
    freeConfirmed: z.boolean(),
    feeds: z
      .array(z.string().refine((s) => feeds.some((f) => f[0] === s)))
      .min(1)
      .max(feeds.length),
    categories: z.array(z.number().int().min(0).max(4)).min(1).max(5),
    times: z
      .array(z.string().regex(/^(?:[01]\d|2[0-3]):(?:00|30)$/))
      .min(1)
      .max(2),
  })
  .refine(
    (v) =>
      new Set(v.times).size === v.times.length &&
      feeds.some((f) => v.feeds.includes(f[0]) && v.categories.includes(f[2])),
  );
export type Config = z.infer<typeof options>;
export type ConfigRow = Config & {
  _id: string;
  since?: number;
  groq?: string;
  cf?: string;
  account?: string;
  revision?: number;
};
export type Run = {
  slot?: string;
  updates?: { slug: string; title: string; url: string }[];
  candidate?: string;
  at: number;
  message: string;
  total: number;
  repeats: number;
  eligible: number;
  failed: string[];
  models: string[];
  checks?: string[];
};
export function collections() {
  const db = mongoose.connection.db!;
  return {
    settings: db.collection<ConfigRow>("editor_config"),
    runs: db.collection<Run>("editor_runs"),
    locks: db.collection<{ _id: string; until: number; owner: string }>(
      "editor_locks",
    ),
  };
}
export async function config(): Promise<ConfigRow> {
  return (
    (await collections().settings.findOne({ _id: "blog" })) ?? {
      _id: "blog",
      enabled: false,
      automatic: false,
      freeConfirmed: false,
      feeds: feeds.map((f) => f[0]),
      categories: [0, 1, 2, 3, 4],
      times: slots,
    }
  );
}
export function credentials(c: ConfigRow) {
  return {
    groq: c.groq ? decrypt(c.groq) : process.env.GROQ_API_KEY,
    cf: c.cf ? decrypt(c.cf) : process.env.CLOUDFLARE_AI_TOKEN,
    account: c.account || process.env.CLOUDFLARE_ACCOUNT_ID,
  };
}
export function availability(c: ConfigRow) {
  const k = credentials(c);
  return {
    groq: !!k.groq,
    cf: !!(k.cf && k.account),
    encryption: !!(
      process.env.ENCRYPTION_KEY &&
      process.env.ENCRYPTION_KEY.length >= 32 &&
      process.env.ENCRYPTION_KEY !== process.env.JWT_SECRET
    ),
    cron: (process.env.CRON_SECRET?.length || 0) >= 32,
  };
}
export function autoReady(c: ConfigRow, now = Date.now()) {
  return !!c.since && now - c.since >= week;
}
export async function saveConfig(input: unknown) {
  const data = options.parse(input);
  const keys = z
    .object({
      groq: z.string().trim().min(12).max(500).optional(),
      cf: z.string().trim().min(12).max(500).optional(),
      account: z
        .string()
        .trim()
        .regex(/^[a-f0-9]{32}$/i)
        .optional(),
    })
    .parse(input);
  const old = await config();
  const next = { ...old, ...data };
  if (keys.groq) next.groq = encrypt(keys.groq);
  if (keys.cf) next.cf = encrypt(keys.cf);
  if (keys.account) next.account = keys.account;
  if (data.automatic && !autoReady(old))
    throw Error("Yedi günlük inceleme süresi dolmadı.");
  const ready = availability(next);
  if (data.enabled && (!data.freeConfirmed || (!ready.groq && !ready.cf)))
    throw Error("Ücretsiz hesap onayı ve anahtar gerekli.");
  if (data.enabled && !next.since) next.since = Date.now();
  next.revision = (old.revision || 0) + 1;
  await collections().settings.replaceOne({ _id: "blog" }, next, {
    upsert: true,
  });
}
