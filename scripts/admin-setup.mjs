import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { z } from "zod";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
let muted = false;
const out = new Writable({
  write(data, _, done) {
    if (!muted) process.stdout.write(data);
    done();
  },
});
const rl = createInterface({
  input: process.stdin,
  output: out,
  terminal: true,
});
async function password(label) {
  process.stdout.write(label);
  muted = true;
  try {
    return await rl.question("");
  } finally {
    muted = false;
    console.log();
  }
}
async function main() {
  if (!process.stdin.isTTY)
    throw new Error("Etkileşimli bir terminal kullanın.");
  if (!z.email().safeParse(email).success || !process.env.MONGODB_URI)
    throw new Error(
      "Önce .env.local içindeki ADMIN_EMAIL ve MONGODB_URI alanlarını doldurun.",
    );
  if ((process.env.JWT_SECRET || "").length < 32)
    throw new Error("JWT_SECRET yapılandırılmalı.");
  await mongoose
    .connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 })
    .catch(() => {
      throw new Error(
        "MongoDB bağlantısı kurulamadı. Adresi ve ağ iznini kontrol edin.",
      );
    });
  const admins = mongoose.connection.db.collection("admins");
  const existing = await admins.findOne(
    { username: "admin" },
    { projection: { _id: 1 } },
  );
  console.log("Veritabanı:", mongoose.connection.name, " · Yönetici:", email);
  if (
    existing &&
    (
      await rl.question(
        "Mevcut yönetici hesabının giriş bilgileri değişecek ve oturumları kapanacak. Devam için EVET yazın: ",
      )
    ).trim() !== "EVET"
  )
    return console.log("Değişiklik yapılmadı.");
  const first = await password("Yeni parola (yazarken görünmez): ");
  if ([...first].length < 15 || Buffer.byteLength(first) > 72 || !first.trim())
    throw new Error("En az 15 karakter, en fazla 72 UTF-8 bayt kullanın.");
  if (first !== (await password("Parolayı tekrarlayın: ")))
    throw new Error("Parolalar eşleşmedi.");
  const hash = await bcrypt.hash(first, 12);
  const values = {
    email,
    password: hash,
    sessions: [],
    revision: randomUUID(),
    updatedAt: new Date(),
  };
  if (existing) await admins.updateOne({ _id: existing._id }, { $set: values });
  else
    await admins.insertOne({
      username: "admin",
      ...values,
      createdAt: new Date(),
    });
  console.log(
    "Yönetici hesabı hazır. /admin sayfasından giriş yapabilirsiniz.",
  );
}
try {
  await main();
} catch (error) {
  console.error(
    error.name === "Error"
      ? error.message
      : "Kurulum tamamlanamadı. Veritabanı izinlerini kontrol edin.",
  );
  process.exitCode = 1;
} finally {
  rl.close();
  await mongoose.disconnect();
}
