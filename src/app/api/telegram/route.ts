import dbConnect from "@/lib/db";
import { refreshBlog } from "@/lib/editor/cache";
import { authentic, decide } from "@/lib/editor/telegram";
export async function POST(req: Request) {
  if (!authentic(req.headers.get("x-telegram-bot-api-secret-token") || ""))
    return new Response(null, { status: 401 });
  const update = await req.json().catch(() => null);
  if (update?.callback_query) {
    try {
      await dbConnect();
      await decide(update.callback_query, refreshBlog);
    } catch {
      return new Response(null, { status: 503 });
    }
  }
  return new Response(null, { status: 200 });
}
