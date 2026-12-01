export function expandConfiguredOrigins(frontendUrls: string[]): Set<string> {
  const allowedOrigins = new Set(
    frontendUrls.map((url) => url.trim().replace(/\/$/, '')).filter(Boolean),
  );
  for (const origin of [...allowedOrigins]) {
    try {
      const parsed = new URL(origin);
      if (parsed.hostname.startsWith('www.')) {
        allowedOrigins.add(`${parsed.protocol}//${parsed.hostname.slice(4)}`);
      } else {
        allowedOrigins.add(`${parsed.protocol}//www.${parsed.hostname}`);
      }
    } catch {
      /* ignore */
    }
  }
  return allowedOrigins;
}

export function isVercelPreviewOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:') return false;
    return parsed.hostname === 'vercel.app' || parsed.hostname.endsWith('.vercel.app');
  } catch {
    return false;
  }
}

/**
 * `appEnv === 'staging'` es el único caso que acepta hosts *.vercel.app.
 * Sin APP_ENV, o con cualquier otro valor, solo valen los orígenes configurados.
 */
export function isOriginAllowed(
  origin: string | undefined,
  options: { allowedOrigins: Set<string>; appEnv?: string },
): boolean {
  if (!origin) return true;
  if (options.allowedOrigins.has(origin)) return true;
  if (options.appEnv === 'staging' && isVercelPreviewOrigin(origin)) return true;
  return false;
}
