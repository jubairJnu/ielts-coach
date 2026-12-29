import "server-only";
import mongoose from "mongoose";

// Kept on globalThis so dev reloads and warm serverless calls reuse one connection.
const cache = globalThis as typeof globalThis & {
  mongooseConnection?: Promise<typeof mongoose>;
};

export function connectDb(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    return Promise.reject(new Error("MONGODB_URI is not set. See .env.example."));
  }

  cache.mongooseConnection ??= mongoose
    .connect(uri, { bufferCommands: false, serverSelectionTimeoutMS: 10_000 })
    .catch((error: unknown) => {
      cache.mongooseConnection = undefined; // let the next call retry
      throw error;
    });

  return cache.mongooseConnection;
}
