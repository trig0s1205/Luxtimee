export function applyPackagingToProfit(input: {
  revenue: number;
  productCost: number;
  packagingCost: number;
  commissionPercent: number;
}) {
  const grossProfit = input.revenue - input.productCost - input.packagingCost;
  const commission = Math.round(grossProfit * (input.commissionPercent / 100));
  const profit = grossProfit - commission;
  return {
    cost: input.productCost,
    packagingCost: input.packagingCost,
    grossProfit,
    commission,
    profit,
  };
}
