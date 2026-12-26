import { renderCover } from "./render";
import dbConnect from "@/lib/db";
import BlogPost from "@/models/BlogPost";
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug");
  if (!slug || slug.length > 180 || !process.env.MONGODB_URI)
    return new Response(null, { status: 404 });
  await dbConnect();
  const post = await BlogPost.findOne({ slug, published: true }).select(
    "title category tags",
  );
  if (!post) return new Response(null, { status: 404 });
  return renderCover(
    post.title,
    post.category || post.tags?.[0] || "Teknoloji",
  );
}
