import { NextResponse } from 'next/server';
import { z } from 'zod';
import { hubToken, hubWallet, isHubServer } from '@/lib/auth/hub-access';
import { exchangeHubCode } from '@/lib/services/hub-link';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const headers = { 'Cache-Control': 'private, no-store' };
const exchangeSchema = z.object({
  wallet: hubWallet, code: hubToken, verifier: hubToken,
});

export async function POST(request: Request) {
  if (!isHubServer(request)) {
    return NextResponse.json({ error: 'Access denied' }, { status: 401, headers });
  }

  const input = exchangeSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400, headers });
  }

  const { wallet, code, verifier } = input.data;
  try {
    const result = await exchangeHubCode(wallet, code, verifier);
    if (result === 'linked') return new NextResponse(null, { status: 204, headers });
    return NextResponse.json({ error: result },
      { status: result === 'conflict' ? 409 : 410, headers });
  } catch (error) {
    console.error('[GameHub] Account exchange failed',
      error instanceof Error ? error.name : 'UnknownError');
    return NextResponse.json({ error: 'Link unavailable' }, { status: 503, headers });
  }
}
