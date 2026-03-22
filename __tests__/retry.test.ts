import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpClient } from "../src/http-client.js";
import {
  ConnectionError,
  InternalServerError,
  RateLimitError,
  TimeoutError,
} from "../src/errors.js";

const TEST_KEY = "triq_test_key_1234567890abcdef12345678";

function mockFetchSequence(...responses: Array<{ status: number; body: unknown; headers?: Record<string, string> }>) {
  const fn = vi.fn();
  for (const r of responses) {
    fn.mockResolvedValueOnce({
      ok: r.status >= 200 && r.status < 300,
      status: r.status,
      json: async () => r.body,
      headers: new Headers(r.headers ?? {}),
    });
  }
  return fn;
}

const errorBody = { success: false, error: { code: "internal_error", message: "Server error" }, meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1" } };
const successBody = { success: true, data: { ok: true } };

describe("Retry logic", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.useRealTimers();
  });

  it("retries GET on 500 and succeeds", async () => {
    globalThis.fetch = mockFetchSequence(
      { status: 500, body: errorBody },
      { status: 200, body: successBody },
    );

    const client = new HttpClient(TEST_KEY, { maxRetries: 2, retryDelay: 10 });
    const result = await client.get("/v1/test");

    expect(result.data).toEqual(successBody);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(2);
  });

  it("retries DELETE on 503 and succeeds", async () => {
    globalThis.fetch = mockFetchSequence(
      { status: 503, body: errorBody },
      { status: 200, body: successBody },
    );

    const client = new HttpClient(TEST_KEY, { maxRetries: 2, retryDelay: 10 });
    const result = await client.delete("/v1/test/123");

    expect(result.data).toEqual(successBody);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(2);
  });

  it("retries GET on 504 and succeeds", async () => {
    const gatewayTimeoutBody = {
      success: false,
      error: { code: "gateway_timeout", message: "Gateway timeout" },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1" },
    };
    globalThis.fetch = mockFetchSequence(
      { status: 504, body: gatewayTimeoutBody },
      { status: 200, body: successBody },
    );

    const client = new HttpClient(TEST_KEY, { maxRetries: 2, retryDelay: 10 });
    const result = await client.get("/v1/test");

    expect(result.data).toEqual(successBody);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(2);
  });

  it("does NOT retry POST without idempotency key on 500", async () => {
    globalThis.fetch = mockFetchSequence(
      { status: 500, body: errorBody },
      { status: 200, body: successBody },
    );

    const client = new HttpClient(TEST_KEY, { maxRetries: 3, retryDelay: 10 });

    await expect(client.post("/v1/test", { data: "value" })).rejects.toThrow(InternalServerError);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(1);
  });

  it("DOES retry POST with Idempotency-Key on 500", async () => {
    globalThis.fetch = mockFetchSequence(
      { status: 500, body: errorBody },
      { status: 200, body: successBody },
    );

    const client = new HttpClient(TEST_KEY, { maxRetries: 2, retryDelay: 10 });
    const result = await client.postWithHeaders(
      "/v1/test",
      { data: "value" },
      { "Idempotency-Key": "idem-123" },
    );

    expect(result.data).toEqual(successBody);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(2);
  });

  it("DOES retry POST with lowercase x-idempotency-key on 500", async () => {
    globalThis.fetch = mockFetchSequence(
      { status: 500, body: errorBody },
      { status: 200, body: successBody },
    );

    const client = new HttpClient(TEST_KEY, { maxRetries: 2, retryDelay: 10 });
    const result = await client.postWithHeaders(
      "/v1/test",
      { data: "value" },
      { "x-idempotency-key": "idem-123" },
    );

    expect(result.data).toEqual(successBody);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(2);
  });

  it("does NOT retry POST without idempotency key on 429", async () => {
    const rateLimitBody = { success: false, error: { code: "rate_limited", message: "Rate limited" }, meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1" } };
    globalThis.fetch = mockFetchSequence(
      { status: 429, body: rateLimitBody, headers: { "Retry-After": "5" } },
      { status: 200, body: successBody },
    );

    const client = new HttpClient(TEST_KEY, { maxRetries: 3, retryDelay: 10 });

    await expect(client.post("/v1/test", {})).rejects.toThrow(RateLimitError);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(1);
  });

  it("exhausts retries and throws final error", async () => {
    globalThis.fetch = mockFetchSequence(
      { status: 500, body: errorBody },
      { status: 500, body: errorBody },
      { status: 500, body: errorBody },
    );

    const client = new HttpClient(TEST_KEY, { maxRetries: 2, retryDelay: 10 });

    await expect(client.get("/v1/test")).rejects.toThrow(InternalServerError);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(3);
  });

  it("does NOT retry POST without idempotency key on network error", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError("fetch failed"));

    const client = new HttpClient(TEST_KEY, { maxRetries: 3, retryDelay: 10 });

    await expect(client.post("/v1/test", { data: "value" })).rejects.toThrow(ConnectionError);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(1);
  });

  it("DOES retry POST with Idempotency-Key on network error", async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => successBody,
        headers: new Headers(),
      });

    const client = new HttpClient(TEST_KEY, { maxRetries: 2, retryDelay: 10 });
    const result = await client.postWithHeaders(
      "/v1/test",
      { data: "value" },
      { "Idempotency-Key": "idem-123" },
    );

    expect(result.data).toEqual(successBody);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(2);
  });

  it("does NOT retry POST without idempotency key on timeout", async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(new DOMException("The operation was aborted.", "AbortError"));

    const client = new HttpClient(TEST_KEY, { maxRetries: 3, retryDelay: 10 });

    await expect(client.post("/v1/test", { data: "value" })).rejects.toThrow(TimeoutError);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(1);
  });

  it("DOES retry POST with Idempotency-Key on timeout", async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValueOnce(new DOMException("The operation was aborted.", "AbortError"))
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => successBody,
        headers: new Headers(),
      });

    const client = new HttpClient(TEST_KEY, { maxRetries: 2, retryDelay: 10 });
    const result = await client.postWithHeaders(
      "/v1/test",
      { data: "value" },
      { "Idempotency-Key": "idem-123" },
    );

    expect(result.data).toEqual(successBody);
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(2);
  });

  it("does not retry non-retryable status codes (401)", async () => {
    const authBody = { success: false, error: { code: "authentication_error", message: "Invalid key" }, meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1" } };
    globalThis.fetch = mockFetchSequence(
      { status: 401, body: authBody },
    );

    const client = new HttpClient(TEST_KEY, { maxRetries: 3, retryDelay: 10 });

    await expect(client.get("/v1/test")).rejects.toThrow("Invalid key");
    expect((globalThis.fetch as ReturnType<typeof vi.fn>)).toHaveBeenCalledTimes(1);
  });
});
