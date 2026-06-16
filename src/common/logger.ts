import winston from "winston";
import DatadogWinston from "datadog-winston";
import { IConfig } from "./config.js";

/** Structured payload accepted by every log call. */
export interface ILogPayload {
  message: string;
  error?: unknown;
  context?: Record<string, unknown>;
}

/** The single logging surface used across the app (no console.log anywhere). */
export interface ILogger {
  info(payload: ILogPayload): void;
  warn(payload: ILogPayload): void;
  error(payload: ILogPayload): void;
  debug(payload: ILogPayload): void;
}

/** Normalize an unknown thrown value into a serializable shape. */
function serializeError(error: unknown): Record<string, unknown> | undefined {
  if (error === undefined) return undefined;
  if (error instanceof Error) {
    return { name: error.name, message: error.message, stack: error.stack };
  }
  return { value: String(error) };
}

/**
 * Build the winston logger. A Console transport is always present for local
 * visibility; the Datadog HTTP transport is added only when an API key is
 * configured (so dev/test never attempt to ship logs).
 */
export function createLogger(config: IConfig): ILogger {
  const transports: winston.transport[] = [new winston.transports.Console()];

  if (config.DATADOG_API_KEY) {
    transports.push(
      new DatadogWinston({
        apiKey: config.DATADOG_API_KEY,
        service: config.SERVICE_NAME,
        ddsource: "nodejs",
        ddtags: `env:${config.NODE_ENV}`,
      }),
    );
  }

  const base = winston.createLogger({
    level: config.LOG_LEVEL,
    defaultMeta: { service: config.SERVICE_NAME },
    format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
    transports,
  });

  const emit =
    (level: "info" | "warn" | "error" | "debug") =>
    (payload: ILogPayload): void => {
      base.log(level, payload.message, {
        error: serializeError(payload.error),
        context: payload.context,
      });
    };

  return {
    info: emit("info"),
    warn: emit("warn"),
    error: emit("error"),
    debug: emit("debug"),
  };
}
