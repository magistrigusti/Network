import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';

export const hubCallback = '/api/game-hub/portal/link';
export const hubRequestKey = 'request';

export const hubToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
export const hubWallet = z.string().regex(/^-?\d{1,10}:[0-9a-f]{64}$/);

const requestSchema = z.object({
  challenge: hubToken, expiresAt: z.number().int(),
  locale: z.enum(['ru', 'en']),
});

function getHubSecret() {
  const secret = process.env.GAME_HUB_PORTAL_SECRET?.trim();
  return secret && secret.length >= 32 ? secret : null;
}

function safeEqual(actual: string, expected: string) {
  const actualBytes = Buffer.from(actual);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length
    && timingSafeEqual(actualBytes, expectedBytes);
}

export function isHubServer(request: Request) {
  const secret = getHubSecret();
  const authorization = request.headers.get('authorization');
  return Boolean(secret && authorization
    && safeEqual(authorization, `Bearer ${secret}`));
}

export function getHubOrigin(): string | null {
  try {
    const url = new URL(process.env.GAME_HUB_ORIGIN?.trim() ?? '');
    if (url.href !== `${url.origin}/`) return null;
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    return url.protocol === 'https:' || (local && url.protocol === 'http:')
      ? url.origin : null;
  } catch {
    return null;
  }
}

export function readHubRequest(value: string) {
  if (value.length > 512) return null;
  const [payload, signature, extra] = value.split('.');
  const secret = getHubSecret();
  if (!secret || !payload || !signature || extra !== undefined) return null;

  const expected = createHmac('sha256', secret)
    .update(`game-hub-link:request:${payload}`).digest('base64url');
  if (!safeEqual(signature, expected)) return null;

  try {
    const decoded = Buffer.from(payload, 'base64url').toString('utf8');
    const result = requestSchema.safeParse(JSON.parse(decoded));
    if (!result.success || result.data.expiresAt <= Date.now() / 1000) {
      return null;
    }
    return result.data;
  } catch {
    return null;
  }
}

export function isHubReturn(url: URL) {
  const keys = [...url.searchParams.keys()];
  const signed = url.searchParams.get(hubRequestKey) ?? '';
  return url.origin === getHubOrigin() && url.pathname === hubCallback
    && !url.username && !url.password && !url.hash && keys.length === 1
    && Boolean(readHubRequest(signed));
}
