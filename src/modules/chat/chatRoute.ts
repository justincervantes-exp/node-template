import { RequestHandler, Router } from "express";
import { asyncHandler } from "../../common/asyncHandler.js";
import { ChatController } from "./chatController.js";

/**
 * Feature-module factory. Returns an auth-protected Router exposing the SSE
 * streaming endpoint. Mounted at /v1/chat → POST /v1/chat/stream.
 */
export function createChatModule(authMiddleware: RequestHandler): Router {
  const router = Router();
  const controller = new ChatController();

  router.use(authMiddleware);
  router.post("/stream", asyncHandler(controller.stream));

  return router;
}
