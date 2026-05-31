export class WaggleError extends Error {
  override name = "WaggleError";
}

export class WaggleAPIError extends WaggleError {
  override name = "WaggleAPIError";
  readonly status: number;

  constructor(message: string, options: { status: number }) {
    super(message);
    this.status = options.status;
  }
}

export class WaggleValidationError extends WaggleError {
  override name = "WaggleValidationError";
}
