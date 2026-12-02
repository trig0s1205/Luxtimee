import { createHash, randomBytes } from 'crypto';
import { WHOLESALE_TOKEN_MIN_LENGTH } from '@luxtime/shared';

export function hashWholesaleToken(token: string) {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

export function generateWholesaleToken() {
  return randomBytes(24).toString('hex');
}

export function readWholesaleAccessToken(req: {
  headers?: Record<string, unknown> | { [key: string]: unknown };
}): string | undefined {
  const headers = req.headers ?? {};
  const raw =
    headers['x-wholesale-token'] ??
    (headers as { get?(name: string): unknown }).get?.('x-wholesale-token');
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== 'string') return undefined;
  const token = value.trim();
  if (token.length < WHOLESALE_TOKEN_MIN_LENGTH) return undefined;
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return undefined;
  return token;
}
