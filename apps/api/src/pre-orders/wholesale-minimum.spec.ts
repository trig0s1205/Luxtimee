import { BadRequestException } from '@nestjs/common';
import { WHOLESALE_MINIMUM_ORDER_ERROR } from '@luxtime/shared';
import { assertWholesaleMinimumUnits } from './wholesale-minimum';

describe('assertWholesaleMinimumUnits', () => {
  it('rechaza un pedido mayorista con menos de 4 relojes', () => {
    expect(() =>
      assertWholesaleMinimumUnits([{ watchId: 'a', quantity: 1 }]),
    ).toThrow(BadRequestException);
    expect(() =>
      assertWholesaleMinimumUnits([{ watchId: 'a', quantity: 3 }]),
    ).toThrow(WHOLESALE_MINIMUM_ORDER_ERROR);
  });

  it('acepta 4 unidades aunque estén repartidas en varios relojes', () => {
    expect(() =>
      assertWholesaleMinimumUnits([
        { watchId: 'a', quantity: 1 },
        { watchId: 'b', quantity: 3 },
      ]),
    ).not.toThrow();
  });

  it('suma líneas repetidas del mismo reloj antes de validar', () => {
    expect(() =>
      assertWholesaleMinimumUnits([
        { watchId: 'a', quantity: 2 },
        { watchId: 'a', quantity: 2 },
      ]),
    ).not.toThrow();
    expect(() =>
      assertWholesaleMinimumUnits([
        { watchId: 'a', quantity: 1 },
        { watchId: 'a', quantity: 2 },
      ]),
    ).toThrow(WHOLESALE_MINIMUM_ORDER_ERROR);
  });
});
