import { ErrorRequestHandler } from "express";
import { CustomError } from "./errors.js";
import { ILogger } from "./logger.js";
import { generateErrorResponse } from "./response.js";

/**
 * Terminal Express error handler. Registered LAST in app.ts. Translates thrown
 * CustomErrors (and any unexpected throw) into the uniform response envelope.
 * Must keep all four parameters so Express recognizes it as an error handler.
 */
export function createErrorMiddleware(logger: ILogger): ErrorRequestHandler {
  return (err, req, res, next) => {
    // If the response already started (e.g. SSE stream), defer to Express.
    if (res.headersSent) {
      return next(err);
    }

    const isCustom = err instanceof CustomError;
    const statusCode = isCustom ? err.statusCode : 500;
    const message = isCustom ? err.message : "Internal Server Error";
    const details = isCustom ? err.details : undefined;

    const logPayload = {
      message,
      error: err,
      context: { method: req.method, path: req.path, statusCode },
    };
    if (statusCode >= 500) {
      logger.error(logPayload);
    } else {
      logger.warn(logPayload);
    }

    res.status(statusCode).json(generateErrorResponse(message, statusCode, details));
  };
}
