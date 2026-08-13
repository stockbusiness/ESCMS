import fs from "fs";
import path from "path";
import { pool } from "../db";
import { storage } from "../storage";
import { getDownloadObjectStorage } from "../services/download-object-storage";

const CATEGORIES = ["yupuri"] as const;

async function main(): Promise<void> {
  const apply = process.argv.includes("--apply");
  const target = getDownloadObjectStorage("supabase");
  let migrated = 0;

  for (const category of CATEGORIES) {
    const setting = await storage.getSystemSetting(`download_${category}`);
    if (!setting?.value) continue;
    const meta = JSON.parse(setting.value);
    if (meta.storageProvider === "supabase") {
      console.log(`[storage-migration] ${category}: already on Supabase`);
      continue;
    }

    const objectKey = meta.storageKey || meta.storedFilename;
    if (!objectKey) continue;
    const localPath = path.resolve(process.cwd(), "uploads", "downloads", path.basename(objectKey));
    if (!fs.existsSync(localPath)) {
      throw new Error(`${category}: local file is missing: ${path.basename(localPath)}`);
    }

    if (!apply) {
      console.log(`[storage-migration] ${category}: would upload ${path.basename(localPath)} (${meta.size || "unknown"} bytes)`);
      continue;
    }

    await target.putFromPath(objectKey, localPath, "application/octet-stream");
    const updatedMeta = { ...meta, storageKey: objectKey, storageProvider: "supabase" };
    await storage.setSystemSetting(`download_${category}`, JSON.stringify(updatedMeta), false);
    await fs.promises.rm(localPath, { force: true });
    migrated++;
    console.log(`[storage-migration] ${category}: migrated`);
  }

  console.log(`[storage-migration] mode=${apply ? "apply" : "dry-run"} migrated=${migrated}`);
}

main()
  .catch((error) => {
    console.error("Download storage migration failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
