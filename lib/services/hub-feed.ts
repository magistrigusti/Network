import 'server-only';

import type { Types } from 'mongoose';
import { connectToDB } from '@/lib/mongoose';

type Post = {
  _id: Types.ObjectId; text: string; createdAt: Date;
  author?: Types.ObjectId | null;
};
type Author = { _id: Types.ObjectId; name?: string; username?: string };

export async function readHubFeed() {
  const { connection } = await connectToDB();
  const db = connection.getClient().db(connection.name);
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
