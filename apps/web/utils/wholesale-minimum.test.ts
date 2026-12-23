import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WHOLESALE_MIN_UNITS,
  meetsWholesaleMinimum,
  wholesaleMinimumCheckoutMessage,
  wholesaleUnitCount,
  wholesaleUnitsMissing,
} from '@luxtime/shared';

test('el mínimo mayorista es 4 unidades en total', () => {
  assert.equal(WHOLESALE_MIN_UNITS, 4);
  assert.equal(meetsWholesaleMinimum(1), false);
  assert.equal(meetsWholesaleMinimum(3), false);
  assert.equal(meetsWholesaleMinimum(4), true);
  assert.equal(wholesaleUnitsMissing(1), 3);
  assert.equal(wholesaleUnitsMissing(4), 0);
});

test('el mensaje indica cuántas unidades faltan', () => {
  assert.equal(
    wholesaleMinimumCheckoutMessage(1),
    'El pedido mayorista requiere mínimo 4 unidades. Te faltan 3 unidades.',
  );
  assert.equal(
    wholesaleMinimumCheckoutMessage(3),
    'El pedido mayorista requiere mínimo 4 unidades. Te faltan 1 unidad.',
  );
});

test('el conteo suma cantidades de todos los relojes', () => {
  assert.equal(
    wholesaleUnitCount([{ quantity: 1 }, { quantity: 2 }]),
    3,
  );
});

test('el detal no usa este mínimo: 1 unidad sigue siendo un conteo válido de carrito', () => {
  assert.equal(wholesaleUnitCount([{ quantity: 1 }]), 1);
});
