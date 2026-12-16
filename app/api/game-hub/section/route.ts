import { NextResponse } from 'next/server';
import { isHubServer } from '@/lib/auth/hub-access';
import { sectionInput } from '@/lib/services/hub-input';
import { readLinkedUser } from '@/lib/services/hub-link';
import { walletOnlyStage } from '@/lib/auth/wallet-stage';
import { resolveWalletProfile } from '@/lib/services/hub-wallet-profile';
import { runSection } from '@/lib/services/hub-sections';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store' };

function failure(status: number) {
  return NextResponse.json({ error: 'GameHub section request failed' },
    { status, headers });
}

export async function POST(request: Request) {
  if (!isHubServer(request)) return failure(401);
  const input = sectionInput.safeParse(
    await request.json().catch(() => null),
  );
  if (!input.success) return failure(400);

  try {
    const { wallet, network } = input.data;
    const walletOnly = walletOnlyStage();
    if (walletOnly && (!network || network !== process.env.PORTAL_TON_NETWORK)) {
      return failure(403);
    }
    const user = walletOnly && network
      ? await resolveWalletProfile({ wallet, network })
      : await readLinkedUser(wallet);
    if (!user) return failure(403);
    return NextResponse.json(await runSection(user, input.data.request),
      { headers });
  } catch (error) {
    if (error instanceof Error && error.message === 'Conversation not found') {
      return failure(404);
    }
    console.error('[GameHub] Section request failed',
      error instanceof Error ? error.name : 'UnknownError');
    return failure(503);
  }
}
