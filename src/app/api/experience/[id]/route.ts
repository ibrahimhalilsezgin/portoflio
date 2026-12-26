import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/session";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Experience from "@/models/Experience";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) return new Response(null, { status: 401 });
  await dbConnect();
  const body = await req.json();
  const { id } = await params;
  const updated = await Experience.findByIdAndUpdate(id, body, {
    returnDocument: "after",
  });
  revalidatePath("/");
  revalidatePath("/deneyim");
  return NextResponse.json(updated);
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) return new Response(null, { status: 401 });
  await dbConnect();
  const { id } = await params;
  await Experience.findByIdAndDelete(id);
  revalidatePath("/");
  revalidatePath("/deneyim");
  return NextResponse.json({ success: true });
}
