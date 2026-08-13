import fs from "fs";
import path from "path";
import { Readable } from "stream";
import type { Response } from "express";

export type DownloadStorageProvider = "local" | "supabase";

export interface DownloadObjectStorage {
  readonly provider: DownloadStorageProvider;
  putFromPath(objectKey: string, filePath: string, contentType: string): Promise<void>;
  delete(objectKey: string): Promise<void>;
  exists(objectKey: string): Promise<boolean>;
  send(objectKey: string, downloadName: string, res: Response): Promise<void>;
}

const LOCAL_DOWNLOADS_DIR = path.resolve(process.cwd(), "uploads", "downloads");

function safeLocalPath(objectKey: string): string {
  const safeName = path.basename(objectKey);
  return path.join(LOCAL_DOWNLOADS_DIR, safeName);
}

class LocalDownloadObjectStorage implements DownloadObjectStorage {
  readonly provider = "local" as const;

  constructor() {
    fs.mkdirSync(LOCAL_DOWNLOADS_DIR, { recursive: true });
  }

  async putFromPath(objectKey: string, filePath: string): Promise<void> {
    const destination = safeLocalPath(objectKey);
    if (path.resolve(filePath) === path.resolve(destination)) return;
    await fs.promises.copyFile(filePath, destination);
  }

  async delete(objectKey: string): Promise<void> {
    await fs.promises.rm(safeLocalPath(objectKey), { force: true });
  }

  async exists(objectKey: string): Promise<boolean> {
    try {
      await fs.promises.access(safeLocalPath(objectKey), fs.constants.R_OK);
      return true;
    } catch {
      return false;
    }
  }

  async send(objectKey: string, downloadName: string, res: Response): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      res.download(safeLocalPath(objectKey), downloadName, (error) => error ? reject(error) : resolve());
    });
  }
}

class SupabaseDownloadObjectStorage implements DownloadObjectStorage {
  readonly provider = "supabase" as const;

  constructor(
    private readonly baseUrl: string,
    private readonly serviceRoleKey: string,
    private readonly bucket: string,
  ) {}

  private objectUrl(objectKey: string): string {
    const encodedKey = objectKey.split("/").map(encodeURIComponent).join("/");
    return `${this.baseUrl}/storage/v1/object/${encodeURIComponent(this.bucket)}/${encodedKey}`;
  }

  private headers(extra?: Record<string, string>): Record<string, string> {
    return {
      apikey: this.serviceRoleKey,
      authorization: `Bearer ${this.serviceRoleKey}`,
      ...extra,
    };
  }

  async putFromPath(objectKey: string, filePath: string, contentType: string): Promise<void> {
    const stats = await fs.promises.stat(filePath);
    const response = await fetch(this.objectUrl(objectKey), {
      method: "POST",
      headers: this.headers({
        "content-type": contentType,
        "content-length": String(stats.size),
        "x-upsert": "true",
      }),
      body: fs.createReadStream(filePath) as any,
      duplex: "half",
    } as RequestInit & { duplex: "half" });
    if (!response.ok) {
      throw new Error(`Supabase Storage upload failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
    }
  }

  async delete(objectKey: string): Promise<void> {
    const response = await fetch(`${this.baseUrl}/storage/v1/object/${encodeURIComponent(this.bucket)}`, {
      method: "DELETE",
      headers: this.headers({ "content-type": "application/json" }),
      body: JSON.stringify({ prefixes: [objectKey] }),
    });
    if (!response.ok && response.status !== 404) {
      throw new Error(`Supabase Storage delete failed (${response.status}): ${(await response.text()).slice(0, 300)}`);
    }
  }

  async exists(objectKey: string): Promise<boolean> {
    const response = await fetch(this.objectUrl(objectKey), {
      method: "HEAD",
      headers: this.headers(),
    });
    if (response.status === 404) return false;
    if (!response.ok) throw new Error(`Supabase Storage check failed (${response.status})`);
    return true;
  }

  async send(objectKey: string, downloadName: string, res: Response): Promise<void> {
    const response = await fetch(this.objectUrl(objectKey), { headers: this.headers() });
    if (response.status === 404) throw Object.assign(new Error("Object not found"), { code: "ENOENT" });
    if (!response.ok || !response.body) {
      throw new Error(`Supabase Storage download failed (${response.status})`);
    }
    res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(downloadName)}`);
    res.setHeader("Content-Type", response.headers.get("content-type") || "application/octet-stream");
    const contentLength = response.headers.get("content-length");
    if (contentLength) res.setHeader("Content-Length", contentLength);
    await new Promise<void>((resolve, reject) => {
      Readable.fromWeb(response.body as any).on("error", reject).pipe(res).on("finish", resolve).on("error", reject);
    });
  }
}

export function getDownloadObjectStorage(providerOverride?: DownloadStorageProvider): DownloadObjectStorage {
  const provider = providerOverride || process.env.DOWNLOAD_STORAGE_PROVIDER || "local";
  if (provider === "local") return new LocalDownloadObjectStorage();
  if (provider !== "supabase") throw new Error(`Unsupported DOWNLOAD_STORAGE_PROVIDER: ${provider}`);

  const baseUrl = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_DOWNLOADS_BUCKET || "escms-downloads";
  if (!baseUrl || !serviceRoleKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for Supabase download storage");
  }
  return new SupabaseDownloadObjectStorage(baseUrl, serviceRoleKey, bucket);
}
