import dbConnect from "@/lib/db";
import { isAuthenticated } from "@/lib/session";
import { status } from "@/lib/seo/status";

export const maxDuration = 60;
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  if (!(await isAuthenticated())) return new Response(null, { status: 401, headers });
  try {
    await dbConnect();
    return Response.json(await status(), { headers });
  } catch {
    return Response.json({ error: "SEO verileri alınamadı." }, { status: 503, headers });
  }
}
