import mongoose from "mongoose";
const AdminSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    email: { type: String, lowercase: true, trim: true, required: true },
    password: { type: String, required: true, select: false },
    sessions: { type: [String], default: [] },
    revision: String,
  },
  { timestamps: true },
);
export default mongoose.models.Admin ||
  mongoose.model(
    "Admin",
    AdminSchema,
    process.env.VERCEL_ENV === "production" ? "portfolio_admins" : "admins",
  );
