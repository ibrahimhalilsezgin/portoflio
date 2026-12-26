import { after } from "next/server";
import { sendDraft } from "@/lib/editor/telegram";
import { timingSafeEqual } from "node:crypto";
import dbConnect from "@/lib/db";
import { isAuthenticated } from "@/lib/session";
import { run } from "@/lib/editor/run";
import { refreshBlog } from "@/lib/editor/cache";
import { weeklySeoReport } from "@/lib/seo/report";
export const maxDuration = 240;
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const action = body?.action;
  if (action === "tick") {
    const secret = process.env.CRON_SECRET || "";
    const expected = Buffer.from("Bearer " + secret),
      token = Buffer.from(req.headers.get("authorization") || "");
    if (
      secret.length < 32 ||
      expected.length !== token.length ||
      !timingSafeEqual(expected, token)
    )
      return new Response(null, { status: 401 });
  } else if (
    !["scan", "draft", "telegram"].includes(action) ||
    !(await isAuthenticated())
  )
    return new Response(null, { status: 401 });
  try {
    await dbConnect();
    if (action === "telegram") {
      if (typeof body.id !== "string" || !/^[0-9a-f]{24}$/.test(body.id))
        return new Response(null, { status: 400 });
      try {
        await sendDraft(body.id);
        return Response.json({ message: "Taslak Telegram’a gönderildi." });
      } catch {
        return Response.json({
          error: true,
          message:
            "Gönderilemedi. Telegram ayarlarını ve taslağın hâlâ yayında olmadığını kontrol et.",
        });
      }
    }
    if (action === "tick") {
      const now = Date.now();
      after(() => weeklySeoReport(now).catch(() => console.error("Haftalık SEO özeti tamamlanamadı.")));
    }
    const result = await run(action);
    if ("publishedSlug" in result && result.publishedSlug)
      refreshBlog(result.publishedSlug);
    return Response.json(result);
  } catch {
    return Response.json(
      {
        error: true,
        message: "Veritabanı veya otomasyon ayarları kullanılamıyor.",
      },
      { status: 503 },
    );
  }
}
