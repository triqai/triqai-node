import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpClient } from "../src/http-client.js";
import {
  AuthenticationError,
  AuthorizationError,
  ClientDisconnectedError,
  InsufficientCreditsError,
  NotFoundError,
  RateLimitError,
  ValidationError,
  InternalServerError,
  ServiceUnavailableError,
  GatewayTimeoutError,
  DuplicateRequestError,
} from "../src/errors.js";

const TEST_KEY = "triq_test_key_1234567890abcdef12345678";

function mockFetch(status: number, body: unknown, headers?: Record<string, string>) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    headers: new Headers(headers ?? {}),
  });
}

describe("HttpClient", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
  });

  it("makes a successful GET request", async () => {
    const body = { success: true, data: { hello: "world" } };
    globalThis.fetch = mockFetch(200, body);

    const client = new HttpClient(TEST_KEY, {
      baseUrl: "https://test.api.com",
      maxRetries: 0,
    });
    const result = await client.get("/v1/test");

    expect(result.data).toEqual(body);
    expect(result.status).toBe(200);

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toBe("https://test.api.com/v1/test");
    expect(call[1].method).toBe("GET");
    expect(call[1].headers["X-API-Key"]).toBe(TEST_KEY);
  });

  it("makes a POST request with body", async () => {
    const body = { success: true, data: {} };
    globalThis.fetch = mockFetch(200, body);

    const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
    await client.post("/v1/test", { foo: "bar" });

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[1].method).toBe("POST");
    expect(call[1].body).toBe('{"foo":"bar"}');
    expect(call[1].headers["Content-Type"]).toBe("application/json");
  });

  it("builds query string correctly", async () => {
    globalThis.fetch = mockFetch(200, {});

    const client = new HttpClient(TEST_KEY, {
      baseUrl: "https://test.api.com",
      maxRetries: 0,
    });
    await client.get("/v1/items", { page: 2, size: 10, empty: undefined });

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    const url = call[0] as string;
    expect(url).toContain("page=2");
    expect(url).toContain("size=10");
    expect(url).not.toContain("empty");
  });

  it("strips trailing slashes from baseUrl", async () => {
    globalThis.fetch = mockFetch(200, {});

    const client = new HttpClient(TEST_KEY, {
      baseUrl: "https://test.api.com///",
      maxRetries: 0,
    });
    await client.get("/v1/test");

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toBe("https://test.api.com/v1/test");
  });

  it("normalizes paths without a leading slash", async () => {
    globalThis.fetch = mockFetch(200, {});

    const client = new HttpClient(TEST_KEY, {
      baseUrl: "https://test.api.com",
      maxRetries: 0,
    });
    await client.get("v1/test");

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toBe("https://test.api.com/v1/test");
  });

  describe("error mapping", () => {
    const errorBody = (code: string, message: string, details?: unknown) => ({
      success: false,
      error: { code, message, ...(details ? { details } : {}) },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "req_test", version: "1.0.0" },
    });

    it("maps 401 to AuthenticationError", async () => {
      globalThis.fetch = mockFetch(401, errorBody("authentication_error", "Invalid key"));
      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      await expect(client.get("/v1/test")).rejects.toThrow(AuthenticationError);
    });

    it("maps 402 to InsufficientCreditsError", async () => {
      globalThis.fetch = mockFetch(402, errorBody("insufficient_credits", "No credits"));
      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      await expect(client.get("/v1/test")).rejects.toThrow(InsufficientCreditsError);
    });

    it("maps 403 to AuthorizationError", async () => {
      globalThis.fetch = mockFetch(403, errorBody("authorization_error", "Forbidden"));
      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      await expect(client.get("/v1/test")).rejects.toThrow(AuthorizationError);
    });

    it("maps 404 to NotFoundError", async () => {
      globalThis.fetch = mockFetch(404, errorBody("not_found", "Not found"));
      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      await expect(client.get("/v1/test")).rejects.toThrow(NotFoundError);
    });

    it("maps 499 to ClientDisconnectedError", async () => {
      globalThis.fetch = mockFetch(
        499,
        errorBody("CLIENT_DISCONNECTED", "Client disconnected before request could be processed"),
      );
      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      await expect(client.get("/v1/test")).rejects.toThrow(ClientDisconnectedError);
    });

    it("maps 409 to DuplicateRequestError with state", async () => {
      globalThis.fetch = mockFetch(
        409,
        errorBody("DUPLICATE_REQUEST", "Duplicate", {
          state: "in_progress",
          requestId: "req_dup",
          retryAfterSeconds: 3,
        }),
      );
      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      try {
        await client.get("/v1/test");
        expect.fail("Should have thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(DuplicateRequestError);
        const dupErr = err as DuplicateRequestError;
        expect(dupErr.state).toBe("in_progress");
        expect(dupErr.retryAfter).toBe(3);
      }
    });

    it("maps 422 to ValidationError with fieldErrors", async () => {
      globalThis.fetch = mockFetch(
        422,
        errorBody("validation_error", "Validation failed", {
          fieldErrors: { title: ["Title is required"] },
        }),
      );
      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      try {
        await client.get("/v1/test");
        expect.fail("Should have thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        expect((err as ValidationError).fieldErrors.title).toEqual(["Title is required"]);
      }
    });

    it("maps 429 to RateLimitError with rate limit info", async () => {
      globalThis.fetch = mockFetch(
        429,
        errorBody("rate_limited", "Rate limited"),
        { "Retry-After": "30", "X-RateLimit-Limit": "10", "X-RateLimit-Remaining": "0" },
      );
      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      try {
        await client.get("/v1/test");
        expect.fail("Should have thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(RateLimitError);
        const rlErr = err as RateLimitError;
        expect(rlErr.rateLimitInfo.retryAfter).toBe(30);
        expect(rlErr.rateLimitInfo.limit).toBe(10);
      }
    });

    it("maps 500 to InternalServerError", async () => {
      globalThis.fetch = mockFetch(500, errorBody("internal_error", "Server error"));
      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      await expect(client.get("/v1/test")).rejects.toThrow(InternalServerError);
    });

    it("maps 503 to ServiceUnavailableError", async () => {
      globalThis.fetch = mockFetch(
        503,
        errorBody("service_unavailable", "Down"),
        { "Retry-After": "60" },
      );
      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      try {
        await client.get("/v1/test");
        expect.fail("Should have thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(ServiceUnavailableError);
        expect((err as ServiceUnavailableError).retryAfter).toBe(60);
      }
    });

    it("parses Retry-After date format on 503", async () => {
      vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
      globalThis.fetch = mockFetch(
        503,
        errorBody("service_unavailable", "Down"),
        { "Retry-After": "Thu, 01 Jan 2026 00:00:30 GMT" },
      );

      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      try {
        await client.get("/v1/test");
        expect.fail("Should have thrown");
      } catch (err) {
        expect(err).toBeInstanceOf(ServiceUnavailableError);
        expect((err as ServiceUnavailableError).retryAfter).toBe(30);
      }
    });

    it("maps 504 to GatewayTimeoutError", async () => {
      globalThis.fetch = mockFetch(504, errorBody("gateway_timeout", "Timeout"));
      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      await expect(client.get("/v1/test")).rejects.toThrow(GatewayTimeoutError);
    });
  });

  describe("hooks", () => {
    it("calls onRequest and onResponse", async () => {
      globalThis.fetch = mockFetch(200, { ok: true });

      const onRequest = vi.fn();
      const onResponse = vi.fn();
      const client = new HttpClient(TEST_KEY, {
        maxRetries: 0,
        onRequest,
        onResponse,
      });

      await client.get("/v1/test");

      expect(onRequest).toHaveBeenCalledTimes(1);
      expect(onRequest.mock.calls[0]![0].method).toBe("GET");

      expect(onResponse).toHaveBeenCalledTimes(1);
      expect(onResponse.mock.calls[0]![0].status).toBe(200);
      expect(typeof onResponse.mock.calls[0]![0].durationMs).toBe("number");
    });

    it("does not classify hook TypeError as a ConnectionError", async () => {
      globalThis.fetch = mockFetch(200, { ok: true });

      const client = new HttpClient(TEST_KEY, {
        maxRetries: 0,
        onResponse: () => {
          throw new TypeError("Hook exploded");
        },
      });

      await expect(client.get("/v1/test")).rejects.toThrow("Hook exploded");
    });
  });

  describe("rate limit header parsing", () => {
    it("parses all rate limit headers", async () => {
      globalThis.fetch = mockFetch(200, { ok: true }, {
        "X-RateLimit-Limit": "100",
        "X-RateLimit-Remaining": "50",
        "X-RateLimit-Reset": "2026-01-01T00:01:00Z",
        "X-RateLimit-Scope": "rps",
        "X-RateLimit-Concurrency-Limit": "20",
        "X-RateLimit-Concurrency-Remaining": "15",
      });

      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      const result = await client.get("/v1/test");

      expect(result.rateLimitInfo.limit).toBe(100);
      expect(result.rateLimitInfo.remaining).toBe(50);
      expect(result.rateLimitInfo.scope).toBe("rps");
      expect(result.rateLimitInfo.concurrencyLimit).toBe(20);
      expect(result.rateLimitInfo.concurrencyRemaining).toBe(15);
    });

    it("parses Retry-After HTTP-date headers", async () => {
      vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
      globalThis.fetch = mockFetch(200, { ok: true }, {
        "Retry-After": "Thu, 01 Jan 2026 00:00:10 GMT",
      });

      const client = new HttpClient(TEST_KEY, { maxRetries: 0 });
      const result = await client.get("/v1/test");

      expect(result.rateLimitInfo.retryAfter).toBe(10);
    });
  });
});
