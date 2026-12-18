import { OrderSource } from '@prisma/client';
import { channelForSource } from './profit-channel.util';

export type PackagingTypeInput = {
  packagingCostCop: number;
  applyPackagingLocal: boolean;
  applyPackagingWeb: boolean;
} | null | undefined;

export function resolvePackagingCostCop(
  productType: PackagingTypeInput,
  orderSource: OrderSource | string | null | undefined,
): number {
  const amount = productType?.packagingCostCop ?? 0;
  if (amount <= 0) return 0;
  const channel = channelForSource(orderSource);
  if (channel === 'LOCAL') return productType?.applyPackagingLocal ? amount : 0;
  return productType?.applyPackagingWeb ? amount : 0;
}

export function packagingCostForQuantity(
  unitSnapshot: number,
  quantity: number,
  ratio = 1,
): number {
  const full = Math.max(0, unitSnapshot) * Math.max(0, quantity);
  if (ratio >= 1) return full;
  return Math.round(full * Math.max(0, ratio));
}
