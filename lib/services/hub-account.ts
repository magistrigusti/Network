import 'server-only';

import { createHash } from 'node:crypto';
import HubLink from '@/lib/models/hub-link.model';
import User from '@/lib/models/user.model';
import { readLinkedProfile, readWalletLink } from './hub-link';

function walletIdentity(wallet: string) {
  const hash = createHash('sha256').update(wallet).digest('hex');
  const id = 'ton:' + hash;
  const username = 'ton_' + hash.slice(0, 24);
  return { id, username, email: username + '@wallet.invalid',
    name: 'TON ' + hash.slice(0, 8), authProvider: 'ton',
    tonWallets: [wallet], onboarded: true, accountType: 'human' };
}

async function createWalletProfile(wallet: string): Promise<void> {
  await Promise.all([HubLink.init(), User.init()]);
  const session = await HubLink.db.startSession();
  try {
    await session.withTransaction(async () => {
      if (await readWalletLink(wallet, session)) return;
      const identity = walletIdentity(wallet);
      const pair = { _id: wallet, userId: identity.id };
      await HubLink.create([pair], { session });
      await User.updateOne({ id: identity.id, authProvider: 'ton' },
        { $setOnInsert: identity }, { upsert: true, session });
    });
  } finally {
    await session.endSession();
  }
}

export async function ensureWalletProfile(wallet: string) {
  const current = await readLinkedProfile(wallet);
  if (current.status !== 'unlinked') return current;
  try {
    await createWalletProfile(wallet);
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 11000)) {
      throw error;
    }
    const concurrent = await readLinkedProfile(wallet);
    if (concurrent.status === 'unlinked') throw error;
    return concurrent;
  }
  return readLinkedProfile(wallet);
}
