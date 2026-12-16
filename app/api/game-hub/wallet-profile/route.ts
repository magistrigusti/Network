import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isHubServer } from '@/lib/auth/hub-access';
import { hubTonNetworks, walletIdentity } from '@/lib/auth/hub-wallet-identity';
import { walletOnlyStage } from '@/lib/auth/wallet-stage';
import { resolveWalletProfile } from '@/lib/services/hub-wallet-profile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store' };
const input = z.object({
  network: z.enum(hubTonNetworks), wallet: z.string().max(67),
}).strict();

export async function POST(request: Request) {
  if (!walletOnlyStage()) return new NextResponse(null, { status: 404, headers });
  if (!isHubServer(request)) return new NextResponse(null, { status: 401, headers });

  const result = input.safeParse(await request.json().catch(() => null));
  if (!result.success || !walletIdentity(result.data.network, result.data.wallet)) {
    return new NextResponse(null, { status: 400, headers });
  }
  if (result.data.network !== process.env.PORTAL_TON_NETWORK) {
    return new NextResponse(null, { status: 403, headers });
  }

  try {
    const profile = await resolveWalletProfile(result.data, true);
    if (!profile) return new NextResponse(null, { status: 503, headers });
    return NextResponse.json({ status: 'linked', profile: {
      name: profile.name, username: profile.username, bio: profile.bio ?? '',
    } }, { headers });
  } catch {
    return new NextResponse(null, { status: 503, headers });
  }
}
