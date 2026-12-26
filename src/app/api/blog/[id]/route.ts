import { blogData } from "@/lib/editor/posts";
import { refreshBlog } from "@/lib/editor/cache";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import BlogPost from "@/models/BlogPost";
import { isAuthenticated } from "@/lib/session";
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const resolvedParams = await params;
    const { id } = resolvedParams;
    const previous = await BlogPost.findById(id);
    if (!previous) return new Response(null, { status: 404 });
    const data = blogData(
      await request.json(),
      previous.publishedAt ||
        (previous.published ? previous.createdAt : undefined),
    );

    const updatedPost = await BlogPost.findByIdAndUpdate(id, data, {
      returnDocument: "after",
      runValidators: true,
    });

    if (!updatedPost) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    refreshBlog(previous.slug, updatedPost.slug);
    return NextResponse.json(updatedPost);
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

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const resolvedParams = await params;
    const { id } = resolvedParams;

    const deletedPost = await BlogPost.findByIdAndDelete(id);

    if (!deletedPost) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    refreshBlog(deletedPost.slug);
    return NextResponse.json({ success: true });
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
