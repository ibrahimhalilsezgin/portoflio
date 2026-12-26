import { blogData } from "@/lib/editor/posts";
import { refreshBlog } from "@/lib/editor/cache";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import BlogPost from "@/models/BlogPost";
import { isAuthenticated } from "@/lib/session";
export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const includeUnpublished = searchParams.get("all") === "true";

    // Check auth if asking for unpublished posts
    if (includeUnpublished) {
      const isAuth = await isAuthenticated();
      if (!isAuth) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const query = includeUnpublished ? {} : { published: true };
    const posts = await BlogPost.find(query)
      .select(includeUnpublished ? "" : "-review -autoSlot -topic")
      .sort({ createdAt: -1 });

    return NextResponse.json(posts);
  } catch (error: unknown) {
    return NextResponse.json(
      {
        error:
          error instanceof Error && error.name === "ZodError"
            ? "Yazı alanları geçersiz"
            : "İşlem başarısız",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const data = blogData(await request.json());
    const newPost = await BlogPost.create(data);
    refreshBlog(newPost.slug);
    return NextResponse.json(newPost, { status: 201 });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        error:
          error instanceof Error && error.name === "ZodError"
            ? "Yazı alanları geçersiz"
            : "İşlem başarısız",
      },
      { status: 500 },
    );
  }
}
