import type { IOsEngineConfigRepository } from "../repositories/types";

export interface EngineParams {
  baselineWindow: number;
  baselineWindowMax: number;
  baselineInStockThreshold: number;
  madPopulationWindow: number;
  madEps: number;
  robustZThresholdWarning: number;
  robustZThresholdCritical: number;
  dowSampleMinShort: number;
  dowSampleMinLong: number;
  dowSampleMinDataDaysThreshold: number;
  dowSampleMax: number;
  confidenceBase: number;
  confidencePenaltyLowQuality: number;
  confidencePenaltyShortData: number;
  confidenceMinDataDays: number;
  suppressionCooldownHours: number;
  categoryFallbackMinSkus: number;
}

const DEFAULTS: EngineParams = {
  baselineWindow: 7,
  baselineWindowMax: 90,
  baselineInStockThreshold: 0.5,
  madPopulationWindow: 90,
  madEps: 1.0,
  robustZThresholdWarning: 2.5,
  robustZThresholdCritical: 3.5,
  dowSampleMinShort: 4,
  dowSampleMinLong: 8,
  dowSampleMinDataDaysThreshold: 56,
  dowSampleMax: 12,
  confidenceBase: 100,
  confidencePenaltyLowQuality: 30,
  confidencePenaltyShortData: 20,
  confidenceMinDataDays: 14,
  suppressionCooldownHours: 24,
  categoryFallbackMinSkus: 10,
};

const PARAM_META: Record<keyof EngineParams, { description: string; configurable: boolean; min?: number; max?: number }> = {
  baselineWindow: { description: "Baseline計算のデフォルト窓長（日）", configurable: true, min: 3, max: 30 },
  baselineWindowMax: { description: "Baseline窓長拡張の上限（日）", configurable: true, min: 30, max: 180 },
  baselineInStockThreshold: { description: "Baseline品質判定の閾値（在庫日率）", configurable: true, min: 0.1, max: 0.9 },
  madPopulationWindow: { description: "MAD計算の母集団期間（日）", configurable: true, min: 30, max: 180 },
  madEps: { description: "MAD=0時のeps値", configurable: false },
  robustZThresholdWarning: { description: "Warning判定のrobust_z閾値", configurable: true, min: 1.5, max: 4.0 },
  robustZThresholdCritical: { description: "Critical判定のrobust_z閾値", configurable: true, min: 2.5, max: 5.0 },
  dowSampleMinShort: { description: "データ少ない時のDOW最小サンプル数", configurable: false },
  dowSampleMinLong: { description: "データ十分時のDOW最小サンプル数", configurable: false },
  dowSampleMinDataDaysThreshold: { description: "DOWサンプル切替のデータ日数閾値", configurable: false },
  dowSampleMax: { description: "DOW最大サンプル数", configurable: false },
  confidenceBase: { description: "Confidenceの基準値", configurable: false },
  confidencePenaltyLowQuality: { description: "品質低時のConfidence減点", configurable: true, min: 10, max: 50 },
  confidencePenaltyShortData: { description: "データ不足時のConfidence減点", configurable: true, min: 5, max: 40 },
  confidenceMinDataDays: { description: "データ不足判定の日数閾値", configurable: true, min: 7, max: 30 },
  suppressionCooldownHours: { description: "同一INSIGHT再発行までのクールダウン（時間）", configurable: true, min: 1, max: 168 },
  categoryFallbackMinSkus: { description: "カテゴリ平均フォールバックの最低SKU件数", configurable: true, min: 3, max: 50 },
};

export async function getEngineParams(organizationId: string, configRepo: IOsEngineConfigRepository): Promise<EngineParams> {
  const params = { ...DEFAULTS };
  const configs = await configRepo.getEngineConfig(organizationId);

  for (const config of configs) {
    const key = config.paramKey as keyof EngineParams;
    if (key in params) {
      const meta = PARAM_META[key];
      if (meta?.configurable) {
        const val = parseFloat(config.paramValue);
        if (!isNaN(val)) {
          if (meta.min !== undefined && val < meta.min) continue;
          if (meta.max !== undefined && val > meta.max) continue;
          (params as any)[key] = val;
        }
      }
    }
  }

  return params;
}

export function getParamMeta() {
  return Object.entries(PARAM_META).map(([key, meta]) => ({
    key,
    ...meta,
    defaultValue: DEFAULTS[key as keyof EngineParams],
  }));
}

export { DEFAULTS as ENGINE_DEFAULTS };
