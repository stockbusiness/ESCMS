import { seedInitialAdmin, runDataMigrations } from "./seed";
import { storage } from "./storage";

export const startupTaskNames = [
  "seed-initial-admin",
  "data-migrations",
  "seed-default-plugins",
  "repair-orphaned-stores",
] as const;

export type StartupTaskName = typeof startupTaskNames[number];

export async function runStartupTask(task: StartupTaskName): Promise<void> {
  switch (task) {
    case "seed-initial-admin":
      if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
        throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required for seed-initial-admin");
      }
      await seedInitialAdmin();
      return;
    case "data-migrations":
      await runDataMigrations();
      return;
    case "seed-default-plugins":
      await storage.seedDefaultPlugins();
      return;
    case "repair-orphaned-stores":
      await storage.repairOrphanedStores();
      return;
  }
}
