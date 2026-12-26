import bcrypt from "bcryptjs";
import { z } from "zod";
import dbConnect from "@/lib/db";
import Admin from "@/models/Admin";
import { startSession, endSession } from "@/lib/session";
import { createHash } from "node:crypto";
import mongoose from "mongoose";
const denied = () =>
  Response.json(
    { error: "E-posta adresi veya parola hatalı." },
    { status: 401 },
  );
const schema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z
    .string()
    .min(1)
    .refine((p) => Buffer.byteLength(p) <= 72),
});
export async function POST(req: Request) {
  if (!req.headers.get("content-type")?.includes("application/json"))
    return denied();
  const data = schema.safeParse(await req.json().catch(() => null));
  if (!data.success) return denied();
  const { email, password } = data.data;
  try {
    await dbConnect();
    const buckets = mongoose.connection.db!.collection<{
      _id: string;
      attempts: number;
      expiresAt: Date;
    }>("admin_login_limits");
    await buckets.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    const window = 600000;
    const bucket = Math.floor(Date.now() / window);
    const id = createHash("sha256")
      .update(email + "|" + bucket)
      .digest("hex");
    const attempt = await buckets.findOneAndUpdate(
      { _id: id },
      {
        $inc: { attempts: 1 },
        $setOnInsert: { expiresAt: new Date((bucket + 1) * window) },
      },
      { upsert: true, returnDocument: "after" },
    );
    if (!attempt || attempt.attempts > 8)
      return Response.json(
        { error: "Çok fazla deneme oldu. 10 dakika sonra tekrar deneyin." },
        { status: 429 },
      );
    const user = await Admin.findOne({ username: "admin" }).select("+password");
    if (!user?.email || !user.revision)
      return Response.json(
        { error: "Yönetici hesabının kurulumu tamamlanmadı." },
        { status: 503 },
      );
    const valid = await bcrypt.compare(password, user.password);
    if (!valid || email !== user.email) return denied();
    await startSession(email, user.revision);
    await buckets.deleteOne({ _id: id });
    return Response.json({ success: true });
  } catch {
    return Response.json(
      {
        error:
          "Giriş hizmetine ulaşılamadı. Bağlantı ve kurulum ayarlarını kontrol edin.",
      },
      { status: 503 },
    );
  }
}
export async function DELETE() {
  await endSession();
  return Response.json({ success: true });
}
