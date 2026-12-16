import mongoose from "mongoose";

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/suvai-menu";

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const g = globalThis as unknown as { _mongoose?: Cache };
const cache: Cache = g._mongoose || (g._mongoose = { conn: null, promise: null });

export async function connectDB() {
  if (cache.conn && mongoose.connection.readyState === 1) return cache.conn;
  if (mongoose.connection.readyState === 0) {
    cache.conn = null;
    if (!cache.promise) {
      cache.promise = mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    }
  } else if (!cache.promise) {
    cache.promise = mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  }
  try {
    cache.conn = await cache.promise;
  } catch (e) {
    cache.promise = null;
    throw e;
  }
  return cache.conn;
}
