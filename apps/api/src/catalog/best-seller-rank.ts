export const COUNTABLE_ORDER_STATUSES = ['PAGADO', 'ENVIADO', 'ENTREGADO'] as const;

export type SaleLine = {
  watchId: string;
  quantity: number;
  orderId: string;
  soldAt: Date;
  source: string;
  status: string;
  stage: string;
  canceled: boolean;
  voided: boolean;
};

export type WatchSaleAggregate = {
  watchId: string;
  unitsWindow: number;
  ordersWindow: number;
  lastWindow: Date | null;
  unitsAll: number;
  ordersAll: number;
  lastAll: Date | null;
};

export function isCountableSale(line: SaleLine): boolean {
  if (line.voided || line.canceled) return false;
  if (line.stage !== 'ORDER') return false;
  if (line.quantity <= 0) return false;
  return (COUNTABLE_ORDER_STATUSES as readonly string[]).includes(line.status);
}

function compareSales(
  a: { units: number; orders: number; last: Date | null },
  b: { units: number; orders: number; last: Date | null },
) {
  if (b.units !== a.units) return b.units - a.units;
  if (b.orders !== a.orders) return b.orders - a.orders;
  return (b.last?.getTime() ?? 0) - (a.last?.getTime() ?? 0);
}

export function aggregateSaleLines(lines: SaleLine[], since: Date): WatchSaleAggregate[] {
  const map = new Map<string, WatchSaleAggregate & { windowOrders: Set<string>; allOrders: Set<string> }>();

  for (const line of lines) {
    if (!isCountableSale(line)) continue;
    const row = map.get(line.watchId) ?? {
      watchId: line.watchId,
      unitsWindow: 0,
      ordersWindow: 0,
      lastWindow: null,
      unitsAll: 0,
      ordersAll: 0,
      lastAll: null,
      windowOrders: new Set<string>(),
      allOrders: new Set<string>(),
    };
    row.unitsAll += line.quantity;
    row.allOrders.add(line.orderId);
    if (!row.lastAll || line.soldAt > row.lastAll) row.lastAll = line.soldAt;
    if (line.soldAt >= since) {
      row.unitsWindow += line.quantity;
      row.windowOrders.add(line.orderId);
      if (!row.lastWindow || line.soldAt > row.lastWindow) row.lastWindow = line.soldAt;
    }
    map.set(line.watchId, row);
  }

  return [...map.values()].map((row) => ({
    watchId: row.watchId,
    unitsWindow: row.unitsWindow,
    ordersWindow: row.windowOrders.size,
    lastWindow: row.lastWindow,
    unitsAll: row.unitsAll,
    ordersAll: row.allOrders.size,
    lastAll: row.lastAll,
  }));
}

export function orderBestSellerIds(rows: WatchSaleAggregate[]): string[] {
  const windowRows = rows
    .filter((row) => row.unitsWindow > 0)
    .sort((a, b) =>
      compareSales(
        { units: a.unitsWindow, orders: a.ordersWindow, last: a.lastWindow },
        { units: b.unitsWindow, orders: b.ordersWindow, last: b.lastWindow },
      ),
    );
  const picked = windowRows.map((row) => row.watchId);
  const seen = new Set(picked);
  const allTime = rows
    .filter((row) => row.unitsAll > 0 && !seen.has(row.watchId))
    .sort((a, b) =>
      compareSales(
        { units: a.unitsAll, orders: a.ordersAll, last: a.lastAll },
        { units: b.unitsAll, orders: b.ordersAll, last: b.lastAll },
      ),
    );
  return [...picked, ...allTime.map((row) => row.watchId)];
}

export function pickInStock(orderedIds: string[], stockById: Map<string, number>, limit: number): string[] {
  const selected: string[] = [];
  for (const id of orderedIds) {
    if ((stockById.get(id) ?? 0) <= 0) continue;
    selected.push(id);
    if (selected.length >= limit) break;
  }
  return selected;
}

export function popularityKey(rank: number): 'top1' | 'top10' | 'popular' {
  if (rank <= 1) return 'top1';
  if (rank <= 10) return 'top10';
  return 'popular';
}
