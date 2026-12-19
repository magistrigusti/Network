import { NextResponse } from 'next/server';
import { isHubServer } from '@/lib/auth/hub-access';
import { readHubFeed } from '@/lib/services/hub-feed';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store' };

export async function POST(request: Request) {
  if (!isHubServer(request)) {
    return NextResponse.json({ error: 'Access denied' }, { status: 401, headers });
  }
  try {
    return NextResponse.json(await readHubFeed(), { headers });
  } catch (error) {
    console.error('[GameHub] Feed request failed',
      error instanceof Error ? error.name : 'UnknownError');
    return NextResponse.json({ error: 'Feed unavailable' },
      { status: 503, headers });
  }
}
