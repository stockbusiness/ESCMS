import type { OsJobType, OsJobStatus } from "@shared/schema";
import { getOsRepositories } from "../repositories";
import { osLogger } from "../logger";
import { runDecisionEngineUseCase } from "../usecases/run-decision-engine";
import { runInsightEngineUseCase, collectInventoryDataUseCase } from "../usecases/run-insight-engine";
import { calculateDependencyUseCase } from "../usecases/calculate-dependency";

const log = osLogger("job-runner");

function generateIdempotencyKey(organizationId: string, jobType: OsJobType, date?: Date): string {
  const d = date || new Date();
  const dateStr = d.toISOString().split("T")[0];
  return `${organizationId}:${jobType}:${dateStr}`;
}

export async function enqueueJob(
  organizationId: string,
  jobType: OsJobType,
  options?: { date?: Date },
): Promise<{ jobId: string; status: OsJobStatus; alreadyExists: boolean }> {
  const repos = getOsRepositories();
  const idempotencyKey = generateIdempotencyKey(organizationId, jobType, options?.date);

  const existing = await repos.job.findByIdempotencyKey(idempotencyKey);

  if (existing) {
    if (existing.status === "running" || existing.status === "completed") {
      return { jobId: existing.id, status: existing.status as OsJobStatus, alreadyExists: true };
    }
    if (existing.status === "failed") {
      await repos.job.updateJobStatus(existing.id, { status: "pending", errorMessage: null, result: null, startedAt: null, completedAt: null });
      return { jobId: existing.id, status: "pending", alreadyExists: false };
    }
    return { jobId: existing.id, status: existing.status as OsJobStatus, alreadyExists: true };
  }

  const newJob = await repos.job.createJob({
    organizationId,
    jobType,
    status: "pending",
    idempotencyKey,
  });

  return { jobId: newJob.id, status: "pending", alreadyExists: false };
}

export async function executeJob(jobId: string): Promise<void> {
  const repos = getOsRepositories();
  const job = await repos.job.getJob(jobId);

  if (!job) {
    log.error(`Job not found: ${jobId}`);
    return;
  }

  if (job.status !== "pending") {
    log.warn(`Job ${jobId} is not pending (status: ${job.status})`);
    return;
  }

  await repos.job.updateJobStatus(jobId, { status: "running", startedAt: new Date() });

  log.info(`Executing job ${job.jobType}`, job.organizationId, { jobId });

  try {
    let result: any;

    switch (job.jobType) {
      case "decision_engine":
        result = await runDecisionEngineUseCase(job.organizationId);
        break;
      case "insight_engine":
        result = await runInsightEngineUseCase(job.organizationId);
        break;
      case "dependency_analysis":
        result = await calculateDependencyUseCase(job.organizationId);
        break;
      case "inventory_collection":
        result = await collectInventoryDataUseCase(job.organizationId);
        break;
      default:
        throw new Error(`Unknown job type: ${job.jobType}`);
    }

    await repos.job.updateJobStatus(jobId, {
      status: "completed",
      result: result,
      completedAt: new Date(),
    });

    log.info(`Job completed: ${job.jobType}`, job.organizationId, { jobId });
  } catch (error: any) {
    const errorMessage = error?.message || String(error);

    await repos.job.updateJobStatus(jobId, {
      status: "failed",
      errorMessage,
      completedAt: new Date(),
    });

    log.error(`Job failed: ${job.jobType} - ${errorMessage}`, job.organizationId, { jobId });
  }
}

export async function enqueueAndExecute(
  organizationId: string,
  jobType: OsJobType,
  options?: { date?: Date },
): Promise<{ jobId: string; status: OsJobStatus; result?: any }> {
  const repos = getOsRepositories();
  const { jobId, status, alreadyExists } = await enqueueJob(organizationId, jobType, options);

  if (alreadyExists && status === "completed") {
    const job = await repos.job.getJob(jobId);
    return { jobId, status: "completed", result: job?.result };
  }

  if (alreadyExists && status === "running") {
    return { jobId, status: "running" };
  }

  await executeJob(jobId);

  const completedJob = await repos.job.getJob(jobId);
  return {
    jobId,
    status: completedJob?.status as OsJobStatus || "failed",
    result: completedJob?.result,
  };
}

export async function getJobStatus(jobId: string): Promise<any | null> {
  return getOsRepositories().job.getJob(jobId);
}

export async function getLatestJobRun(
  organizationId: string,
  jobType: OsJobType,
): Promise<any | null> {
  return getOsRepositories().job.getLatestJob(organizationId, jobType);
}

export async function getJobHistory(
  organizationId: string,
  jobType?: OsJobType,
  limit: number = 20,
): Promise<any[]> {
  return getOsRepositories().job.getJobHistory(organizationId, jobType, limit);
}
