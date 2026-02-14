import { encryptToken, decryptToken } from "../../encryption";

const SENSITIVE_FIELDS = [
  "clientSecret",
  "refreshToken",
  "awsSecretAccessKey",
  "accessToken",
  "authToken",
  "apiKey",
  "serviceSecret",
  "licenseKey",
];

export function encryptCredentials(
  credentials: Record<string, unknown>,
): Record<string, string | null> {
  const encrypted: Record<string, string | null> = {};
  for (const [key, value] of Object.entries(credentials)) {
    if (SENSITIVE_FIELDS.includes(key) && typeof value === "string") {
      encrypted[key] = encryptToken(value);
    } else {
      encrypted[key] = value as string;
    }
  }
  return encrypted;
}

export function decryptCredentials(
  credentials: Record<string, string> | null | undefined,
): Record<string, string> {
  if (!credentials) return {};
  const decrypted: Record<string, string> = {};
  for (const [key, value] of Object.entries(credentials)) {
    if (SENSITIVE_FIELDS.includes(key) && typeof value === "string") {
      decrypted[key] = decryptToken(value) || value;
    } else {
      decrypted[key] = value;
    }
  }
  return decrypted;
}
