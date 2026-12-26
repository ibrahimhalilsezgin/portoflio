import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Comment from "@/models/Comment";
import { isAuthenticated } from "@/lib/session";
export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const includeUnapproved = searchParams.get("all") === "true";

    if (includeUnapproved) {
      if (!(await isAuthenticated())) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const query = includeUnapproved ? {} : { approved: true };
    const comments = await Comment.find(query).sort({ createdAt: -1 });

    return NextResponse.json(comments);
  } catch {
    return NextResponse.json({ error: "İşlem başarısız" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await dbConnect();
    const data = await request.json();

    // Anyone can post a comment, but it defaults to approved: false
    await Comment.create({
      name: data.name,
      role: data.role,
      content: data.content,
      approved: false, // Always false on creation
    });

    return NextResponse.json(
      { message: "Comment submitted successfully, awaiting approval." },
      { status: 201 },
    );
  } catch {
    return NextResponse.json({ error: "İşlem başarısız" }, { status: 500 });
  }
}
