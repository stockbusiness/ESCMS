import { db } from "../../db";
import { eq, and, lte, isNull } from "drizzle-orm";
import { organizations, upsellOffers, organizationMembers, users, type PlanType } from "@shared/schema";
import { osLogger } from "../logger";
import {
  collectOrgMetrics,
  computeAndStoreScores,
  updateOrgMetrics,
  detectTriggers,
  recordTriggerEvent,
  createUpsellOffer,
} from "../../services/upsell-engine";
import { getPlanLimits } from "../../services/plan-config-service";
import { EmailService } from "../../services/email-service";
import { getNextScheduledTime, getSystemTimezone } from "../../lib/timezone";

const log = osLogger("upsell-scoring");

let upsellBatchTimeoutId: NodeJS.Timeout | null = null;

export async function scheduleUpsellBatch(): Promise<void> {
  const now = new Date();
  const nextRun = await getNextScheduledTime(2);
  const tz = await getSystemTimezone();

  const msUntilNextRun = nextRun.getTime() - now.getTime();
  log.info(`Upsell scoring batch scheduled at ${nextRun.toISOString()} (${tz} 02:00, in ${Math.round(msUntilNextRun / 60000)} min)`);

  upsellBatchTimeoutId = setTimeout(async () => {
    try {
      await runDailyUpsellScoring();
    } catch (error) {
      log.error(`Daily upsell scoring failed: ${error}`);
    }
    scheduleUpsellBatch();
  }, msUntilNextRun);
}

export function stopUpsellBatch(): void {
  if (upsellBatchTimeoutId) {
    clearTimeout(upsellBatchTimeoutId);
    upsellBatchTimeoutId = null;
  }
}

export async function runDailyUpsellScoring(): Promise<void> {
  log.info("Running daily upsell scoring batch...");

  const startTime = Date.now();

  try {
    const allOrgs = await db.select().from(organizations).where(eq(organizations.isActive, true));

    let processed = 0;
    let highScoreCount = 0;

    for (const org of allOrgs) {
      try {
        const metrics = await collectOrgMetrics(org.id);

        await updateOrgMetrics(org.id, metrics);

        const scoreResult = await computeAndStoreScores(org.id, metrics);

        const limits = await getPlanLimits(org.planType as PlanType);
        const mallLimit = limits.mallLimit ?? -1;
        const triggers = detectTriggers(metrics, org.planType, mallLimit);

        for (const trigger of triggers) {
          await recordTriggerEvent(org.id, trigger.triggerType, trigger.category, trigger.score, trigger.metadata);
          await createUpsellOffer(org.id, trigger);
        }

        if (parseFloat(scoreResult.totalScore) >= 8) {
          highScoreCount++;
          try {
            await sendSalesNotificationEmail(org.id, org.name, scoreResult.totalScore, triggers.length);
          } catch (emailErr: any) {
            log.warn(`Sales notification email failed for org ${org.id}`, org.id, { error: emailErr?.message || String(emailErr) });
          }
        }

        processed++;
      } catch (error: any) {
        log.warn(`Upsell scoring failed for org ${org.id}`, org.id, { error: error?.message || String(error) });
      }
    }

    await sendFollowUpEmails();

    const duration = Date.now() - startTime;
    log.info(`Daily upsell scoring completed: ${processed}/${allOrgs.length} orgs processed, ${highScoreCount} high-score orgs (${duration}ms)`);
  } catch (error) {
    log.error(`Daily upsell scoring error: ${error}`);
  }
}

async function sendSalesNotificationEmail(orgId: string, orgName: string, totalScore: string, triggerCount: number): Promise<void> {
  const subject = `[ESCMS] アップセル対象: ${orgName} (スコア: ${totalScore})`;
  const bodyHtml = `
    <h2>アップセルモニター通知</h2>
    <p>以下の組織がアップセル閾値を超えました。</p>
    <table style="border-collapse: collapse; margin: 16px 0;">
      <tr><td style="padding: 4px 12px; font-weight: bold;">組織名</td><td style="padding: 4px 12px;">${orgName}</td></tr>
      <tr><td style="padding: 4px 12px; font-weight: bold;">トータルスコア</td><td style="padding: 4px 12px;">${totalScore}</td></tr>
      <tr><td style="padding: 4px 12px; font-weight: bold;">検出トリガー数</td><td style="padding: 4px 12px;">${triggerCount}件</td></tr>
    </table>
    <p>営業ダッシュボードで詳細を確認してください。</p>
  `;

  try {
    await EmailService.sendEmail(orgId, "sales@escms.jp", subject, bodyHtml);
  } catch {
    log.warn(`Could not send sales notification for org ${orgId} (SMTP may not be configured)`);
  }
}

async function sendFollowUpEmails(): Promise<void> {
  const fortyEightHoursAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);

  try {
    const unreactedOffers = await db.select().from(upsellOffers)
      .where(and(
        isNull(upsellOffers.clickedAt),
        isNull(upsellOffers.dismissedAt),
        isNull(upsellOffers.followUpSentAt),
        lte(upsellOffers.displayedAt, fortyEightHoursAgo),
      ));

    for (const offer of unreactedOffers) {
      if (!offer.displayedAt) continue;

      try {
        const subject = getFollowUpSubject(offer.triggerType);
        const bodyHtml = getFollowUpBody(offer.triggerType, offer.message, offer.ctaUrl);

        try {
          const orgAdmins = await db
            .select({ email: users.email })
            .from(organizationMembers)
            .innerJoin(users, eq(organizationMembers.userId, users.id))
            .where(and(
              eq(organizationMembers.organizationId, offer.organizationId),
              eq(organizationMembers.role, "org_admin"),
            ));
          for (const admin of orgAdmins) {
            if (!admin.email) continue;
            await EmailService.sendEmail(offer.organizationId, admin.email, subject, bodyHtml).catch(() => {});
          }
        } catch {
          log.warn(`Could not send follow-up email for offer ${offer.id} (SMTP may not be configured)`);
        }

        await db.update(upsellOffers)
          .set({ followUpSentAt: new Date() })
          .where(eq(upsellOffers.id, offer.id));
      } catch (error: any) {
        log.warn(`Follow-up email failed for offer ${offer.id}`, offer.organizationId, { error: error?.message || String(error) });
      }
    }

    if (unreactedOffers.length > 0) {
      log.info(`Sent ${unreactedOffers.length} follow-up emails for unreacted offers`);
    }
  } catch (error) {
    log.error(`Follow-up email processing error: ${error}`);
  }
}

function getFollowUpSubject(triggerType: string): string {
  if (triggerType.includes("growth") || triggerType === "order_growth_150pct" || triggerType === "revenue_over_500k" || triggerType === "mall_limit_80pct") {
    return "[ESCMS] 成長のチャンスを逃さないでください";
  }
  if (triggerType.includes("error") || triggerType === "unprocessed_orders_72h" || triggerType === "login_frequency_drop") {
    return "[ESCMS] お困りのことはありませんか？";
  }
  return "[ESCMS] ESCMSをもっと活用しませんか？";
}

function getFollowUpBody(triggerType: string, message: string, ctaUrl: string | null): string {
  let category = "活用";
  if (triggerType.includes("growth") || triggerType === "order_growth_150pct" || triggerType === "revenue_over_500k" || triggerType === "mall_limit_80pct") {
    category = "成長";
  } else if (triggerType.includes("error") || triggerType === "unprocessed_orders_72h" || triggerType === "login_frequency_drop") {
    category = "課題解決";
  }

  return `
    <h2>${category}サポートのご案内</h2>
    <p>先日ご案内した内容について、改めてお知らせいたします。</p>
    <p>${message}</p>
    ${ctaUrl ? `<p><a href="${ctaUrl}" style="display: inline-block; padding: 10px 20px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px;">詳しく見る</a></p>` : ""}
    <p style="color: #666; font-size: 12px;">このメールはESCMSアップセルモニターから自動送信されています。</p>
  `;
}
