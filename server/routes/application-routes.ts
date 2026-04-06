import { Router } from "express";
import { z } from "zod";
import rateLimit from "express-rate-limit";
import { storage } from "../storage";
import { requireAuth, requireSystemAdmin } from "../middleware";
import { sendCommitRevEvent } from "../lib/commitrev-helper";
import crypto from "crypto";
import type { Request, Response } from "express";
import { db } from "../db";
import { eq } from "drizzle-orm";
import { commitrevConfigs } from "@shared/schema";
import * as commitrevService from "../services/commitrev-service";

const router = Router();

const applicationFormSchema = z.object({
  companyName: z.string().min(1, "会社名を入力してください"),
  contactName: z.string().min(1, "担当者名を入力してください"),
  email: z.string().email("有効なメールアドレスを入力してください"),
  phone: z.string().optional().nullable(),
  platforms: z.array(z.string()).optional().nullable(),
  monthlyOrderVolume: z.string().optional().nullable(),
  message: z.string().optional().nullable(),
  inquiryType: z.enum(["application", "consultation"]).optional().default("application"),
});


const applicationRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "申し込みの送信回数が上限に達しました。しばらくお待ちください。" },
});

router.post("/applications", applicationRateLimit, async (req, res) => {
  try {
    const parsed = applicationFormSchema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      const firstError = Object.values(errors).flat()[0] || "入力内容を確認してください";
      return res.status(400).json({ error: firstError });
    }

    const application = await storage.createApplication(parsed.data);

    await sendCommitRevEvent("lead_created", `app_${application.id}`, {
      application_id: application.id,
      company_name: application.companyName,
      email: application.email,
    }, { checkEnabledEvents: true });

    try {
      const { EmailService } = await import("../services/email-service");
      const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
      const isConsultation = parsed.data.inquiryType === "consultation";

      const subjectKey = isConsultation ? "autoreply_consultation_subject" : "autoreply_application_subject";
      const bodyKey = isConsultation ? "autoreply_consultation_body" : "autoreply_application_body";

      const customSubject = await storage.getSystemSetting(subjectKey);
      const customBody = await storage.getSystemSetting(bodyKey);

      const defaultSubject = isConsultation
        ? "【ESCMS】ご相談を受け付けました"
        : "【ESCMS】お申し込みを受け付けました";
      const heading = isConsultation ? "ご相談の受付完了" : "お申し込みの受付完了";
      const typeLabel = isConsultation ? "ご相談" : "お申し込み";

      const variables: Record<string, string> = {
        "{{担当者名}}": esc(application.contactName),
        "{{会社名}}": esc(application.companyName),
        "{{メールアドレス}}": esc(application.email),
        "{{電話番号}}": application.phone ? esc(application.phone) : "",
        "{{受付番号}}": esc(application.id),
        "{{種別}}": typeLabel,
      };

      const replaceVars = (text: string) => {
        let result = text;
        for (const [key, value] of Object.entries(variables)) {
          result = result.replace(new RegExp(key.replace(/[{}]/g, '\\$&'), 'g'), value);
        }
        return result;
      };

      const subject = customSubject?.value ? replaceVars(customSubject.value) : defaultSubject;

      const defaultBody = `
        <div style="font-family: 'Helvetica Neue', Arial, 'Hiragino Kaku Gothic ProN', 'Hiragino Sans', Meiryo, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <div style="background: #2563eb; padding: 24px; border-radius: 8px 8px 0 0;">
            <h1 style="color: #fff; margin: 0; font-size: 20px;">ESCMS</h1>
            <p style="color: #dbeafe; margin: 4px 0 0; font-size: 12px;">Ecommerce Strategic Control Management System</p>
          </div>
          <div style="padding: 32px 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
            <h2 style="margin: 0 0 16px; font-size: 18px;">${heading}</h2>
            <p>${esc(application.contactName)} 様</p>
            <p>この度は${typeLabel}いただき、誠にありがとうございます。<br>以下の内容で受け付けいたしました。</p>
            <div style="background: #f9fafb; padding: 16px; border-radius: 8px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr><td style="padding: 6px 0; color: #6b7280; width: 120px;">受付番号</td><td style="padding: 6px 0; font-weight: 600;">${esc(application.id)}</td></tr>
                <tr><td style="padding: 6px 0; color: #6b7280;">会社名</td><td style="padding: 6px 0;">${esc(application.companyName)}</td></tr>
                <tr><td style="padding: 6px 0; color: #6b7280;">ご担当者名</td><td style="padding: 6px 0;">${esc(application.contactName)}</td></tr>
                <tr><td style="padding: 6px 0; color: #6b7280;">メールアドレス</td><td style="padding: 6px 0;">${esc(application.email)}</td></tr>
                ${application.phone ? `<tr><td style="padding: 6px 0; color: #6b7280;">電話番号</td><td style="padding: 6px 0;">${esc(application.phone)}</td></tr>` : ""}
              </table>
            </div>
            <p style="font-size: 14px;">担当者より<strong>2営業日以内</strong>にご連絡いたします。<br>しばらくお待ちくださいますようお願いいたします。</p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
            <p style="font-size: 12px; color: #9ca3af; margin: 0;">
              このメールはESCMSの${typeLabel}フォームから自動送信されています。<br>
              お心当たりのない場合は、本メールを破棄してください。
            </p>
          </div>
        </div>`;

      const bodyHtml = customBody?.value ? replaceVars(customBody.value) : defaultBody;

      await EmailService.sendSystemEmail(application.email, subject, bodyHtml);
    } catch (err) {
      console.error("Auto-reply email failed (non-critical):", err);
    }

    res.status(201).json(application);
  } catch (error) {
    console.error("Failed to create application:", error);
    res.status(500).json({ error: "申し込みの送信に失敗しました" });
  }
});

router.get("/admin/applications", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const status = req.query.status as string | undefined;
    const applications = await storage.getApplications(status ? { status } : undefined);
    res.json(applications);
  } catch (error) {
    console.error("Failed to fetch applications:", error);
    res.status(500).json({ error: "申し込み一覧の取得に失敗しました" });
  }
});

router.get("/admin/applications/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const application = await storage.getApplicationById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: "申し込みが見つかりません" });
    }
    res.json(application);
  } catch (error) {
    console.error("Failed to fetch application:", error);
    res.status(500).json({ error: "申し込み詳細の取得に失敗しました" });
  }
});

router.patch("/admin/applications/:id", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const updateSchema = z.object({
      status: z.enum(["applied", "meeting_scheduled", "contracted", "rejected"]).optional(),
      meetingNote: z.string().optional().nullable(),
      meetingDate: z.string().optional().nullable(),
      rejectedReason: z.string().optional().nullable(),
    });

    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "入力内容を確認してください" });
    }

    const updateData: any = { ...parsed.data };
    if (parsed.data.meetingDate) {
      updateData.meetingDate = new Date(parsed.data.meetingDate);
    }
    if (parsed.data.status === "rejected") {
      updateData.rejectedAt = new Date();
    }

    const application = await storage.updateApplication(req.params.id, updateData);
    if (!application) {
      return res.status(404).json({ error: "申し込みが見つかりません" });
    }
    res.json(application);
  } catch (error) {
    console.error("Failed to update application:", error);
    res.status(500).json({ error: "申し込みの更新に失敗しました" });
  }
});

router.post("/admin/applications/:id/contract", requireAuth, requireSystemAdmin, async (req, res) => {
  try {
    const application = await storage.getApplicationById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: "申し込みが見つかりません" });
    }

    if (application.status === "contracted") {
      return res.status(400).json({ error: "この申し込みは既に成約済みです" });
    }

    const existingUser = await storage.getUserByEmail(application.email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ error: "このメールアドレスは既にアカウントが存在します" });
    }

    const org = await storage.createOrganization({
      name: application.companyName,
    });

    const tempPassword = crypto.randomBytes(12).toString("base64url");
    const bcrypt = await import("bcrypt");
    const hashedPassword = await bcrypt.hash(tempPassword, 10);

    const nameParts = application.contactName.split(/\s+/);
    const lastName = nameParts[0] || application.contactName;
    const firstName = nameParts.slice(1).join(" ") || "";

    const newUser = await storage.createUser({
      email: application.email.toLowerCase(),
      password: hashedPassword,
      firstName: firstName || lastName,
      lastName: lastName,
    });

    await storage.addMember({
      organizationId: org.id,
      userId: newUser.id,
      role: "org_admin",
    });

    await storage.updateApplication(req.params.id, {
      status: "contracted",
      contractedAt: new Date(),
      createdUserId: newUser.id,
      createdOrgId: org.id,
    } as any);

    let emailSent = false;
    try {
      const smtpSetting = await storage.getSmtpSetting(org.id);
      if (smtpSetting) {
        const { EmailService } = await import("../services/email-service");
        const loginUrl = `${req.protocol}://${req.get("host")}/auth`;
        await EmailService.sendEmail(
          org.id,
          application.email,
          "【ESCMS】アカウントが作成されました",
          `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>ESCMSへようこそ</h2>
            <p>${application.contactName} 様</p>
            <p>ESCMSのアカウントが作成されました。以下の情報でログインしてください。</p>
            <div style="background: #f5f5f5; padding: 16px; border-radius: 8px; margin: 16px 0;">
              <p><strong>メールアドレス:</strong> ${application.email}</p>
              <p><strong>初期パスワード:</strong> ${tempPassword}</p>
            </div>
            <p>ログイン後、パスワードを変更してください。</p>
            <p><a href="${loginUrl}" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: white; text-decoration: none; border-radius: 8px;">ログインする</a></p>
          </div>
          `,
        );
        emailSent = true;
      }
    } catch (err) {
      console.error("Failed to send invitation email:", err);
    }

    await sendCommitRevEvent("contract_signed", `contract_${application.id}`, {
      application_id: application.id,
      company_name: application.companyName,
      email: application.email,
      organization_id: org.id,
      user_id: newUser.id,
    }, { checkEnabledEvents: true });

    res.json({
      success: true,
      emailSent,
      tempPassword: emailSent ? undefined : tempPassword,
      userId: newUser.id,
      organizationId: org.id,
      message: emailSent
        ? "アカウントを作成し、招待メールを送信しました"
        : "アカウントを作成しました。招待メールの送信にはSMTP設定が必要です。",
    });
  } catch (error) {
    console.error("Failed to contract application:", error);
    res.status(500).json({ error: "成約処理に失敗しました" });
  }
});

const registerRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "登録の試行回数が上限に達しました。しばらくお待ちください。" },
});

const registerSchema = z.object({
  businessType: z.enum(["corporation", "individual"], { required_error: "事業形態を選択してください" }),
  companyName: z.string().min(1, "会社名・屋号を入力してください"),
  lastName: z.string().min(1, "姓を入力してください"),
  firstName: z.string().min(1, "名を入力してください"),
  email: z.string().email("有効なメールアドレスを入力してください"),
  password: z.string().min(8, "パスワードは8文字以上で入力してください"),
  phone: z.string().min(1, "電話番号を入力してください"),
  platforms: z.array(z.string()).min(1, "利用中のECプラットフォームを1つ以上選択してください"),
  storeUrls: z.array(z.string().url("有効なURLを入力してください")).min(1, "店舗URLを1件以上入力してください"),
  monthlyRevenue: z.string().min(1, "月商規模を選択してください"),
  isEcOperator: z.literal(true, { errorMap: () => ({ message: "ECサイトを運営している事業者であることを確認してください" }) }),
  agreeToTerms: z.literal(true, { errorMap: () => ({ message: "利用規約・プライバシーポリシーへの同意が必要です" }) }),
  ref: z.string().optional(),
});

router.post("/public/register", registerRateLimit, async (req: Request, res: Response) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      const firstError = Object.values(errors).flat()[0] || "入力内容を確認してください";
      return res.status(400).json({ error: firstError });
    }
    const data = parsed.data;

    const existingUser = await storage.getUserByEmail(data.email.toLowerCase());
    if (existingUser) {
      return res.status(400).json({ error: "このメールアドレスは既に登録されています" });
    }

    const bcrypt = await import("bcrypt");
    const hashedPassword = await bcrypt.hash(data.password, 10);

    const org = await storage.createOrganization({ name: data.companyName });

    const newUser = await storage.createUser({
      email: data.email.toLowerCase(),
      password: hashedPassword,
      firstName: data.firstName,
      lastName: data.lastName,
    });

    await storage.addMember({
      organizationId: org.id,
      userId: newUser.id,
      role: "org_admin",
    });

    // メール確認トークン生成・保存
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationTokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await storage.updateUserEmailVerification(newUser.id, {
      emailVerificationToken: verificationToken,
      emailVerificationTokenExpiresAt: verificationTokenExpiresAt,
    });

    const storeUrlsText = data.storeUrls.join(", ");
    const businessTypeLabel = data.businessType === "corporation" ? "法人" : "個人事業主";
    const summaryMessage = `【直接登録】事業形態: ${businessTypeLabel} / 月商: ${data.monthlyRevenue} / 店舗URL: ${storeUrlsText}`;

    const application = await storage.createApplication({
      companyName: data.companyName,
      contactName: `${data.lastName} ${data.firstName}`,
      email: data.email.toLowerCase(),
      phone: data.phone,
      platforms: data.platforms,
      monthlyOrderVolume: data.monthlyRevenue,
      message: summaryMessage,
      inquiryType: "direct_register",
    });

    await storage.updateApplication(application.id, {
      status: "contracted",
      contractedAt: new Date(),
      createdUserId: newUser.id,
      createdOrgId: org.id,
    });

    let emailSendFailed = false;
    try {
      const { EmailService } = await import("../services/email-service");
      const verifyUrl = `${req.protocol}://${req.get("host")}/verify-email?token=${verificationToken}`;
      const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      await EmailService.sendSystemEmail(
        data.email,
        "【ESCMS】メールアドレスの確認",
        `<div style="font-family: 'Helvetica Neue', Arial, 'Hiragino Kaku Gothic ProN', Meiryo, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <div style="background: #2563eb; padding: 24px; border-radius: 8px 8px 0 0;">
            <h1 style="color: #fff; margin: 0; font-size: 20px;">ESCMS</h1>
            <p style="color: #dbeafe; margin: 4px 0 0; font-size: 12px;">Ecommerce Strategic Control Management System</p>
          </div>
          <div style="padding: 32px 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
            <h2 style="margin: 0 0 16px; font-size: 18px;">メールアドレスの確認</h2>
            <p>${esc(data.lastName)} ${esc(data.firstName)} 様</p>
            <p>ESCMSにご登録いただきありがとうございます。<br>以下のボタンをクリックしてメールアドレスを確認してください。</p>
            <p style="margin: 28px 0;">
              <a href="${verifyUrl}" style="display: inline-block; padding: 14px 28px; background: #2563eb; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">
                メールアドレスを確認する
              </a>
            </p>
            <p style="font-size: 13px; color: #6b7280;">このリンクは24時間有効です。</p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
            <p style="font-size: 12px; color: #9ca3af; margin: 0;">このメールはESCMSの登録フォームから自動送信されています。</p>
          </div>
        </div>`,
      );
    } catch (emailErr) {
      console.error("Registration verification email failed (non-critical):", emailErr);
      emailSendFailed = true;
    }

    await sendCommitRevEvent("activation", `reg_${newUser.id}`, {
      company_name: data.companyName,
      email: data.email,
      organization_id: org.id,
      user_id: newUser.id,
      ref: data.ref || null,
    }, { checkEnabledEvents: true });

    req.session.regenerate((err) => {
      if (err) {
        console.error("Session regeneration error:", err);
        return res.status(500).json({ error: "登録に失敗しました" });
      }
      req.session.userId = newUser.id;
      req.session.save((saveErr) => {
        if (saveErr) {
          console.error("Session save error:", saveErr);
          return res.status(500).json({ error: "登録に失敗しました" });
        }
        const { password: _, ...userWithoutPassword } = newUser;
        res.status(201).json({ ...userWithoutPassword, emailSendFailed });
      });
    });
  } catch (error) {
    console.error("Failed to register:", error);
    res.status(500).json({ error: "登録に失敗しました" });
  }
});

const commitrevTrackRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "リクエストが多すぎます。しばらくお待ちください。" },
});

router.post("/public/commitrev-track", commitrevTrackRateLimit, async (req: Request, res: Response) => {
  try {
    const { token, landing_url } = req.body;
    if (!token || typeof token !== "string") {
      return res.status(400).json({ error: "tokenは必須です" });
    }

    const activeConfig = await db.query.commitrevConfigs.findFirst({
      where: eq(commitrevConfigs.isActive, true),
    });
    if (!activeConfig) {
      return res.json({ success: false, reason: "no_active_config" });
    }

    const result = await commitrevService.sendTrack(activeConfig.organizationId, {
      token,
      landing_url: typeof landing_url === "string" ? landing_url : undefined,
    });

    return res.json(result);
  } catch (error) {
    console.error("Failed to send CommitRev track:", error);
    return res.status(500).json({ error: "トラッキング送信に失敗しました" });
  }
});

export default router;
