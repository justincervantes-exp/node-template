import { RequestHandler, Router } from "express";
import { asyncHandler } from "../../common/asyncHandler";
import { ExampleController } from "./exampleController";
import { IExampleService } from "./interfaces/IExampleService";

/**
 * Feature-module factory. Returns an auth-protected Router. Mounted at
 * /v1/examples. `authMiddleware` is applied per-route here (health is exempt).
 */
export function createExampleModule(
  service: IExampleService,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();
  const controller = new ExampleController(service);

  router.use(authMiddleware);
  router.get("/", asyncHandler(controller.list));
  router.get("/:id", asyncHandler(controller.getById));
  router.post("/", asyncHandler(controller.create));

  return router;
}
