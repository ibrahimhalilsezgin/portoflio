import mongoose from "mongoose";
const schema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    content: { type: String, required: true },
    excerpt: { type: String, required: true },
    coverImage: { type: String, default: "" },
    published: { type: Boolean, default: false },
    tags: [String],
    publishedAt: Date,
    category: String,
    autoSlot: { type: String, unique: true, sparse: true },
    topic: { type: String, unique: true, sparse: true },
    sources: [{ title: String, url: String, source: String, date: Number }],
    review: String,
  },
  { timestamps: true },
);
export default mongoose.models.BlogPost || mongoose.model("BlogPost", schema);
