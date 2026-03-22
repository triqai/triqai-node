import {
  AuthenticationError,
  AuthorizationError,
  ClientDisconnectedError,
  ConnectionError,
  DuplicateRequestError,
  GatewayTimeoutError,
  InsufficientCreditsError,
  InternalServerError,
  NotFoundError,
  RateLimitError,
  ServiceUnavailableError,
  TimeoutError,
  TriqaiError,
  ValidationError,
} from "./errors.js";
import type { RawErrorObject, RawResponseMeta } from "./errors.js";
import type {
  RateLimitInfo,
  RequestInfo,
  ResponseInfo,
  TriqaiConfig,
} from "./types/index.js";

const DEFAULT_BASE_URL = "https://api.triqai.com";
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_RETRY_DELAY = 500;
const DEFAULT_MAX_RETRY_DELAY = 30_000;
const DEFAULT_TIMEOUT = 60_000;
const RETRYABLE_STATUS_CODES = new Set([429, 500, 503, 504]);
const SDK_VERSION = "0.1.1";

export interface HttpResponse<T> {
  data: T;
  status: number;
  headers: Record<string, string>;
  rateLimitInfo: RateLimitInfo;
}

export class HttpClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly maxRetries: number;
  private readonly retryDelay: number;
  private readonly maxRetryDelay: number;
  private readonly timeout: number;
  private readonly defaultHeaders: Record<string, string>;
  private readonly onRequest?: (info: RequestInfo) => void;
  private readonly onResponse?: (info: ResponseInfo) => void;

  constructor(apiKey: string, config: TriqaiConfig = {}) {
    if (!apiKey) {
      throw new Error(
        "API key is required. Get yours at https://triqai.com/dashboard",
      );
    }
    this.apiKey = apiKey;
    this.baseUrl = (config.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.maxRetries = config.maxRetries ?? DEFAULT_MAX_RETRIES;
    this.retryDelay = config.retryDelay ?? DEFAULT_RETRY_DELAY;
    this.maxRetryDelay = config.maxRetryDelay ?? DEFAULT_MAX_RETRY_DELAY;
    this.timeout = config.timeout ?? DEFAULT_TIMEOUT;
    this.defaultHeaders = config.defaultHeaders ?? {};
    this.onRequest = config.onRequest;
    this.onResponse = config.onResponse;
  }

  async get<T>(path: string, query?: Record<string, unknown>): Promise<HttpResponse<T>> {
    return this.request<T>("GET", path, undefined, query);
  }

  async post<T>(path: string, body?: unknown): Promise<HttpResponse<T>> {
    return this.request<T>("POST", path, body);
  }

  async delete<T>(path: string): Promise<HttpResponse<T>> {
    return this.request<T>("DELETE", path);
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    query?: Record<string, unknown>,
    extraHeaders?: Record<string, string>,
  ): Promise<HttpResponse<T>> {
    const url = this.buildUrl(path, query);
    const headers: Record<string, string> = {
      "X-API-Key": this.apiKey,
      "User-Agent": `triqai-node/${SDK_VERSION}`,
      Accept: "application/json",
      ...this.defaultHeaders,
      ...extraHeaders,
    };

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    let lastError: Error | undefined;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      if (attempt > 0) {
        const delay = this.calculateDelay(attempt, lastError);
        await sleep(delay);
      }

      const startMs = Date.now();

      this.onRequest?.({ method, url, headers: { ...headers }, body });

      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        let response: Response;
        try {
          response = await fetch(url, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timeoutId);
        }

        const responseHeaders = parseHeaders(response.headers);
        const responseBody = await response.json().catch(() => null);
        const durationMs = Date.now() - startMs;

        this.onResponse?.({
          status: response.status,
          headers: responseHeaders,
          body: responseBody,
          durationMs,
          retryCount: attempt,
        });

        if (response.ok) {
          return {
            data: responseBody as T,
            status: response.status,
            headers: responseHeaders,
            rateLimitInfo: parseRateLimitHeaders(responseHeaders),
          };
        }

        const shouldRetry = this.canRetry(
          attempt,
          method,
          headers,
          RETRYABLE_STATUS_CODES.has(response.status),
        );

        lastError = this.mapError(response.status, responseBody, responseHeaders);

        if (!shouldRetry) {
          throw lastError;
        }
      } catch (err) {
        if (err instanceof TriqaiError) {
          const canRetry = this.canRetry(
            attempt,
            method,
            headers,
            RETRYABLE_STATUS_CODES.has(err.statusCode),
          );
          if (!canRetry) {
            throw err;
          }
          lastError = err;
          continue;
        }

        if (err instanceof DOMException && err.name === "AbortError") {
          lastError = new TimeoutError(
            `Request timed out after ${this.timeout}ms: ${method} ${path}`,
          );
          if (!this.canRetry(attempt, method, headers, true)) {
            throw lastError;
          }
          continue;
        }

        if (isNetworkError(err)) {
          lastError = new ConnectionError(
            `Network error: ${err instanceof Error ? err.message : String(err)}`,
          );
          if (!this.canRetry(attempt, method, headers, true)) {
            throw lastError;
          }
          continue;
        }

        throw err;
      }
    }

    throw lastError ?? new TriqaiError("Request failed after retries", 0);
  }

  /**
   * Variant that injects custom headers (used by resources for Idempotency-Key etc.).
   */
  async postWithHeaders<T>(
    path: string,
    body: unknown,
    headers: Record<string, string>,
    query?: Record<string, unknown>,
  ): Promise<HttpResponse<T>> {
    return this.request<T>("POST", path, body, query, headers);
  }

  private buildUrl(path: string, query?: Record<string, unknown>): string {
    const isAbsoluteUrl = /^https?:\/\//i.test(path);
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const base = isAbsoluteUrl ? path : `${this.baseUrl}${normalizedPath}`;
    if (!query) return base;

    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) {
        if (v instanceof Date) {
          params.set(k, v.toISOString());
        } else {
          params.set(k, String(v));
        }
      }
    }
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  }

  private calculateDelay(attempt: number, lastError?: Error): number {
    if (lastError instanceof RateLimitError && lastError.rateLimitInfo.retryAfter) {
      return lastError.rateLimitInfo.retryAfter * 1000;
    }
    if (lastError instanceof ServiceUnavailableError && lastError.retryAfter) {
      return lastError.retryAfter * 1000;
    }
    const exponential = this.retryDelay * Math.pow(2, attempt - 1);
    const jitter = exponential * 0.2 * Math.random();
    return Math.min(exponential + jitter, this.maxRetryDelay);
  }

  private canRetry(
    attempt: number,
    method: string,
    headers: Record<string, string>,
    retryableSignal: boolean,
  ): boolean {
    return (
      retryableSignal &&
      attempt < this.maxRetries &&
      isIdempotent(method, headers)
    );
  }

  private mapError(
    status: number,
    body: unknown,
    headers: Record<string, string>,
  ): TriqaiError {
    const parsed = parseErrorBody(body);
    const opts = {
      code: parsed.code,
      requestId: parsed.requestId,
      rawError: parsed.error,
      meta: parsed.meta,
    };

    switch (status) {
      case 401:
        return new AuthenticationError(parsed.message, opts);
      case 402:
        return new InsufficientCreditsError(parsed.message, opts);
      case 403:
        return new AuthorizationError(parsed.message, opts);
      case 404:
        return new NotFoundError(parsed.message, opts);
      case 499:
        return new ClientDisconnectedError(parsed.message, opts);
      case 409: {
        const details = (parsed.error?.details ?? {}) as
          { state?: "in_progress" | "completed"; requestId?: string; retryAfterSeconds?: number };
        return new DuplicateRequestError(parsed.message, {
          ...opts,
          state: details?.state,
          duplicateRequestId: details?.requestId,
          retryAfter: details?.retryAfterSeconds,
        });
      }
      case 422: {
        const fieldErrors = (parsed.error?.details as { fieldErrors?: Record<string, string[]> } | undefined)
          ?.fieldErrors;
        return new ValidationError(parsed.message, fieldErrors, opts);
      }
      case 429:
        return new RateLimitError(
          parsed.message,
          parseRateLimitHeaders(headers),
          opts,
        );
      case 503: {
        const retryAfter = parseRetryAfterHeader(headers["retry-after"]);
        return new ServiceUnavailableError(parsed.message, retryAfter, opts);
      }
      case 504:
        return new GatewayTimeoutError(parsed.message, opts);
      default:
        if (status >= 500) {
          return new InternalServerError(parsed.message, opts);
        }
        return new TriqaiError(parsed.message, status, opts);
    }
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseHeaders(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, key) => {
    out[key.toLowerCase()] = value;
  });
  return out;
}

function parseRateLimitHeaders(headers: Record<string, string>): RateLimitInfo {
  return {
    limit: maybeInt(headers["x-ratelimit-limit"]),
    remaining: maybeInt(headers["x-ratelimit-remaining"]),
    reset: headers["x-ratelimit-reset"] ?? undefined,
    scope: headers["x-ratelimit-scope"] as RateLimitInfo["scope"],
    concurrencyLimit: maybeInt(headers["x-ratelimit-concurrency-limit"]),
    concurrencyRemaining: maybeInt(headers["x-ratelimit-concurrency-remaining"]),
    retryAfter: parseRetryAfterHeader(headers["retry-after"]),
  };
}

function maybeInt(val: string | undefined): number | undefined {
  if (val === undefined) return undefined;
  const n = parseInt(val, 10);
  return Number.isNaN(n) ? undefined : n;
}

function parseRetryAfterHeader(val: string | undefined): number | undefined {
  if (val === undefined) return undefined;

  const seconds = maybeInt(val);
  if (seconds !== undefined && seconds >= 0) {
    return seconds;
  }

  const timestamp = Date.parse(val);
  if (Number.isNaN(timestamp)) {
    return undefined;
  }

  const secondsUntil = Math.ceil((timestamp - Date.now()) / 1000);
  return Math.max(secondsUntil, 0);
}

interface ParsedError {
  message: string;
  code: string;
  requestId: string | undefined;
  error: RawErrorObject | undefined;
  meta: RawResponseMeta | undefined;
}

function parseErrorBody(body: unknown): ParsedError {
  if (!body || typeof body !== "object") {
    return {
      message: "Unknown error",
      code: "unknown_error",
      requestId: undefined,
      error: undefined,
      meta: undefined,
    };
  }

  const b = body as Record<string, unknown>;
  const error = b.error as { code?: string; message?: string; details?: Record<string, unknown> } | undefined;
  const meta = b.meta as Record<string, unknown> | undefined;

  return {
    message: error?.message ?? "Unknown error",
    code: error?.code ?? "unknown_error",
    requestId: meta?.requestId as string | undefined,
    error: error?.code
      ? { code: error.code, message: error.message ?? "Unknown error", details: error.details }
      : undefined,
    meta: meta?.generatedAt
      ? (meta as RawResponseMeta)
      : undefined,
  };
}

function isIdempotent(method: string, headers: Record<string, string>): boolean {
  if (method === "GET" || method === "DELETE") return true;
  const normalized = normalizeHeaderKeyMap(headers);
  if (normalized.has("idempotency-key") || normalized.has("x-idempotency-key")) {
    return true;
  }
  return false;
}

function normalizeHeaderKeyMap(headers: Record<string, string>): Set<string> {
  return new Set(Object.keys(headers).map((key) => key.toLowerCase()));
}

function isNetworkError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;

  const message = err.message.toLowerCase();
  const hasNetworkSignal =
    message.includes("fetch") ||
    message.includes("network") ||
    message.includes("econnreset") ||
    message.includes("enotfound") ||
    message.includes("econnrefused") ||
    message.includes("etimedout");

  if (err instanceof TypeError) {
    return hasNetworkSignal;
  }

  if (err.name === "NetworkError") {
    return true;
  }

  if (err.cause instanceof Error) {
    const causeMessage = err.cause.message.toLowerCase();
    return (
      causeMessage.includes("fetch") ||
      causeMessage.includes("network") ||
      causeMessage.includes("econnreset") ||
      causeMessage.includes("enotfound") ||
      causeMessage.includes("econnrefused") ||
      causeMessage.includes("etimedout")
    );
  }

  return false;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
