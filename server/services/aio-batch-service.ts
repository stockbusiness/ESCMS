import { db } from "../db";
import { eq, and, sql, inArray } from "drizzle-orm";
import {
  organizations,
  products,
  aioProductAudits,
  aioProductAuditItems,
  aioHealthScores,
  aioFaqCandidates,
} from "@shared/schema";
import { calculateHealthScore } from "../routes/aio-routes";
import { saasLogger } from "../os/logger";

const batchLog = saasLogger("aio-batch");

async function runOrgAioBatch(orgId: string): Promise<{ processed: number; skipped: number }> {
  const allProducts = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.organizationId, orgId));

  let processed = 0;
  let skipped = 0;

  for (const p of allProducts) {
    try {
      const product = await db.query.products.findFirst({ where: eq(products.id, p.id) });
      if (!product) { skipped++; continue; }

      const [audit] = await db.insert(aioProductAudits).values({
        organizationId: orgId,
        productId: p.id,
        status: "running",
      }).returning();

      const checkFields = [
        { key: "name", label: "商品名", value: product.name, weight: 25 },
        { key: "sku", label: "SKU・型番", value: product.sku || product.janCode, weight: 10 },
        { key: "category", label: "カテゴリ", value: product.category, weight: 15 },
        { key: "description", label: "商品説明文", value: product.description && product.description.length > 20 ? product.description : null, weight: 20 },
        { key: "price", label: "価格", value: product.unitPrice, weight: 15 },
        { key: "image", label: "商品画像URL", value: product.imageUrl, weight: 10 },
        { key: "brand", label: "ブランド・メーカー情報", value: product.name ? "ok" : null, weight: 5 },
      ];

      const items = checkFields.map((field) => {
        const passed = !!field.value;
        const severity = !passed ? (["name", "category", "price", "description"].includes(field.key) ? "critical" : "warning") : "info";
        return {
          organizationId: orgId,
          auditId: audit.id,
          checkKey: field.key,
          checkLabel: field.label,
          passed,
          score: passed ? field.weight : 0,
          message: passed ? `${field.label}は設定済みです` : `${field.label}が設定されていません`,
          recommendation: passed ? null : `${field.label}を設定してAIOスコアを向上させましょう`,
          severity,
        };
      });

      await db.insert(aioProductAuditItems).values(items);

      const faqCount = await db
        .select({ count: sql<number>`count(*)` })
        .from(aioFaqCandidates)
        .where(and(eq(aioFaqCandidates.organizationId, orgId), eq(aioFaqCandidates.productId, p.id), eq(aioFaqCandidates.publishStatus, "published")));
      const faqs = Number(faqCount[0]?.count ?? 0);

      const scores = calculateHealthScore(product, faqs, false);

      await db.update(aioProductAudits).set({
        status: "completed",
        overallScore: scores.totalScore,
        summary: scores.hasCriticalDefect ? scores.criticalDefectNote : `AIOスコア ${scores.totalScore}点`,
        completedAt: new Date(),
      }).where(eq(aioProductAudits.id, audit.id));

      await db.insert(aioHealthScores).values({
        organizationId: orgId,
        scopeType: "product",
        scopeId: p.id,
        scopeLabel: product.name,
        ...scores,
      });

      processed++;
    } catch (e) {
      batchLog.warn(`Skipping product ${p.id}: ${e}`);
      skipped++;
    }
  }

  return { processed, skipped };
}

export async function runNightlyAioBatch(): Promise<void> {
  batchLog.info("Nightly AIO batch started");

  const standardOrgs = await db
    .select({ id: organizations.id, name: organizations.name })
    .from(organizations)
    .where(and(
      eq(organizations.isActive, true),
      inArray(organizations.planType, ["standard", "pro"]),
    ));

  batchLog.info(`Processing ${standardOrgs.length} Standard+ orgs`);

  let totalProcessed = 0;
  let totalSkipped = 0;

  for (const org of standardOrgs) {
    try {
      const result = await runOrgAioBatch(org.id);
      totalProcessed += result.processed;
      totalSkipped += result.skipped;
      batchLog.info(`Org ${org.name}: ${result.processed} processed, ${result.skipped} skipped`);
    } catch (e) {
      batchLog.error(`Org ${org.id} (${org.name}) failed: ${e}`);
    }
  }

  batchLog.info(`Nightly AIO batch completed: ${totalProcessed} products processed, ${totalSkipped} skipped`);
}
