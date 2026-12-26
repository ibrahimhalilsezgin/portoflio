import mongoose from "mongoose";
import { gunzipSync } from "node:zlib";
const input = process.env.PORTFOLIO_INITIAL_IMPORT;
if (process.env.VERCEL_ENV === "production" && input && input !== "disabled") {
  try {
    const { admin, config, draft } = JSON.parse(
      gunzipSync(Buffer.from(input, "base64")).toString(),
    );
    if (
      admin.email !== process.env.ADMIN_EMAIL ||
      draft.published !== false ||
      config.enabled ||
      config.automatic
    )
      throw Error();
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    const d = mongoose.connection.db;
    const admins = d.collection("portfolio_admins");
    await admins.createIndex({ username: 1 }, { unique: true });
    await admins.updateOne(
      { username: "admin" },
      {
        $setOnInsert: {
          ...admin,
          sessions: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      },
      { upsert: true },
    );
    await d
      .collection("editor_config")
      .updateOne({ _id: "blog" }, { $setOnInsert: config }, { upsert: true });
    delete draft._id;
    draft.createdAt = new Date(draft.createdAt);
    draft.updatedAt = new Date(draft.updatedAt);
    for (const source of draft.sources) delete source._id;
    await d
      .collection("blogposts")
      .updateOne(
        { slug: draft.slug },
        { $setOnInsert: draft },
        { upsert: true },
      );
    if (
      !(await admins.findOne({
        username: "admin",
        email: admin.email,
        revision: admin.revision,
      })) ||
      !(await d
        .collection("blogposts")
        .findOne({ slug: draft.slug, published: false }))
    )
      throw Error();
    console.log("Production admin and unpublished draft verified");
  } catch (e) {
    console.error("Initial import failed", e.name, e.code);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
