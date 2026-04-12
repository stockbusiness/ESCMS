import { Router } from "express";
import { db } from "../db";
import { eq, and, desc, asc, inArray, sql } from "drizzle-orm";
import {
  aioProductAudits,
  aioProductAuditItems,
  aioHealthScores,
  aioFaqCandidates,
  aioDescriptionRewrites,
  aioImprovementSuggestions,
  aioAiReferrerRules,
  aioAiTrafficDaily,
  aioCompetitorProducts,
  aioCompetitorComparisons,
  aioMonthlyReports,
  aioActionLogs,
  products,
} from "@shared/schema";
import { getUserOrgId, getUserOrgPlan, requireAuth } from "../middleware";

const router = Router();
router.use(requireAuth);

// ------------------------------------------------
// ヘルパー: planガード
// ------------------------------------------------
async function requirePlan(req: any, res: any, minPlan: "standard" | "pro"): Promise<string | null> {
  const orgId = await getUserOrgId(req);
  if (!orgId) { res.status(401).json({ error: "認証が必要です" }); return null; }
  const planInfo = await getUserOrgPlan(req);
  const plan = planInfo?.planType ?? "free";
  const isSystemAdmin = (req.session as any)?.user?.role === "system_admin";
  if (!isSystemAdmin) {
    if (minPlan === "pro" && plan !== "pro") { res.status(403).json({ error: "Proプランが必要です" }); return null; }
    if (minPlan === "standard" && plan === "free") { res.status(403).json({ error: "Standardプラン以上が必要です" }); return null; }
  }
  return orgId;
}

async function logAction(orgId: string, operatorId: string, eventType: string, entityId?: string, entityType?: string, metadata?: any) {
  try {
    await db.insert(aioActionLogs).values({ organizationId: orgId, eventType, entityId, entityType, operatorId, metadata: metadata ?? {} });
  } catch { /* ログ失敗は無視 */ }
}

// ------------------------------------------------
// AIOヘルススコア計算エンジン
// ------------------------------------------------
export function calculateHealthScore(product: any, faqCount: number, hasRewrite: boolean): {
  totalScore: number;
  attributeScore: number;
  faqScore: number;
  descriptionScore: number;
  brandScore: number;
  comparisonScore: number;
  priceStockScore: number;
  shippingScore: number;
  reviewScore: number;
  hasCriticalDefect: boolean;
  criticalDefectNote: string | null;
} {
  // 属性充実度 25%
  let attrFilled = 0;
  const attrTotal = 5;
  if (product.name) attrFilled++;
  if (product.sku || product.janCode) attrFilled++;
  if (product.category) attrFilled++;
  if (product.description && product.description.length > 20) attrFilled++;
  if (product.unitPrice) attrFilled++;
  const attributeScore = (attrFilled / attrTotal) * 100;

  // FAQ充実度 20%
  const faqScore = Math.min(faqCount * 20, 100);

  // 説明文網羅性 20%
  let descScore = 0;
  if (product.description) {
    const len = product.description.length;
    if (len >= 500) descScore = 100;
    else if (len >= 200) descScore = 70;
    else if (len >= 50) descScore = 40;
    else descScore = 20;
  }
  const descriptionScore = descScore;

  // ブランド情報明瞭性 10%
  let brandScore = 0;
  if (product.name) brandScore += 50;
  if (product.sku || product.janCode) brandScore += 50;
  brandScore = Math.min(brandScore, 100);

  // 比較情報 10%
  const comparisonScore = hasRewrite ? 80 : 0;

  // 価格・在庫 7%
  const priceStockScore = product.unitPrice ? 100 : 0;

  // 配送・返品 5%
  const shippingScore = (product.description && (product.description.includes("送料") || product.description.includes("返品"))) ? 100 : 0;

  // レビュー 3%
  const reviewScore = 0;

  // 加重合計
  const weighted =
    attributeScore * 0.25 +
    faqScore * 0.20 +
    descriptionScore * 0.20 +
    brandScore * 0.10 +
    comparisonScore * 0.10 +
    priceStockScore * 0.07 +
    shippingScore * 0.05 +
    reviewScore * 0.03;

  // 致命欠損ルール
  let maxScore = 100;
  let criticalDefectNote: string | null = null;

  if (!product.name) { maxScore = Math.min(maxScore, 20); criticalDefectNote = "商品名が未設定です"; }
  else if (!product.category) { maxScore = Math.min(maxScore, 30); criticalDefectNote = "カテゴリが未設定です"; }
  else if (!product.unitPrice) { maxScore = Math.min(maxScore, 40); criticalDefectNote = "価格が未設定です"; }
  else if (!product.description) { maxScore = Math.min(maxScore, 40); criticalDefectNote = "商品説明が未設定です"; }

  const missingBrandModel = [
    !product.name,
    !product.sku && !product.janCode,
    !product.description,
  ].filter(Boolean).length;
  if (missingBrandModel >= 2 && maxScore > 60) { maxScore = 60; criticalDefectNote = "ブランド名・型番・用途のうち2項目以上が欠損しています"; }

  const totalScore = Math.min(weighted, maxScore);
  const hasCriticalDefect = maxScore < 100;

  return {
    totalScore: Math.round(totalScore * 10) / 10,
    attributeScore: Math.round(attributeScore * 10) / 10,
    faqScore: Math.round(faqScore * 10) / 10,
    descriptionScore: Math.round(descriptionScore * 10) / 10,
    brandScore: Math.round(brandScore * 10) / 10,
    comparisonScore: Math.round(comparisonScore * 10) / 10,
    priceStockScore: Math.round(priceStockScore * 10) / 10,
    shippingScore: Math.round(shippingScore * 10) / 10,
    reviewScore: Math.round(reviewScore * 10) / 10,
    hasCriticalDefect,
    criticalDefectNote,
  };
}

// ------------------------------------------------
// 商品診断実行ロジック
// ------------------------------------------------
async function runProductAudit(orgId: string, productId: string, operatorId: string): Promise<string> {
  const product = await db.query.products.findFirst({ where: eq(products.id, productId) });
  if (!product || product.organizationId !== orgId) throw new Error("商品が見つかりません");

  // 診断ヘッダ作成
  const [audit] = await db.insert(aioProductAudits).values({
    organizationId: orgId,
    productId,
    status: "running",
  }).returning();

  const items: any[] = [];

  const checkFields = [
    { key: "name", label: "商品名", value: product.name, weight: 25 },
    { key: "sku", label: "SKU・型番", value: product.sku || product.janCode, weight: 10 },
    { key: "category", label: "カテゴリ", value: product.category, weight: 15 },
    { key: "description", label: "商品説明文", value: product.description && product.description.length > 20 ? product.description : null, weight: 20 },
    { key: "price", label: "価格", value: product.unitPrice, weight: 15 },
    { key: "image", label: "商品画像URL", value: product.imageUrl, weight: 10 },
    { key: "brand", label: "ブランド・メーカー情報", value: product.name ? "ok" : null, weight: 5 },
  ];

  for (const field of checkFields) {
    const passed = !!field.value;
    const severity = !passed ? (["name", "category", "price", "description"].includes(field.key) ? "critical" : "warning") : "info";
    items.push({
      organizationId: orgId,
      auditId: audit.id,
      checkKey: field.key,
      checkLabel: field.label,
      passed,
      score: passed ? field.weight : 0,
      message: passed ? `${field.label}は設定済みです` : `${field.label}が設定されていません`,
      recommendation: passed ? null : `${field.label}を設定してAIOスコアを向上させましょう`,
      severity,
    });
  }

  await db.insert(aioProductAuditItems).values(items);

  // FAQ数取得
  const faqCount = await db.select({ count: sql<number>`count(*)` })
    .from(aioFaqCandidates)
    .where(and(eq(aioFaqCandidates.organizationId, orgId), eq(aioFaqCandidates.productId, productId), eq(aioFaqCandidates.publishStatus, "published")));
  const faqs = Number(faqCount[0]?.count ?? 0);

  // スコア計算
  const scores = calculateHealthScore(product, faqs, false);
  const overallScore = scores.totalScore;

  // 診断完了
  await db.update(aioProductAudits).set({
    status: "completed",
    overallScore,
    summary: scores.hasCriticalDefect ? scores.criticalDefectNote : `AIOスコア ${overallScore}点`,
    completedAt: new Date(),
  }).where(eq(aioProductAudits.id, audit.id));

  // ヘルススコア保存
  await db.insert(aioHealthScores).values({
    organizationId: orgId,
    scopeType: "product",
    scopeId: productId,
    scopeLabel: product.name,
    ...scores,
  });

  // 改善提案生成
  const suggestions: any[] = [];
  for (const item of items) {
    if (!item.passed) {
      suggestions.push({
        organizationId: orgId,
        productId,
        productName: product.name,
        sourceAuditId: audit.id,
        issueType: "missing_field",
        issueTitle: `${item.checkLabel}が未設定`,
        recommendation: item.recommendation ?? `${item.checkLabel}を追加してください`,
        priority: item.severity === "critical" ? "high" : "medium",
        status: "open",
      });
    }
  }
  if (suggestions.length > 0) await db.insert(aioImprovementSuggestions).values(suggestions);

  await logAction(orgId, operatorId, "run_audit", audit.id, "audit");
  return audit.id;
}

// ================================================
// API エンドポイント
// ================================================

// GET /api/admin/aio/dashboard
router.get("/dashboard", async (req, res) => {
  try {
    const orgId = await getUserOrgId(req);
    if (!orgId) return res.status(401).json({ error: "認証が必要です" });
    const planInfo = await getUserOrgPlan(req);
    const plan = (req.session as any)?.user?.role === "system_admin" ? "pro" : (planInfo?.planType ?? "free");

    // 全体ヘルススコア（最新）
    const overallScores = await db.select().from(aioHealthScores)
      .where(and(eq(aioHealthScores.organizationId, orgId), eq(aioHealthScores.scopeType, "overall")))
      .orderBy(desc(aioHealthScores.recordedAt))
      .limit(1);
    const overallScore = overallScores[0]?.totalScore ?? null;

    // 商品別最新スコア
    const productScores = await db.select().from(aioHealthScores)
      .where(and(eq(aioHealthScores.organizationId, orgId), eq(aioHealthScores.scopeType, "product")))
      .orderBy(desc(aioHealthScores.recordedAt))
      .limit(50);

    // 診断総数
    const auditCount = await db.select({ count: sql<number>`count(*)` })
      .from(aioProductAudits)
      .where(and(eq(aioProductAudits.organizationId, orgId), eq(aioProductAudits.status, "completed")));

    // FAQ未整備数（approved/publishedでない商品のFAQがゼロ）
    const pendingFaqCount = await db.select({ count: sql<number>`count(*)` })
      .from(aioFaqCandidates)
      .where(and(eq(aioFaqCandidates.organizationId, orgId), eq(aioFaqCandidates.approvalStatus, "pending")));

    // 改善提案（open）
    const openSuggestions = await db.select({ count: sql<number>`count(*)` })
      .from(aioImprovementSuggestions)
      .where(and(eq(aioImprovementSuggestions.organizationId, orgId), eq(aioImprovementSuggestions.status, "open")));

    // 最終診断日時
    const lastAudit = await db.select().from(aioProductAudits)
      .where(and(eq(aioProductAudits.organizationId, orgId), eq(aioProductAudits.status, "completed")))
      .orderBy(desc(aioProductAudits.completedAt))
      .limit(1);

    res.json({
      plan,
      overallScore,
      productScores,
      auditCount: Number(auditCount[0]?.count ?? 0),
      pendingFaqCount: Number(pendingFaqCount[0]?.count ?? 0),
      openSuggestions: Number(openSuggestions[0]?.count ?? 0),
      lastAuditAt: lastAudit[0]?.completedAt ?? null,
    });
  } catch (error) {
    console.error("AIO dashboard error:", error);
    res.status(500).json({ error: "ダッシュボードの取得に失敗しました" });
  }
});

// GET /api/admin/aio/products/audits
router.get("/products/audits", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const audits = await db.select({
      id: aioProductAudits.id,
      productId: aioProductAudits.productId,
      productName: products.name,
      productSku: products.sku,
      status: aioProductAudits.status,
      overallScore: aioProductAudits.overallScore,
      summary: aioProductAudits.summary,
      createdAt: aioProductAudits.createdAt,
      completedAt: aioProductAudits.completedAt,
    }).from(aioProductAudits)
      .leftJoin(products, eq(aioProductAudits.productId, products.id))
      .where(eq(aioProductAudits.organizationId, orgId))
      .orderBy(desc(aioProductAudits.createdAt))
      .limit(200);
    res.json(audits);
  } catch (error) {
    console.error("AIO audits list error:", error);
    res.status(500).json({ error: "診断一覧の取得に失敗しました" });
  }
});

// GET /api/admin/aio/products/audits/:auditId
router.get("/products/audits/:auditId", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const audit = await db.query.aioProductAudits.findFirst({
      where: and(eq(aioProductAudits.id, req.params.auditId), eq(aioProductAudits.organizationId, orgId)),
    });
    if (!audit) return res.status(404).json({ error: "診断結果が見つかりません" });
    const items = await db.select().from(aioProductAuditItems)
      .where(and(eq(aioProductAuditItems.auditId, audit.id), eq(aioProductAuditItems.organizationId, orgId)))
      .orderBy(asc(aioProductAuditItems.checkKey));
    const product = await db.query.products.findFirst({ where: eq(products.id, audit.productId) });
    res.json({ ...audit, items, product });
  } catch (error) {
    console.error("AIO audit detail error:", error);
    res.status(500).json({ error: "診断詳細の取得に失敗しました" });
  }
});

// POST /api/admin/aio/products/:productId/audit
router.post("/products/:productId/audit", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    const auditId = await runProductAudit(orgId, req.params.productId, operatorId);
    res.json({ auditId, message: "診断を実行しました" });
  } catch (error: any) {
    console.error("AIO run audit error:", error);
    res.status(500).json({ error: error.message ?? "診断の実行に失敗しました" });
  }
});

// GET /api/admin/aio/faqs
router.get("/faqs", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const productId = req.query.productId as string | undefined;
    const status = req.query.status as string | undefined;
    let where: any = eq(aioFaqCandidates.organizationId, orgId);
    if (productId) where = and(where, eq(aioFaqCandidates.productId, productId));
    if (status) where = and(where, eq(aioFaqCandidates.approvalStatus, status));
    const faqs = await db.select({
      id: aioFaqCandidates.id,
      productId: aioFaqCandidates.productId,
      productName: products.name,
      question: aioFaqCandidates.question,
      answer: aioFaqCandidates.answer,
      approvalStatus: aioFaqCandidates.approvalStatus,
      publishStatus: aioFaqCandidates.publishStatus,
      approvedAt: aioFaqCandidates.approvedAt,
      publishedAt: aioFaqCandidates.publishedAt,
      sortOrder: aioFaqCandidates.sortOrder,
      createdAt: aioFaqCandidates.createdAt,
    }).from(aioFaqCandidates)
      .leftJoin(products, eq(aioFaqCandidates.productId, products.id))
      .where(where)
      .orderBy(desc(aioFaqCandidates.createdAt));
    res.json(faqs);
  } catch (error) {
    console.error("AIO faqs list error:", error);
    res.status(500).json({ error: "FAQ一覧の取得に失敗しました" });
  }
});

// POST /api/admin/aio/products/:productId/faqs/generate
router.post("/products/:productId/faqs/generate", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    const product = await db.query.products.findFirst({ where: eq(products.id, req.params.productId) });
    if (!product || product.organizationId !== orgId) return res.status(404).json({ error: "商品が見つかりません" });

    const openaiKey = process.env.OPENAI_API_KEY;
    let generatedFaqs: { question: string; answer: string }[] = [];

    if (openaiKey) {
      try {
        const { default: OpenAI } = await import("openai");
        const openai = new OpenAI({ apiKey: openaiKey });
        const prompt = `以下の商品情報をもとに、購入前によくある質問（FAQ）を5〜8件生成してください。JSONの配列形式で返してください。各要素は { "question": "...", "answer": "..." } の形式です。

商品名: ${product.name}
SKU: ${product.sku ?? "未設定"}
カテゴリ: ${product.category ?? "未設定"}
価格: ${product.unitPrice ? `¥${product.unitPrice}` : "未設定"}
説明: ${product.description ?? "未設定"}

JSONのみを返してください。説明文は不要です。`;

        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
        });
        const raw = JSON.parse(completion.choices[0].message.content ?? "{}");
        generatedFaqs = Array.isArray(raw) ? raw : (raw.faqs ?? raw.items ?? []);
      } catch (e) {
        console.error("OpenAI FAQ generation error:", e);
      }
    }

    if (generatedFaqs.length === 0) {
      // OpenAI未設定時のフォールバック
      generatedFaqs = [
        { question: `${product.name}はどのような商品ですか？`, answer: `${product.description ?? "商品詳細をご確認ください"}` },
        { question: "送料はかかりますか？", answer: "送料については商品ページの配送情報をご確認ください。" },
        { question: "返品・交換は可能ですか？", answer: "未使用品に限り、お届けから7日以内であれば返品・交換を承ります。" },
        { question: "在庫の確認方法は？", answer: "ページ上の在庫表示でご確認いただけます。" },
        { question: "領収書の発行は可能ですか？", answer: "ご注文完了後、マイページより領収書を発行できます。" },
      ];
    }

    // 既存FAQと重複チェック
    const existing = await db.select({ question: aioFaqCandidates.question })
      .from(aioFaqCandidates)
      .where(and(eq(aioFaqCandidates.organizationId, orgId), eq(aioFaqCandidates.productId, req.params.productId)));
    const existingQs = new Set(existing.map((f) => f.question.trim()));

    const toInsert = generatedFaqs
      .filter((f) => f.question && f.answer && !existingQs.has(f.question.trim()))
      .map((f, i) => ({
        organizationId: orgId,
        productId: req.params.productId,
        question: f.question,
        answer: f.answer,
        sortOrder: i,
      }));

    if (toInsert.length > 0) {
      await db.insert(aioFaqCandidates).values(toInsert);
    }

    await logAction(orgId, operatorId, "generate_faq", req.params.productId, "faq", { count: toInsert.length });
    res.json({ count: toInsert.length, message: `FAQ候補を${toInsert.length}件生成しました` });
  } catch (error) {
    console.error("AIO generate FAQ error:", error);
    res.status(500).json({ error: "FAQ生成に失敗しました" });
  }
});

// PUT /api/admin/aio/faqs/:id
router.put("/faqs/:id", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const { question, answer, sortOrder } = req.body;
    await db.update(aioFaqCandidates)
      .set({ question, answer, sortOrder, updatedAt: new Date() })
      .where(and(eq(aioFaqCandidates.id, req.params.id), eq(aioFaqCandidates.organizationId, orgId)));
    res.json({ message: "FAQ候補を更新しました" });
  } catch (error) {
    console.error("AIO update FAQ error:", error);
    res.status(500).json({ error: "FAQ更新に失敗しました" });
  }
});

// POST /api/admin/aio/faqs/:id/approve
router.post("/faqs/:id/approve", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    await db.update(aioFaqCandidates)
      .set({ approvalStatus: "approved", approvedBy: operatorId, approvedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(aioFaqCandidates.id, req.params.id), eq(aioFaqCandidates.organizationId, orgId)));
    await logAction(orgId, operatorId, "approve_faq", req.params.id, "faq");
    res.json({ message: "FAQを承認しました" });
  } catch (error) {
    console.error("AIO approve FAQ error:", error);
    res.status(500).json({ error: "FAQ承認に失敗しました" });
  }
});

// POST /api/admin/aio/faqs/:id/reject
router.post("/faqs/:id/reject", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    await db.update(aioFaqCandidates)
      .set({ approvalStatus: "rejected", updatedAt: new Date() })
      .where(and(eq(aioFaqCandidates.id, req.params.id), eq(aioFaqCandidates.organizationId, orgId)));
    await logAction(orgId, operatorId, "reject_faq", req.params.id, "faq");
    res.json({ message: "FAQを差し戻しました" });
  } catch (error) {
    console.error("AIO reject FAQ error:", error);
    res.status(500).json({ error: "FAQ差し戻しに失敗しました" });
  }
});

// POST /api/admin/aio/faqs/:id/publish
router.post("/faqs/:id/publish", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    const faq = await db.query.aioFaqCandidates.findFirst({
      where: and(eq(aioFaqCandidates.id, req.params.id), eq(aioFaqCandidates.organizationId, orgId)),
    });
    if (!faq) return res.status(404).json({ error: "FAQが見つかりません" });
    if (faq.approvalStatus !== "approved") return res.status(400).json({ error: "承認済みのFAQのみ公開できます" });
    await db.update(aioFaqCandidates)
      .set({ publishStatus: "published", publishedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(aioFaqCandidates.id, req.params.id), eq(aioFaqCandidates.organizationId, orgId)));
    await logAction(orgId, operatorId, "publish_faq", req.params.id, "faq");
    res.json({ message: "FAQを公開しました" });
  } catch (error) {
    console.error("AIO publish FAQ error:", error);
    res.status(500).json({ error: "FAQ公開に失敗しました" });
  }
});

// DELETE /api/admin/aio/faqs/:id
router.delete("/faqs/:id", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    await db.delete(aioFaqCandidates)
      .where(and(eq(aioFaqCandidates.id, req.params.id), eq(aioFaqCandidates.organizationId, orgId)));
    res.json({ message: "FAQ候補を削除しました" });
  } catch (error) {
    console.error("AIO delete FAQ error:", error);
    res.status(500).json({ error: "FAQ削除に失敗しました" });
  }
});

// GET /api/admin/aio/health-scores
router.get("/health-scores", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const scopeType = (req.query.scopeType as string) ?? "product";
    const scores = await db.select().from(aioHealthScores)
      .where(and(eq(aioHealthScores.organizationId, orgId), eq(aioHealthScores.scopeType, scopeType)))
      .orderBy(desc(aioHealthScores.recordedAt))
      .limit(200);

    // scopeId単位で最新のみ
    const latest = new Map<string, any>();
    for (const s of scores) {
      const key = s.scopeId ?? "overall";
      if (!latest.has(key)) latest.set(key, s);
    }
    res.json(Array.from(latest.values()));
  } catch (error) {
    console.error("AIO health scores error:", error);
    res.status(500).json({ error: "ヘルススコアの取得に失敗しました" });
  }
});

// GET /api/admin/aio/improvement-suggestions
router.get("/improvement-suggestions", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const status = (req.query.status as string) ?? undefined;
    let where: any = eq(aioImprovementSuggestions.organizationId, orgId);
    if (status) where = and(where, eq(aioImprovementSuggestions.status, status));
    const suggestions = await db.select().from(aioImprovementSuggestions)
      .where(where)
      .orderBy(
        sql`CASE WHEN priority = 'high' THEN 0 WHEN priority = 'medium' THEN 1 ELSE 2 END`,
        desc(aioImprovementSuggestions.createdAt)
      )
      .limit(200);
    res.json(suggestions);
  } catch (error) {
    console.error("AIO suggestions error:", error);
    res.status(500).json({ error: "改善提案の取得に失敗しました" });
  }
});

// PUT /api/admin/aio/improvement-suggestions/:id
router.put("/improvement-suggestions/:id", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    const { status, assigneeId, dueDate, priority } = req.body;
    const update: any = { updatedAt: new Date() };
    if (status) update.status = status;
    if (assigneeId !== undefined) update.assigneeId = assigneeId;
    if (dueDate !== undefined) update.dueDate = dueDate ? new Date(dueDate) : null;
    if (priority) update.priority = priority;
    if (status === "resolved") update.resolvedAt = new Date();
    await db.update(aioImprovementSuggestions).set(update)
      .where(and(eq(aioImprovementSuggestions.id, req.params.id), eq(aioImprovementSuggestions.organizationId, orgId)));
    await logAction(orgId, operatorId, status === "resolved" ? "complete_improvement_suggestion" : "update_improvement_suggestion", req.params.id, "suggestion");
    res.json({ message: "改善提案を更新しました" });
  } catch (error) {
    console.error("AIO update suggestion error:", error);
    res.status(500).json({ error: "改善提案の更新に失敗しました" });
  }
});

// ================================================
// Pro 機能
// ================================================

// GET /api/admin/aio/description-rewrites
router.get("/description-rewrites", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const rewrites = await db.select({
      id: aioDescriptionRewrites.id,
      productId: aioDescriptionRewrites.productId,
      productName: products.name,
      originalDescription: aioDescriptionRewrites.originalDescription,
      rewrittenDescription: aioDescriptionRewrites.rewrittenDescription,
      targetUser: aioDescriptionRewrites.targetUser,
      usageScene: aioDescriptionRewrites.usageScene,
      comparisonPoints: aioDescriptionRewrites.comparisonPoints,
      strengths: aioDescriptionRewrites.strengths,
      cautions: aioDescriptionRewrites.cautions,
      additionalInfo: aioDescriptionRewrites.additionalInfo,
      diffSummary: aioDescriptionRewrites.diffSummary,
      approvalStatus: aioDescriptionRewrites.approvalStatus,
      publishStatus: aioDescriptionRewrites.publishStatus,
      approvedAt: aioDescriptionRewrites.approvedAt,
      publishedAt: aioDescriptionRewrites.publishedAt,
      createdAt: aioDescriptionRewrites.createdAt,
    }).from(aioDescriptionRewrites)
      .leftJoin(products, eq(aioDescriptionRewrites.productId, products.id))
      .where(eq(aioDescriptionRewrites.organizationId, orgId))
      .orderBy(desc(aioDescriptionRewrites.createdAt));
    res.json(rewrites);
  } catch (error) {
    console.error("AIO rewrites error:", error);
    res.status(500).json({ error: "再構成案の取得に失敗しました" });
  }
});

// POST /api/admin/aio/products/:productId/description-rewrites/generate
router.post("/products/:productId/description-rewrites/generate", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    const product = await db.query.products.findFirst({ where: eq(products.id, req.params.productId) });
    if (!product || product.organizationId !== orgId) return res.status(404).json({ error: "商品が見つかりません" });

    const openaiKey = process.env.OPENAI_API_KEY;
    let rewritten: any = null;

    if (openaiKey) {
      try {
        const { default: OpenAI } = await import("openai");
        const openai = new OpenAI({ apiKey: openaiKey });
        const prompt = `以下の商品情報をもとに、AIが比較・推薦しやすい構造の商品説明文を生成してください。JSONで返してください。

商品名: ${product.name}
現在の説明文: ${product.description ?? "未設定"}
カテゴリ: ${product.category ?? "未設定"}
価格: ${product.unitPrice ? `¥${product.unitPrice}` : "未設定"}

以下のJSON形式で返してください:
{
  "targetUser": "対象ユーザー（例：30代主婦、IT担当者など）",
  "usageScene": "利用シーン",
  "comparisonPoints": "他商品との比較ポイント",
  "strengths": "商品の強み",
  "cautions": "注意点",
  "additionalInfo": "補足情報",
  "rewrittenDescription": "完成した商品説明文（300文字以上）",
  "diffSummary": "元の説明文からの主な変更点を1〜2文で"
}`;

        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
        });
        rewritten = JSON.parse(completion.choices[0].message.content ?? "{}");
      } catch (e) {
        console.error("OpenAI rewrite error:", e);
      }
    }

    if (!rewritten) {
      return res.status(503).json({ error: "OpenAI APIキーが設定されていないため、説明文の再構成ができません。OPENAI_API_KEYを設定してください。" });
    }

    const [record] = await db.insert(aioDescriptionRewrites).values({
      organizationId: orgId,
      productId: req.params.productId,
      originalDescription: product.description,
      rewrittenDescription: rewritten.rewrittenDescription,
      targetUser: rewritten.targetUser,
      usageScene: rewritten.usageScene,
      comparisonPoints: rewritten.comparisonPoints,
      strengths: rewritten.strengths,
      cautions: rewritten.cautions,
      additionalInfo: rewritten.additionalInfo,
      diffSummary: rewritten.diffSummary,
    }).returning();

    await logAction(orgId, operatorId, "generate_rewrite", record.id, "rewrite");
    res.json({ rewrite: record, message: "説明文の再構成案を生成しました" });
  } catch (error) {
    console.error("AIO generate rewrite error:", error);
    res.status(500).json({ error: "説明文再構成に失敗しました" });
  }
});

// POST /api/admin/aio/description-rewrites/:id/approve
router.post("/description-rewrites/:id/approve", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    await db.update(aioDescriptionRewrites)
      .set({ approvalStatus: "approved", approvedBy: operatorId, approvedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(aioDescriptionRewrites.id, req.params.id), eq(aioDescriptionRewrites.organizationId, orgId)));
    await logAction(orgId, operatorId, "approve_rewrite", req.params.id, "rewrite");
    res.json({ message: "再構成案を承認しました" });
  } catch (error) {
    console.error("AIO approve rewrite error:", error);
    res.status(500).json({ error: "承認に失敗しました" });
  }
});

// POST /api/admin/aio/description-rewrites/:id/publish
router.post("/description-rewrites/:id/publish", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    const rw = await db.query.aioDescriptionRewrites.findFirst({
      where: and(eq(aioDescriptionRewrites.id, req.params.id), eq(aioDescriptionRewrites.organizationId, orgId)),
    });
    if (!rw) return res.status(404).json({ error: "再構成案が見つかりません" });
    if (rw.approvalStatus !== "approved") return res.status(400).json({ error: "承認済みの再構成案のみ公開できます" });
    await db.update(aioDescriptionRewrites)
      .set({ publishStatus: "published", publishedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(aioDescriptionRewrites.id, req.params.id), eq(aioDescriptionRewrites.organizationId, orgId)));
    // 商品説明文を更新
    await db.update(products).set({ description: rw.rewrittenDescription, updatedAt: new Date() })
      .where(and(eq(products.id, rw.productId), eq(products.organizationId, orgId)));
    await logAction(orgId, operatorId, "publish_rewrite", req.params.id, "rewrite");
    res.json({ message: "再構成案を公開しました（商品説明文を更新しました）" });
  } catch (error) {
    console.error("AIO publish rewrite error:", error);
    res.status(500).json({ error: "公開に失敗しました" });
  }
});

// POST /api/admin/aio/description-rewrites/:id/reject
router.post("/description-rewrites/:id/reject", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    await db.update(aioDescriptionRewrites)
      .set({ approvalStatus: "rejected", updatedAt: new Date() })
      .where(and(eq(aioDescriptionRewrites.id, req.params.id), eq(aioDescriptionRewrites.organizationId, orgId)));
    await logAction(orgId, operatorId, "reject_rewrite", req.params.id, "rewrite");
    res.json({ message: "再構成案を差し戻しました" });
  } catch (error) {
    console.error("AIO reject rewrite error:", error);
    res.status(500).json({ error: "差し戻しに失敗しました" });
  }
});

// GET /api/admin/aio/traffic/summary
router.get("/traffic/summary", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const days = parseInt(req.query.days as string ?? "30");
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - days);
    const fromStr = fromDate.toISOString().split("T")[0];
    const traffic = await db.select({
      sourceName: aioAiTrafficDaily.sourceName,
      sessions: sql<number>`sum(sessions)`,
      conversions: sql<number>`sum(conversions)`,
      revenue: sql<number>`sum(revenue)`,
    }).from(aioAiTrafficDaily)
      .where(and(eq(aioAiTrafficDaily.organizationId, orgId), sql`date >= ${fromStr}`))
      .groupBy(aioAiTrafficDaily.sourceName)
      .orderBy(desc(sql`sum(sessions)`));
    res.json({ traffic, days });
  } catch (error) {
    console.error("AIO traffic summary error:", error);
    res.status(500).json({ error: "AI流入サマリーの取得に失敗しました" });
  }
});

// GET /api/admin/aio/traffic/daily
router.get("/traffic/daily", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const days = parseInt(req.query.days as string ?? "30");
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - days);
    const fromStr = fromDate.toISOString().split("T")[0];
    const traffic = await db.select().from(aioAiTrafficDaily)
      .where(and(eq(aioAiTrafficDaily.organizationId, orgId), sql`date >= ${fromStr}`))
      .orderBy(asc(aioAiTrafficDaily.date), desc(aioAiTrafficDaily.sessions));
    res.json(traffic);
  } catch (error) {
    console.error("AIO traffic daily error:", error);
    res.status(500).json({ error: "AI流入データの取得に失敗しました" });
  }
});

// GET /api/admin/aio/referrer-rules
router.get("/referrer-rules", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const rules = await db.select().from(aioAiReferrerRules)
      .where(eq(aioAiReferrerRules.organizationId, orgId))
      .orderBy(asc(aioAiReferrerRules.sortOrder), asc(aioAiReferrerRules.sourceName));
    res.json(rules);
  } catch (error) {
    console.error("AIO referrer rules error:", error);
    res.status(500).json({ error: "判定ルール一覧の取得に失敗しました" });
  }
});

// POST /api/admin/aio/referrer-rules
router.post("/referrer-rules", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    const { sourceName, matchType, matchValue, sortOrder, isActive } = req.body;
    if (!sourceName || !matchType || !matchValue) return res.status(400).json({ error: "必須項目が不足しています" });
    const [rule] = await db.insert(aioAiReferrerRules).values({
      organizationId: orgId, sourceName, matchType, matchValue,
      sortOrder: sortOrder ?? 0, isActive: isActive ?? true,
    }).returning();
    await logAction(orgId, operatorId, "create_referrer_rule", rule.id, "referrer_rule");
    res.json({ rule, message: "判定ルールを追加しました" });
  } catch (error) {
    console.error("AIO create referrer rule error:", error);
    res.status(500).json({ error: "判定ルールの追加に失敗しました" });
  }
});

// PUT /api/admin/aio/referrer-rules/:id
router.put("/referrer-rules/:id", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    const { sourceName, matchType, matchValue, sortOrder, isActive } = req.body;
    await db.update(aioAiReferrerRules)
      .set({ sourceName, matchType, matchValue, sortOrder, isActive, updatedAt: new Date() })
      .where(and(eq(aioAiReferrerRules.id, req.params.id), eq(aioAiReferrerRules.organizationId, orgId)));
    await logAction(orgId, operatorId, "update_referrer_rule", req.params.id, "referrer_rule");
    res.json({ message: "判定ルールを更新しました" });
  } catch (error) {
    console.error("AIO update referrer rule error:", error);
    res.status(500).json({ error: "判定ルールの更新に失敗しました" });
  }
});

// DELETE /api/admin/aio/referrer-rules/:id
router.delete("/referrer-rules/:id", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";
    await db.delete(aioAiReferrerRules)
      .where(and(eq(aioAiReferrerRules.id, req.params.id), eq(aioAiReferrerRules.organizationId, orgId)));
    await logAction(orgId, operatorId, "delete_referrer_rule", req.params.id, "referrer_rule");
    res.json({ message: "判定ルールを削除しました" });
  } catch (error) {
    console.error("AIO delete referrer rule error:", error);
    res.status(500).json({ error: "判定ルールの削除に失敗しました" });
  }
});

// GET /api/admin/aio/competitor-products
router.get("/competitor-products", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const items = await db.select().from(aioCompetitorProducts)
      .where(eq(aioCompetitorProducts.organizationId, orgId))
      .orderBy(desc(aioCompetitorProducts.createdAt));
    res.json(items);
  } catch (error) {
    console.error("AIO competitor products error:", error);
    res.status(500).json({ error: "競合商品の取得に失敗しました" });
  }
});

// POST /api/admin/aio/competitor-products
router.post("/competitor-products", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const { competitorName, productName, productUrl, specs, description, faqSnapshot, priceInfo, notes } = req.body;
    if (!competitorName || !productName) return res.status(400).json({ error: "競合名と商品名は必須です" });
    const [item] = await db.insert(aioCompetitorProducts).values({
      organizationId: orgId, competitorName, productName, productUrl, specs, description, faqSnapshot, priceInfo, notes,
    }).returning();
    res.json({ item, message: "競合商品を登録しました" });
  } catch (error) {
    console.error("AIO create competitor product error:", error);
    res.status(500).json({ error: "競合商品の登録に失敗しました" });
  }
});

// PUT /api/admin/aio/competitor-products/:id
router.put("/competitor-products/:id", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const { competitorName, productName, productUrl, specs, description, faqSnapshot, priceInfo, notes } = req.body;
    await db.update(aioCompetitorProducts)
      .set({ competitorName, productName, productUrl, specs, description, faqSnapshot, priceInfo, notes, updatedAt: new Date() })
      .where(and(eq(aioCompetitorProducts.id, req.params.id), eq(aioCompetitorProducts.organizationId, orgId)));
    res.json({ message: "競合商品を更新しました" });
  } catch (error) {
    console.error("AIO update competitor product error:", error);
    res.status(500).json({ error: "競合商品の更新に失敗しました" });
  }
});

// DELETE /api/admin/aio/competitor-products/:id
router.delete("/competitor-products/:id", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    await db.delete(aioCompetitorProducts)
      .where(and(eq(aioCompetitorProducts.id, req.params.id), eq(aioCompetitorProducts.organizationId, orgId)));
    res.json({ message: "競合商品を削除しました" });
  } catch (error) {
    console.error("AIO delete competitor product error:", error);
    res.status(500).json({ error: "競合商品の削除に失敗しました" });
  }
});

// POST /api/admin/aio/competitor-comparisons
router.post("/competitor-comparisons", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const { productId, competitorProductId } = req.body;
    if (!productId || !competitorProductId) return res.status(400).json({ error: "商品IDと競合商品IDは必須です" });

    const product = await db.query.products.findFirst({ where: and(eq(products.id, productId), eq(products.organizationId, orgId)) });
    const competitor = await db.query.aioCompetitorProducts.findFirst({
      where: and(eq(aioCompetitorProducts.id, competitorProductId), eq(aioCompetitorProducts.organizationId, orgId)),
    });
    if (!product || !competitor) return res.status(404).json({ error: "商品が見つかりません" });

    const openaiKey = process.env.OPENAI_API_KEY;
    let diffItems: any[] = [];
    let reinforceItems: any[] = [];
    let summary = "";

    if (openaiKey) {
      try {
        const { default: OpenAI } = await import("openai");
        const openai = new OpenAI({ apiKey: openaiKey });
        const prompt = `自社商品と競合商品を比較して、自社商品に不足する情報を抽出してください。JSONで返してください。

自社商品:
  名前: ${product.name}
  説明: ${product.description ?? "未設定"}
  カテゴリ: ${product.category ?? "未設定"}

競合商品:
  名前: ${competitor.productName}
  仕様: ${competitor.specs ?? "未設定"}
  説明: ${competitor.description ?? "未設定"}
  FAQ: ${competitor.faqSnapshot ?? "未設定"}

以下のJSON形式で返してください:
{
  "diffItems": [{"field":"フィールド名","ours":"自社内容","theirs":"競合内容","gap":"差分の説明","priority":"high|medium|low"}],
  "reinforceItems": [{"field":"補強すべき項目","recommendation":"推奨アクション","priority":"high|medium|low"}],
  "summary": "比較サマリー（2〜3文）"
}`;

        const completion = await openai.chat.completions.create({
          model: "gpt-4o",
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
        });
        const raw = JSON.parse(completion.choices[0].message.content ?? "{}");
        diffItems = raw.diffItems ?? [];
        reinforceItems = raw.reinforceItems ?? [];
        summary = raw.summary ?? "";
      } catch (e) {
        console.error("OpenAI comparison error:", e);
      }
    }

    const [comparison] = await db.insert(aioCompetitorComparisons).values({
      organizationId: orgId, productId, competitorProductId,
      diffItems, reinforceItems, summary,
    }).returning();

    res.json({ comparison, message: "競合比較を実行しました" });
  } catch (error) {
    console.error("AIO competitor comparison error:", error);
    res.status(500).json({ error: "競合比較に失敗しました" });
  }
});

// GET /api/admin/aio/reports/monthly
router.get("/reports/monthly", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const reports = await db.select().from(aioMonthlyReports)
      .where(eq(aioMonthlyReports.organizationId, orgId))
      .orderBy(desc(aioMonthlyReports.yearMonth));
    res.json(reports);
  } catch (error) {
    console.error("AIO monthly reports error:", error);
    res.status(500).json({ error: "月次レポートの取得に失敗しました" });
  }
});

// POST /api/admin/aio/batch/audit-all  (T010 AIOバッチ処理)
router.post("/batch/audit-all", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;
    const operatorId = (req.session as any)?.user?.id ?? "system";

    const allProducts = await db.select({ id: products.id }).from(products).where(eq(products.organizationId, orgId));
    if (allProducts.length === 0) return res.json({ processed: 0, message: "処理対象の商品がありません" });

    res.json({ total: allProducts.length, message: `${allProducts.length}件の商品の診断を開始しました` });

    setImmediate(async () => {
      let processed = 0;
      for (const p of allProducts) {
        try {
          await runProductAudit(orgId, p.id, operatorId);
          processed++;
        } catch (_e) { /* non-critical: skip failed products */ }
      }
      console.log(`[aio-batch] ${orgId}: ${processed}/${allProducts.length} products audited`);
    });
  } catch (error: any) {
    console.error("AIO batch audit error:", error);
    res.status(500).json({ error: error.message ?? "バッチ診断の実行に失敗しました" });
  }
});

// GET /api/admin/aio/batch/status  (T010 バッチ状態確認)
router.get("/batch/status", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "standard");
    if (!orgId) return;

    const totalProducts = await db.select({ count: sql<number>`count(*)` }).from(products).where(eq(products.organizationId, orgId));
    const auditedProducts = await db.select({ count: sql<number>`count(distinct ${aioProductAudits.productId})` })
      .from(aioProductAudits)
      .where(and(eq(aioProductAudits.organizationId, orgId), eq(aioProductAudits.status, "completed")));
    const latestAudit = await db.select({ completedAt: aioProductAudits.completedAt })
      .from(aioProductAudits)
      .where(and(eq(aioProductAudits.organizationId, orgId), eq(aioProductAudits.status, "completed")))
      .orderBy(desc(aioProductAudits.completedAt))
      .limit(1);

    res.json({
      totalProducts: Number(totalProducts[0]?.count ?? 0),
      auditedProducts: Number(auditedProducts[0]?.count ?? 0),
      lastRunAt: latestAudit[0]?.completedAt ?? null,
    });
  } catch (error: any) {
    console.error("AIO batch status error:", error);
    res.status(500).json({ error: "バッチ状態の取得に失敗しました" });
  }
});

// GET /api/admin/aio/priorities
router.get("/priorities", async (req, res) => {
  try {
    const orgId = await requirePlan(req, res, "pro");
    if (!orgId) return;
    const suggestions = await db.select().from(aioImprovementSuggestions)
      .where(and(eq(aioImprovementSuggestions.organizationId, orgId), eq(aioImprovementSuggestions.status, "open")))
      .orderBy(
        sql`CASE WHEN priority = 'high' THEN 0 WHEN priority = 'medium' THEN 1 ELSE 2 END`,
        desc(aioImprovementSuggestions.createdAt)
      )
      .limit(50);
    const scores = await db.select().from(aioHealthScores)
      .where(and(eq(aioHealthScores.organizationId, orgId), eq(aioHealthScores.scopeType, "product")))
      .orderBy(asc(aioHealthScores.totalScore))
      .limit(20);
    res.json({ suggestions, lowestScoreProducts: scores });
  } catch (error) {
    console.error("AIO priorities error:", error);
    res.status(500).json({ error: "優先順位の取得に失敗しました" });
  }
});

export default router;
