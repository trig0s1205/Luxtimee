const STAFF_COOKIES = ['LUXTIMEE_access', 'LUXTIMEE_refresh'] as const;

export function hasStaffSessionCookie(cookieHeader?: string | null): boolean {
  if (!cookieHeader) return false;
  return cookieHeader.split(';').some((part) => {
    const separator = part.indexOf('=');
    if (separator < 0) return false;
    const name = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    return (
      (STAFF_COOKIES as readonly string[]).includes(name) && value.length > 0
    );
  });
}

export function isAdminPagePath(pathname: string): boolean {
  if (pathname !== '/admin' && !pathname.startsWith('/admin/')) return false;
  if (pathname.includes('/_nuxt')) return false;
  const last = pathname.slice(pathname.lastIndexOf('/') + 1);
  if (last.includes('.')) return false;
  return true;
}

export function adminSessionRedirect(
  pathname: string,
  cookieHeader?: string | null,
): string | null {
  if (!isAdminPagePath(pathname)) return null;
  if (hasStaffSessionCookie(cookieHeader)) return null;
  return '/vigilancia';
}
