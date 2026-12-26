import { revalidatePath } from "next/cache";
import { isAuthenticated } from "@/lib/session";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Profile from "@/models/Profile";

export async function GET() {
  await dbConnect();
  let profile = await Profile.findOne({});
  if (!profile && (await isAuthenticated())) {
    profile = await Profile.create({
      name: "İbrahim Halil Sezgin",
      title: "Full-Stack Developer",
      bio: "Building modern web and SaaS apps.",
      about:
        "I specialize in building end-to-end web applications, real-time automation systems, and scalable REST APIs.",
      location: "Istanbul, Turkey",
      email: "ibrahimhalilsezgin@proton.me",
      githubUrl: "https://github.com/ibrahimhalilsezgin",
      linkedinUrl: "https://linkedin.com/in/ibrahimhalilsezgin",
      githubUsername: "ibrahimhalilsezgin",
    });
  }
  return NextResponse.json(profile);
}

export async function PUT(req: Request) {
  if (!(await isAuthenticated())) return new Response(null, { status: 401 });
  await dbConnect();
  const body = await req.json();
  const profile = await Profile.findOneAndUpdate({}, body, {
    returnDocument: "after",
    upsert: true,
  });
  revalidatePath("/");
  revalidatePath("/(folio)", "layout");
  return NextResponse.json(profile);
}
