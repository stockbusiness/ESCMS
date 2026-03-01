import { Router, type Request, type Response, type NextFunction } from "express";
import multer, { MulterError } from "multer";
import path from "path";
import fs from "fs";
import { storage } from "../storage";
import { requireAuth, requireSystemAdmin } from "../middleware";

const router = Router();

const UPLOADS_DIR = path.resolve(process.cwd(), "uploads", "downloads");
const ALLOWED_CATEGORIES = new Set(["yupuri"]);

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function validateCategory(req: Request, res: Response, next: NextFunction) {
  const category = req.params.category || req.body?.category;
  if (category && !ALLOWED_CATEGORIES.has(category)) {
    return res.status(400).json({ error: "無効なカテゴリです" });
  }
  next();
}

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
  limits: { fileSize: 500 * 1024 * 1024 },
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
        return res.status(400).json({ error: "ファイルサイズが500MBを超えています" });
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

      const oldMeta = await storage.getSystemSetting(`download_${category}`);
      if (oldMeta?.value) {
        try {
          const oldData = JSON.parse(oldMeta.value);
          if (oldData.storedFilename) {
            const oldPath = path.join(UPLOADS_DIR, oldData.storedFilename);
            if (fs.existsSync(oldPath)) {
              fs.unlinkSync(oldPath);
            }
          }
        } catch {}
      }

      const meta = {
        originalFilename: req.file.originalname,
        storedFilename: req.file.filename,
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
      if (meta.storedFilename) {
        const filePath = path.join(UPLOADS_DIR, meta.storedFilename);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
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
    if (!meta.storedFilename) {
      return res.status(404).json({ error: "ダウンロードファイルが見つかりません" });
    }
    const filePath = path.join(UPLOADS_DIR, meta.storedFilename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: "ファイルが存在しません" });
    }
    res.download(filePath, meta.originalFilename);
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
    if (!meta.storedFilename) {
      return res.json({ available: false });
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
