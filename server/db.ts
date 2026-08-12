import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "@shared/schema";

const { Pool } = pg;

function readPositiveInteger(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const databasePoolConfig = {
  connectionString: process.env.DATABASE_URL,
  max: readPositiveInteger("DB_POOL_MAX", 20),
  idleTimeoutMillis: readPositiveInteger("DB_IDLE_TIMEOUT_MS", 30000),
  connectionTimeoutMillis: readPositiveInteger("DB_CONNECTION_TIMEOUT_MS", 5000),
  application_name: process.env.DB_APPLICATION_NAME || "escms-api",
};

export const pool = new Pool(databasePoolConfig);
export const db = drizzle(pool, { schema });
