import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/session";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Project from "@/models/Project";

export async function GET() {
  await dbConnect();
  const projects = await Project.find({}).sort({ order: 1, createdAt: -1 });
  return NextResponse.json(projects);
}

export async function POST(req: Request) {
  if (!(await isAuthenticated())) return new Response(null, { status: 401 });
  await dbConnect();
  const body = await req.json();
  const project = await Project.create(body);
  revalidatePath("/");
  return NextResponse.json(project);
}
