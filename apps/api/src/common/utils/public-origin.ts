const DEDICATED_KEYS = ['PUBLIC_WEB_URL', 'PUBLIC_SITE_URL'] as const;

export function firstHttpOrigin(raw: string | null | undefined): string | null {
  if (!raw) return null;
  for (const part of raw.split(',')) {
    const candidate = part.trim();
    if (!candidate) continue;
    let url: URL;
    try {
      url = new URL(candidate);
    } catch {
      continue;
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
    if (!url.hostname) continue;
    return url.origin;
  }
  return null;
}

function read(env: { get: (key: string) => unknown }, key: string): string | undefined {
  const value = env.get(key);
  return typeof value === 'string' ? value : undefined;
}

export function resolvePublicWebOrigin(
  env: { get: (key: string) => unknown },
  fallback = 'http://localhost:3000',
): string {
  for (const key of DEDICATED_KEYS) {
    const dedicated = firstHttpOrigin(read(env, key));
    if (dedicated) return dedicated;
  }
  return firstHttpOrigin(read(env, 'FRONTEND_URL')) ?? firstHttpOrigin(fallback) ?? 'http://localhost:3000';
}
