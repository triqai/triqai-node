import { afterEach, describe, expect, it, vi } from "vitest";
import Triqai from "../../src/index.js";

const TEST_KEY = "triq_test_key_1234567890abcdef12345678";

function mockFetch(status: number, body: unknown, headers?: Record<string, string>) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    headers: new Headers(headers ?? {}),
  });
}

describe("Merchants resource", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("get returns merchant data", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: {
        merchant: {
          id: "550e8400-e29b-41d4-a716-446655440000",
          name: "Starbucks",
          alias: ["SBUX"],
          icon: "https://example.com/starbucks.png",
          description: "Coffee chain",
          color: "#006241",
          website: "https://starbucks.com",
          domain: "starbucks.com",
        },
      },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1.1.9" },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    const merchant = await client.merchants.get("550e8400-e29b-41d4-a716-446655440000");

    expect(merchant.name).toBe("Starbucks");
    expect(merchant.domain).toBe("starbucks.com");

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toContain("/v1/merchants/550e8400-e29b-41d4-a716-446655440000");
  });

  it("encodes the merchant ID in the URL", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: { merchant: { id: "test", name: "Test" } },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1" },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    await client.merchants.get("id/with/slashes");

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toContain("/v1/merchants/id%2Fwith%2Fslashes");
  });
});
