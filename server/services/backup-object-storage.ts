import fs from "fs";
import path from "path";
import { Readable } from "stream";
import type { Response } from "express";

export type BackupStorageProvider = "local" | "supabase";

export interface BackupObjectStorage {
  readonly provider: BackupStorageProvider;
  putFromPath(objectKey: string, filePath: string): Promise<void>;
  delete(objectKey: string): Promise<void>;
  send(objectKey: string, downloadName: string, res: Response): Promise<void>;
}

const BACKUP_DIR = path.resolve(process.cwd(), "backups");

class LocalBackupObjectStorage implements BackupObjectStorage {
  readonly provider = "local" as const;

  constructor() {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }

  private filePath(objectKey: string): string {
    return path.join(BACKUP_DIR, path.basename(objectKey));
  }

  async putFromPath(objectKey: string, filePath: string): Promise<void> {
    await fs.promises.copyFile(filePath, this.filePath(objectKey));
  }

  async delete(objectKey: string): Promise<void> {
    await fs.promises.rm(this.filePath(objectKey), { force: true });
  }

  async send(objectKey: string, downloadName: string, res: Response): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      res.download(this.filePath(objectKey), downloadName, (error) => error ? reject(error) : resolve());
    });
  }
}

class SupabaseBackupObjectStorage implements BackupObjectStorage {
  readonly provider = "supabase" as const;

  constructor(
    private readonly baseUrl: string,
    private readonly serviceRoleKey: string,
    private readonly bucket: string,
  ) {}

  private objectUrl(objectKey: string): string {
    return `${this.baseUrl}/storage/v1/object/${encodeURIComponent(this.bucket)}/${objectKey.split("/").map(encodeURIComponent).join("/")}`;
  }

  private headers(extra?: Record<string, string>): Record<string, string> {
    return {
      apikey: this.serviceRoleKey,
      authorization: `Bearer ${this.serviceRoleKey}`,
      ...extra,
    };
  }

  async putFromPath(objectKey: string, filePath: string): Promise<void> {
    const stats = await fs.promises.stat(filePath);
    const response = await fetch(this.objectUrl(objectKey), {
      method: "POST",
      headers: this.headers({
        "content-type": "application/octet-stream",
        "content-length": String(stats.size),
        "x-upsert": "false",
      }),
      body: fs.createReadStream(filePath) as any,
      duplex: "half",
    } as RequestInit & { duplex: "half" });
    if (!response.ok) {
      throw new Error(`Supabase backup upload failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
    }
  }

  async delete(objectKey: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/storage/v1/object/${encodeURIComponent(this.bucket)}`, {
      method: "DELETE",
      headers: this.headers({ "content-type": "application/json" }),
      body: JSON.stringify({ prefixes: [objectKey] }),
    });
    if (!response.ok && response.status !== 404) {
      throw new Error(`Supabase backup delete failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
    }
  }

  async send(objectKey: string, downloadName: string, res: Response): Promise<void> {
    const response = await fetch(this.objectUrl(objectKey), { headers: this.headers() });
    if (response.status === 404) throw Object.assign(new Error("Backup object not found"), { code: "ENOENT" });
    if (!response.ok || !response.body) throw new Error(`Supabase backup download failed (${response.status})`);
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(downloadName)}`);
    const contentLength = response.headers.get("content-length");
    if (contentLength) res.setHeader("Content-Length", contentLength);
    await new Promise<void>((resolve, reject) => {
      Readable.fromWeb(response.body as any).on("error", reject).pipe(res).on("finish", resolve).on("error", reject);
    });
  }
}

export function getBackupObjectStorage(providerOverride?: BackupStorageProvider): BackupObjectStorage {
  const provider = providerOverride || process.env.BACKUP_STORAGE_PROVIDER || "local";
  if (provider === "local") return new LocalBackupObjectStorage();
  if (provider !== "supabase") throw new Error(`Unsupported BACKUP_STORAGE_PROVIDER: ${provider}`);

  const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_BACKUPS_BUCKET || "escms-backups";
  if (!baseUrl || !serviceRoleKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for Supabase backup storage");
  }
  return new SupabaseBackupObjectStorage(baseUrl, serviceRoleKey, bucket);
}

export function encodeStoredBackupName(provider: BackupStorageProvider, objectKey: string): string {
  return `${provider}__${objectKey}`;
}

export function decodeStoredBackupName(filename: string): { provider: BackupStorageProvider; objectKey: string } {
  if (filename.startsWith("supabase__")) return { provider: "supabase", objectKey: filename.slice(10) };
  if (filename.startsWith("local__")) return { provider: "local", objectKey: filename.slice(7) };
  return { provider: "local", objectKey: path.basename(filename) };
}
