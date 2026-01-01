import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 16;

function getEncryptionKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY;
  
  if (key) {
    return crypto.scryptSync(key, "salt", 32);
  }
  
  // SECURITY: Require ENCRYPTION_KEY in production
  // Check multiple indicators of production environment
  const isProduction = 
    process.env.NODE_ENV === "production" ||
    process.env.REPLIT_DEPLOYMENT === "1" ||
    process.env.REPLIT_DEV === undefined;
  
  if (isProduction) {
    throw new Error(
      "ENCRYPTION_KEY environment variable is required for token encryption. " +
      "Set a secure 32+ character key in Secrets before deploying."
    );
  }
  
  // Development-only fallback - logs warning on every use
  console.warn(
    "DEVELOPMENT ONLY: Using fallback encryption key. " +
    "Set ENCRYPTION_KEY secret before deploying to production!"
  );
  return crypto.scryptSync("dev-only-key-never-deploy", "development-salt", 32);
}

export function encryptToken(plainText: string | null): string | null {
  if (!plainText) return plainText;
  
  try {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    
    let encrypted = cipher.update(plainText, "utf8", "hex");
    encrypted += cipher.final("hex");
    
    const authTag = cipher.getAuthTag();
    
    return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted}`;
  } catch (error) {
    console.error("Encryption failed:", error);
    throw error; // Don't silently fail - encryption failures should be visible
  }
}

export function decryptToken(encryptedText: string | null): string | null {
  if (!encryptedText || !encryptedText.includes(":")) return encryptedText;
  
  try {
    const key = getEncryptionKey();
    const [ivHex, authTagHex, encrypted] = encryptedText.split(":");
    
    if (!ivHex || !authTagHex || !encrypted) {
      return encryptedText;
    }
    
    const iv = Buffer.from(ivHex, "hex");
    const authTag = Buffer.from(authTagHex, "hex");
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, "hex", "utf8");
    decrypted += decipher.final("utf8");
    
    return decrypted;
  } catch (error) {
    console.error("Decryption failed:", error);
    throw error; // Don't silently fail
  }
}

export function isEncrypted(text: string | null): boolean {
  if (!text) return false;
  const parts = text.split(":");
  return parts.length === 3 && parts[0].length === IV_LENGTH * 2;
}
