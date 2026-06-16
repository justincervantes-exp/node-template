import { Router } from "express";
import { HealthController } from "./healthController.js";

/** Feature-module factory: GET /health (UNAUTHENTICATED). Mounted at /health. */
export function createHealthModule(): Router {
  const router = Router();
  const controller = new HealthController();
  router.get("/", controller.check);
  return router;
}
