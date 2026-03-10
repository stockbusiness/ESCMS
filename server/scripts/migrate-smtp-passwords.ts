import { db } from "../db";
import { smtpSettings } from "@shared/schema";
import { encryptToken, isEncrypted } from "../encryption";

async function main() {
  console.log("SMTP パスワードの暗号化マイグレーションを開始します...");

  const all = await db.query.smtpSettings.findMany();
  console.log(`対象レコード数: ${all.length}`);

  let updated = 0;
  let skipped = 0;

  for (const setting of all) {
    if (!setting.password) {
      skipped++;
      continue;
    }

    if (isEncrypted(setting.password)) {
      console.log(`  [スキップ] org=${setting.organizationId} — 既に暗号化済み`);
      skipped++;
      continue;
    }

    const encrypted = encryptToken(setting.password);
    if (!encrypted) {
      console.error(`  [エラー] org=${setting.organizationId} — 暗号化に失敗しました`);
      continue;
    }

    await db.update(smtpSettings)
      .set({ password: encrypted })
      .where(require("drizzle-orm").eq(smtpSettings.id, setting.id));

    console.log(`  [更新] org=${setting.organizationId} — パスワードを暗号化しました`);
    updated++;
  }

  console.log(`\nマイグレーション完了: 更新=${updated}件, スキップ=${skipped}件`);
  process.exit(0);
}

main().catch((err) => {
  console.error("マイグレーション失敗:", err);
  process.exit(1);
});
