import { BadRequestException } from '@nestjs/common';
import {
  WHOLESALE_MINIMUM_ORDER_ERROR,
  meetsWholesaleMinimum,
  wholesaleUnitCount,
} from '@luxtime/shared';
import { mergePreOrderItems, type MergeablePreOrderItem } from './pre-order-lines';

export function assertWholesaleMinimumUnits(
  items: MergeablePreOrderItem[],
) {
  const totalQty = wholesaleUnitCount(mergePreOrderItems(items));
  if (!meetsWholesaleMinimum(totalQty)) {
    throw new BadRequestException(WHOLESALE_MINIMUM_ORDER_ERROR);
  }
}
