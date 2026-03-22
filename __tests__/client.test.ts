import { afterEach, describe, expect, it, vi } from "vitest";
import Triqai, {
  Triqai as NamedTriqai,
  AuthenticationError,
  ValidationError,
  RateLimitError,
  NotFoundError,
  ClientDisconnectedError,
  InsufficientCreditsError,
  DuplicateRequestError,
  TriqaiError,
  Page,
} from "../src/index.js";

const TEST_KEY = "triq_test_key_1234567890abcdef12345678";

function mockFetch(status: number, body: unknown, headers?: Record<string, string>) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    headers: new Headers(headers ?? {}),
  });
}

describe("Triqai client", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("should export Triqai as default and named export", () => {
    expect(Triqai).toBe(NamedTriqai);
  });

  it("should throw if no API key is provided", () => {
    expect(() => new Triqai("")).toThrow("API key is required");
  });

  it("should instantiate with a valid API key", () => {
    const client = new Triqai(TEST_KEY);
    expect(client).toBeInstanceOf(Triqai);
    expect(client.transactions).toBeDefined();
    expect(client.categories).toBeDefined();
    expect(client.merchants).toBeDefined();
    expect(client.locations).toBeDefined();
    expect(client.intermediaries).toBeDefined();
    expect(client.issueReports).toBeDefined();
  });

  it("should accept custom config", () => {
    const client = new Triqai(TEST_KEY, {
      baseUrl: "https://custom.api.com",
      maxRetries: 5,
      timeout: 10_000,
    });
    expect(client).toBeInstanceOf(Triqai);
  });

  it("should export error classes", () => {
    expect(AuthenticationError).toBeDefined();
    expect(ValidationError).toBeDefined();
    expect(RateLimitError).toBeDefined();
    expect(NotFoundError).toBeDefined();
    expect(ClientDisconnectedError).toBeDefined();
    expect(InsufficientCreditsError).toBeDefined();
    expect(DuplicateRequestError).toBeDefined();
    expect(TriqaiError).toBeDefined();
  });

  it("should export Page class", () => {
    expect(Page).toBeDefined();
  });

  describe("health()", () => {
    it("returns the health response", async () => {
      globalThis.fetch = mockFetch(200, {
        success: true,
        data: { status: "healthy", service: "triqai-api", version: "1.1.9" },
        meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1.1.9" },
      });

      const client = new Triqai(TEST_KEY, { maxRetries: 0 });
      const result = await client.health();

      expect(result.success).toBe(true);
      expect(result.data.status).toBe("healthy");
      expect(result.data.version).toBe("1.1.9");
    });
  });

  describe("apiInfo()", () => {
    it("returns API version and endpoints", async () => {
      globalThis.fetch = mockFetch(200, {
        success: true,
        data: {
          version: "v1",
          endpoints: {
            transactions: "/v1/transactions",
            categories: "/v1/categories",
            merchants: "/v1/merchants/{id}",
            locations: "/v1/locations/{id}",
            intermediaries: "/v1/intermediaries/{id}",
            reportIssue: "/v1/report-issue",
          },
        },
        meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1.1.9" },
      });

      const client = new Triqai(TEST_KEY, { maxRetries: 0 });
      const result = await client.apiInfo();

      expect(result.success).toBe(true);
      expect(result.data.version).toBe("v1");
      expect(result.data.endpoints.transactions).toBe("/v1/transactions");
      expect(result.data.endpoints.reportIssue).toBe("/v1/report-issue");
    });
  });

  describe("raw methods", () => {
    it("rawGet returns full HttpResponse with rateLimitInfo", async () => {
      globalThis.fetch = mockFetch(200, { ok: true }, {
        "X-RateLimit-Limit": "100",
        "X-RateLimit-Remaining": "99",
      });

      const client = new Triqai(TEST_KEY, { maxRetries: 0 });
      const resp = await client.rawGet("/v1/test");

      expect(resp.data).toEqual({ ok: true });
      expect(resp.status).toBe(200);
      expect(resp.rateLimitInfo.limit).toBe(100);
      expect(resp.rateLimitInfo.remaining).toBe(99);
    });

    it("rawPost sends body", async () => {
      globalThis.fetch = mockFetch(200, { ok: true });

      const client = new Triqai(TEST_KEY, { maxRetries: 0 });
      await client.rawPost("/v1/test", { data: "value" });

      const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
      expect(call[1].method).toBe("POST");
      expect(JSON.parse(call[1].body)).toEqual({ data: "value" });
    });

    it("rawDelete sends DELETE", async () => {
      globalThis.fetch = mockFetch(200, { ok: true });

      const client = new Triqai(TEST_KEY, { maxRetries: 0 });
      await client.rawDelete("/v1/test/123");

      const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
      expect(call[1].method).toBe("DELETE");
    });
  });
});
