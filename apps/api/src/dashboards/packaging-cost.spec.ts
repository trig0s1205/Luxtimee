import { OrderSource } from '@prisma/client';
import { resolvePackagingCostCop, packagingCostForQuantity } from './packaging-cost';
import { applyPackagingToProfit } from './profit-math';

const reloj = {
  packagingCostCop: 4000,
  applyPackagingLocal: true,
  applyPackagingWeb: true,
};

const gorra = {
  packagingCostCop: 0,
  applyPackagingLocal: false,
  applyPackagingWeb: false,
};

describe('resolvePackagingCostCop', () => {
  it('descuenta 4000 por unidad en POS y en web', () => {
    expect(resolvePackagingCostCop(reloj, OrderSource.LOCAL)).toBe(4000);
    expect(resolvePackagingCostCop(reloj, OrderSource.WEB)).toBe(4000);
    expect(packagingCostForQuantity(4000, 2)).toBe(8000);
  });

  it('una gorra no descuenta empaque', () => {
    expect(resolvePackagingCostCop(gorra, OrderSource.LOCAL)).toBe(0);
    expect(resolvePackagingCostCop(gorra, OrderSource.WEB)).toBe(0);
  });

  it('el snapshot no cambia si luego se edita el tipo', () => {
    const frozen = resolvePackagingCostCop(reloj, OrderSource.LOCAL);
    const later = { ...reloj, packagingCostCop: 9000 };
    const math = applyPackagingToProfit({
      revenue: 200_000,
      productCost: 80_000,
      packagingCost: packagingCostForQuantity(frozen, 2),
      commissionPercent: 0,
    });
    expect(later.packagingCostCop).toBe(9000);
    expect(math.packagingCost).toBe(8000);
    expect(math.grossProfit).toBe(200_000 - 80_000 - 8000);
    expect(math.profit).toBe(math.grossProfit);
  });
});
