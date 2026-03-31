import { Router } from "express";
import * as OTPAuth from "otpauth";
import QRCode from "qrcode";
import { db } from "../db";
import { users } from "@shared/models/auth";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middleware";
import { encryptToken } from "../encryption";
import { getSecretBase32, validateTOTPCode, generateBackupCodes, encodeBackupCodes } from "../lib/totp-utils";

const router = Router();

router.get("/auth/totp/status", requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) return res.status(401).json({ error: "認証が必要です" });

    const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
    const codes: string[] = user?.totpBackupCodes ? JSON.parse(user.totpBackupCodes) : [];
    res.json({
      totpEnabled: user?.totpEnabled === "true",
      backupCodesCount: codes.length,
    });
  } catch (error: any) {
    res.status(500).json({ error: "状態の取得に失敗しました" });
  }
});

router.post("/auth/totp/setup", requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) return res.status(401).json({ error: "認証が必要です" });

    const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
    if (!user) return res.status(404).json({ error: "ユーザーが見つかりません" });

    if (user.totpEnabled === "true") {
      return res.status(400).json({ error: "2FAはすでに有効です。無効化してから再設定してください" });
    }

    const secret = new OTPAuth.Secret();
    const totp = new OTPAuth.TOTP({
      issuer: "ESCMS",
      label: user.email,
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret,
    });

    const secretBase32 = secret.base32;
    const otpauthUrl = totp.toString();
    const qrDataUrl = await QRCode.toDataURL(otpauthUrl);

    let encryptedSecret: string;
    try {
      encryptedSecret = encryptToken(secretBase32) ?? secretBase32;
    } catch {
      encryptedSecret = secretBase32;
    }

    await db.update(users)
      .set({ totpSecret: encryptedSecret, totpEnabled: "false", updatedAt: new Date() })
      .where(eq(users.id, userId));

    res.json({ qrDataUrl, secretBase32, otpauthUrl });
  } catch (error: any) {
    console.error("TOTP setup error:", error);
    res.status(500).json({ error: "2FAセットアップに失敗しました" });
  }
});

router.post("/auth/totp/verify-setup", requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) return res.status(401).json({ error: "認証が必要です" });

    const { code } = req.body as { code: string };
    if (!code || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: "6桁の確認コードを入力してください" });
    }

    const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
    if (!user?.totpSecret) return res.status(400).json({ error: "セットアップを先に開始してください" });

    const secretBase32 = getSecretBase32(user);
    if (!secretBase32) return res.status(400).json({ error: "シークレットが無効です" });

    if (!validateTOTPCode(secretBase32, user.email, code)) {
      return res.status(400).json({ error: "コードが正しくありません。時刻を確認して再度お試しください" });
    }

    const backupCodes = generateBackupCodes();
    await db.update(users)
      .set({ totpEnabled: "true", totpBackupCodes: encodeBackupCodes(backupCodes), updatedAt: new Date() })
      .where(eq(users.id, userId));

    res.json({ success: true, message: "2要素認証が有効になりました", backupCodes });
  } catch (error: any) {
    console.error("TOTP verify-setup error:", error);
    res.status(500).json({ error: "確認に失敗しました" });
  }
});

router.post("/auth/totp/backup-codes/regenerate", requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) return res.status(401).json({ error: "認証が必要です" });

    const { code } = req.body as { code: string };
    if (!code || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: "現在の認証コードを入力してください" });
    }

    const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
    if (!user?.totpSecret || user.totpEnabled !== "true") {
      return res.status(400).json({ error: "2FAが有効ではありません" });
    }

    const secretBase32 = getSecretBase32(user);
    if (!secretBase32 || !validateTOTPCode(secretBase32, user.email, code)) {
      return res.status(400).json({ error: "コードが正しくありません" });
    }

    const backupCodes = generateBackupCodes();
    await db.update(users)
      .set({ totpBackupCodes: encodeBackupCodes(backupCodes), updatedAt: new Date() })
      .where(eq(users.id, userId));

    res.json({ success: true, backupCodes });
  } catch (error: any) {
    console.error("TOTP backup-codes/regenerate error:", error);
    res.status(500).json({ error: "バックアップコードの再生成に失敗しました" });
  }
});

router.post("/auth/totp/disable", requireAuth, async (req, res) => {
  try {
    const userId = (req.user as any)?.id;
    if (!userId) return res.status(401).json({ error: "認証が必要です" });

    const { code } = req.body as { code: string };
    if (!code || !/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: "現在の認証コードを入力して無効化を確認してください" });
    }

    const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
    if (!user?.totpSecret || user.totpEnabled !== "true") {
      return res.status(400).json({ error: "2FAは現在有効ではありません" });
    }

    const secretBase32 = getSecretBase32(user);
    if (!secretBase32) return res.status(400).json({ error: "シークレットが無効です" });

    if (!validateTOTPCode(secretBase32, user.email, code)) {
      return res.status(400).json({ error: "コードが正しくありません" });
    }

    await db.update(users)
      .set({ totpSecret: null, totpEnabled: "false", totpBackupCodes: null, updatedAt: new Date() })
      .where(eq(users.id, userId));

    res.json({ success: true, message: "2要素認証を無効にしました" });
  } catch (error: any) {
    console.error("TOTP disable error:", error);
    res.status(500).json({ error: "無効化に失敗しました" });
  }
});

export default router;
