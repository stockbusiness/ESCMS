import { storage } from "../storage";
import type { PriceRule, InsertPriceRule, PriceRuleLog, InsertPriceRuleLog, Product } from "@shared/schema";

export interface PriceCalculationResult {
  productId: string;
  productName: string;
  oldPrice: number;
  newPrice: number;
  platform: string;
}

function calculateNewPrice(
  currentPrice: number,
  ruleType: string,
  ruleValue: number,
  minPrice: number | null,
  maxPrice: number | null,
): number {
  let newPrice: number;

  switch (ruleType) {
    case "fixed_add":
      newPrice = currentPrice + ruleValue;
      break;
    case "percentage":
      newPrice = currentPrice * (1 + ruleValue / 100);
      break;
    case "match_lowest":
      newPrice = ruleValue;
      break;
    case "profit_margin":
      newPrice = currentPrice / (1 - ruleValue / 100);
      break;
    default:
      newPrice = currentPrice;
  }

  newPrice = Math.round(newPrice * 100) / 100;

  if (minPrice !== null && newPrice < minPrice) {
    newPrice = minPrice;
  }
  if (maxPrice !== null && newPrice > maxPrice) {
    newPrice = maxPrice;
  }

  return newPrice;
}

export async function executePriceRule(ruleId: string): Promise<PriceCalculationResult[]> {
  const rule = await storage.getPriceRule(ruleId);
  if (!rule) {
    throw new Error("Price rule not found");
  }

  const products = await storage.getProducts({ organizationId: rule.organizationId });
  const results: PriceCalculationResult[] = [];

  for (const product of products) {
    if (!product.unitPrice) continue;

    const currentPrice = Number(product.unitPrice);
    const ruleValue = Number(rule.ruleValue);
    const minPrice = rule.minPrice ? Number(rule.minPrice) : null;
    const maxPrice = rule.maxPrice ? Number(rule.maxPrice) : null;

    const newPrice = calculateNewPrice(currentPrice, rule.ruleType, ruleValue, minPrice, maxPrice);

    if (newPrice !== currentPrice) {
      const logData: InsertPriceRuleLog = {
        priceRuleId: rule.id,
        productId: product.id,
        productName: product.name,
        oldPrice: String(currentPrice),
        newPrice: String(newPrice),
        platform: rule.targetPlatform,
      };
      await storage.createPriceRuleLog(logData);

      results.push({
        productId: product.id,
        productName: product.name,
        oldPrice: currentPrice,
        newPrice,
        platform: rule.targetPlatform,
      });
    }
  }

  await storage.updatePriceRule(ruleId, {
    lastExecutedAt: new Date(),
    executionCount: (rule.executionCount || 0) + 1,
  } as any);

  return results;
}

export async function simulatePriceRule(rule: {
  ruleType: string;
  ruleValue: number;
  minPrice?: number | null;
  maxPrice?: number | null;
  organizationId: string;
}): Promise<PriceCalculationResult[]> {
  const products = await storage.getProducts({ organizationId: rule.organizationId });
  const results: PriceCalculationResult[] = [];

  for (const product of products) {
    if (!product.unitPrice) continue;

    const currentPrice = Number(product.unitPrice);
    const minPrice = rule.minPrice ?? null;
    const maxPrice = rule.maxPrice ?? null;

    const newPrice = calculateNewPrice(currentPrice, rule.ruleType, rule.ruleValue, minPrice, maxPrice);

    if (newPrice !== currentPrice) {
      results.push({
        productId: product.id,
        productName: product.name,
        oldPrice: currentPrice,
        newPrice,
        platform: "",
      });
    }
  }

  return results;
}
