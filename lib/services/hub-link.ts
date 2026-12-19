import 'server-only';

import { createHash, randomBytes } from 'node:crypto';
import type { ClientSession, Types } from 'mongoose';
import { connectToDB } from '@/lib/mongoose';
import HubCode from '@/lib/models/hub-code.model';
import HubLink from '@/lib/models/hub-link.model';
import User from '@/lib/models/user.model';

type HubUser = { _id: Types.ObjectId; id: string; name: string;
  username: string; bio?: string };

let indexes: Promise<unknown> | undefined;

function ensureHubIndexes() {
  indexes ??= Promise.all([HubLink.createIndexes(), HubCode.createIndexes()])
    .catch((error: unknown) => {
      indexes = undefined;
      throw error;
    });
  return indexes;
}

function digest(value: string) {
  return createHash('sha256').update(value).digest('base64url');
}

export async function findHubUser(userId: string) {
  await connectToDB();
  return User.findOne({
    id: userId, onboarded: true, accountType: { $ne: 'system-agent' },
  }).select('id name username bio').lean<HubUser>();
}

export async function readHubProfile(userId: string) {
  const user = await findHubUser(userId);
  if (!user) return null;
  return { name: user.name, username: user.username, bio: user.bio ?? '' };
}

export async function readWalletLink(wallet: string, session?: ClientSession) {
  await connectToDB();
  const query = HubLink.findById(wallet).select('userId');
  return query.session(session ?? null).lean();
}

export async function readLinkedUser(wallet: string) {
  const link = await readWalletLink(wallet);
  return link ? findHubUser(link.userId) : null;
}

export async function issueHubCode(
  userId: string, challenge: string, expiresAt: number,
) {
  const limit = Math.min(expiresAt * 1000, Date.now() + 60_000);
  if (limit <= Date.now() || !await readHubProfile(userId)) return null;

  await ensureHubIndexes();
  const code = randomBytes(32).toString('base64url');
  await HubCode.create({ _id: digest(code), challenge, userId,
    expiresAt: new Date(limit) });
  return code;
}

export async function exchangeHubCode(
  wallet: string, code: string, verifier: string,
) {
  await connectToDB();
  await ensureHubIndexes();
  const grant = await HubCode.findOneAndDelete({
    _id: digest(code), challenge: digest(verifier),
    expiresAt: { $gt: new Date() },
  }).lean();
  if (!grant || !await readHubProfile(grant.userId)) return 'expired';

  const pair = { _id: wallet, userId: grant.userId };
  try {
    await HubLink.updateOne(pair, { $setOnInsert: pair }, { upsert: true });
    return 'linked';
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 11000)) {
      throw error;
    }
    return await HubLink.exists(pair) ? 'linked' : 'conflict';
  }
}

export async function readLinkedProfile(wallet: string) {
  const link = await readWalletLink(wallet);
  if (!link) return { status: 'unlinked' } as const;

  const profile = await readHubProfile(link.userId);
  if (!profile) return { status: 'unavailable' } as const;
  return { status: 'linked', profile } as const;
}
