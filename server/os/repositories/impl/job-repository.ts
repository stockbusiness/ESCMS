import { db } from "../../../db";
import { osJobRuns, type OsJobType, type OsJobStatus } from "@shared/schema";
import { eq, and, desc } from "drizzle-orm";
import type { IOsJobRepository } from "../types";

export class OsJobRepository implements IOsJobRepository {
  async findByIdempotencyKey(idempotencyKey: string): Promise<any | null> {
    const [job] = await db
      .select()
      .from(osJobRuns)
      .where(eq(osJobRuns.idempotencyKey, idempotencyKey))
      .limit(1);
    return job || null;
  }

  async createJob(data: { organizationId: string; jobType: OsJobType; status: OsJobStatus; idempotencyKey: string }): Promise<any> {
    const [newJob] = await db
      .insert(osJobRuns)
      .values(data)
      .returning();
    return newJob;
  }

  async updateJobStatus(jobId: string, update: { status?: OsJobStatus; result?: any; errorMessage?: string | null; startedAt?: Date | null; completedAt?: Date | null }): Promise<void> {
    await db
      .update(osJobRuns)
      .set(update)
      .where(eq(osJobRuns.id, jobId));
  }

  async getJob(jobId: string): Promise<any | null> {
    const [job] = await db
      .select()
      .from(osJobRuns)
      .where(eq(osJobRuns.id, jobId))
      .limit(1);
    return job || null;
  }

  async getLatestJob(organizationId: string, jobType: OsJobType): Promise<any | null> {
    const [job] = await db
      .select()
      .from(osJobRuns)
      .where(and(
        eq(osJobRuns.organizationId, organizationId),
        eq(osJobRuns.jobType, jobType),
      ))
      .orderBy(desc(osJobRuns.createdAt))
      .limit(1);
    return job || null;
  }

  async getJobHistory(organizationId: string, jobType?: OsJobType, limit: number = 20): Promise<any[]> {
    const conditions: any[] = [eq(osJobRuns.organizationId, organizationId)];
    if (jobType) conditions.push(eq(osJobRuns.jobType, jobType));

    return db
      .select()
      .from(osJobRuns)
      .where(and(...conditions))
      .orderBy(desc(osJobRuns.createdAt))
      .limit(limit);
  }
}
