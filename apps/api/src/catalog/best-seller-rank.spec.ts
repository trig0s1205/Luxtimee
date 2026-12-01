import {
  aggregateSaleLines,
  isCountableSale,
  orderBestSellerIds,
  pickInStock,
  type SaleLine,
} from './best-seller-rank';

const SINCE = new Date('2026-09-01T00:00:00.000Z');

function line(partial: Partial<SaleLine> & Pick<SaleLine, 'watchId' | 'orderId' | 'quantity' | 'soldAt'>): SaleLine {
  return {
    source: 'WEB',
    status: 'PAGADO',
    stage: 'ORDER',
    canceled: false,
    voided: false,
    ...partial,
  };
}

describe('ranking de más vendidos', () => {
  it('excluye anulados, cancelados, impagos y pre-pedidos', () => {
    expect(isCountableSale(line({ watchId: 'a', orderId: '1', quantity: 1, soldAt: SINCE, voided: true, source: 'LOCAL' }))).toBe(false);
    expect(isCountableSale(line({ watchId: 'a', orderId: '1', quantity: 1, soldAt: SINCE, canceled: true }))).toBe(false);
    expect(isCountableSale(line({ watchId: 'a', orderId: '1', quantity: 1, soldAt: SINCE, status: 'PENDIENTE' }))).toBe(false);
    expect(isCountableSale(line({ watchId: 'a', orderId: '1', quantity: 1, soldAt: SINCE, status: 'CANCELADO' }))).toBe(false);
    expect(isCountableSale(line({ watchId: 'a', orderId: '1', quantity: 1, soldAt: SINCE, stage: 'PRE_ORDER' }))).toBe(false);
    expect(isCountableSale(line({ watchId: 'a', orderId: '1', quantity: 1, soldAt: SINCE, status: 'ENTREGADO' }))).toBe(true);
  });

  it('suma unidades de web y local y descarta ventas fuera de regla', () => {
    const rows = aggregateSaleLines(
      [
        line({ watchId: 'a', orderId: 'w1', quantity: 2, soldAt: new Date('2026-10-01'), source: 'WEB' }),
        line({ watchId: 'a', orderId: 'l1', quantity: 3, soldAt: new Date('2026-10-02'), source: 'LOCAL' }),
        line({ watchId: 'a', orderId: 'x', quantity: 9, soldAt: new Date('2026-10-03'), voided: true, source: 'LOCAL' }),
        line({ watchId: 'a', orderId: 'y', quantity: 8, soldAt: new Date('2026-10-03'), status: 'PENDIENTE' }),
      ],
      SINCE,
    );
    expect(rows).toEqual([
      expect.objectContaining({ watchId: 'a', unitsWindow: 5, ordersWindow: 2, unitsAll: 5 }),
    ]);
  });

  it('desempata por pedidos distintos y luego por la venta más reciente', () => {
    const rows = aggregateSaleLines(
      [
        line({ watchId: 'tie-old', orderId: '1', quantity: 4, soldAt: new Date('2026-10-01') }),
        line({ watchId: 'more-orders', orderId: '2', quantity: 2, soldAt: new Date('2026-09-02') }),
        line({ watchId: 'more-orders', orderId: '3', quantity: 2, soldAt: new Date('2026-09-03') }),
        line({ watchId: 'newer', orderId: '4', quantity: 4, soldAt: new Date('2026-11-01') }),
      ],
      SINCE,
    );
    expect(orderBestSellerIds(rows)).toEqual(['more-orders', 'newer', 'tie-old']);
  });

  it('completa con el histórico si la ventana no llena el límite', () => {
    const rows = aggregateSaleLines(
      [
        line({ watchId: 'recent', orderId: '1', quantity: 2, soldAt: new Date('2026-10-01') }),
        line({ watchId: 'old', orderId: '2', quantity: 9, soldAt: new Date('2026-01-01') }),
        line({ watchId: 'older', orderId: '3', quantity: 1, soldAt: new Date('2025-01-01') }),
      ],
      SINCE,
    );
    const ordered = orderBestSellerIds(rows);
    expect(ordered).toEqual(['recent', 'old', 'older']);
    expect(pickInStock(ordered, new Map([['recent', 1], ['old', 0], ['older', 3]]), 2)).toEqual([
      'recent',
      'older',
    ]);
  });

  it('no rellena con relojes sin ventas cuando se acaba el stock', () => {
    const ordered = orderBestSellerIds(
      aggregateSaleLines(
        [line({ watchId: 'only', orderId: '1', quantity: 1, soldAt: new Date('2026-10-01') })],
        SINCE,
      ),
    );
    expect(pickInStock(ordered, new Map([['only', 0], ['never', 5]]), 24)).toEqual([]);
  });
});
