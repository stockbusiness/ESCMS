import { spawn, execSync } from "child_process";
import { createGzip } from "zlib";
import { createWriteStream, existsSync, mkdirSync, statSync, unlinkSync } from "fs";
import * as path from "path";
import { db } from "../db";
import { systemBackups } from "@shared/schema";
import { eq, lt, desc } from "drizzle-orm";

const BACKUP_DIR = path.join(process.cwd(), "backups");
const RETENTION_DAYS = 30;

function ensureBackupDir() {
  if (!existsSync(BACKUP_DIR)) {
    mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

function parseDatabaseUrl(url: string) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: parsed.port || "5432",
    database: parsed.pathname.replace(/^\//, "").split("?")[0],
    user: parsed.username,
    password: parsed.password,
  };
}

export async function createDatabaseBackup(userId?: string, note?: string): Promise<number> {
  ensureBackupDir();

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL が設定されていません");
  }

  const { host, port, database, user, password } = parseDatabaseUrl(databaseUrl);
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const filename = `backup_${timestamp}.sql.gz`;
  const filePath = path.join(BACKUP_DIR, filename);

  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      function done(err?: Error) {
        if (settled) return;
        settled = true;
        if (err) reject(err);
        else resolve();
      }

      let pgDumpBin = "pg_dump";
      try { pgDumpBin = execSync("which pg_dump").toString().trim(); } catch {}
      const proc = spawn(pgDumpBin, [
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
      });

      const gzip = createGzip({ level: 6 });
      const output = createWriteStream(filePath);

      const stderrChunks: Buffer[] = [];
      proc.stderr.on("data", (chunk: Buffer) => stderrChunks.push(chunk));

      let exitCode: number | null = null;
      let outputFinished = false;

      function checkDone() {
        if (outputFinished && exitCode !== null) {
          if (exitCode === 0) {
            done();
          } else {
            const errMsg = Buffer.concat(stderrChunks).toString().slice(0, 500);
            done(new Error(`pg_dump がコード ${exitCode} で終了: ${errMsg}`));
          }
        }
      }

      proc.on("close", (code) => {
        exitCode = code ?? 0;
        checkDone();
      });

      proc.on("error", (err) => done(err));

      output.on("finish", () => {
        outputFinished = true;
        checkDone();
      });

      output.on("error", (err) => done(err));
      gzip.on("error", (err) => done(err));

      proc.stdout.pipe(gzip).pipe(output);
    });

    const sizeBytes = statSync(filePath).size;

    const [backup] = await db.insert(systemBackups).values({
      createdBy: userId || null,
      sizeBytes,
      status: "completed",
      note: note || null,
      filename,
    }).returning();

    return backup.id;
  } catch (error) {
    if (existsSync(filePath)) {
      try { unlinkSync(filePath); } catch {}
    }
    await db.insert(systemBackups).values({
      createdBy: userId || null,
      sizeBytes: null,
      status: "failed",
      note: `エラー: ${String(error)}`,
      filename: null,
    }).catch(() => {});
    throw error;
  }
}

export async function listBackups() {
  return await db.query.systemBackups.findMany({
    orderBy: [desc(systemBackups.createdAt)],
  });
}

export function getBackupFilePath(filename: string): string {
  const safeName = path.basename(filename);
  return path.join(BACKUP_DIR, safeName);
}

export async function deleteBackup(id: number): Promise<boolean> {
  const backup = await db.query.systemBackups.findFirst({
    where: eq(systemBackups.id, id),
  });
  if (!backup) return false;

  if (backup.filename) {
    const filePath = getBackupFilePath(backup.filename);
    if (existsSync(filePath)) {
      try { unlinkSync(filePath); } catch {}
    }
  }

  await db.delete(systemBackups).where(eq(systemBackups.id, id));
  return true;
}

export async function deleteOldBackups(): Promise<number> {
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const old = await db.query.systemBackups.findMany({
    where: lt(systemBackups.createdAt, cutoff),
  });

  let deleted = 0;
  for (const backup of old) {
    try {
      await deleteBackup(backup.id);
      deleted++;
    } catch {}
  }
  return deleted;
}
