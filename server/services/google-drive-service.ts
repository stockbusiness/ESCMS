import { storage } from "../storage";
import { encryptToken, decryptToken } from "../encryption";
import {
  getDriveClient,
  refreshGoogleToken,
} from "../integrations/google-drive";
import type { YupuriDriveConfig, CarrierType } from "@shared/schema";

async function getValidAccessToken(config: YupuriDriveConfig): Promise<string> {
  if (!config.googleRefreshToken) {
    throw new Error("Google Drive未接続です。管理画面から接続してください。");
  }

  const decryptedRefresh = decryptToken(config.googleRefreshToken) || config.googleRefreshToken;

  const now = new Date();
  if (config.googleAccessToken && config.googleTokenExpiresAt && config.googleTokenExpiresAt > now) {
    const decryptedAccess = decryptToken(config.googleAccessToken) || config.googleAccessToken;
    return decryptedAccess;
  }

  const refreshed = await refreshGoogleToken(decryptedRefresh);
  const encryptedAccess = encryptToken(refreshed.accessToken) || refreshed.accessToken;

  await storage.updateYupuriDriveTokens(config.id, encryptedAccess, refreshed.expiresAt);

  return refreshed.accessToken;
}

async function findOrCreateFolder(
  accessToken: string,
  name: string,
  parentId?: string
): Promise<string> {
  const drive = await getDriveClient(accessToken);

  let query = `name='${name}' and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  if (parentId) {
    query += ` and '${parentId}' in parents`;
  }

  const existing = await drive.files.list({ q: query, fields: "files(id,name)", spaces: "drive" });
  if (existing.data.files && existing.data.files.length > 0) {
    return existing.data.files[0].id!;
  }

  const fileMetadata: any = {
    name,
    mimeType: "application/vnd.google-apps.folder",
  };
  if (parentId) {
    fileMetadata.parents = [parentId];
  }

  const created = await drive.files.create({
    requestBody: fileMetadata,
    fields: "id",
  });

  return created.data.id!;
}

export async function initializeDriveFolders(orgId: string): Promise<YupuriDriveConfig> {
  const config = await storage.getYupuriDriveConfig(orgId);
  if (!config) {
    throw new Error("Google Drive設定が見つかりません。先にGoogleアカウントを接続してください。");
  }

  const accessToken = await getValidAccessToken(config);

  const rootFolderId = await findOrCreateFolder(accessToken, "ESCMS");
  const yupuriFolderId = await findOrCreateFolder(accessToken, "yupuri", rootFolderId);
  const inboxFolderId = await findOrCreateFolder(accessToken, "inbox", yupuriFolderId);
  const processingFolderId = await findOrCreateFolder(accessToken, "processing", yupuriFolderId);
  const doneFolderId = await findOrCreateFolder(accessToken, "done", yupuriFolderId);
  const errorFolderId = await findOrCreateFolder(accessToken, "error", yupuriFolderId);
  const resultFolderId = await findOrCreateFolder(accessToken, "result", yupuriFolderId);
  const logsFolderId = await findOrCreateFolder(accessToken, "logs", yupuriFolderId);

  const updated = await storage.upsertYupuriDriveConfig({
    organizationId: orgId,
    rootFolderId,
    yupuriFolderId,
    inboxFolderId,
    processingFolderId,
    doneFolderId,
    errorFolderId,
    resultFolderId,
    logsFolderId,
    isActive: true,
  });

  return updated;
}

export async function uploadCsvToInbox(
  orgId: string,
  fileName: string,
  csvContent: string,
  batchId: string
): Promise<string> {
  const config = await storage.getYupuriDriveConfig(orgId);
  if (!config || !config.inboxFolderId) {
    throw new Error("Driveフォルダが未設定です。先にセットアップを実行してください。");
  }

  const accessToken = await getValidAccessToken(config);
  const drive = await getDriveClient(accessToken);

  await storage.updateYupuriBatchStatus(batchId, "uploading");

  const tmpFileName = `${fileName}.tmp`;
  const bom = "\uFEFF";
  const contentWithBom = bom + csvContent;

  const tmpFile = await drive.files.create({
    requestBody: {
      name: tmpFileName,
      parents: [config.inboxFolderId],
    },
    media: {
      mimeType: "text/csv",
      body: contentWithBom,
    },
    fields: "id",
  });

  const fileId = tmpFile.data.id!;

  await drive.files.update({
    fileId,
    requestBody: { name: fileName },
  });

  await storage.updateYupuriBatchStatus(batchId, "uploaded", undefined, fileId);

  return fileId;
}

interface YupuriResult {
  tenantId: string;
  batchId: string;
  status: string;
  printedCount: number;
  errorMessage: string;
  startedAt: string;
  finishedAt: string;
  machine: string;
}

export async function pullResults(orgId: string): Promise<{
  processed: number;
  results: { batchId: string; status: string; printedCount: number; error?: string }[];
}> {
  const config = await storage.getYupuriDriveConfig(orgId);
  if (!config || !config.resultFolderId) {
    throw new Error("Driveフォルダが未設定です。");
  }

  const accessToken = await getValidAccessToken(config);
  const drive = await getDriveClient(accessToken);

  const fileList = await drive.files.list({
    q: `'${config.resultFolderId}' in parents and mimeType='application/json' and trashed=false`,
    fields: "files(id,name)",
    spaces: "drive",
  });

  const files = fileList.data.files || [];
  const results: { batchId: string; status: string; printedCount: number; error?: string }[] = [];

  for (const file of files) {
    try {
      const content = await drive.files.get({ fileId: file.id!, alt: "media" });
      const resultData = content.data as unknown as YupuriResult;

      if (!resultData.batchId) continue;

      const batch = await storage.getYupuriBatch(resultData.batchId);
      if (!batch || batch.organizationId !== orgId) continue;
      if (batch.status === "done" || batch.status === "error") continue;

      const newStatus = resultData.status === "DONE" ? "done" : "error";
      await storage.updateYupuriBatchStatus(
        resultData.batchId,
        newStatus as any,
        resultData.errorMessage || undefined,
        undefined,
        resultData.printedCount,
      );

      results.push({
        batchId: resultData.batchId,
        status: newStatus,
        printedCount: resultData.printedCount,
        error: resultData.errorMessage || undefined,
      });

      if (config.logsFolderId) {
        try {
          await drive.files.update({
            fileId: file.id!,
            addParents: config.logsFolderId,
            removeParents: config.resultFolderId,
          });
        } catch (moveErr) {
          console.error(`Failed to move result file ${file.name} to logs:`, moveErr);
        }
      }
    } catch (err) {
      console.error(`Failed to process result file ${file.name}:`, err);
    }
  }

  return { processed: results.length, results };
}

export async function testDriveConnection(orgId: string): Promise<{ success: boolean; email?: string; error?: string }> {
  try {
    const config = await storage.getYupuriDriveConfig(orgId);
    if (!config) {
      return { success: false, error: "Google Drive未接続です" };
    }

    const accessToken = await getValidAccessToken(config);
    const drive = await getDriveClient(accessToken);

    const about = await drive.about.get({ fields: "user" });
    return {
      success: true,
      email: about.data.user?.emailAddress || undefined,
    };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

export async function getFolderStatus(orgId: string): Promise<{
  folders: { name: string; id: string; fileCount: number }[];
} | null> {
  const config = await storage.getYupuriDriveConfig(orgId);
  if (!config || !config.yupuriFolderId) return null;

  try {
    const accessToken = await getValidAccessToken(config);
    const drive = await getDriveClient(accessToken);

    const folderEntries = [
      { name: "inbox", id: config.inboxFolderId },
      { name: "processing", id: config.processingFolderId },
      { name: "done", id: config.doneFolderId },
      { name: "error", id: config.errorFolderId },
      { name: "result", id: config.resultFolderId },
      { name: "logs", id: config.logsFolderId },
    ];

    const folders: { name: string; id: string; fileCount: number }[] = [];

    for (const entry of folderEntries) {
      if (!entry.id) {
        folders.push({ name: entry.name, id: "", fileCount: 0 });
        continue;
      }
      try {
        const files = await drive.files.list({
          q: `'${entry.id}' in parents and trashed=false`,
          fields: "files(id)",
          spaces: "drive",
        });
        folders.push({ name: entry.name, id: entry.id, fileCount: files.data.files?.length || 0 });
      } catch {
        folders.push({ name: entry.name, id: entry.id, fileCount: 0 });
      }
    }

    return { folders };
  } catch {
    return null;
  }
}

const carrierFolderNames: Record<CarrierType, string> = {
  yamato: "yamato",
  sagawa: "sagawa",
};

export async function initializeCarrierDriveFolders(orgId: string, carrierType: CarrierType) {
  const config = await storage.getYupuriDriveConfig(orgId);
  if (!config) {
    throw new Error("Google Drive設定が見つかりません。先にGoogleアカウントを接続してください。");
  }

  const accessToken = await getValidAccessToken(config);
  const folderName = carrierFolderNames[carrierType];

  const rootFolderId = await findOrCreateFolder(accessToken, "ESCMS");
  const carrierFolderId = await findOrCreateFolder(accessToken, folderName, rootFolderId);
  const inboxFolderId = await findOrCreateFolder(accessToken, "inbox", carrierFolderId);
  const processingFolderId = await findOrCreateFolder(accessToken, "processing", carrierFolderId);
  const doneFolderId = await findOrCreateFolder(accessToken, "done", carrierFolderId);
  const errorFolderId = await findOrCreateFolder(accessToken, "error", carrierFolderId);
  const resultFolderId = await findOrCreateFolder(accessToken, "result", carrierFolderId);
  const logsFolderId = await findOrCreateFolder(accessToken, "logs", carrierFolderId);

  return await storage.upsertCarrierDriveFolders({
    organizationId: orgId,
    carrierType,
    rootFolderId: carrierFolderId,
    inboxFolderId,
    processingFolderId,
    doneFolderId,
    errorFolderId,
    resultFolderId,
    logsFolderId,
    isActive: true,
  });
}

export async function uploadCarrierCsvToInbox(
  orgId: string,
  carrierType: CarrierType,
  csvContent: string,
  fileName: string,
  batchId: string,
): Promise<string> {
  const driveConfig = await storage.getYupuriDriveConfig(orgId);
  if (!driveConfig) throw new Error("Google Drive未接続です。");

  const folderConfig = await storage.getCarrierDriveFolders(orgId, carrierType);
  if (!folderConfig || !folderConfig.inboxFolderId) {
    throw new Error("Driveフォルダが未設定です。先にセットアップを実行してください。");
  }

  const accessToken = await getValidAccessToken(driveConfig);
  const drive = await getDriveClient(accessToken);

  await storage.updateYupuriBatchStatus(batchId, "uploading");

  const tmpFileName = `${fileName}.tmp`;
  const bom = "\uFEFF";
  const contentWithBom = bom + csvContent;

  const tmpFile = await drive.files.create({
    requestBody: {
      name: tmpFileName,
      parents: [folderConfig.inboxFolderId],
    },
    media: {
      mimeType: "text/csv",
      body: contentWithBom,
    },
    fields: "id",
  });

  const fileId = tmpFile.data.id!;

  await drive.files.update({
    fileId,
    requestBody: { name: fileName },
  });

  await storage.updateYupuriBatchStatus(batchId, "uploaded", undefined, fileId);

  return fileId;
}

export async function pullCarrierResults(orgId: string, carrierType: CarrierType): Promise<{
  processed: number;
  results: { batchId: string; status: string; printedCount: number; error?: string }[];
}> {
  const driveConfig = await storage.getYupuriDriveConfig(orgId);
  if (!driveConfig) throw new Error("Google Drive未接続です。");

  const folderConfig = await storage.getCarrierDriveFolders(orgId, carrierType);
  if (!folderConfig || !folderConfig.resultFolderId) {
    throw new Error("Driveフォルダが未設定です。");
  }

  const accessToken = await getValidAccessToken(driveConfig);
  const drive = await getDriveClient(accessToken);

  const fileList = await drive.files.list({
    q: `'${folderConfig.resultFolderId}' in parents and mimeType='application/json' and trashed=false`,
    fields: "files(id,name)",
    spaces: "drive",
  });

  const files = fileList.data.files || [];
  const results: { batchId: string; status: string; printedCount: number; error?: string }[] = [];

  for (const file of files) {
    try {
      const content = await drive.files.get({ fileId: file.id!, alt: "media" });
      const resultData = content.data as unknown as YupuriResult;

      if (!resultData.batchId) continue;

      const batch = await storage.getYupuriBatch(resultData.batchId);
      if (!batch || batch.organizationId !== orgId) continue;
      if (batch.status === "done" || batch.status === "error") continue;

      const newStatus = resultData.status === "DONE" ? "done" : "error";
      await storage.updateYupuriBatchStatus(
        resultData.batchId,
        newStatus as any,
        resultData.errorMessage || undefined,
        undefined,
        resultData.printedCount,
      );

      results.push({
        batchId: resultData.batchId,
        status: newStatus,
        printedCount: resultData.printedCount,
        error: resultData.errorMessage || undefined,
      });

      if (folderConfig.logsFolderId) {
        try {
          await drive.files.update({
            fileId: file.id!,
            addParents: folderConfig.logsFolderId,
            removeParents: folderConfig.resultFolderId,
          });
        } catch (moveErr) {
          console.error(`Failed to move result file ${file.name} to logs:`, moveErr);
        }
      }
    } catch (err) {
      console.error(`Failed to process result file ${file.name}:`, err);
    }
  }

  return { processed: results.length, results };
}

export async function getCarrierFolderStatus(orgId: string, carrierType: CarrierType): Promise<{
  folders: { name: string; id: string; fileCount: number }[];
} | null> {
  const driveConfig = await storage.getYupuriDriveConfig(orgId);
  if (!driveConfig) return null;

  const folderConfig = await storage.getCarrierDriveFolders(orgId, carrierType);
  if (!folderConfig || !folderConfig.rootFolderId) return null;

  try {
    const accessToken = await getValidAccessToken(driveConfig);
    const drive = await getDriveClient(accessToken);

    const folderEntries = [
      { name: "inbox", id: folderConfig.inboxFolderId },
      { name: "processing", id: folderConfig.processingFolderId },
      { name: "done", id: folderConfig.doneFolderId },
      { name: "error", id: folderConfig.errorFolderId },
      { name: "result", id: folderConfig.resultFolderId },
      { name: "logs", id: folderConfig.logsFolderId },
    ];

    const folders: { name: string; id: string; fileCount: number }[] = [];

    for (const entry of folderEntries) {
      if (!entry.id) {
        folders.push({ name: entry.name, id: "", fileCount: 0 });
        continue;
      }
      try {
        const files = await drive.files.list({
          q: `'${entry.id}' in parents and trashed=false`,
          fields: "files(id)",
          spaces: "drive",
        });
        folders.push({ name: entry.name, id: entry.id, fileCount: files.data.files?.length || 0 });
      } catch {
        folders.push({ name: entry.name, id: entry.id, fileCount: 0 });
      }
    }

    return { folders };
  } catch {
    return null;
  }
}
