import { apiRequest } from "@/lib/queryClient";

type DecisionLogEventType = 
  | "issue_viewed"
  | "action_viewed"
  | "action_clicked"
  | "feedback_good"
  | "feedback_bad"
  | "upgrade_clicked"
  | "pdf_generated";

export function useDecisionLog() {
  const logEvent = async (
    eventType: DecisionLogEventType,
    options?: {
      targetType?: string;
      targetId?: string;
      metadata?: Record<string, unknown>;
    }
  ) => {
    try {
      await apiRequest("POST", "/api/os/v1/decision-os/log-event", {
        eventType,
        ...options,
      });
    } catch {
      // silently fail - logging should never block user actions
    }
  };

  return { logEvent };
}
