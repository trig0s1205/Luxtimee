import {
  hasSubmittedPaidExtras,
  mergePreOrderItems,
  repricePreservedWholesaleLine,
} from './pre-order-lines';

describe('mergePreOrderItems', () => {
  it('suma cantidades y extras del mismo reloj', () => {
    expect(
      mergePreOrderItems([
        {
          watchId: 'a',
          quantity: 2,
          extras: [{ extraId: 'caja', quantity: 1 }],
        },
        {
          watchId: 'a',
          quantity: 3,
          deliveryNote: 'urgente',
          extras: [{ extraId: 'caja', quantity: 1 }],
        },
        { watchId: 'b', quantity: 1 },
      ]),
    ).toEqual([
      {
        watchId: 'a',
        quantity: 5,
        deliveryNote: 'urgente',
        extras: [{ extraId: 'caja', quantity: 2 }],
      },
      { watchId: 'b', quantity: 1, deliveryNote: null, extras: [] },
    ]);
  });
});

describe('hasSubmittedPaidExtras', () => {
  it('detecta extras con cantidad mayor a cero', () => {
    expect(
      hasSubmittedPaidExtras([
        { extras: [{ extraId: 'pila', quantity: 1 }] },
      ]),
    ).toBe(true);
    expect(hasSubmittedPaidExtras([{ extras: [] }])).toBe(false);
    expect(
      hasSubmittedPaidExtras([{ extras: [{ extraId: 'pila', quantity: 0 }] }]),
    ).toBe(false);
  });
});

describe('repricePreservedWholesaleLine', () => {
  it('conserva el precio del snapshot aunque el extra ya no exista', () => {
    const priced = repricePreservedWholesaleLine({
      quantity: 2,
      previousUnitPrice: 45000,
      previousExtras: [
        { extraId: 'caja', name: 'Caja', unitPrice: 5000, quantity: 1 },
      ],
      requestedExtras: [{ extraId: 'caja', quantity: 1 }],
      catalogExtras: [],
    });
    expect(priced.unitPrice).toBe(45000);
    expect(priced.lineTotal).toBe(90000);
    expect(priced.extras).toEqual([
      { extraId: 'caja', name: 'Caja', unitPrice: 5000, quantity: 1 },
    ]);
  });

  it('no agrega extras nuevos y conserva solo los del historial', () => {
    const priced = repricePreservedWholesaleLine({
      quantity: 1,
      previousUnitPrice: 40000,
      previousExtras: [],
      requestedExtras: [{ extraId: 'pila', quantity: 2 }],
      catalogExtras: [{ id: 'pila', name: 'Pila', price: 2000 }],
    });
    expect(priced.unitPrice).toBe(40000);
    expect(priced.extras).toEqual([]);

    const ignored = repricePreservedWholesaleLine({
      quantity: 1,
      previousUnitPrice: 40000,
      previousExtras: [],
      requestedExtras: [{ extraId: 'caja', quantity: 1 }],
      catalogExtras: [{ id: 'caja', name: 'Caja', price: 5000 }],
    });
    expect(ignored.unitPrice).toBe(40000);
    expect(ignored.extras).toEqual([]);

    const unknown = repricePreservedWholesaleLine({
      quantity: 1,
      previousUnitPrice: 40000,
      previousExtras: [],
      requestedExtras: [{ extraId: 'no', quantity: 1 }],
      catalogExtras: [],
    });
    expect(unknown.unitPrice).toBe(40000);
    expect(unknown.extras).toEqual([]);
  });
});
