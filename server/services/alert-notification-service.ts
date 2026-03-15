import { storage } from "../storage";
import { EmailService } from "./email-service";
import { saasLogger } from "../os/logger";

const alertLog = saasLogger("alert-notification");

const EMAIL_SEND_DELAY_MS = 300;
const DEDUP_WINDOW_HOURS = 22;

interface LowStockProduct {
  name: string;
  sku: string;
  currentStock: number;
  threshold: number;
  platform?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getLastAlertTime(orgId: string, alertType: string): Promise<Date | null> {
  try {
    const key = `alert_last_sent_${orgId}_${alertType}`;
    const setting = await storage.getSystemSetting(key);
    if (!setting?.value) return null;
    const d = new Date(setting.value);
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

async function recordAlertSent(orgId: string, alertType: string): Promise<void> {
  const key = `alert_last_sent_${orgId}_${alertType}`;
  await storage.setSystemSetting(key, new Date().toISOString(), false);
}

async function shouldSendAlert(orgId: string, alertType: string): Promise<boolean> {
  const lastSent = await getLastAlertTime(orgId, alertType);
  if (!lastSent) return true;
  const hoursSince = (Date.now() - lastSent.getTime()) / (1000 * 60 * 60);
  return hoursSince >= DEDUP_WINDOW_HOURS;
}

export async function runLowStockAlertCheck(): Promise<{ checked: number; alerted: number; skipped: number; errors: number }> {
  alertLog.info("Starting low stock alert check...");
  let checked = 0;
  let alerted = 0;
  let skipped = 0;
  let errors = 0;

  try {
    const orgs = await storage.getOrganizations();
    const activeOrgs = orgs.filter(o => o.isActive);

    for (const org of activeOrgs) {
      checked++;
      try {
        const notifPref = await getNotificationPreference(org.id, "low_stock_email");
        if (!notifPref) { skipped++; continue; }

        const shouldSend = await shouldSendAlert(org.id, "low_stock");
        if (!shouldSend) {
          alertLog.info(`Skipping duplicate low stock alert for org ${org.name} (sent within ${DEDUP_WINDOW_HOURS}h)`);
          skipped++;
          continue;
        }

        const lowStockProducts = await getLowStockProducts(org.id);
        if (lowStockProducts.length === 0) { skipped++; continue; }

        const orgAdmins = await getOrgAdminEmails(org.id);
        if (orgAdmins.length === 0) { skipped++; continue; }

        const subject = `[ESCMS] 在庫アラート: ${lowStockProducts.length}件の商品が低在庫です`;
        const bodyHtml = buildLowStockEmailHtml(org.name, lowStockProducts);

        let sentAny = false;
        for (let i = 0; i < orgAdmins.length; i++) {
          const email = orgAdmins[i];
          if (i > 0) await sleep(EMAIL_SEND_DELAY_MS);
          try {
            await EmailService.sendEmail(org.id, email, subject, bodyHtml);
            alerted++;
            sentAny = true;
            alertLog.info(`Low stock alert sent to ${email} for org ${org.name} (${lowStockProducts.length} products)`);
          } catch (emailErr: any) {
            alertLog.warn(`Failed to send alert to ${email}: ${emailErr.message}`);
          }
        }

        if (sentAny) {
          await recordAlertSent(org.id, "low_stock");
        }
      } catch (orgErr: any) {
        alertLog.warn(`Error processing org ${org.name}: ${orgErr.message}`);
        errors++;
      }

      await sleep(EMAIL_SEND_DELAY_MS);
    }
  } catch (err: any) {
    alertLog.error(`Low stock alert check failed: ${err.message}`);
    errors++;
  }

  alertLog.info(`Low stock check done: ${checked} orgs, ${alerted} alerts sent, ${skipped} skipped, ${errors} errors`);
  return { checked, alerted, skipped, errors };
}

async function getLowStockProducts(orgId: string): Promise<LowStockProduct[]> {
  const products = await storage.getProducts({ lowStock: true, organizationId: orgId });
  return products.slice(0, 50).map(p => ({
    name: p.name,
    sku: p.sku || "-",
    currentStock: p.inventory?.[0]?.quantity ?? 0,
    threshold: p.inventory?.[0]?.lowStockThreshold ?? 5,
  }));
}

async function getOrgAdminEmails(orgId: string): Promise<string[]> {
  const members = await storage.getOrganizationMembers(orgId);
  const adminMembers = members.filter(m => m.role === "org_admin" && m.user?.email);
  return adminMembers.map(m => m.user!.email).filter(Boolean) as string[];
}

async function getNotificationPreference(orgId: string, key: string): Promise<boolean> {
  try {
    const setting = await storage.getSystemSetting(`org_notify_${orgId}_${key}`);
    if (setting === null || setting === undefined) return true;
    return setting.value !== "false";
  } catch {
    return true;
  }
}

function buildLowStockEmailHtml(orgName: string, products: LowStockProduct[]): string {
  const rows = products.map(p => `
    <tr>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb">${escHtml(p.name)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-family:monospace">${escHtml(p.sku)}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;color:${p.currentStock === 0 ? "#dc2626" : "#d97706"};font-weight:600">${p.currentStock}</td>
      <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:right;color:#6b7280">${p.threshold}</td>
    </tr>
  `).join("");

  return `<!DOCTYPE html>
<html lang="ja">
<head><meta charset="UTF-8"><title>在庫アラート</title></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:'Helvetica Neue',Arial,sans-serif">
  <div style="max-width:600px;margin:40px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1)">
    <div style="background:#1e40af;padding:24px 32px">
      <p style="margin:0;color:#fff;font-size:13px;opacity:.8">ESCMS 在庫アラート</p>
      <h1 style="margin:8px 0 0;color:#fff;font-size:22px;font-weight:700">低在庫のご通知</h1>
    </div>
    <div style="padding:32px">
      <p style="color:#374151;margin:0 0 16px">
        <strong>${escHtml(orgName)}</strong> の以下の商品が低在庫状態です。補充をご検討ください。
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:14px">
        <thead>
          <tr style="background:#f3f4f6">
            <th style="padding:10px 12px;text-align:left;color:#6b7280;font-weight:600">商品名</th>
            <th style="padding:10px 12px;text-align:left;color:#6b7280;font-weight:600">SKU</th>
            <th style="padding:10px 12px;text-align:right;color:#6b7280;font-weight:600">現在庫</th>
            <th style="padding:10px 12px;text-align:right;color:#6b7280;font-weight:600">閾値</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="margin-top:24px">
        <a href="https://escms.repl.co/inventory"
           style="display:inline-block;background:#1e40af;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600">
          在庫管理を開く
        </a>
      </div>
    </div>
    <div style="background:#f9fafb;padding:16px 32px;border-top:1px solid #e5e7eb">
      <p style="margin:0;color:#9ca3af;font-size:12px">
        このメールはESCMSの在庫アラート機能より自動送信されています。
        アラートを無効にするには設定 &gt; 通知設定から変更してください。
      </p>
    </div>
  </div>
</body>
</html>`;
}

function escHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function runOrderSpikeAlertCheck(): Promise<{ checked: number; alerted: number }> {
  let checked = 0;
  let alerted = 0;

  try {
    const orgs = await storage.getOrganizations();

    for (const org of orgs.filter(o => o.isActive)) {
      checked++;
      const notifPref = await getNotificationPreference(org.id, "order_spike_email");
      if (!notifPref) continue;

      const shouldSend = await shouldSendAlert(org.id, "order_spike");
      if (!shouldSend) continue;

      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
      const yesterday = new Date(now.getTime() - 25 * 60 * 60 * 1000);

      const recentOrders = await storage.getOrders({ organizationId: org.id, dateFrom: oneHourAgo.toISOString(), limit: 200 });
      const prevOrders = await storage.getOrders({
        organizationId: org.id,
        dateFrom: yesterday.toISOString(),
        dateTo: oneHourAgo.toISOString(),
        limit: 200,
      });

      const recent = recentOrders.data.length;
      const prev = prevOrders.data.length;
      const spikeRatio = prev > 0 ? recent / prev : 0;

      if (spikeRatio >= 3 && recent >= 5) {
        const orgAdmins = await getOrgAdminEmails(org.id);
        const subject = `[ESCMS] 注文急増アラート: 過去1時間で${recent}件の注文`;
        const bodyHtml = buildOrderSpikeEmailHtml(org.name, recent, prev);
        let sentAny = false;
        for (let i = 0; i < orgAdmins.length; i++) {
          if (i > 0) await sleep(EMAIL_SEND_DELAY_MS);
          try {
            await EmailService.sendEmail(org.id, orgAdmins[i], subject, bodyHtml);
            alerted++;
            sentAny = true;
          } catch {}
        }
        if (sentAny) await recordAlertSent(org.id, "order_spike");
      }

      await sleep(EMAIL_SEND_DELAY_MS);
    }
  } catch (err: any) {
    alertLog.error(`Order spike alert check failed: ${err.message}`);
  }

  return { checked, alerted };
}

function buildOrderSpikeEmailHtml(orgName: string, recent: number, prev: number): string {
  return `<!DOCTYPE html>
<html lang="ja">
<head><meta charset="UTF-8"><title>注文急増アラート</title></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:'Helvetica Neue',Arial,sans-serif">
  <div style="max-width:600px;margin:40px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.1)">
    <div style="background:#d97706;padding:24px 32px">
      <p style="margin:0;color:#fff;font-size:13px;opacity:.8">ESCMS 注文急増アラート</p>
      <h1 style="margin:8px 0 0;color:#fff;font-size:22px;font-weight:700">注文数が急増しています</h1>
    </div>
    <div style="padding:32px">
      <p style="color:#374151;margin:0 0 16px">
        <strong>${escHtml(orgName)}</strong> で過去1時間の注文数が急増しています。
      </p>
      <div style="background:#fef3c7;border:1px solid #fde68a;border-radius:8px;padding:16px;margin-bottom:20px">
        <p style="margin:0;font-size:28px;font-weight:700;color:#92400e;text-align:center">${recent}件</p>
        <p style="margin:4px 0 0;text-align:center;color:#b45309;font-size:13px">過去1時間（前1時間: ${prev}件）</p>
      </div>
      <a href="https://escms.repl.co/orders"
         style="display:inline-block;background:#d97706;color:#fff;padding:12px 24px;border-radius:6px;text-decoration:none;font-size:14px;font-weight:600">
        注文一覧を確認する
      </a>
    </div>
  </div>
</body>
</html>`;
}
