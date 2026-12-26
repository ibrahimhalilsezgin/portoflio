import mongoose from "mongoose";

type ConnectionCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};
const shared = globalThis as typeof globalThis & {
  portfolioMongo?: ConnectionCache;
};
const cached: ConnectionCache = (shared.portfolioMongo ??= {
  conn: null,
  promise: null,
});
function databaseUri() {
  return process.env.PORTFOLIO_MONGODB_URI || process.env.MONGODB_URI;
}
export function hasDatabase() {
  return Boolean(databaseUri());
}
async function dbConnect() {
  if (cached.conn) {
    return cached.conn;
  }

  const MONGODB_URI = databaseUri();

  if (!MONGODB_URI) {
    throw new Error("Please define the MONGODB_URI environment variable");
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5000,
    };

    cached.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      return mongoose;
    });
  }
  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }
  return cached.conn;
}

export default dbConnect;
