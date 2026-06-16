import { buildContainer } from "./container.js";

/** Bounded time to drain in-flight work before forcing exit. */
const SHUTDOWN_TIMEOUT_MS = 10_000;

function main(): void {
  // Fails fast here if configuration is invalid (loadConfig throws).
  const { app, config, logger, db } = buildContainer();

  const server = app.listen(config.PORT, () => {
    logger.info({
      message: `AGX backend listening on port ${config.PORT}`,
      context: { env: config.NODE_ENV, service: config.SERVICE_NAME },
    });
  });

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ message: `Received ${signal}, shutting down gracefully` });

    const forceTimer = setTimeout(() => {
      logger.error({ message: "Graceful shutdown timed out; forcing exit" });
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceTimer.unref();

    try {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      await db.close();
      logger.info({ message: "Shutdown complete" });
      clearTimeout(forceTimer);
      process.exit(0);
    } catch (error) {
      logger.error({ message: "Error during shutdown", error });
      clearTimeout(forceTimer);
      process.exit(1);
    }
  };

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

main();
