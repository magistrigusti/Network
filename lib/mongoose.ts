'use server';

import mongoose from 'mongoose';

declare global {
  var mongooseCache:
    | {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
      }
    | undefined;
}

const cache = global.mongooseCache ?? {
  conn: null,
  promise: null,
};

global.mongooseCache = cache;

export const connectToDB = async (): Promise<typeof mongoose> => {
  mongoose.set('strictQuery', true);

  const mongodbUrl = process.env.MONGODB_URL;
  if (!mongodbUrl) {
    throw new Error('Missing MONGODB_URL');
  }

  // The isolated test deployment must fail closed instead of using a live database.
  if (process.env.PORTAL_STAGING === '1') {
    const expectedDb = 'portal_clean';
    let selectedDb: string;
    try {
      selectedDb = decodeURIComponent(new URL(mongodbUrl).pathname.slice(1));
    } catch {
      throw new Error('Invalid staging database configuration');
    }
    if (selectedDb !== expectedDb) {
      throw new Error('Staging requires the portal_clean database');
    }
  }

  if (cache.conn) {
    return cache.conn;
  }

  if (!cache.promise) {
    cache.promise = mongoose.connect(mongodbUrl).then((instance) => {
      console.log('MongoDB connected');
      return instance;
    });
  }

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    cache.promise = null;
    throw error;
  }

  return cache.conn;
};
