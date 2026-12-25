/**
 * Standardized API error.
 *
 * Instead of handling raw fetch errors throughout the app,
 * we expose a consistent error structure.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly responseData?: unknown,
  ) {
    super(message);

    this.name = "ApiError";
  }
}
