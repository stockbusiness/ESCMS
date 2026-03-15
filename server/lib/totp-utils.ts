import crypto from "crypto";
import * as OTPAuth from "otpauth";
import { decryptToken } from "../encryption";

export function getSecretBase32(user: { totpSecret: string | null }): string | null {
  if (!user.totpSecret) return null;
  try {
    return decryptToken(user.totpSecret) || user.totpSecret;
  } catch {
    return user.totpSecret;
  }
}

export function validateTOTPCode(secretBase32: string, email: string, code: string): boolean {
  const totp = new OTPAuth.TOTP({
    issuer: "ESCMS",
    label: email,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });
  return totp.validate({ token: code, window: 1 }) !== null;
}

export function hashBackupCode(code: string): string {
  return crypto.createHash("sha256").update(code.toUpperCase().trim()).digest("hex");
}

export function generateBackupCodes(): string[] {
  return Array.from({ length: 8 }, () =>
    crypto.randomBytes(4).toString("hex").toUpperCase()
  );
}

export function encodeBackupCodes(codes: string[]): string {
  return JSON.stringify(codes.map(hashBackupCode));
}
