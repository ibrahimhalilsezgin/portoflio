import { sendDraft, decide, authentic } from "../src/lib/editor/telegram";
import { createHmac } from "node:crypto";
delete process.env.TELEGRAM_BOT_TOKEN;
delete process.env.TELEGRAM_CHAT_ID;
import test from "node:test";
import assert from "node:assert/strict";
import { slugify, week, istanbul } from "../src/lib/editor/catalog";
import {
  canonical,
  groupStories,
  similar,
  type Story,
} from "../src/lib/editor/news";
import {
  autoReady,
  options,
  saveConfig,
  collections,
  type ConfigRow,
} from "../src/lib/editor/state";
import { nextSlot, run } from "../src/lib/editor/run";
import {
  createArticle,
  checkContent,
  normalizeContent,
} from "../src/lib/editor/ai";
import { blogData } from "../src/lib/editor/posts";
import BlogPost from "../src/models/BlogPost";
import mongoose from "mongoose";
const c: ConfigRow = {
  _id: "blog",
  feeds: ["GitHub", "Ars Technica"],
  times: ["09:00", "18:00"],
  enabled: true,
  freeConfirmed: true,
  automatic: false,
  categories: [0, 2],
};
const item: Story = {
  title: "GitHub launches API update for software developers",
  date: Date.now(),
  summary: "This API update adds support for developers. ".repeat(32),
  category: 0,
  official: true,
  url: "https://github.blog/a",
  source: "GitHub",
};
const draft = {
  title: "Yeni API sürümü için geçiş rehberi",
  excerpt:
    "Geliştiricilerin yeni API sürümüne geçerken dikkate alacağı değişiklikler ve uygulama adımları.",
  tags: ["API", "Yazılım", "GitHub"],
  content:
    "## Yenilikler\n" +
    "Bu yazıda yeni API sürümünü ve geliştiricileri ilgilendiren değişiklikleri inceliyoruz. ".repeat(
      68,
    ),
};
test("Türkçe slug, bağlantı ve alan kısıtlaması", () => {
  assert.equal(slugify("İŞ Akışı, Çığ ÖĞÜT"), "is-akisi-cig-ogut");
  assert.equal(
    canonical("https://example.org/a?utm_source=a#t"),
    "https://example.org/a",
  );
  assert.throws(() => canonical("javascript:alert(1)"));
  assert.equal("autoSlot" in blogData({ ...draft, autoSlot: "X" }), false);
});
test("kaynak ve benzer başlık tekilleştirmesi", () => {
  const groups = groupStories(
    [
      item,
      item,
      {
        ...item,
        url: "https://arstechnica.com/test",
        source: "Ars",
        official: false,
      },
    ],
    Date.now(),
  );
  assert.equal(groups.length, 1);
  assert.equal(groups[0].items.length, 2);
  assert.ok(similar(item.title, "GitHub API update for developers launches"));
  assert.ok(groups[0].score >= 85);
});
test("İstanbul saati, kota ve onay kilidi", () => {
  const t = new Date("2026-12-26T06:00:00Z");
  assert.equal(istanbul(t).clock, "09:00");
  assert.equal(nextSlot(c, t, [], false), "2026-12-26@09:00");
  assert.equal(nextSlot(c, t, ["2026-12-26@09:00"], false), undefined);
  assert.ok(!autoReady({ ...c, since: 1 }, week));
  assert.ok(autoReady({ ...c, since: 1 }, week + 1));
  assert.throws(() => options.parse({ ...c, times: ["09:00", "09:00"] }));
  assert.throws(() => options.parse({ ...c, feeds: ["https://example.org"] }));
});
test("yetersiz veya bağlantı ekleyen metin engellenir", () => {
  assert.throws(() => checkContent("Kısa haber."));
  assert.throws(() => checkContent(draft.content + "[test](http://test)"));
  checkContent(draft.content);
});
function mockProviders(fail = false, badWrites = 0) {
  const used: string[] = [];
  process.env.GROQ_API_KEY = "test-only";
  process.env.CLOUDFLARE_AI_TOKEN = "test-only";
  process.env.CLOUDFLARE_ACCOUNT_ID = "a".repeat(32);
  global.fetch = async (req, opts) => {
    const url = String(req);
    if (url.includes("github.blog") || url.includes("arstechnica")) {
      const source = url.includes("github.blog")
        ? "github.blog"
        : "arstechnica.com";
      return new Response(
        '<rss version="2.0"><channel><title>News</title><item><title>' +
          item.title +
          "</title><link>https://" +
          source +
          "/a</link><pubDate>" +
          new Date().toUTCString() +
          "</pubDate><description>" +
          item.summary +
          "</description></item></channel></rss>",
      );
    }
    const payload = JSON.parse(String(opts?.body));
    used.push(payload.model);
    if (!url.startsWith("https://api.groq.com/") || fail)
      return new Response(null, { status: 429 });
    const value = payload.model.startsWith("qwen")
      ? { relevant: true, angle: "teknik", facts: ["one", "two"] }
      : payload.max_tokens === 4500
        ? badWrites-- > 0
          ? { ...draft, content: "## Özet\nKısa yazı." }
          : draft
        : { approved: true, independent: true, reason: "Doğrulandı" };
    return Response.json({
      choices: [{ message: { content: JSON.stringify(value) } }],
    });
  };
  return used;
}
const real = global.fetch;
test.afterEach(() => {
  global.fetch = real;
});
test("Cloudflare kota hatasında Groq ve editör kontrolü", async () => {
  const used = mockProviders();
  const article = await createArticle(
    c,
    { items: [item], key: "a", score: 90 },
    "rehber",
    [],
  );
  assert.equal(article.draft.title, draft.title);
  assert.deepEqual(used, [
    "qwen/qwen3.8-27b",
    "@cf/openai/gpt-oss-120b",
    "openai/gpt-oss-120b",
    "openai/gpt-oss-120b",
  ]);
});
test("tüm kotalar bittiğinde veya ücretsiz plan onayı yoksa durur", async () => {
  const used = mockProviders(true);
  await assert.rejects(
    createArticle(
      { ...c, freeConfirmed: false },
      { items: [item], key: "a", score: 90 },
      "haber",
      [],
    ),
  );
  assert.equal(used.length, 0);
  await assert.rejects(
    createArticle(c, { items: [item], key: "a", score: 90 }, "haber", []),
  );
  assert.equal(used.length, 2);
});
test(
  "izole MongoDB: eşzamanlı çalışma, tekrar ve onay",
  { skip: !process.env.EDITOR_TEST_URI },
  async () => {
    const uri = process.env.EDITOR_TEST_URI!;
    assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:\d+\/editor_test_[a-f0-9]+$/);
    await mongoose.connect(uri);
    try {
      await BlogPost.init();
      await saveConfig({ ...c, times: ["00:00", "00:30"] });
      await assert.rejects(saveConfig({ ...c, automatic: true }));
      mockProviders();
      const now = new Date(Date.now() + 3600000);
      await Promise.all([run("draft", now), run("draft", now)]);
      assert.equal(await BlogPost.countDocuments(), 1);
      assert.equal(await BlogPost.countDocuments({ published: true }), 0);
      assert.equal((await BlogPost.findOne()).sources.length, 2);
      await run("draft", now);
      assert.equal(await BlogPost.countDocuments(), 1);
      assert.equal(await collections().locks.countDocuments(), 0);
      // A deleted draft must not release its scheduled slot.
      await BlogPost.deleteOne({ title: draft.title });
      await run("draft", now);
      assert.equal(await BlogPost.countDocuments(), 0);
    } finally {
      await mongoose.disconnect();
    }
  },
);

test(
  "izole MongoDB: yedi gün ve ayrıca izin olmadan zamanlayıcı yayımlamaz",
  { skip: !process.env.EDITOR_TEST_URI },
  async () => {
    const uri = process.env.EDITOR_TEST_URI!;
    assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:\d+\/editor_test_[a-f0-9]+$/);
    await mongoose.connect(uri + "ab");
    try {
      await BlogPost.init();
      mockProviders();
      const now = new Date();
      now.setUTCHours(12, 0, 0, 0);
      if (now.getTime() < Date.now() + 300000)
        now.setUTCDate(now.getUTCDate() + 1);
      const settings = { ...c, times: ["00:00", "23:30"] };
      await saveConfig(settings);
      await run("tick", now);
      assert.equal(await BlogPost.countDocuments({ published: false }), 1);
      await collections().settings.updateOne(
        { _id: "blog" },
        { $set: { since: Date.now() - week - 1000 } },
      );
      await saveConfig({ ...settings, automatic: true });
      await BlogPost.deleteOne({ published: false });
      // Simulate the following day in a separate window, retaining the review log.
      await run("tick", new Date(now.getTime() + 86400000));
      assert.equal(await BlogPost.countDocuments({ published: true }), 1);
    } finally {
      await mongoose.disconnect();
    }
  },
);

test("hataların ayrı nedenleri ve başlık biçimi", () => {
  const fixed = normalizeContent(
    "# " + draft.title + "\r\n##Başlık\nİçerik",
    draft.title,
  );
  assert.equal(fixed, "## Başlık\nİçerik");
  assert.throws(() => checkContent("Kısa haber."), /2 kelime.*ara başlık/);
  assert.throws(
    () => checkContent(draft.content + " https://example.org"),
    /bağlantı/,
  );
  assert.throws(() => checkContent(draft.content + " <iframe>"), /HTML/);
  assert.throws(
    () => checkContent(draft.content + " deneyimlerime göre"),
    /kişisel/,
  );
  assert.throws(
    () => checkContent("## Example\n" + "hello ".repeat(620)),
    /Türkçe/,
  );
  assert.throws(
    () => checkContent("## Örnek\n" + "çok ".repeat(1501)),
    /1503 kelime/,
  );
});
test("kısa metin bir kez düzeltilir, sonra editör kontrolü yapılır", async () => {
  const used = mockProviders(false, 1);
  const checks: string[] = [];
  const result = await createArticle(
    c,
    { items: [item], key: "b", score: 90 },
    "haber",
    [],
    checks,
  );
  assert.equal(used.length, 5);
  assert.equal(result.draft.content, draft.content.trim());
  assert.match(checks[0], /4 kelime/);
  assert.match(checks[1], /kontrolden geçti/);
  assert.equal(result.verdict.approved, true);
});
test("düzeltme de kısa kalırsa tekrar durur, editöre geçmez", async () => {
  const used = mockProviders(false, 2);
  await assert.rejects(
    createArticle(c, { items: [item], key: "b", score: 90 }, "haber", []),
    /Düzeltme başarısız.*4 kelime/,
  );
  assert.equal(used.length, 4);
});

test(
  "Telegram: yalnız eşleşen hesap güncel taslağa bir kez karar verebilir",
  { skip: !process.env.EDITOR_TEST_URI },
  async () => {
    const uri = process.env.EDITOR_TEST_URI!;
    assert.match(uri, /^mongodb:\/\/127\.0\.0\.1:\d+\/editor_test_[a-f0-9]+$/);
    await mongoose.connect(uri + "cd");
    const token = "123:" + "z".repeat(32);
    process.env.TELEGRAM_BOT_TOKEN = token;
    process.env.TELEGRAM_CHAT_ID = "42";
    const old = global.fetch;
    try {
      assert.equal(authentic("wrong"), false);
      assert.ok(
        authentic(
          createHmac("sha256", token)
            .update("portfolio-webhook-v1")
            .digest("hex"),
        ),
      );
      const p = await BlogPost.create({
        ...draft,
        slug: "test",
        published: false,
      });
      let yes = "",
        no = "";
      global.fetch = async (url, init) => {
        const body = init?.body as FormData;
        if (String(url).endsWith("/sendDocument")) {
          assert.equal(body.get("chat_id"), "42");
          assert.ok(
            (await (body.get("document") as Blob).text()).includes(
              draft.content,
            ),
          );
          const rows = JSON.parse(
            String(body.get("reply_markup")),
          ).inline_keyboard;
          yes = rows[0][0].callback_data;
          no = rows[1][0].callback_data;
          assert.ok(Buffer.byteLength(yes) <= 64);
        }
        return Response.json({ ok: true });
      };
      const refreshed: string[] = [];
      const click = (data: string, from = 42, chat = 42) =>
        decide(
          {
            id: "q",
            data,
            from: { id: from },
            message: { message_id: 3, chat: { id: chat, type: "private" } },
          },
          (slug) => refreshed.push(slug),
        );
      await sendDraft(String(p._id));
      await click(yes, 43);
      await click(yes, 42, 43);
      await click(no.replace(/^t/, "y"));
      await BlogPost.updateOne(
        { _id: p._id },
        { $set: { title: "Yeni", updatedAt: new Date(Date.now() + 10) } },
        { timestamps: false },
      );
      await click(yes);
      assert.equal(await BlogPost.countDocuments({ published: true }), 0);
      await sendDraft(String(p._id));
      await click(no);
      await click(yes);
      assert.equal(await BlogPost.countDocuments({ published: true }), 0);
      await sendDraft(String(p._id));
      await Promise.all([click(yes), click(yes)]);
      assert.deepEqual(refreshed, ["test"]);
      assert.equal(
        await BlogPost.countDocuments({
          published: true,
          publishedAt: { $exists: true },
        }),
        1,
      );
    } finally {
      global.fetch = old;
      delete process.env.TELEGRAM_BOT_TOKEN;
      delete process.env.TELEGRAM_CHAT_ID;
      await mongoose.disconnect();
    }
  },
);

for (const failure of [
  "zaman aşımı",
  "geçersiz JSON",
  "çıktı sınırına ulaştı",
  "metin kontrolü başarısız",
]) {
  test(
    "487 kelime korunur, Cloudflare düzeltmesi yerine Groq tamamlar: " +
      failure,
    async () => {
      mockProviders();
      const original = "## İlk bölüm\n" + "geliştirme ".repeat(484).trim();
      const models: string[] = [];
      const checks: string[] = [];
      const calls: string[] = [];
      const response = (data: unknown) =>
        Response.json({
          choices: [{ message: { content: JSON.stringify(data) } }],
        });
      global.fetch = async (_, opts) => {
        const req = JSON.parse(String(opts?.body));
        calls.push(req.model);
        if (calls.length === 1)
          return response({
            relevant: true,
            angle: "teknik",
            facts: ["one", "two"],
          });
        if (calls.length === 2)
          return response({ ...draft, content: original });
        if (calls.length === 3) {
          if (failure === "zaman aşımı")
            throw new DOMException("timeout", "TimeoutError");
          if (failure === "geçersiz JSON") return new Response("{");
          if (failure === "çıktı sınırına ulaştı")
            return Response.json({ choices: [{ finish_reason: "length" }] });
          return response({ content: "## Eksik\nYetersiz." });
        }
        if (calls.length === 4)
          return response({ content: "## Örnek\n" + "uygulama ".repeat(200) });
        return response({
          approved: true,
          independent: false,
          reason: "uygun",
        });
      };
      const { draft: result } = await createArticle(
        c,
        { items: [item], key: "c", score: 90 },
        "haber",
        models,
        checks,
      );
      assert.ok(result.content.startsWith(original + "\n\n## Örnek"));
      assert.ok(checks[0].includes("487 kelime"));
      assert.ok(models[2].includes(failure));
      assert.deepEqual(calls.slice(2), [
        "@cf/openai/gpt-oss-120b",
        "openai/gpt-oss-120b",
        "openai/gpt-oss-120b",
      ]);
      assert.equal(checkContent(result.content), 689);
    },
  );
}
