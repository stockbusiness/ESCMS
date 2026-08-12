import { createServer } from "http";
import { createApp, log } from "./app";
import { bootstrapApplication } from "./bootstrap";
import { startScheduler, stopScheduler } from "./services/scheduler";
import { pool } from "./db";

const app = createApp();
const httpServer = createServer(app);

async function main(): Promise<void> {
  await bootstrapApplication(app, httpServer);
  const port = parseInt(process.env.PORT || "5000", 10);
  httpServer.listen({ port, host: "0.0.0.0", reusePort: true }, () => {
    log(`serving on port ${port}`);
    startScheduler();
  });
}

main().catch((error) => {
  console.error("Application startup failed:", error);
  process.exitCode = 1;
});

process.on("uncaughtException", (err) => console.error("Uncaught Exception:", err));
process.on("unhandledRejection", (reason) => console.error("Unhandled Rejection:", reason));

function gracefulShutdown(signal: string) {
  console.log(`${signal} received. Shutting down gracefully...`);
  stopScheduler();
  httpServer.close(() => {
    void pool.end().finally(() => {
      console.log("Server closed");
      process.exit(0);
    });
  });
  setTimeout(() => {
    console.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10000).unref();
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
