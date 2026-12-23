import { WHOLESALE_MIN_UNITS } from '../constants.js';

export const WHOLESALE_MINIMUM_ORDER_ERROR =
  'El pedido mayorista requiere un mínimo de 4 unidades.';

export function wholesaleUnitCount(
  items: Array<{ quantity: number }>,
): number {
  return items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
}

export function meetsWholesaleMinimum(unitCount: number): boolean {
  return unitCount >= WHOLESALE_MIN_UNITS;
}

export function wholesaleUnitsMissing(unitCount: number): number {
  return Math.max(0, WHOLESALE_MIN_UNITS - unitCount);
}

export function wholesaleMinimumCheckoutMessage(unitCount: number): string {
  const missing = wholesaleUnitsMissing(unitCount);
  const missingLabel = missing === 1 ? 'Te falta 1 unidad' : `Te faltan ${missing} unidades`;
  return `El pedido mayorista requiere mínimo ${WHOLESALE_MIN_UNITS} unidades. ${missingLabel}.`;
}
