import bcrypt from "bcrypt";
import { db } from "./db";
import { users, organizations, organizationMembers, orders } from "@shared/schema";
import { eq, and, inArray } from "drizzle-orm";
import { seedPlanConfigs } from "./services/plan-config-service";

const SALT_ROUNDS = 10;

export async function seedInitialAdmin() {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@test.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123";

  try {
    // Check if admin user already exists
    const existingAdmin = await db.query.users.findFirst({
      where: eq(users.email, adminEmail),
    });

    if (existingAdmin) {
      console.log("Initial admin account already exists");
    } else {
      console.log("Creating initial admin account...");

      const hashedPassword = await bcrypt.hash(adminPassword, SALT_ROUNDS);

      const [adminUser] = await db.insert(users).values({
        email: adminEmail,
        password: hashedPassword,
        firstName: "管理者",
        lastName: "テスト",
      }).returning();

      let systemOrg = await db.query.organizations.findFirst({
        where: eq(organizations.name, "システム管理"),
      });

      if (!systemOrg) {
        const [newOrg] = await db.insert(organizations).values({
          name: "システム管理",
          description: "システム管理者用組織",
        }).returning();
        systemOrg = newOrg;
      }

      await db.insert(organizationMembers).values({
        userId: adminUser.id,
        organizationId: systemOrg.id,
        role: "system_admin",
      });

      console.log("Initial admin account created successfully");
      console.log("  Email:", adminEmail);
      console.log("  Password: [set via ADMIN_PASSWORD env or default]");
    }
  } catch (error) {
    console.error("Failed to seed initial admin:", error);
    throw error;
  }

  try {
    await seedPlanConfigs();
  } catch (error) {
    console.error("Failed to seed plan configs:", error);
    throw error;
  }
}

export async function runDataMigrations() {
  try {
    const updated = await db.update(orders)
      .set({ customerName: "Amazon購入者" })
      .where(
        and(
          inArray(orders.platform, ["amazon_jp", "amazon_us"]),
          eq(orders.customerName, "Unknown")
        )
      )
      .returning({ id: orders.id });
    if (updated.length > 0) {
      console.log(`[migration] Updated ${updated.length} Amazon orders from "Unknown" to "Amazon購入者"`);
    }
  } catch (error) {
    console.error("[migration] Failed to update Amazon customer names:", error);
    throw error;
  }
}
