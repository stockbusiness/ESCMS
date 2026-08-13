import { Router, type Request, type Response, type NextFunction } from "express";
import multer, { MulterError } from "multer";
import path from "path";
import fs from "fs";
import { storage } from "../storage";
import { requireAuth, requireSystemAdmin } from "../middleware";
import { getDownloadObjectStorage } from "../services/download-object-storage";

const router = Router();

const UPLOADS_DIR = path.resolve(process.cwd(), "uploads", "downloads");
const CHUNKS_DIR = path.resolve(process.cwd(), "uploads", "chunks");
const ALLOWED_CATEGORIES = new Set(["yupuri"]);
const MAX_TOTAL_SIZE = 500 * 1024 * 1024;
const MAX_CHUNK_SIZE = 50 * 1024 * 1024;
const objectStorage = getDownloadObjectStorage();

function contentTypeForExtension(extension: string): string {
  if (extension === ".zip") return "application/zip";
  if (extension === ".msi") return "application/x-msi";
  return "application/vnd.microsoft.portable-executable";
}

async function deleteStoredObject(meta: any): Promise<void> {
  const objectKey = meta?.storageKey || meta?.storedFilename;
  if (!objectKey) return;
  const storedProvider = meta?.storageProvider === "supabase" ? "supabase" : "local";
  await getDownloadObjectStorage(storedProvider).delete(objectKey);
}

function storageForMeta(meta: any) {
  return getDownloadObjectStorage(meta?.storageProvider === "supabase" ? "supabase" : "local");
}

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}
if (!fs.existsSync(CHUNKS_DIR)) {
  fs.mkdirSync(CHUNKS_DIR, { recursive: true });
}

function validateCategory(req: Request, res: Response, next: NextFunction) {
  const category = req.params.category || req.body?.category;
  if (category && !ALLOWED_CATEGORIES.has(category)) {
    return res.status(400).json({ error: "無効なカテゴリです" });
  }
  next();
}

const chunkUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, CHUNKS_DIR),
    filename: (_req, file, cb) => {
      cb(null, `chunk_${Date.now()}_${Math.random().toString(36).slice(2)}`);
    },
  }),
  limits: { fileSize: MAX_CHUNK_SIZE },
});

function handleChunkUpload(req: Request, res: Response, next: NextFunction) {
  chunkUpload.single("chunk")(req, res, (err: any) => {
    if (err instanceof MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "チャンクサイズが上限を超えています" });
      }
      return res.status(400).json({ error: `アップロードエラー: ${err.message}` });
    }
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
}

router.post(
  "/admin/downloads/upload-chunk",
  requireAuth,
  requireSystemAdmin,
  handleChunkUpload,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "チャンクデータがありません" });
      }

      const uploadId = req.body.uploadId as string;
      const chunkIndex = parseInt(req.body.chunkIndex as string, 10);
      const totalChunks = parseInt(req.body.totalChunks as string, 10);

      if (!uploadId || isNaN(chunkIndex) || isNaN(totalChunks)) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: "uploadId, chunkIndex, totalChunksは必須です" });
      }

      const safeUploadId = uploadId.replace(/[^a-zA-Z0-9_\-]/g, "");
      const chunkDir = path.join(CHUNKS_DIR, safeUploadId);
      if (!fs.existsSync(chunkDir)) {
        fs.mkdirSync(chunkDir, { recursive: true });
      }

      const chunkPath = path.join(chunkDir, `chunk_${chunkIndex}`);
      fs.renameSync(req.file.path, chunkPath);

      const existing = fs.readdirSync(chunkDir).filter(f => f.startsWith("chunk_"));

      res.json({
        success: true,
        chunkIndex,
        received: existing.length,
        totalChunks,
        complete: existing.length >= totalChunks,
      });
    } catch (error) {
      console.error("Chunk upload error:", error);
      res.status(500).json({ error: "チャンクのアップロードに失敗しました" });
    }
  }
);

router.post(
  "/admin/downloads/upload-complete",
  requireAuth,
  requireSystemAdmin,
  async (req, res) => {
    try {
      const { uploadId, totalChunks, originalFilename, category, description, version } = req.body;

      if (!uploadId || !totalChunks || !originalFilename) {
        return res.status(400).json({ error: "必須パラメータが不足しています" });
      }

      const cat = category || "yupuri";
      if (!ALLOWED_CATEGORIES.has(cat)) {
        return res.status(400).json({ error: "無効なカテゴリです" });
      }

      const allowed = [".zip", ".exe", ".msi"];
      const ext = path.extname(originalFilename).toLowerCase();
      if (!allowed.includes(ext)) {
        return res.status(400).json({ error: "ZIP、EXE、MSIファイルのみアップロード可能です" });
      }

      const safeUploadId = uploadId.replace(/[^a-zA-Z0-9_\-]/g, "");
      const chunkDir = path.join(CHUNKS_DIR, safeUploadId);

      if (!fs.existsSync(chunkDir)) {
        return res.status(400).json({ error: "チャンクデータが見つかりません" });
      }

      const chunks = fs.readdirSync(chunkDir).filter(f => f.startsWith("chunk_"));
      if (chunks.length < totalChunks) {
        return res.status(400).json({ error: `チャンクが不足しています (${chunks.length}/${totalChunks})` });
      }

      const baseName = path.basename(originalFilename, ext);
      const safeName = baseName.replace(/[^a-zA-Z0-9_\-]/g, "_");
      const timestamp = Date.now();
      const storedFilename = `${safeName}_${timestamp}${ext}`;
      const finalPath = path.join(UPLOADS_DIR, storedFilename);

      const writeStream = fs.createWriteStream(finalPath);
      for (let i = 0; i < totalChunks; i++) {
        const chunkPath = path.join(chunkDir, `chunk_${i}`);
        if (!fs.existsSync(chunkPath)) {
          writeStream.close();
          if (fs.existsSync(finalPath)) fs.unlinkSync(finalPath);
          fs.rmSync(chunkDir, { recursive: true, force: true });
          return res.status(400).json({ error: `チャンク ${i} が見つかりません` });
        }
        const data = fs.readFileSync(chunkPath);
        writeStream.write(data);
      }

      await new Promise<void>((resolve, reject) => {
        writeStream.on("finish", resolve);
        writeStream.on("error", reject);
        writeStream.end();
      });

      const fileSize = fs.statSync(finalPath).size;
      if (fileSize > MAX_TOTAL_SIZE) {
        fs.unlinkSync(finalPath);
        fs.rmSync(chunkDir, { recursive: true, force: true });
        return res.status(400).json({ error: "合計ファイルサイズが500MBを超えています" });
      }

      await objectStorage.putFromPath(storedFilename, finalPath, contentTypeForExtension(ext));
      if (objectStorage.provider !== "local") {
        fs.rmSync(finalPath, { force: true });
      }

      fs.rmSync(chunkDir, { recursive: true, force: true });

      const oldMeta = await storage.getSystemSetting(`download_${cat}`);
      if (oldMeta?.value) {
        try {
          const oldData = JSON.parse(oldMeta.value);
          await deleteStoredObject(oldData);
        } catch {}
      }

      const meta = {
        originalFilename,
        storedFilename,
        storageKey: storedFilename,
        storageProvider: objectStorage.provider,
        size: fileSize,
        description: description || "",
        version: version || "",
        uploadedAt: new Date().toISOString(),
      };

      await storage.setSystemSetting(`download_${cat}`, JSON.stringify(meta), false);

      res.json({ success: true, meta });
    } catch (error) {
      console.error("Upload complete error:", error);
      res.status(500).json({ error: "ファイルの結合に失敗しました" });
    }
  }
);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname);
      const baseName = path.basename(file.originalname, ext);
      const safeName = baseName.replace(/[^a-zA-Z0-9_\-]/g, "_");
      const timestamp = Date.now();
      cb(null, `${safeName}_${timestamp}${ext}`);
    },
  }),
  limits: { fileSize: MAX_CHUNK_SIZE },
  fileFilter: (_req, file, cb) => {
    const allowed = [".zip", ".exe", ".msi"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error("ZIP、EXE、MSIファイルのみアップロード可能です"));
    }
  },
});

function handleMulterUpload(req: Request, res: Response, next: NextFunction) {
  upload.single("file")(req, res, (err: any) => {
    if (err instanceof MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ error: "ファイルサイズが上限を超えています。チャンクアップロードを使用してください。" });
      }
      return res.status(400).json({ error: `アップロードエラー: ${err.message}` });
    }
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
}

router.post(
  "/admin/downloads/upload",
  requireAuth,
  requireSystemAdmin,
  handleMulterUpload,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "ファイルが選択されていません" });
      }

      const category = (req.body.category as string) || "yupuri";
      if (!ALLOWED_CATEGORIES.has(category)) {
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ error: "無効なカテゴリです" });
      }

      const description = (req.body.description as string) || "";
      const version = (req.body.version as string) || "";

      const ext = path.extname(req.file.originalname).toLowerCase();
      await objectStorage.putFromPath(req.file.filename, req.file.path, contentTypeForExtension(ext));
      if (objectStorage.provider !== "local") {
        fs.rmSync(req.file.path, { force: true });
      }

      const oldMeta = await storage.getSystemSetting(`download_${category}`);
      if (oldMeta?.value) {
        try {
          const oldData = JSON.parse(oldMeta.value);
          await deleteStoredObject(oldData);
        } catch {}
      }

      const meta = {
        originalFilename: req.file.originalname,
        storedFilename: req.file.filename,
        storageKey: req.file.filename,
        storageProvider: objectStorage.provider,
        size: req.file.size,
        description,
        version,
        uploadedAt: new Date().toISOString(),
      };

      await storage.setSystemSetting(`download_${category}`, JSON.stringify(meta), false);

      res.json({ success: true, meta });
    } catch (error) {
      console.error("File upload error:", error);
      res.status(500).json({ error: "ファイルのアップロードに失敗しました" });
    }
  }
);

router.get("/admin/downloads/:category", requireAuth, requireSystemAdmin, validateCategory, async (req, res) => {
  try {
    const { category } = req.params;
    const setting = await storage.getSystemSetting(`download_${category}`);
    if (!setting?.value) {
      return res.json({ available: false });
    }
    const meta = JSON.parse(setting.value);
    res.json({ available: true, ...meta });
  } catch (error) {
    res.status(500).json({ error: "ダウンロード情報の取得に失敗しました" });
  }
});

router.delete("/admin/downloads/:category", requireAuth, requireSystemAdmin, validateCategory, async (req, res) => {
  try {
    const { category } = req.params;
    const setting = await storage.getSystemSetting(`download_${category}`);
    if (setting?.value) {
      const meta = JSON.parse(setting.value);
      await deleteStoredObject(meta);
    }
    await storage.setSystemSetting(`download_${category}`, "", false);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "ファイルの削除に失敗しました" });
  }
});

router.get("/downloads/:category", requireAuth, validateCategory, async (req, res) => {
  try {
    const { category } = req.params;
    const setting = await storage.getSystemSetting(`download_${category}`);
    if (!setting?.value) {
      return res.status(404).json({ error: "ダウンロードファイルが見つかりません" });
    }
    const meta = JSON.parse(setting.value);
    const objectKey = meta.storageKey || meta.storedFilename;
    if (!objectKey) {
      return res.status(404).json({ error: "ダウンロードファイルが見つかりません" });
    }
    const storedObjectStorage = storageForMeta(meta);
    if (!await storedObjectStorage.exists(objectKey)) {
      return res.status(404).json({ error: "ファイルが存在しません" });
    }
    await storedObjectStorage.send(objectKey, meta.originalFilename, res);
  } catch (error) {
    res.status(500).json({ error: "ダウンロードに失敗しました" });
  }
});

router.get("/downloads/:category/info", requireAuth, validateCategory, async (req, res) => {
  try {
    const { category } = req.params;
    const setting = await storage.getSystemSetting(`download_${category}`);
    if (!setting?.value) {
      return res.json({ available: false });
    }
    const meta = JSON.parse(setting.value);
    const objectKey = meta.storageKey || meta.storedFilename;
    if (!objectKey) {
      return res.json({ available: false });
    }
    const fileExists = await storageForMeta(meta).exists(objectKey);
    if (!fileExists) {
      return res.json({
        available: false,
        fileMissing: true,
        filename: meta.originalFilename,
        size: meta.size,
        uploadedAt: meta.uploadedAt,
      });
    }
    res.json({
      available: true,
      filename: meta.originalFilename,
      size: meta.size,
      version: meta.version,
      description: meta.description,
      uploadedAt: meta.uploadedAt,
    });
  } catch (error) {
    res.status(500).json({ error: "情報の取得に失敗しました" });
  }
});

export default router;
