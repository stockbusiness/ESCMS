import nodemailer from "nodemailer";
import { storage } from "../storage";

export class EmailService {
  static async sendEmail(orgId: string, to: string, subject: string, bodyHtml: string, templateId?: string) {
    const smtpSetting = await storage.getSmtpSetting(orgId);
    if (!smtpSetting) {
      throw new Error("SMTP設定が見つかりません");
    }

    const transporter = nodemailer.createTransport({
      host: smtpSetting.host,
      port: smtpSetting.port,
      secure: smtpSetting.secure,
      auth: {
        user: smtpSetting.username,
        pass: smtpSetting.password,
      },
    });

    try {
      await transporter.sendMail({
        from: smtpSetting.fromEmail,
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

      return { success: true };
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

  static async testConnection(orgId: string) {
    const smtpSetting = await storage.getSmtpSetting(orgId);
    if (!smtpSetting) {
      throw new Error("SMTP設定が見つかりません");
    }

    const transporter = nodemailer.createTransport({
      host: smtpSetting.host,
      port: smtpSetting.port,
      secure: smtpSetting.secure,
      auth: {
        user: smtpSetting.username,
        pass: smtpSetting.password,
      },
    });

    await transporter.verify();
    return { success: true };
  }
}
