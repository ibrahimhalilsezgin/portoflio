import { telegramEnabled, telegramReady } from "@/lib/editor/telegram";
import dbConnect from "@/lib/db";
import { isAuthenticated } from "@/lib/session";
import {
  config,
  options,
  availability,
  collections,
  autoReady,
  saveConfig,
} from "@/lib/editor/state";
import BlogPost from "@/models/BlogPost";
import { week } from "@/lib/editor/catalog";
export async function GET() {
  if (!(await isAuthenticated())) return new Response(null, { status: 401 });
  await dbConnect();
  const c = await config();
  const runs = await collections()
    .runs.find({})
    .sort({ at: -1 })
    .limit(12)
    .toArray();
  const pending = await BlogPost.countDocuments({ published: false });
  return Response.json(
    {
      options: options.parse({
        ...c,
        automatic: !telegramEnabled() && c.automatic,
      }),
      telegram: telegramEnabled()
        ? telegramReady()
          ? "ready"
          : "incomplete"
        : "off",
      ready: availability(c),
      autoReady: !telegramEnabled() && autoReady(c),
      unlock: c.since ? c.since + week : null,
      pending,
      runs,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function PUT(req: Request) {
  if (!(await isAuthenticated())) return new Response(null, { status: 401 });
  try {
    await dbConnect();
    await saveConfig(await req.json());
    return GET();
  } catch {
    return Response.json(
      {
        error:
          "Kaydedilemedi. Kaynak, kategori, saat, ücretsiz plan ve anahtar bilgilerini kontrol edin.",
      },
      { status: 400 },
    );
  }
}
