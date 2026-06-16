import { Request, Response } from "express";
import { generateSuccessResponse } from "../../common/response.js";

/** Liveness probe. No dependencies, no auth. */
export class HealthController {
  public check = (_req: Request, res: Response): void => {
    res.status(200).json(generateSuccessResponse({ status: "ok" }, "Service healthy"));
  };
}
