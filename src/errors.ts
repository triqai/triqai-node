import type { RateLimitInfo } from "./types/index.js";

export interface RawErrorObject {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface RawResponseMeta {
  generatedAt: string;
  requestId: string;
  version: string;
  [key: string]: unknown;
}

export class TriqaiError extends Error {
  /** HTTP status code from the API response. */
  readonly statusCode: number;
  /** Machine-readable error code from the API (e.g. "validation_error"). */
  readonly code: string;
  /** Correlation ID for support inquiries. */
  readonly requestId: string | undefined;
  /** The raw error body returned by the API. */
  readonly rawError: RawErrorObject | undefined;
  /** Response metadata. */
  readonly meta: RawResponseMeta | undefined;

  constructor(
    message: string,
    statusCode: number,
    opts?: {
      code?: string;
      requestId?: string;
      rawError?: RawErrorObject;
      meta?: RawResponseMeta;
    },
  ) {
    super(message);
    this.name = "TriqaiError";
    this.statusCode = statusCode;
    this.code = opts?.code ?? "unknown_error";
    this.requestId = opts?.requestId;
    this.rawError = opts?.rawError;
    this.meta = opts?.meta;
  }
}

export class AuthenticationError extends TriqaiError {
  constructor(message: string, opts?: ConstructorParameters<typeof TriqaiError>[2]) {
    super(message, 401, { code: "authentication_error", ...opts });
    this.name = "AuthenticationError";
  }
}

export class AuthorizationError extends TriqaiError {
  constructor(message: string, opts?: ConstructorParameters<typeof TriqaiError>[2]) {
    super(message, 403, { code: "authorization_error", ...opts });
    this.name = "AuthorizationError";
  }
}

export class InsufficientCreditsError extends TriqaiError {
  constructor(message: string, opts?: ConstructorParameters<typeof TriqaiError>[2]) {
    super(message, 402, { code: "insufficient_credits", ...opts });
    this.name = "InsufficientCreditsError";
  }
}

export class NotFoundError extends TriqaiError {
  constructor(message: string, opts?: ConstructorParameters<typeof TriqaiError>[2]) {
    super(message, 404, { code: "not_found", ...opts });
    this.name = "NotFoundError";
  }
}

export class ValidationError extends TriqaiError {
  readonly fieldErrors: Record<string, string[]>;

  constructor(
    message: string,
    fieldErrors?: Record<string, string[]>,
    opts?: ConstructorParameters<typeof TriqaiError>[2],
  ) {
    super(message, 422, { code: "validation_error", ...opts });
    this.name = "ValidationError";
    this.fieldErrors = fieldErrors ?? {};
  }
}

export class ClientDisconnectedError extends TriqaiError {
  constructor(message: string, opts?: ConstructorParameters<typeof TriqaiError>[2]) {
    super(message, 499, { code: "client_disconnected", ...opts });
    this.name = "ClientDisconnectedError";
  }
}

export class DuplicateRequestError extends TriqaiError {
  readonly state: "in_progress" | "completed" | undefined;
  readonly duplicateRequestId: string | undefined;
  readonly retryAfter: number | undefined;

  constructor(
    message: string,
    opts?: ConstructorParameters<typeof TriqaiError>[2] & {
      state?: "in_progress" | "completed";
      duplicateRequestId?: string;
      retryAfter?: number;
    },
  ) {
    super(message, 409, { code: "DUPLICATE_REQUEST", ...opts });
    this.name = "DuplicateRequestError";
    this.state = opts?.state;
    this.duplicateRequestId = opts?.duplicateRequestId;
    this.retryAfter = opts?.retryAfter;
  }
}

export class RateLimitError extends TriqaiError {
  readonly rateLimitInfo: RateLimitInfo;

  constructor(
    message: string,
    rateLimitInfo: RateLimitInfo,
    opts?: ConstructorParameters<typeof TriqaiError>[2],
  ) {
    super(message, 429, { code: "rate_limited", ...opts });
    this.name = "RateLimitError";
    this.rateLimitInfo = rateLimitInfo;
  }
}

export class InternalServerError extends TriqaiError {
  constructor(message: string, opts?: ConstructorParameters<typeof TriqaiError>[2]) {
    super(message, 500, { code: "internal_error", ...opts });
    this.name = "InternalServerError";
  }
}

export class ServiceUnavailableError extends TriqaiError {
  readonly retryAfter: number | undefined;

  constructor(
    message: string,
    retryAfter?: number,
    opts?: ConstructorParameters<typeof TriqaiError>[2],
  ) {
    super(message, 503, { code: "service_unavailable", ...opts });
    this.name = "ServiceUnavailableError";
    this.retryAfter = retryAfter;
  }
}

export class GatewayTimeoutError extends TriqaiError {
  constructor(message: string, opts?: ConstructorParameters<typeof TriqaiError>[2]) {
    super(message, 504, { code: "gateway_timeout", ...opts });
    this.name = "GatewayTimeoutError";
  }
}

export class ConnectionError extends TriqaiError {
  constructor(message: string) {
    super(message, 0, { code: "connection_error" });
    this.name = "ConnectionError";
  }
}

export class TimeoutError extends TriqaiError {
  constructor(message: string) {
    super(message, 0, { code: "timeout" });
    this.name = "TimeoutError";
  }
}
