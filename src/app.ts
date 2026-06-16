import express, { Application, RequestHandler } from "express";
import { createErrorMiddleware } from "./common/errorMiddleware.js";
import { ILogger } from "./common/logger.js";
import { generateErrorResponse } from "./common/response.js";
import { createChatModule } from "./modules/chat/chatRoute.js";
import { createExampleModule } from "./modules/example/exampleRoute.js";
import { IExampleService } from "./modules/example/interfaces/IExampleService.js";
import { createHealthModule } from "./modules/health/healthRoute.js";

/** Everything buildApp needs, supplied by the composition root. */
export interface IAppDependencies {
  logger: ILogger;
  authMiddleware: RequestHandler;
  exampleService: IExampleService;
}

/**
 * Construct the Express application: base middleware → module routers → 404 →
 * terminal error middleware. Does NOT call listen() (server.ts owns that).
 */
export function buildApp(deps: IAppDependencies): Application {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json());

  // Unauthenticated.
  app.use("/health", createHealthModule());

  // Authenticated feature modules.
  app.use("/v1/examples", createExampleModule(deps.exampleService, deps.authMiddleware));
  app.use("/v1/chat", createChatModule(deps.authMiddleware));

  // Unknown route → uniform 404 envelope.
  app.use((req, res) => {
    res
      .status(404)
      .json(generateErrorResponse(`Route not found: ${req.method} ${req.path}`, 404));
  });

  // Terminal error middleware — MUST be registered last.
  app.use(createErrorMiddleware(deps.logger));

  return app;
}
