export const CATALOG_PAGE_SIZE = 30;

/** Página de catálogo desde `?page=`. 0, negativo o texto → 1. */
export function parseCatalogPage(raw: unknown): number {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== 'string' && typeof value !== 'number') return 1;
  const text = String(value).trim();
  if (!/^\d+$/.test(text)) return 1;
  const page = Number(text);
  if (!Number.isSafeInteger(page) || page < 1) return 1;
  return page;
}

export function catalogTotalPages(total: number, pageSize = CATALOG_PAGE_SIZE) {
  if (!Number.isFinite(total) || total <= 0) return 1;
  return Math.max(1, Math.ceil(total / pageSize));
}

export function catalogRange(page: number, total: number, pageSize = CATALOG_PAGE_SIZE) {
  if (total <= 0) return { start: 0, end: 0, total: 0 };
  const current = Math.min(Math.max(1, page), catalogTotalPages(total, pageSize));
  const start = (current - 1) * pageSize + 1;
  const end = Math.min(total, current * pageSize);
  return { start, end, total };
}
