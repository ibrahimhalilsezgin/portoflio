import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { randomUUID } from "node:crypto";
import dbConnect from "@/lib/db";
import Admin from "@/models/Admin";
const issuer = "portoflio-admin-v2";
function key() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw Error("JWT_SECRET eksik");
  return new TextEncoder().encode(s);
}
export async function startSession(email: string, revision: string) {
  const id = randomUUID();
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("admin")
    .setIssuer(issuer)
    .setJti(id)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(key());
  const saved = await Admin.updateOne(
    { username: "admin", email, revision },
    { $push: { sessions: { $each: [id], $slice: -8 } } },
  );
  if (!saved.matchedCount) throw Error("Hesap değişti");
  (await cookies()).set("auth_token", token, {
    httpOnly: true,
    sameSite: "strict",
    secure:
      process.env.NODE_ENV === "production" && process.env.LOCAL_HTTP !== "1",
    path: "/",
    maxAge: 28800,
  });
}
async function sessionID() {
  const token = (await cookies()).get("auth_token")?.value;
  if (!token) return;
  try {
    return (
      await jwtVerify(token, key(), {
        algorithms: ["HS256"],
        subject: "admin",
        issuer,
      })
    ).payload.jti;
  } catch {
    return;
  }
}
export async function currentAdmin(): Promise<string | null> {
  const id = await sessionID();
  if (!id) return null;
  try {
    await dbConnect();
    const account = await Admin.findOne({
      username: "admin",
      sessions: id,
    }).select("email");
    return account?.email || null;
  } catch {
    return null;
  }
}
export async function isAuthenticated() {
  return Boolean(await currentAdmin());
}
export async function endSession() {
  const id = await sessionID();
  if (id) {
    await dbConnect();
    await Admin.updateOne(
      { username: "admin", sessions: id },
      { $pull: { sessions: id } },
    );
  }
  (await cookies()).delete("auth_token");
}
