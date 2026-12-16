import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse, type NextRequest, type NextFetchEvent } from 'next/server';
import { getHubOrigin } from '@/lib/auth/hub-access';
import { isWalletApiPath, isWalletEntryPath, walletOnlyStage } from '@/lib/auth/wallet-stage';

const legacyAuth = clerkMiddleware();

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (process.env.PORTAL_WALLET_ONLY !== '1') return legacyAuth(request, event);
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!walletOnlyStage() || process.env.PORTAL_TON_NETWORK !== '-3') {
    return new NextResponse(null, { status: 404, headers });
  }
  const path = request.nextUrl.pathname;
  if (isWalletApiPath(path) && request.method === 'POST') return NextResponse.next();
  const hub = isWalletEntryPath(path) && getHubOrigin();
  if (hub && request.method === 'GET') {
    return NextResponse.redirect(new URL('/game-hub?panel=portal', hub), { headers });
  }
  return new NextResponse(null, { status: 404, headers });
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
