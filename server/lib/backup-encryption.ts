import crypto from "crypto";
import fs from "fs";
import { Writable } from "stream";
import { pipeline } from "stream/promises";

const MAGIC = Buffer.from("ESCMSB01", "ascii");
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

function getBackupEncryptionKey(): Buffer {
  const secret = process.env.BACKUP_ENCRYPTION_KEY;
  if (!secret || secret.length < 32) {
    throw new Error("BACKUP_ENCRYPTION_KEY must be set to a secret of at least 32 characters");
  }
  return crypto.scryptSync(secret, "escms-database-backup-v1", 32);
}

export async function encryptBackupFile(inputPath: string, outputPath: string): Promise<void> {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-gcm", getBackupEncryptionKey(), iv);
  const output = fs.createWriteStream(outputPath, { flags: "wx" });
  output.write(Buffer.concat([MAGIC, iv]));
  await pipeline(fs.createReadStream(inputPath), cipher, output);
  await fs.promises.appendFile(outputPath, cipher.getAuthTag());
}

export async function verifyEncryptedBackupFile(filePath: string): Promise<void> {
  const stats = await fs.promises.stat(filePath);
  if (stats.size <= MAGIC.length + IV_LENGTH + TAG_LENGTH) {
    throw new Error("Encrypted backup is too short");
  }
  const handle = await fs.promises.open(filePath, "r");
  try {
    const header = Buffer.alloc(MAGIC.length + IV_LENGTH);
    await handle.read(header, 0, header.length, 0);
    const magic = header.subarray(0, MAGIC.length);
    const iv = header.subarray(MAGIC.length);
    const authTag = Buffer.alloc(TAG_LENGTH);
    await handle.read(authTag, 0, TAG_LENGTH, stats.size - TAG_LENGTH);
    if (!magic.equals(MAGIC)) throw new Error("Encrypted backup header is invalid");
    const decipher = crypto.createDecipheriv("aes-256-gcm", getBackupEncryptionKey(), iv);
    decipher.setAuthTag(authTag);
    await pipeline(
      fs.createReadStream(filePath, { start: header.length, end: stats.size - TAG_LENGTH - 1 }),
      decipher,
      new Writable({ write(_chunk, _encoding, callback) { callback(); } }),
    );
  } finally {
    await handle.close();
  }
}

export async function decryptBackupFile(inputPath: string, outputPath: string): Promise<void> {
  await verifyEncryptedBackupFile(inputPath);
  const stats = await fs.promises.stat(inputPath);
  const handle = await fs.promises.open(inputPath, "r");
  try {
    const header = Buffer.alloc(MAGIC.length + IV_LENGTH);
    const authTag = Buffer.alloc(TAG_LENGTH);
    await handle.read(header, 0, header.length, 0);
    await handle.read(authTag, 0, authTag.length, stats.size - TAG_LENGTH);
    const decipher = crypto.createDecipheriv("aes-256-gcm", getBackupEncryptionKey(), header.subarray(MAGIC.length));
    decipher.setAuthTag(authTag);
    try {
      await pipeline(
        fs.createReadStream(inputPath, { start: header.length, end: stats.size - TAG_LENGTH - 1 }),
        decipher,
        fs.createWriteStream(outputPath, { flags: "wx", mode: 0o600 }),
      );
    } catch (error) {
      await fs.promises.rm(outputPath, { force: true });
      throw error;
    }
  } finally {
    await handle.close();
  }
}
