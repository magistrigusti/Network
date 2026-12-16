import { NextResponse } from 'next/server';
import { z } from 'zod';
import { hubWallet, isHubServer } from '@/lib/auth/hub-access';
import { walletOnlyStage } from '@/lib/auth/wallet-stage';
import { readLinkedProfile } from '@/lib/services/hub-link';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const headers = { 'Cache-Control': 'private, no-store' };
const profileSchema = z.object({ wallet: hubWallet });

export async function POST(request: Request) {
  if (walletOnlyStage()) return new NextResponse(null, { status: 404, headers });
  if (!isHubServer(request)) {
    return NextResponse.json({ error: 'Access denied' }, { status: 401, headers });
  }

  const input = profileSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400, headers });
  }

  try {
    const account = await readLinkedProfile(input.data.wallet);
    const status = account.status === 'unavailable' ? 503 : 200;
    return NextResponse.json(account, { status, headers });
  } catch (error) {
    console.error('[GameHub] Profile read failed',
      error instanceof Error ? error.name : 'UnknownError');
    return NextResponse.json({ error: 'Profile unavailable' },
      { status: 503, headers });
  }
}
