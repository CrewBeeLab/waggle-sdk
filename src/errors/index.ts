export class WaggleError extends Error {
  override name = "WaggleError";

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

export class WaggleAPIError extends WaggleError {
  override name = "WaggleAPIError";
  readonly status: number;
  readonly code?: string;
  readonly responseBody?: unknown;

  constructor(message: string, options: { status: number; code?: string; responseBody?: unknown; cause?: unknown }) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.status = options.status;
    if (options.code !== undefined) this.code = options.code;
    if (options.responseBody !== undefined) this.responseBody = options.responseBody;
  }
}

export class WaggleAuthenticationError extends WaggleAPIError {
  override name = "WaggleAuthenticationError";
}

export class WagglePermissionDeniedError extends WaggleAPIError {
  override name = "WagglePermissionDeniedError";
}

export class WaggleNotFoundError extends WaggleAPIError {
  override name = "WaggleNotFoundError";
}

export class WaggleConflictError extends WaggleAPIError {
  override name = "WaggleConflictError";
}

export class WaggleRateLimitError extends WaggleAPIError {
  override name = "WaggleRateLimitError";
}

export class WaggleValidationError extends WaggleAPIError {
  override name = "WaggleValidationError";

  constructor(message: string, options?: { status?: number; code?: string; responseBody?: unknown; cause?: unknown }) {
    super(message, {
      status: options?.status ?? 0,
      ...(options?.code === undefined ? {} : { code: options.code }),
      ...(options?.responseBody === undefined ? {} : { responseBody: options.responseBody }),
      ...(options?.cause === undefined ? {} : { cause: options.cause }),
    });
  }
}

export class WaggleBoundaryExpiredError extends WaggleAPIError {
  override name = "WaggleBoundaryExpiredError";
}

export class WaggleToolProviderError extends WaggleAPIError {
  override name = "WaggleToolProviderError";
}

export class WaggleAPIConnectionError extends WaggleError {
  override name = "WaggleAPIConnectionError";
}

export class WaggleAPIConnectionTimeoutError extends WaggleAPIConnectionError {
  override name = "WaggleAPIConnectionTimeoutError";
}
