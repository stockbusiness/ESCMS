import { getOsRepositories } from "../repositories";
import { runAbcAnalysis, calculateReorderPoints } from "../engines/inventory-optimization";
import type { InventoryOptimizationSummary } from "../engines/inventory-optimization";

export async function getInventoryOptimizationUseCase(organizationId: string, leadTimeDays?: number) {
  const repos = getOsRepositories();
  const abcResults = await runAbcAnalysis(organizationId, repos);
  const reorderResults = await calculateReorderPoints(organizationId, repos, leadTimeDays);

  const abcDistribution = { A: 0, B: 0, C: 0 };
  for (const r of abcResults) {
    abcDistribution[r.rank]++;
  }

  let totalInventoryValue = 0;
  let totalReorderValue = 0;

  for (const abc of abcResults) {
    const reorder = reorderResults.find((r) => r.productId === abc.productId);
    const unitPrice = abc.totalQuantity > 0 ? abc.totalRevenue / abc.totalQuantity : 0;
    totalInventoryValue += abc.currentStock * unitPrice;
    if (reorder && reorder.needsReorder) {
      totalReorderValue += reorder.recommendedOrderQty * unitPrice;
    }
  }

  const summary: InventoryOptimizationSummary = {
    totalProducts: abcResults.length,
    abcDistribution,
    reorderNeeded: reorderResults.filter((r) => r.needsReorder).length,
    overstocked: reorderResults.filter((r) => r.daysUntilStockout > 90).length,
    understocked: reorderResults.filter((r) => r.currentStock < r.reorderPoint).length,
    totalInventoryValue: parseFloat(totalInventoryValue.toFixed(0)),
    totalReorderValue: parseFloat(totalReorderValue.toFixed(0)),
  };

  return { summary, abcAnalysis: abcResults, reorderPoints: reorderResults };
}
