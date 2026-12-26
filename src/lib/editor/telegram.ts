import { createHmac, timingSafeEqual } from "node:crypto";
import BlogPost from "@/models/BlogPost";
import { z } from "zod";

export const telegramEnabled = () =>
  Boolean(process.env.TELEGRAM_BOT_TOKEN || process.env.TELEGRAM_CHAT_ID);
export const telegramReady = () =>
  /^\d+:[\w-]{20,}$/.test(process.env.TELEGRAM_BOT_TOKEN || "") &&
  /^[1-9]\d{0,15}$/.test(process.env.TELEGRAM_CHAT_ID || "");
function sign(input: string) {
  return createHmac("sha256", process.env.TELEGRAM_BOT_TOKEN!)
    .update(input)
    .digest("hex");
}
function equal(a: string, b: string) {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
export function authentic(secret: string) {
  return telegramReady() && equal(secret, sign("portfolio-webhook-v1"));
}
async function api(method: string, body: FormData) {
  const res = await fetch(
    "https://api.telegram.org/bot" +
      process.env.TELEGRAM_BOT_TOKEN +
      "/" +
      method,
    {
      method: "POST",
      body,
      signal: AbortSignal.timeout(8000),
      redirect: "error",
      cache: "no-store",
    },
  );
  if (!res.ok || !(await res.json()).ok)
    throw Error("Telegram isteği başarısız.");
}
export async function sendTelegramText(text: string) {
  if (!telegramReady()) throw Error("Telegram kurulumu eksik.");
  const form = new FormData();
  form.set("chat_id", process.env.TELEGRAM_CHAT_ID!);
  form.set("text", text);
  form.set("protect_content", "true");
  await api("sendMessage", form);
}
export async function sendDraft(id: string) {
  if (!telegramReady()) throw Error("Telegram kurulumu eksik.");
  const p = await BlogPost.findOne({ _id: id, published: false });
  if (!p) throw Error("Taslak bulunamadı.");
  const form = new FormData();
  form.set("chat_id", process.env.TELEGRAM_CHAT_ID!);
  const sources = p.sources
    .map((s: { title: string; url: string }) => s.title + "\n" + s.url)
    .join("\n\n");
  const article = [
    p.title,
    p.excerpt,
    p.content,
    sources && "Kaynaklar\n" + sources,
  ]
    .filter(Boolean)
    .join("\n\n");
  form.set(
    "document",
    new Blob([article], { type: "text/plain;charset=utf-8" }),
    "taslak-" + id + ".txt",
  );
  form.set(
    "caption",
    [
      "Yayın onayı bekliyor",
      p.title,
      p.excerpt.slice(0, 500),
      p.content.trim().split(/\s+/).length +
        " kelime · " +
        p.sources.length +
        " kaynak",
    ].join("\n\n"),
  );
  form.set("protect_content", "true");
  const button = (text: string, action: string) => {
    const data = action + ":" + id + ":" + p.updatedAt.getTime().toString(36);
    return { text, callback_data: data + ":" + sign(data).slice(0, 24) };
  };
  form.set(
    "reply_markup",
    JSON.stringify({
      inline_keyboard: [
        [button("Onayla ve yayımla", "y")],
        [button("Taslakta bırak", "t")],
      ],
    }),
  );
  await api("sendDocument", form);
}
const querySchema = z.object({
  id: z.string(),
  data: z.string(),
  from: z.object({ id: z.number() }),
  message: z.object({
    message_id: z.number(),
    chat: z.object({ id: z.number(), type: z.literal("private") }),
  }),
});
export async function decide(input: unknown, refresh: (slug: string) => void) {
  const parsed = querySchema.safeParse(input);
  if (!parsed.success || !telegramReady()) return;
  const q = parsed.data;
  const chat = process.env.TELEGRAM_CHAT_ID!;
  if (String(q.from.id) !== chat || String(q.message.chat.id) !== chat) return;
  const match = /^([yt]):([a-f0-9]{24}):([a-z0-9]{1,10}):([a-f0-9]{24})$/.exec(
    q.data,
  );
  if (!match || !equal(match[4], sign(q.data.slice(0, -25)).slice(0, 24)))
    return;
  const [, action, id, stamp] = match;
  const revision = parseInt(stamp, 36);
  const publish = action === "y";
  const now = new Date(Math.max(Date.now(), revision + 1));
  // Consume this exact draft revision atomically, including a decision to hold it.
  const post = await BlogPost.findOneAndUpdate(
    { _id: id, published: false, updatedAt: new Date(revision) },
    {
      $set: {
        updatedAt: now,
        ...(publish ? { published: true, publishedAt: now } : {}),
      },
    },
    { timestamps: false, returnDocument: "after" },
  );
  if (post && publish) refresh(post.slug);
  const status = post
    ? publish
      ? "Yayımlandı."
      : "Taslakta bırakıldı."
    : "Bu sürüm artık geçerli değil. Paneli kontrol et.";
  const answer = new FormData();
  answer.set("callback_query_id", q.id);
  answer.set("text", status);
  const edit = new FormData();
  edit.set("chat_id", chat);
  edit.set("message_id", String(q.message.message_id));
  edit.set("caption", status + (post ? "\n\n" + post.title : ""));
  edit.set("reply_markup", JSON.stringify({ inline_keyboard: [] }));
  await Promise.allSettled([
    api("answerCallbackQuery", answer),
    api("editMessageCaption", edit),
  ]);
}
