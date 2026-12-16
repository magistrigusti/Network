import { NextResponse } from 'next/server';
import type { mongo } from 'mongoose';
import { isHubServer } from '@/lib/auth/hub-access';
import { connectToDB } from '@/lib/mongoose';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store' };

type Id = InstanceType<typeof mongo.ObjectId>;
type Post = { _id: Id; text: string; createdAt: Date; author?: Id | null };
type Author = { _id: Id; name?: string; username?: string };

async function readHubFeed() {
  const { connection: { db } } = await connectToDB();
  if (!db) throw new Error('Portal database unavailable');
  const posts = await db.collection<Post>('tweets').find({
    parentId: null, group: null, retweetOf: null,
    text: { $type: 'string' }, createdAt: { $type: 'date' },
  }, { projection: { text: 1, createdAt: 1, author: 1 } })
    .sort({ createdAt: -1, _id: -1 }).limit(20).toArray();

  const ids = posts.flatMap(({ author }) => author ? [author] : []);
  const authors = ids.length ? await db.collection<Author>('users')
    .find({ _id: { $in: ids } }, { projection: { name: 1, username: 1 } })
    .toArray() : [];
  const names = new Map(authors.map(({ _id, name, username }) =>
    [_id.toHexString(), name || username || null] as const));

  return { posts: posts.map(({ _id, author, text, createdAt }) => ({
    id: _id.toHexString(), author: names.get(String(author)) ?? null,
    text, createdAt: createdAt.toISOString(),
  })) };
}

export async function POST(request: Request) {
  if (process.env.PORTAL_STAGING !== '1') {
    return NextResponse.json({ error: 'Not found' }, { status: 404, headers });
  }
  if (!isHubServer(request)) {
    return NextResponse.json({ error: 'Access denied' }, { status: 401, headers });
  }
  try {
    return NextResponse.json(await readHubFeed(), { headers });
  } catch (error) {
    console.error('[GameHub] Feed read failed',
      error instanceof Error ? error.name : 'UnknownError');
    return NextResponse.json({ error: 'Feed unavailable' }, { status: 503, headers });
  }
}
