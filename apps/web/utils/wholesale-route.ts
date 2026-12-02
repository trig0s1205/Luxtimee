import { WHOLESALE_ACCESS_HEADER, WHOLESALE_TOKEN_MIN_LENGTH } from '@luxtime/shared';

const RESERVED = new Set(['acceso', 'catalogo', 'carrito', 'checkout']);

export function isWholesaleAccessToken(value: unknown): value is string {
  return typeof value === 'string'
    && value.length >= WHOLESALE_TOKEN_MIN_LENGTH
    && /^[A-Za-z0-9_-]+$/.test(value);
}

export function wholesaleTokenFromPath(path: string): string {
  const parts = (path.split('?')[0] ?? '').split('/').filter(Boolean);
  if (parts[0] !== 'mayoristas') return '';
  const raw = parts[1] === 'acceso' ? parts[2] : parts[1];
  if (!raw || RESERVED.has(raw)) return '';
  let token = raw;
  try {
    token = decodeURIComponent(raw);
  } catch {
    return '';
  }
  return isWholesaleAccessToken(token) ? token : '';
}

export function wholesaleAccessHeaders(path: string): Record<string, string> {
  const token = wholesaleTokenFromPath(path);
  if (!token) return {};
  return { [WHOLESALE_ACCESS_HEADER]: token };
}

export function wholesaleAreaPath(token: string, area: 'catalogo' | 'carrito' | 'checkout', slug?: string) {
  const base = `/mayoristas/${token}/${area}`;
  return slug ? `${base}/${slug}` : base;
}
