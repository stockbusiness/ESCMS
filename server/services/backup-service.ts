import { spawn, execFileSync } from "child_process";
import { createGzip } from "zlib";
import fs from "fs";
import os from "os";
import path from "path";
import { pipeline } from "stream/promises";
import type { Response } from "express";
import { db } from "../db";
import { systemBackups } from "@shared/schema";
import { eq, lt, desc } from "drizzle-orm";
import { encryptBackupFile, verifyEncryptedBackupFile } from "../lib/backup-encryption";
import {
  decodeStoredBackupName,
  encodeStoredBackupName,
  getBackupObjectStorage,
} from "./backup-object-storage";

const RETENTION_DAYS = 30;

function parseDatabaseUrl(url: string) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: parsed.port || "5432",
    database: parsed.pathname.replace(/^\//, "").split("?")[0],
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
  };
}

function resolvePgDumpBinary(): string {
  if (process.env.PG_DUMP_PATH) return process.env.PG_DUMP_PATH;
  try {
    const command = process.platform === "win32" ? "where.exe" : "which";
    return execFileSync(command, ["pg_dump"], { encoding: "utf8" }).split(/\r?\n/)[0].trim();
  } catch {
    return "pg_dump";
  }
}

async function createCompressedDump(filePath: string, databaseUrl: string): Promise<void> {
  const { host, port, database, user, password } = parseDatabaseUrl(databaseUrl);
  const proc = spawn(resolvePgDumpBinary(), [
    "-h", host,
    "-p", port,
    "-U", user,
    "-d", database,
    "--no-owner",
    "--no-acl",
    "--format=plain",
    "--schema=public",
  ], {
    env: { ...process.env, PGPASSWORD: password },
    stdio: ["ignore", "pipe", "pipe"],
  });

  const stderrChunks: Buffer[] = [];
  proc.stderr.on("data", (chunk: Buffer) => stderrChunks.push(chunk));
  const exitPromise = new Promise<void>((resolve, reject) => {
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`pg_dump exited with ${code}: ${Buffer.concat(stderrChunks).toString().slice(0, 500)}`));
    });
  });

  await Promise.all([
    pipeline(proc.stdout, createGzip({ level: 6 }), fs.createWriteStream(filePath, { flags: "wx" })),
    exitPromise,
  ]);
}

export async function createDatabaseBackup(userId?: string, note?: string): Promise<number> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL が設定されていません");

  const objectStorage = getBackupObjectStorage();
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const objectKey = `backup_${timestamp}.sql.gz.enc`;
  const storedFilename = encodeStoredBackupName(objectStorage.provider, objectKey);
  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "escms-backup-"));
  const compressedPath = path.join(tempDir, "database.sql.gz");
  const encryptedPath = path.join(tempDir, objectKey);

  try {
    await createCompressedDump(compressedPath, databaseUrl);
    await encryptBackupFile(compressedPath, encryptedPath);
    await verifyEncryptedBackupFile(encryptedPath);
    await objectStorage.putFromPath(objectKey, encryptedPath);
    const sizeBytes = (await fs.promises.stat(encryptedPath)).size;

    const [backup] = await db.insert(systemBackups).values({
      createdBy: userId || null,
      sizeBytes,
      status: "completed_encrypted",
      note: note || null,
      filename: storedFilename,
    }).returning();
    return backup.id;
  } catch (error) {
    await objectStorage.delete(objectKey).catch(() => {});
    await db.insert(systemBackups).values({
      createdBy: userId || null,
      sizeBytes: null,
      status: "failed",
      note: `エラー: ${String(error)}`,
      filename: null,
    }).catch(() => {});
    throw error;
  } finally {
    await fs.promises.rm(tempDir, { recursive: true, force: true });
  }
}

export async function listBackups() {
  return db.query.systemBackups.findMany({ orderBy: [desc(systemBackups.createdAt)] });
}

export async function sendBackupFile(filename: string, res: Response): Promise<void> {
  const { provider, objectKey } = decodeStoredBackupName(filename);
  await getBackupObjectStorage(provider).send(objectKey, objectKey, res);
}

export async function deleteBackup(id: number): Promise<boolean> {
  const backup = await db.query.systemBackups.findFirst({ where: eq(systemBackups.id, id) });
  if (!backup) return false;
  if (backup.filename) {
    const { provider, objectKey } = decodeStoredBackupName(backup.filename);
    await getBackupObjectStorage(provider).delete(objectKey);
  }
  await db.delete(systemBackups).where(eq(systemBackups.id, id));
  return true;
}

export async function deleteOldBackups(): Promise<number> {
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const old = await db.query.systemBackups.findMany({ where: lt(systemBackups.createdAt, cutoff) });
  let deleted = 0;
  for (const backup of old) {
    try {
      if (await deleteBackup(backup.id)) deleted++;
    } catch (error) {
      console.error(`Failed to delete old backup ${backup.id}:`, error);
    }
  }
  return deleted;
}
