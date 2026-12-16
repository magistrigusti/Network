import 'server-only';

import User from '@/lib/models/user.model';
import { connectToDB } from '@/lib/mongoose';
import { walletIdentity, type HubTonNetwork } from '@/lib/auth/hub-wallet-identity';

export type WalletSubject = { network: HubTonNetwork; wallet: string };

export async function resolveWalletProfile(subject: WalletSubject, provision = false) {
  const identity = walletIdentity(subject.network, subject.wallet);
  if (!identity) return null;
  await connectToDB();
  // Never claim a legacy email, Clerk or Telegram profile even if a link exists.
  const key = { id: identity.id, accountType: 'human', authProvider: 'ton' };
  const existing = await User.findOne(key).select('_id id name username bio').lean<{
    _id: import('mongoose').Types.ObjectId;
    id: string; name: string; username: string; bio?: string;
  }>();
  if (existing || !provision) return existing;
  // Verify the identity's uniqueness index exists before accepting provisioning.
  await User.createIndexes();
  try {
    await User.updateOne(key, { $setOnInsert: {
      ...key, email: identity.email, username: identity.username,
      name: 'Игрок TON', bio: '', onboarded: true,
      createdAt: new Date(), updatedAt: new Date(),
    } }, { upsert: true, runValidators: true, setDefaultsOnInsert: true,
      timestamps: false });
  } catch (error) {
    if (!(error && typeof error === 'object' && 'code' in error && error.code === 11000)) {
      throw error;
    }
  }
  const created = await User.findOne(key).select('_id id name username bio').lean<typeof existing>();
  if (!created) throw new Error('Wallet profile identity collision');
  return created;
}
