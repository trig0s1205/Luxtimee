export function readCatalogQ(query: Record<string, unknown>): string {
  const raw = query.q ?? query.search;
  if (Array.isArray(raw)) return typeof raw[0] === 'string' ? raw[0] : '';
  return typeof raw === 'string' ? raw : '';
}

function asQueryRecord(query: Record<string, unknown>): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [key, value] of Object.entries(query)) {
    if (key === 'q' || key === 'search') continue;
    if (typeof value === 'string') next[key] = value;
    else if (Array.isArray(value) && typeof value[0] === 'string') next[key] = value[0];
  }
  return next;
}

/** Mantiene el término en `?q=` y, si ya hay `page`, lo devuelve a 1. */
export function nextCatalogSearchQuery(
  query: Record<string, unknown>,
  term: string,
): Record<string, string> {
  const next = asQueryRecord(query);
  const trimmed = term.trim();
  if (trimmed) next.q = trimmed;
  if ('page' in next) next.page = '1';
  return next;
}
