import nodemailer from "nodemailer";
import { storage } from "../storage";
import { decryptToken } from "../encryption";

async function getSmtpConfig(orgId: string) {
  const smtpSetting = await storage.getSmtpSetting(orgId);
  if (smtpSetting && smtpSetting.isActive) {
    return {
      host: smtpSetting.host,
      port: smtpSetting.port,
      secure: smtpSetting.secure,
      username: smtpSetting.username,
      password: decryptToken(smtpSetting.password) ?? smtpSetting.password,
      fromEmail: smtpSetting.fromEmail,
      fromName: smtpSetting.fromName,
      source: "tenant" as const,
    };
  }

  const host = await storage.getSystemSetting("smtp_host");
  const port = await storage.getSystemSetting("smtp_port");
  const secure = await storage.getSystemSetting("smtp_secure");
  const username = await storage.getSystemSetting("smtp_username");
  const password = await storage.getSystemSetting("smtp_password");
  const fromEmail = await storage.getSystemSetting("smtp_from_email");
  const fromName = await storage.getSystemSetting("smtp_from_name");

  if (host?.value && username?.value && password?.value) {
    return {
      host: host.value,
      port: port?.value ? parseInt(port.value) : 587,
      secure: secure?.value === "true",
      username: username.value,
      password: decryptToken(password.value),
      fromEmail: fromEmail?.value || username.value,
      fromName: fromName?.value || "ESCMS",
      source: "system" as const,
    };
  }

  return null;
}

export class EmailService {
  static async sendEmail(orgId: string, to: string, subject: string, bodyHtml: string, templateId?: string) {
    const config = await getSmtpConfig(orgId);
    if (!config) {
      throw new Error("SMTP設定が見つかりません。システム管理者にデフォルトSMTPの設定を依頼するか、組織のSMTP設定を行ってください。");
    }

    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.username,
        pass: config.password,
      },
    } as any);

    try {
      await transporter.sendMail({
        from: config.fromName ? `"${config.fromName}" <${config.fromEmail}>` : config.fromEmail,
        to,
        subject,
        html: bodyHtml,
      });

      await storage.createEmailLog({
        organizationId: orgId,
        templateId: templateId || null,
        toEmail: to,
        subject,
        status: "sent",
        errorMessage: null,
      });

      return { success: true, source: config.source };
    } catch (error: any) {
      await storage.createEmailLog({
        organizationId: orgId,
        templateId: templateId || null,
        toEmail: to,
        subject,
        status: "failed",
        errorMessage: error.message,
      });

      throw error;
    }
  }

  static async sendTemplateEmail(orgId: string, to: string, templateId: string, variables: Record<string, string>) {
    const template = await storage.getEmailTemplate(templateId);
    if (!template) {
      throw new Error("テンプレートが見つかりません");
    }

    let subject = template.subject;
    let bodyHtml = template.bodyHtml;

    for (const [key, value] of Object.entries(variables)) {
      const placeholder = `{{${key}}}`;
      subject = subject.replace(new RegExp(placeholder.replace(/[{}]/g, '\\$&'), 'g'), value);
      bodyHtml = bodyHtml.replace(new RegExp(placeholder.replace(/[{}]/g, '\\$&'), 'g'), value);
    }

    return this.sendEmail(orgId, to, subject, bodyHtml, templateId);
  }

  static async sendSystemEmail(to: string, subject: string, bodyHtml: string) {
    const { decryptToken } = await import("../encryption");
    const host = await storage.getSystemSetting("smtp_host");
    const port = await storage.getSystemSetting("smtp_port");
    const secure = await storage.getSystemSetting("smtp_secure");
    const username = await storage.getSystemSetting("smtp_username");
    const password = await storage.getSystemSetting("smtp_password");
    const fromEmail = await storage.getSystemSetting("smtp_from_email");
    const fromName = await storage.getSystemSetting("smtp_from_name");

    if (!host?.value || !username?.value || !password?.value) {
      return { success: false, reason: "no_smtp" };
    }

    const transporter = nodemailer.createTransport({
      host: host.value,
      port: port?.value ? parseInt(port.value) : 587,
      secure: secure?.value === "true",
      auth: {
        user: username.value,
        pass: decryptToken(password.value),
      },
    } as any);

    try {
      const from = fromName?.value
        ? `"${fromName.value}" <${fromEmail?.value || username.value}>`
        : fromEmail?.value || username.value;
      await transporter.sendMail({ from, to, subject, html: bodyHtml });
      return { success: true };
    } catch (error: any) {
      console.error("System email send failed:", error.message);
      return { success: false, reason: error.message };
    }
  }

  static async testConnection(orgId: string) {
    const config = await getSmtpConfig(orgId);
    if (!config) {
      throw new Error("SMTP設定が見つかりません");
    }

    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.username,
        pass: config.password,
      },
    } as any);

    await transporter.verify();
    return { success: true, source: config.source };
  }
}
