import { randomBytes, createHmac } from "node:crypto";
import { readFileSync, appendFileSync } from "node:fs";
const [mode, arg] = process.argv.slice(2);
const token = process.env.TELEGRAM_BOT_TOKEN;
async function call(method, params = {}) {
  const res = await fetch(
    "https://api.telegram.org/bot" + token + "/" + method,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
      redirect: "error",
      signal: AbortSignal.timeout(35000),
    },
  );
  const data = await res.json();
  if (!data.ok) throw Error();
  return data.result;
}
async function main() {
  if (!/^\d+:[\w-]{20,}$/.test(token || ""))
    return console.error(".env.local dosyasına TELEGRAM_BOT_TOKEN ekle.");
  const bot = await call("getMe");
  const secret = createHmac("sha256", token)
    .update("portfolio-webhook-v1")
    .digest("hex");
  if (mode === "webhook") {
    if (
      !process.env.TELEGRAM_CHAT_ID ||
      !arg ||
      !/^https:\/\/[a-z0-9.-]+\/?$/i.test(arg)
    )
      return console.error("Eşleştirmeden sonra HTTPS site adresini belirt.");
    await call("setWebhook", {
      url: new URL("/api/telegram", arg).href,
      secret_token: secret,
      allowed_updates: ["callback_query"],
    });
    return console.log("Telegram webhook kaydedildi.");
  }
  if ((await call("getWebhookInfo")).url)
    return console.error(
      "Botun aktif webhook bağlantısı var. Yerel test için ayrı bot kullan.",
    );
  const pair = mode === "pair";
  if (
    pair &&
    /^\s*TELEGRAM_CHAT_ID\s*=/m.test(readFileSync(".env.local", "utf8"))
  )
    return console.error(
      "TELEGRAM_CHAT_ID zaten tanımlı. Yeniden eşlemek istersen önce bu satırı kaldır.",
    );
  if (
    !pair &&
    (!process.env.TELEGRAM_CHAT_ID || !/^\d{1,5}$/.test(arg || "3188"))
  )
    return console.error("Eşleştirmeyi ve portu kontrol et.");
  const code = randomBytes(16).toString("hex");
  const until = Date.now() + 180000;
  const endpoint = "http://127.0.0.1:" + (arg || "3188") + "/api/telegram";
  console.log(
    pair
      ? "3 dakika içinde bu bağlantıyı açıp Başlat’a bas. Bağlantıyı paylaşma.\nhttps://t.me/" +
          bot.username +
          "?start=" +
          code
      : "Onaylar dinleniyor · " + endpoint,
  );
  let offset = 0;
  while (!pair || Date.now() < until) {
    const updates = await call("getUpdates", {
      timeout: 20,
      offset,
      allowed_updates: ["message", "callback_query"],
    });
    for (const u of updates) {
      const m = u.message;
      if (
        pair &&
        Date.now() < until &&
        m?.chat.type === "private" &&
        m.chat.id === m.from?.id &&
        m.text === "/start " + code
      ) {
        appendFileSync(".env.local", "\nTELEGRAM_CHAT_ID=" + m.chat.id + "\n");
        return console.log(
          "Eşleşti. Next.js’i yeniden başlat, ardından npm run telegram:local çalıştır.",
        );
      }
      if (!pair && u.callback_query) {
        const r = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Telegram-Bot-Api-Secret-Token": secret,
          },
          body: JSON.stringify(u),
          redirect: "error",
          signal: AbortSignal.timeout(30000),
        });
        if (!r.ok) throw Error();
      }
      offset = u.update_id + 1;
    }
  }
  console.error("Eşleştirme süresi doldu.");
}
main().catch(() => {
  console.error(
    "Bağlantı başarısız. Bot anahtarını, tek dinleyici çalıştığını ve yerel site portunu kontrol edip tekrar dene.",
  );
  process.exitCode = 1;
});
