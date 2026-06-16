/** Uniform response envelope returned by every endpoint. */
export interface IResponseEnvelope<T = unknown> {
  message: string;
  statusCode: number;
  success: boolean;
  data?: T;
}

/** Build a success envelope (synchronous, no side effects). */
export function generateSuccessResponse<T = unknown>(
  data?: T,
  message = "OK",
  statusCode = 200,
): IResponseEnvelope<T> {
  return { message, statusCode, success: true, data };
}

/** Build an error envelope (synchronous, no side effects). */
export function generateErrorResponse<T = unknown>(
  message: string,
  statusCode = 500,
  data?: T,
): IResponseEnvelope<T> {
  return { message, statusCode, success: false, data };
}
