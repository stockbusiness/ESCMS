import OpenAI from "openai";
import { decryptToken } from "../../encryption";
import type { IOsAnalyticsQueryRepository, IOsSystemSettingRepository } from "../repositories/types";

export interface AiAnalysisRequest {
  organizationId: string;
  analysisType: "sales_trend" | "profit_optimization" | "platform_strategy" | "product_recommendation" | "general";
  dateFrom?: string;
  dateTo?: string;
  customPrompt?: string;
}

export interface AiAnalysisResult {
  analysis: string;
  analysisType: string;
  generatedAt: string;
  dataSnapshot: Record<string, any>;
}

async function getOpenAIClient(systemSetting: IOsSystemSettingRepository): Promise<OpenAI | null> {
  const setting = await systemSetting.getSystemSetting("openai_api_key");
  if (!setting?.value) return null;

  try {
    const apiKey = decryptToken(setting.value);
    if (!apiKey) return null;
    return new OpenAI({ apiKey });
  } catch {
    return null;
  }
}

function buildSystemPrompt(): string {
  return `あなたはECビジネスの専門アナリストです。複数のECプラットフォーム（Amazon JP/US、Shopify、楽天市場、Yahoo!ショッピングなど）を横断する受注・売上データを分析し、経営判断に役立つ洞察を日本語で提供してください。

分析ルール:
- 数値は具体的に、比較や変化率を含めて報告
- 改善アクションは実行可能で具体的なものにする
- リスクと機会を明確に区別する
- プラットフォーム間の相関関係に注目する
- 要約→詳細→推奨アクションの順に構成する`;
}

function buildAnalysisPrompt(
  analysisType: string,
  data: Record<string, any>,
  customPrompt?: string,
): string {
  const dataSection = `\n\n## 分析対象データ\n\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\``;

  if (customPrompt) {
    return `以下のEC受注データについて分析してください:\n\n${customPrompt}${dataSection}`;
  }

  const prompts: Record<string, string> = {
    sales_trend: `以下のEC受注データから売上トレンドを分析してください。
- 売上の推移と成長率
- プラットフォーム別の傾向
- 季節性やパターンの検出
- 今後の予測と推奨アクション${dataSection}`,

    profit_optimization: `以下のEC受注データから利益最適化の分析を行ってください。
- 粗利率の分析とプラットフォーム比較
- コスト構造（手数料、送料、原価）の分析
- 利益改善の具体的な提案
- 注意すべきリスク要因${dataSection}`,

    platform_strategy: `以下のEC受注データからプラットフォーム戦略を分析してください。
- 各プラットフォームの売上・利益貢献度
- プラットフォーム依存度のリスク評価
- リソース配分の最適化提案
- 新規チャネル展開の推奨${dataSection}`,

    product_recommendation: `以下のEC受注データから商品戦略を分析してください。
- 売れ筋商品と低パフォーマンス商品の特定
- 商品カテゴリ別の分析
- 在庫最適化の提案
- 新商品・廃番の推奨${dataSection}`,

    general: `以下のEC受注データを総合的に分析してください。
- 売上・利益の概要
- 主要な発見事項
- リスクと機会
- 優先度の高い改善アクション${dataSection}`,
  };

  return prompts[analysisType] || prompts.general;
}

export async function runAiAnalysis(
  request: AiAnalysisRequest,
  analyticsQuery: IOsAnalyticsQueryRepository,
  systemSetting: IOsSystemSettingRepository,
): Promise<AiAnalysisResult> {
  const client = await getOpenAIClient(systemSetting);
  if (!client) {
    throw new Error("OpenAI APIキーが設定されていません。システム管理者に連絡してください。");
  }

  const storePlatforms = await analyticsQuery.getStorePlatforms(request.organizationId);
  if (storePlatforms.length === 0) {
    throw new Error("分析対象のストアが登録されていません。");
  }

  const storeIds = storePlatforms.map(s => s.id);
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const periodStart = request.dateFrom ? new Date(request.dateFrom) : thirtyDaysAgo;
  const periodEnd = request.dateTo ? new Date(request.dateTo) : now;

  const [platformRevenue, topProducts, orderSummary, platformBreakdown] = await Promise.all([
    analyticsQuery.getPlatformRevenue(storeIds, periodStart, periodEnd),
    analyticsQuery.getTopSkuRevenue(storeIds, periodStart, periodEnd, 20),
    analyticsQuery.getOrderSummary(storeIds, request.dateFrom, request.dateTo),
    analyticsQuery.getOrderPlatformBreakdown(storeIds, request.dateFrom, request.dateTo),
  ]);

  const dataSnapshot = {
    period: {
      from: periodStart.toISOString().split("T")[0],
      to: periodEnd.toISOString().split("T")[0],
    },
    storeCount: storePlatforms.length,
    platforms: storePlatforms.map(s => s.platform),
    orderSummary,
    platformRevenue,
    platformBreakdown,
    topProducts,
  };

  const userPrompt = buildAnalysisPrompt(request.analysisType, dataSnapshot, request.customPrompt);

  const response = await client.chat.completions.create({
    model: "gpt-4o",
    messages: [
      { role: "system", content: buildSystemPrompt() },
      { role: "user", content: userPrompt },
    ],
    temperature: 0.3,
    max_tokens: 2000,
  });

  const analysis = response.choices[0]?.message?.content || "分析結果を取得できませんでした。";

  return {
    analysis,
    analysisType: request.analysisType,
    generatedAt: new Date().toISOString(),
    dataSnapshot,
  };
}
