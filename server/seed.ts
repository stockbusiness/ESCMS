import bcrypt from "bcrypt";
import { db } from "./db";
import { users, organizations, organizationMembers } from "@shared/schema";
import { eq } from "drizzle-orm";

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
      return;
    }

    console.log("Creating initial admin account...");

    // Hash password
    const hashedPassword = await bcrypt.hash(adminPassword, SALT_ROUNDS);

    // Create admin user
    const [adminUser] = await db.insert(users).values({
      email: adminEmail,
      password: hashedPassword,
      firstName: "管理者",
      lastName: "テスト",
    }).returning();

    // Create system organization if it doesn't exist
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

    // Add admin as system_admin
    await db.insert(organizationMembers).values({
      userId: adminUser.id,
      organizationId: systemOrg.id,
      role: "system_admin",
    });

    console.log("Initial admin account created successfully");
    console.log("  Email:", adminEmail);
    console.log("  Password: [set via ADMIN_PASSWORD env or default]");
  } catch (error) {
    console.error("Failed to seed initial admin:", error);
  }
}
