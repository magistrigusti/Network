import { createHash } from 'node:crypto';

// TON network ID is part of the identity; identical raw addresses on
// mainnet and testnet cannot open the same profile.
export const hubTonNetworks = ['-239', '-3'] as const;
export type HubTonNetwork = (typeof hubTonNetworks)[number];

export function walletIdentity(network: HubTonNetwork, wallet: string) {
  const match = /^(0|-1):([0-9a-f]{64})$/i.exec(wallet);
  if (!match || match[0] !== wallet || !hubTonNetworks.includes(network)) return null;
  const raw = match[1] + ':' + match[2].toLowerCase();
  const hash = createHash('sha256').update('allodium:portal:ton:v1:' + network + ':' + raw).digest('hex');
  return {
    id: 'ton:' + hash,
    username: 'ton_' + hash.slice(0, 40),
    // Compatibility only: the existing legacy User collection has a unique,
    // required email index. .invalid is not routable; it is never used for login.
    email: hash + '@wallet.portal.invalid',
  };
}
