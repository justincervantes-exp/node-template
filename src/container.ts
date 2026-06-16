import { Application, RequestHandler } from "express";
import { buildApp, IAppDependencies } from "./app.js";
import { createAuthMiddleware } from "./common/authMiddleware.js";
import { IConfig, loadConfig } from "./common/config.js";
import { createLogger, ILogger } from "./common/logger.js";
import { createAiProvider, IAiProvider } from "./lib/ai/provider.js";
import { createPostgresClient, IPostgresClient } from "./lib/db/postgres.js";
import { ExampleService } from "./modules/example/exampleService.js";

/** Fully wired application graph returned by the composition root. */
export interface IContainer {
  config: IConfig;
  logger: ILogger;
  db: IPostgresClient;
  aiProvider: IAiProvider;
  app: Application;
}

/**
 * Manual composition root. Constructs config, shared clients, then each
 * module's service → controller → router by hand (no DI library), and wires
 * them into the Express app. Accepts an explicit config for tests.
 */
export function buildContainer(config: IConfig = loadConfig()): IContainer {
  // Shared clients.
  const logger = createLogger(config);
  const db = createPostgresClient(config);
  const aiProvider = createAiProvider(config);
  const authMiddleware: RequestHandler = createAuthMiddleware(config);

  // Per-module services (constructor injection).
  const exampleService = new ExampleService(db, logger);

  const deps: IAppDependencies = { logger, authMiddleware, exampleService };
  const app = buildApp(deps);

  return { config, logger, db, aiProvider, app };
}
