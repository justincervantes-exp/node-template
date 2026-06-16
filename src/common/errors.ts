/** Stable, machine-readable error codes carried in the response envelope. */
export enum ErrorCode {
  INTERNAL = "INTERNAL_ERROR",
  VALIDATION = "VALIDATION_ERROR",
  BAD_REQUEST = "BAD_REQUEST",
  UNAUTHORIZED = "UNAUTHORIZED",
  FORBIDDEN = "FORBIDDEN",
  NOT_FOUND = "NOT_FOUND",
}

/**
 * Application error. Controllers/services THROW these; the terminal error
 * middleware is the only place that formats them into an HTTP response.
 */
export class CustomError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 500,
    code: ErrorCode = ErrorCode.INTERNAL,
    details?: unknown,
  ) {
    super(message);
    this.name = "CustomError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    // Restore prototype chain (TS + extending built-ins).
    Object.setPrototypeOf(this, CustomError.prototype);
  }
}
