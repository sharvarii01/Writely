import mongoose from 'mongoose';
import { env } from './env';

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalForMongoose = globalThis as typeof globalThis & {
  __writelyMongoose?: MongooseCache;
};

const cached: MongooseCache = globalForMongoose.__writelyMongoose || {
  conn: null,
  promise: null,
};
globalForMongoose.__writelyMongoose = cached;

export async function connectDB(uri?: string): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const targetUri = uri || env.MONGODB_URI;
  mongoose.set('strictQuery', true);

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(targetUri, {
        bufferCommands: false,
        maxPoolSize: 10,
      })
      .then((m) => {
        console.log(`MongoDB connected: ${m.connection.host}/${m.connection.name}`);
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
  cached.conn = null;
  cached.promise = null;
}
