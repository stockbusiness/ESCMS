import { runLowStockAlertCheck } from "../services/alert-notification-service";

export async function runLowStockAlert(): Promise<Awaited<ReturnType<typeof runLowStockAlertCheck>>> {
  return runLowStockAlertCheck();
}
