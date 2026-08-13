import path from "path";
import { decryptBackupFile } from "../lib/backup-encryption";

async function main(): Promise<void> {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) {
    throw new Error("Usage: npm run backup:decrypt -- <encrypted-file> <output.sql.gz>");
  }
  await decryptBackupFile(path.resolve(input), path.resolve(output));
  console.log(`Backup decrypted and authenticated: ${path.basename(output)}`);
}

main().catch((error) => {
  console.error("Backup decryption failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
