import { quoteWholesaleCart } from '@luxtime/shared';

describe('quoteWholesaleCart', () => {
  const extras = [
    { id: 'caja', name: 'Caja', price: 5000 },
    { id: 'pila', name: 'Pila', price: 2000 },
  ];
  const packages = [
    {
      id: 'diez',
      name: '10 relojes',
      minQuantity: 10,
      unitPrice: 40000,
      watchIds: [] as string[],
    },
  ];

  it('no baja el piso si no hay extras ni paquete', () => {
    const quote = quoteWholesaleCart(
      [{ watchId: 'w1', quantity: 4, wholesalePrice: 50000, extras: [] }],
      extras,
      packages,
    );
    expect(quote.lines[0].unitPrice).toBe(50000);
    expect(quote.subtotal).toBe(200000);
    expect(quote.offers[0].applied).toBe(false);
  });

  it('ignora el empaque (caja) y no lo suma al total', () => {
    const quote = quoteWholesaleCart(
      [{
        watchId: 'w1',
        quantity: 2,
        wholesalePrice: 50000,
        extras: [{ extraId: 'caja', quantity: 1 }],
      }],
      extras,
      packages,
    );
    expect(quote.lines[0].extras).toEqual([]);
    expect(quote.lines[0].unitPrice).toBe(50000);
    expect(quote.lines[0].lineTotal).toBe(100000);
  });

  it('ignora extras pagados como pila o paño', () => {
    const quote = quoteWholesaleCart(
      [{
        watchId: 'w1',
        quantity: 2,
        wholesalePrice: 50000,
        extras: [{ extraId: 'pila', quantity: 1 }],
      }],
      extras,
      packages,
    );
    expect(quote.lines[0].extras).toEqual([]);
    expect(quote.lines[0].unitPrice).toBe(50000);
    expect(quote.lines[0].lineTotal).toBe(100000);
  });

  it('aplica el paquete más barato al llegar a la cantidad sin sumar extras', () => {
    const quote = quoteWholesaleCart(
      [{
        watchId: 'w1',
        quantity: 10,
        wholesalePrice: 50000,
        extras: [{ extraId: 'pila', quantity: 1 }],
      }],
      extras,
      [
        ...packages,
        {
          id: 'caro',
          name: 'Caro',
          minQuantity: 10,
          unitPrice: 45000,
          watchIds: [],
        },
      ],
    );
    expect(quote.lines[0].packageName).toBe('10 relojes');
    expect(quote.lines[0].unitPrice).toBe(40000);
    expect(quote.subtotal).toBe(400000);
  });

  it('un paquete de modelos no cubre otros relojes', () => {
    const quote = quoteWholesaleCart(
      [
        { watchId: 'a', quantity: 10, wholesalePrice: 50000 },
        { watchId: 'b', quantity: 10, wholesalePrice: 50000 },
      ],
      extras,
      [{ ...packages[0], watchIds: ['a'] }],
    );
    expect(quote.lines[0].packageId).toBe('diez');
    expect(quote.lines[1].packageId).toBeNull();
  });

  it('ignora extras repetidos o desconocidos del carrito viejo', () => {
    const quote = quoteWholesaleCart(
      [
        {
          watchId: 'w1',
          quantity: 1,
          wholesalePrice: 50000,
          extras: [
            { extraId: 'pila', quantity: 1 },
            { extraId: 'pila', quantity: 1 },
            { extraId: 'no', quantity: 1 },
          ],
        },
      ],
      extras,
      packages,
    );
    expect(quote.lines[0].extras).toEqual([]);
    expect(quote.lines[0].unitPrice).toBe(50000);
  });
});
