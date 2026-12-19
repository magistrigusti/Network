import { NextResponse } from 'next/server';
import { z } from 'zod';
import { hubWallet, isHubServer } from '@/lib/auth/hub-access';
import { readLinkedProfile } from '@/lib/services/hub-link';
import { ensureWalletProfile } from '@/lib/services/hub-account';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const headers = { 'Cache-Control': 'private, no-store' };
const profileSchema = z.object({
  wallet: hubWallet, provision: z.boolean().optional(),
});

export async function POST(request: Request) {
  if (!isHubServer(request)) {
    return NextResponse.json({ error: 'Access denied' }, { status: 401, headers });
  }

  const input = profileSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400, headers });
  }

  try {
    const { wallet, provision } = input.data;
    const account = provision ? await ensureWalletProfile(wallet)
      : await readLinkedProfile(wallet);
    const status = account.status === 'unavailable' ? 503 : 200;
    return NextResponse.json(account, { status, headers });
  } catch (error) {
    console.error('[GameHub] Profile request failed',
      error instanceof Error ? error.name : 'UnknownError');
    return NextResponse.json({ error: 'Profile unavailable' },
      { status: 503, headers });
  }
}
