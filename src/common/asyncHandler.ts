import { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Wrap an async route handler so rejected promises are forwarded to Express's
 * error pipeline via next(err) instead of crashing the process. Controllers
 * can then simply `throw` and let the terminal error middleware respond.
 */
export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
