import type { Response } from "express";
import { NotFoundError, ForbiddenError, ValidationError, PlanLimitError } from "./ownership-guards";

export function handleUseCaseError(res: Response, error: unknown, fallbackMessage: string): void {
  if (error instanceof NotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof ForbiddenError) {
    res.status(403).json({ error: error.message });
    return;
  }
  if (error instanceof ValidationError) {
    res.status(400).json({ error: error.message });
    return;
  }
  if (error instanceof PlanLimitError) {
    res.status(403).json({ error: error.message, limitReached: true, limitType: error.limitType });
    return;
  }
  console.error(fallbackMessage, error);
  res.status(500).json({ error: fallbackMessage });
}
