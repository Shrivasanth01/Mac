export class ApiError extends Error {
  public status: number;
  public detail: string;
  public fieldErrors?: Record<string, string>;

  constructor(status: number, detail: string, fieldErrors?: Record<string, string>) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (error && typeof error === 'object') {
    const anyErr = error as Record<string, unknown>;

    // FastAPI HTTPException { detail: "..." } or validation error { detail: [{ loc, msg }] }
    if (typeof anyErr.status === 'number' && anyErr.data) {
      const data = anyErr.data as Record<string, unknown>;
      if (typeof data.detail === 'string') {
        return new ApiError(anyErr.status, data.detail);
      }
      if (Array.isArray(data.detail)) {
        const fieldErrors: Record<string, string> = {};
        for (const item of data.detail) {
          if (item && item.loc && item.msg) {
            const field = item.loc[item.loc.length - 1];
            fieldErrors[String(field)] = item.msg;
          }
        }
        return new ApiError(anyErr.status, 'Validation failed for one or more fields.', fieldErrors);
      }
    }

    if (typeof anyErr.message === 'string') {
      return new ApiError(500, anyErr.message);
    }
  }

  return new ApiError(500, 'An unexpected network error occurred. Please verify your connection.');
}

