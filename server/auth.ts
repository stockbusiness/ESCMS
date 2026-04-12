import type { Express, Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import bcrypt from "bcrypt";
import crypto from "crypto";
import { z } from "zod";
import { db } from "./db";
import { storage } from "./storage";
import { users, organizationMembers, loginAttempts as loginAttemptsTable } from "@shared/schema";
import { eq, and, isNull, gt, lt } from "drizzle-orm";
import { registerSchema, loginSchema, changePasswordSchema, resetPasswordSchema, passwordResetTokens, type User } from "@shared/models/auth";
import * as OTPAuth from "otpauth";
import { encryptToken, decryptToken } from "./encryption";
import { getSecretBase32, validateTOTPCode, hashBackupCode } from "./lib/totp-utils";

const PgSession = connectPgSimple(session);

declare module "express-session" {
  interface SessionData {
    userId: string;
    totpPendingUserId: string;
  }
}

// In-memory TOTP rate limiter: max 5 failed attempts per 15 min per pending session
const totpFailures = new Map<string, { count: number; resetAt: number }>();

function checkTotpRateLimit(pendingUserId: string): { allowed: boolean; remainingSeconds?: number } {
  const now = Date.now();
  const entry = totpFailures.get(pendingUserId);
  if (!entry || now > entry.resetAt) {
    return { allowed: true };
  }
  if (entry.count >= 5) {
    return { allowed: false, remainingSeconds: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

function recordTotpFailure(pendingUserId: string): void {
  const now = Date.now();
  const entry = totpFailures.get(pendingUserId);
  if (!entry || now > entry.resetAt) {
    totpFailures.set(pendingUserId, { count: 1, resetAt: now + 15 * 60 * 1000 });
  } else {
    entry.count++;
  }
}

function clearTotpFailures(pendingUserId: string): void {
  totpFailures.delete(pendingUserId);
}

const TRUSTED_DEVICE_COOKIE = "__td";
const TRUSTED_DEVICE_MAX_AGE = 30 * 24 * 60 * 60 * 1000;

function createTrustedDeviceToken(userId: string): string {
  const rand = crypto.randomBytes(32).toString("hex");
  const payload = `${userId}:${rand}`;
  try {
    return encryptToken(payload) ?? Buffer.from(payload).toString("base64");
  } catch {
    return Buffer.from(payload).toString("base64");
  }
}

function parseTrustedDeviceToken(token: string): string | null {
  try {
    const decrypted = decryptToken(token);
    const payload = decrypted ?? Buffer.from(token, "base64").toString();
    const [userId] = payload.split(":");
    return userId || null;
  } catch {
    return null;
  }
}

function parseCookieHeader(req: any, name: string): string | undefined {
  const header: string = req.headers?.cookie || "";
  for (const part of header.split(";")) {
    const [k, ...rest] = part.trim().split("=");
    if (k?.trim() === name) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

function isTrustedDevice(req: any, userId: string): boolean {
  const cookie = req.cookies?.[TRUSTED_DEVICE_COOKIE] ?? parseCookieHeader(req, TRUSTED_DEVICE_COOKIE);
  if (!cookie) return false;
  try {
    const tokenUserId = parseTrustedDeviceToken(cookie);
    return tokenUserId === userId;
  } catch {
    return false;
  }
}

declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
  }
}

const SALT_ROUNDS = 12;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;

async function checkRateLimit(email: string): Promise<{ allowed: boolean; remainingAttempts: number; lockoutSeconds?: number }> {
  const now = new Date();
  const [record] = await db.select().from(loginAttemptsTable).where(eq(loginAttemptsTable.email, email)).limit(1);

  if (!record) {
    return { allowed: true, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }

  if (record.lockedUntil && now < record.lockedUntil) {
    const lockoutSeconds = Math.ceil((record.lockedUntil.getTime() - now.getTime()) / 1000);
    return { allowed: false, remainingAttempts: 0, lockoutSeconds };
  }

  const timeSinceLastAttempt = now.getTime() - record.lastAttempt.getTime();
  if (timeSinceLastAttempt > ATTEMPT_WINDOW_MS) {
    await db.delete(loginAttemptsTable).where(eq(loginAttemptsTable.email, email));
    return { allowed: true, remainingAttempts: MAX_LOGIN_ATTEMPTS };
  }

  return { allowed: true, remainingAttempts: Math.max(0, MAX_LOGIN_ATTEMPTS - record.count) };
}

async function recordFailedAttempt(email: string): Promise<void> {
  const now = new Date();
  const [existing] = await db.select().from(loginAttemptsTable).where(eq(loginAttemptsTable.email, email)).limit(1);

  if (existing) {
    const newCount = existing.count + 1;
    const lockedUntil = newCount >= MAX_LOGIN_ATTEMPTS ? new Date(now.getTime() + LOCKOUT_DURATION_MS) : null;
    await db.update(loginAttemptsTable)
      .set({ count: newCount, lastAttempt: now, lockedUntil })
      .where(eq(loginAttemptsTable.email, email));
  } else {
    await db.insert(loginAttemptsTable).values({ email, count: 1, lastAttempt: now });
  }
}

async function clearAttempts(email: string): Promise<void> {
  await db.delete(loginAttemptsTable).where(eq(loginAttemptsTable.email, email));
}

setInterval(async () => {
  try {
    const cutoff = new Date(Date.now() - ATTEMPT_WINDOW_MS * 2);
    await db.delete(loginAttemptsTable).where(lt(loginAttemptsTable.lastAttempt, cutoff));
  } catch {}
}, 60 * 60 * 1000);

export function setupAuth(app: Express) {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) {
    throw new Error("SESSION_SECRET environment variable is required");
  }

  // Trust proxy in production (Replit deployments are behind a proxy)
  if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  const isProduction = process.env.NODE_ENV === "production";
  app.use(
    session({
      store: new PgSession({
        conString: process.env.DATABASE_URL,
        tableName: "sessions",
        createTableIfMissing: true,
        pruneSessionInterval: 60 * 60,
        ttl: 8 * 60 * 60,
      }),
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      name: "__esid",
      cookie: {
        secure: isProduction,
        httpOnly: true,
        maxAge: 8 * 60 * 60 * 1000,
        sameSite: isProduction ? "strict" : "lax",
      },
    })
  );

  // Middleware to load user from session
  app.use(async (req: Request, res: Response, next: NextFunction) => {
    if (req.session.userId) {
      const user = await db.query.users.findFirst({
        where: eq(users.id, req.session.userId),
      });
      if (user) {
        req.user = user;
      }
    }
    next();
  });
}

export function registerAuthRoutes(app: Express) {
  // Register new user - DISABLED for external users
  // Users must be created by system administrators through the admin panel
  app.post("/api/auth/register", async (req, res) => {
    return res.status(403).json({ 
      error: "新規登録は無効になっています。管理者にお問い合わせください。" 
    });
  });

  // Login
  app.post("/api/auth/login", async (req, res) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ 
          error: "入力内容を確認してください",
          details: parsed.error.flatten().fieldErrors 
        });
      }

      const { email, password } = parsed.data;
      const rateLimitKey = email.toLowerCase();

      const rateCheck = await checkRateLimit(rateLimitKey);
      if (!rateCheck.allowed) {
        return res.status(429).json({
          error: `ログイン試行回数が上限に達しました。${Math.ceil((rateCheck.lockoutSeconds || 0) / 60)}分後に再試行してください。`,
          lockoutSeconds: rateCheck.lockoutSeconds,
        });
      }

      const user = await db.query.users.findFirst({
        where: eq(users.email, rateLimitKey),
      });

      if (!user) {
        await recordFailedAttempt(rateLimitKey);
        return res.status(401).json({ error: "メールアドレスまたはパスワードが正しくありません" });
      }

      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        await recordFailedAttempt(rateLimitKey);
        const updated = await checkRateLimit(rateLimitKey);
        const msg = updated.remainingAttempts <= 2
          ? `メールアドレスまたはパスワードが正しくありません（残り${updated.remainingAttempts}回）`
          : "メールアドレスまたはパスワードが正しくありません";
        return res.status(401).json({ error: msg });
      }

      await clearAttempts(rateLimitKey);

      // Check if TOTP is enabled — skip if device is trusted
      if (user.totpEnabled === "true" && user.totpSecret && !isTrustedDevice(req, user.id)) {
        // Set pending TOTP state — session not fully established yet
        req.session.regenerate((err) => {
          if (err) return res.status(500).json({ error: "ログインに失敗しました" });
          req.session.totpPendingUserId = user.id;
          req.session.save((saveErr) => {
            if (saveErr) return res.status(500).json({ error: "ログインに失敗しました" });
            res.json({ totpRequired: true });
          });
        });
        return;
      }

      // Regenerate session to prevent session fixation
      req.session.regenerate((err) => {
        if (err) {
          console.error("Session regeneration error:", err);
          return res.status(500).json({ error: "ログインに失敗しました" });
        }
        
        req.session.userId = user.id;
        req.session.save((saveErr) => {
          if (saveErr) {
            console.error("Session save error:", saveErr);
            return res.status(500).json({ error: "ログインに失敗しました" });
          }
          
          // Return user without password
          const { password: _, ...userWithoutPassword } = user;
          res.json(userWithoutPassword);
        });
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ error: "ログインに失敗しました" });
    }
  });

  // TOTP verification during login (no requireAuth — uses pending session state)
  app.post("/api/auth/totp/verify-login", async (req, res) => {
    try {
      const pendingUserId = req.session.totpPendingUserId;
      if (!pendingUserId) {
        return res.status(400).json({ error: "ログインセッションが見つかりません。再度ログインしてください" });
      }

      // Rate limiting
      const rateCheck = checkTotpRateLimit(pendingUserId);
      if (!rateCheck.allowed) {
        const mins = Math.ceil((rateCheck.remainingSeconds || 0) / 60);
        return res.status(429).json({ error: `認証試行回数が上限に達しました。${mins}分後に再試行してください` });
      }

      const { code, rememberDevice, isBackupCode } = req.body as {
        code: string;
        rememberDevice?: boolean;
        isBackupCode?: boolean;
      };

      if (!code) {
        return res.status(400).json({ error: "認証コードを入力してください" });
      }

      const user = await db.query.users.findFirst({ where: eq(users.id, pendingUserId) });
      if (!user?.totpSecret || user.totpEnabled !== "true") {
        return res.status(400).json({ error: "2FAが設定されていません" });
      }

      let codeValid = false;

      if (isBackupCode) {
        // Backup code validation
        if (!user.totpBackupCodes) {
          recordTotpFailure(pendingUserId);
          return res.status(401).json({ error: "バックアップコードが設定されていません" });
        }
        const storedCodes: string[] = JSON.parse(user.totpBackupCodes);
        const codeHash = hashBackupCode(code.replace(/\s/g, ""));
        const idx = storedCodes.indexOf(codeHash);
        if (idx !== -1) {
          codeValid = true;
          storedCodes.splice(idx, 1);
          await db.update(users)
            .set({ totpBackupCodes: JSON.stringify(storedCodes), updatedAt: new Date() })
            .where(eq(users.id, user.id));
        }
      } else {
        // TOTP code validation
        if (!/^\d{6}$/.test(code)) {
          recordTotpFailure(pendingUserId);
          return res.status(400).json({ error: "6桁の認証コードを入力してください" });
        }
        const secretBase32 = getSecretBase32(user);
        if (secretBase32) {
          codeValid = validateTOTPCode(secretBase32, user.email, code);
        }
      }

      if (!codeValid) {
        recordTotpFailure(pendingUserId);
        const entry = totpFailures.get(pendingUserId);
        const remaining = entry ? Math.max(0, 5 - entry.count) : 4;
        return res.status(401).json({
          error: `認証コードが正しくありません（残り${remaining}回）`,
        });
      }

      clearTotpFailures(pendingUserId);

      // TOTP verified — complete the session
      req.session.regenerate((err) => {
        if (err) return res.status(500).json({ error: "ログインに失敗しました" });
        req.session.userId = user.id;
        req.session.save((saveErr) => {
          if (saveErr) return res.status(500).json({ error: "ログインに失敗しました" });

          // Set trusted device cookie if requested
          if (rememberDevice) {
            const token = createTrustedDeviceToken(user.id);
            const isProduction = process.env.NODE_ENV === "production" || process.env.REPLIT_DEPLOYMENT === "1";
            res.cookie(TRUSTED_DEVICE_COOKIE, token, {
              httpOnly: true,
              secure: isProduction,
              maxAge: TRUSTED_DEVICE_MAX_AGE,
              sameSite: isProduction ? "strict" : "lax",
              path: "/",
            });
          }

          const { password: _, ...userWithoutPassword } = user;
          res.json(userWithoutPassword);
        });
      });
    } catch (error) {
      console.error("TOTP verify-login error:", error);
      res.status(500).json({ error: "認証に失敗しました" });
    }
  });

  // Logout
  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ error: "ログアウトに失敗しました" });
      }
      res.clearCookie("__esid");
      res.clearCookie("__td");
      res.json({ success: true });
    });
  });

  // Get current user
  app.get("/api/auth/user", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "認証が必要です" });
    }
    // Exclude password from response
    const { password, ...userWithoutPassword } = req.user as User;
    try {
      const memberships = await storage.getMembershipsByUser(userWithoutPassword.id);
      const orgId = memberships[0]?.organizationId;
      const org = orgId ? await storage.getOrganization(orgId) : null;
      res.json({
        ...userWithoutPassword,
        organizationId: orgId || null,
        onboardingCompletedAt: org?.onboardingCompletedAt || null,
      });
    } catch {
      res.json({ ...userWithoutPassword, organizationId: null, onboardingCompletedAt: null });
    }
  });

  // Update profile (name)
  app.patch("/api/auth/profile", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "認証が必要です" });
    }
    try {
      const profileSchema = z.object({
        firstName: z.string().max(50).optional(),
        lastName: z.string().max(50).optional(),
      });
      const parsed = profileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "入力内容を確認してください" });
      }
      const currentUser = req.user as User;
      const updated = await storage.updateUser(currentUser.id, parsed.data);
      if (!updated) {
        return res.status(404).json({ error: "ユーザーが見つかりません" });
      }
      const { password, ...userWithoutPassword } = updated;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error("Profile update error:", error);
      res.status(500).json({ error: "プロフィールの更新に失敗しました" });
    }
  });

  // Change password
  app.post("/api/auth/change-password", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "認証が必要です" });
    }

    try {
      const parsed = changePasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        const errors = parsed.error.flatten();
        const fieldError = Object.values(errors.fieldErrors).flat()[0];
        const formError = errors.formErrors[0];
        return res.status(400).json({ 
          error: fieldError || formError || "入力内容を確認してください"
        });
      }

      const { currentPassword, newPassword } = parsed.data;

      // Get current user with password
      const currentUser = req.user as User;
      const user = await db.query.users.findFirst({
        where: eq(users.id, currentUser.id),
      });

      if (!user) {
        return res.status(404).json({ error: "ユーザーが見つかりません" });
      }

      // Verify current password
      const isValid = await bcrypt.compare(currentPassword, user.password);
      if (!isValid) {
        return res.status(400).json({ error: "現在のパスワードが正しくありません" });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

      // Update password
      await db.update(users)
        .set({ password: hashedPassword, updatedAt: new Date() })
        .where(eq(users.id, user.id));

      res.json({ success: true, message: "パスワードを変更しました" });
    } catch (error) {
      console.error("Password change error:", error);
      res.status(500).json({ error: "パスワードの変更に失敗しました" });
    }
  });

  app.post("/api/auth/request-reset", async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ error: "メールアドレスを入力してください" });
      }

      const user = await db.query.users.findFirst({
        where: eq(users.email, email.toLowerCase()),
      });

      res.json({ success: true, message: "メールアドレスが登録済みの場合、パスワードリセット用のリンクをお送りします。" });

      if (user) {
        const token = crypto.randomBytes(32).toString("hex");
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

        await db.insert(passwordResetTokens).values({
          userId: user.id,
          token,
          expiresAt,
        });

        const resetUrl = `${req.protocol}://${req.get("host")}/reset-password?token=${token}`;
        const subject = "[ESCMS] パスワードリセットのご案内";
        const bodyHtml = `
          <h2>パスワードリセットのご案内</h2>
          <p>${user.lastName || ""}${user.firstName || ""} 様</p>
          <p>パスワードリセットのリクエストを受け付けました。</p>
          <p>以下のリンクをクリックして、新しいパスワードを設定してください。</p>
          <p><a href="${resetUrl}" style="background:#2563eb;color:white;padding:12px 24px;border-radius:6px;text-decoration:none;display:inline-block;margin:16px 0;">パスワードをリセットする</a></p>
          <p style="color:#6b7280;font-size:14px;">このリンクは24時間有効です。</p>
          <p style="color:#6b7280;font-size:14px;">このメールに心当たりがない場合は、無視してください。</p>
        `;

        const { EmailService } = await import("./services/email-service");
        EmailService.sendSystemEmail(user.email, subject, bodyHtml).catch((err: any) => {
          console.warn("Password reset email could not be sent:", err?.message || err);
        });
      }
    } catch (error) {
      console.error("Password reset request error:", error);
      res.status(500).json({ error: "リセット要求の処理に失敗しました" });
    }
  });

  app.post("/api/auth/admin-reset", async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ error: "認証が必要です" });
    }

    try {
      const currentUser = req.user as User;
      const adminMember = await db.query.organizationMembers.findFirst({
        where: and(
          eq(organizationMembers.userId, currentUser.id),
          eq(organizationMembers.role, "system_admin")
        ),
      });

      if (!adminMember) {
        return res.status(403).json({ error: "管理者権限が必要です" });
      }

      const { userId } = req.body;
      if (!userId) {
        return res.status(400).json({ error: "ユーザーIDが必要です" });
      }

      const targetUser = await db.query.users.findFirst({
        where: eq(users.id, userId),
      });

      if (!targetUser) {
        return res.status(404).json({ error: "ユーザーが見つかりません" });
      }

      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await db.insert(passwordResetTokens).values({
        userId,
        token,
        expiresAt,
      });

      const resetUrl = `/reset-password?token=${token}`;
      res.json({ success: true, resetUrl, token, expiresIn: "24時間" });
    } catch (error) {
      console.error("Admin reset error:", error);
      res.status(500).json({ error: "リセットトークンの生成に失敗しました" });
    }
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const parsed = resetPasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        const errors = parsed.error.flatten();
        const fieldError = Object.values(errors.fieldErrors).flat()[0];
        const formError = errors.formErrors[0];
        return res.status(400).json({
          error: fieldError || formError || "入力内容を確認してください"
        });
      }

      const { token, newPassword } = parsed.data;

      const resetToken = await db.query.passwordResetTokens.findFirst({
        where: and(
          eq(passwordResetTokens.token, token),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, new Date()),
        ),
      });

      if (!resetToken) {
        return res.status(400).json({ error: "無効または期限切れのリセットトークンです" });
      }

      const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

      await db.transaction(async (tx) => {
        await tx.update(users)
          .set({ password: hashedPassword, updatedAt: new Date() })
          .where(eq(users.id, resetToken.userId));

        await tx.update(passwordResetTokens)
          .set({ usedAt: new Date() })
          .where(eq(passwordResetTokens.id, resetToken.id));
      });

      res.json({ success: true, message: "パスワードをリセットしました。新しいパスワードでログインしてください。" });
    } catch (error) {
      console.error("Password reset error:", error);
      res.status(500).json({ error: "パスワードのリセットに失敗しました" });
    }
  });

  // ── メール認証 ──────────────────────────────────────────

  app.get("/api/auth/verify-email", async (req, res) => {
    const token = typeof req.query.token === "string" ? req.query.token : "";
    if (!token) return res.status(400).json({ error: "トークンが必要です" });

    try {
      const user = await storage.getUserByEmailVerificationToken(token);
      if (!user) return res.status(400).json({ error: "無効なトークンです" });

      if (user.emailVerifiedAt) {
        return res.json({ success: true, alreadyVerified: true });
      }

      if (user.emailVerificationTokenExpiresAt && user.emailVerificationTokenExpiresAt < new Date()) {
        return res.status(400).json({ error: "トークンの有効期限が切れています。再送信してください。", expired: true });
      }

      await storage.updateUserEmailVerification(user.id, {
        emailVerifiedAt: new Date(),
        emailVerificationToken: null,
        emailVerificationTokenExpiresAt: null,
      });

      res.json({ success: true });
    } catch (error) {
      console.error("Email verification error:", error);
      res.status(500).json({ error: "メール認証に失敗しました" });
    }
  });

  app.post("/api/auth/resend-verification", async (req, res) => {
    if (!req.user) return res.status(401).json({ error: "認証が必要です" });

    const user = req.user as User;
    if (user.emailVerifiedAt) return res.status(400).json({ error: "すでに認証済みです" });

    try {
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await storage.updateUserEmailVerification(user.id, {
        emailVerificationToken: token,
        emailVerificationTokenExpiresAt: expiresAt,
      });

      const verifyUrl = `${req.protocol}://${req.get("host")}/verify-email?token=${token}`;
      const { EmailService } = await import("./services/email-service");
      await EmailService.sendSystemEmail(
        user.email,
        "【ESCMS】メールアドレスの確認",
        buildVerificationEmailHtml(user.firstName || "", user.lastName || "", verifyUrl),
      );

      res.json({ success: true });
    } catch (error) {
      console.error("Resend verification error:", error);
      res.status(500).json({ error: "メールの送信に失敗しました" });
    }
  });

  // ── オンボーディング ────────────────────────────────────

  app.post("/api/org/complete-onboarding", async (req, res) => {
    if (!req.user) return res.status(401).json({ error: "認証が必要です" });

    try {
      const user = req.user as User;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      const updated = await storage.updateOrganization(orgId, {
        onboardingCompletedAt: new Date(),
      });

      res.json({ success: true, organization: updated });
    } catch (error) {
      console.error("Complete onboarding error:", error);
      res.status(500).json({ error: "オンボーディングの完了に失敗しました" });
    }
  });

  app.post("/api/org/reset-onboarding", async (req, res) => {
    if (!req.user) return res.status(401).json({ error: "認証が必要です" });
    const _user = req.user as { id: string };
    const _isSysAdmin = await storage.isSystemAdmin(_user.id);
    if (!_isSysAdmin) {
      const _memberships = await storage.getMembershipsByUser(_user.id);
      const _role = _memberships[0]?.role;
      if (_role !== "org_admin") {
        return res.status(403).json({ error: "組織管理者権限が必要です" });
      }
    }

    try {
      const user = req.user as User;
      const memberships = await storage.getMembershipsByUser(user.id);
      const orgId = memberships[0]?.organizationId;
      if (!orgId) return res.status(400).json({ error: "組織が見つかりません" });

      await storage.updateOrganization(orgId, { onboardingCompletedAt: null });
      res.json({ success: true });
    } catch (error) {
      console.error("Reset onboarding error:", error);
      res.status(500).json({ error: "オンボーディングのリセットに失敗しました" });
    }
  });

  // ── メールアドレス変更 ──────────────────────────────────

  app.patch("/api/auth/change-email", async (req, res) => {
    if (!req.user) return res.status(401).json({ error: "認証が必要です" });

    try {
      const schema = z.object({
        email: z.string().email("正しいメールアドレスを入力してください"),
        password: z.string().min(1, "現在のパスワードを入力してください"),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        const msg = parsed.error.flatten().fieldErrors;
        return res.status(400).json({ error: Object.values(msg).flat()[0] || "入力内容を確認してください" });
      }

      const currentUser = req.user as User;
      const { email, password } = parsed.data;

      const bcrypt = await import("bcrypt");
      const valid = await bcrypt.compare(password, currentUser.password);
      if (!valid) return res.status(400).json({ error: "パスワードが正しくありません" });

      const existing = await storage.getUserByEmail(email.toLowerCase());
      if (existing && existing.id !== currentUser.id) {
        return res.status(400).json({ error: "このメールアドレスはすでに使用されています" });
      }

      await storage.updateUser(currentUser.id, { email: email.toLowerCase() });

      const isSysAdmin = await storage.isSystemAdmin(currentUser.id);

      if (isSysAdmin) {
        await storage.updateUserEmailVerification(currentUser.id, {
          emailVerifiedAt: new Date(),
          emailVerificationToken: null,
          emailVerificationTokenExpiresAt: null,
        });
        return res.json({ success: true, emailSendFailed: false, autoVerified: true });
      }

      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

      await storage.updateUserEmailVerification(currentUser.id, {
        emailVerifiedAt: null,
        emailVerificationToken: token,
        emailVerificationTokenExpiresAt: expiresAt,
      });

      const verifyUrl = `${req.protocol}://${req.get("host")}/verify-email?token=${token}`;
      let emailSendFailed = false;
      try {
        const { EmailService } = await import("./services/email-service");
        await EmailService.sendSystemEmail(
          email,
          "【ESCMS】新しいメールアドレスの確認",
          buildVerificationEmailHtml(currentUser.firstName || "", currentUser.lastName || "", verifyUrl),
        );
      } catch (emailErr) {
        console.error("Change email verification send failed:", emailErr);
        emailSendFailed = true;
      }

      res.json({ success: true, emailSendFailed });
    } catch (error) {
      console.error("Change email error:", error);
      res.status(500).json({ error: "メールアドレスの変更に失敗しました" });
    }
  });
}

function buildVerificationEmailHtml(firstName: string, lastName: string, verifyUrl: string): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `
  <div style="font-family: 'Helvetica Neue', Arial, 'Hiragino Kaku Gothic ProN', Meiryo, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
    <div style="background: #2563eb; padding: 24px; border-radius: 8px 8px 0 0;">
      <h1 style="color: #fff; margin: 0; font-size: 20px;">ESCMS</h1>
      <p style="color: #dbeafe; margin: 4px 0 0; font-size: 12px;">Ecommerce Strategic Control Management System</p>
    </div>
    <div style="padding: 32px 24px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 8px 8px;">
      <h2 style="margin: 0 0 16px; font-size: 18px;">メールアドレスの確認</h2>
      <p>${esc(lastName)} ${esc(firstName)} 様</p>
      <p>ESCMSにご登録いただきありがとうございます。<br>以下のボタンをクリックしてメールアドレスを確認してください。</p>
      <p style="margin: 28px 0;">
        <a href="${verifyUrl}" style="display: inline-block; padding: 14px 28px; background: #2563eb; color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">
          メールアドレスを確認する
        </a>
      </p>
      <p style="font-size: 13px; color: #6b7280;">このリンクは24時間有効です。</p>
      <p style="font-size: 13px; color: #6b7280;">ボタンが機能しない場合は以下のURLをブラウザに貼り付けてください：<br>
        <a href="${verifyUrl}" style="color: #2563eb; word-break: break-all;">${verifyUrl}</a>
      </p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
      <p style="font-size: 12px; color: #9ca3af; margin: 0;">このメールはESCMSから自動送信されています。</p>
    </div>
  </div>`;
}

// Middleware to require authentication
export function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: "認証が必要です" });
  }
  next();
}
