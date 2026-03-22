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

describe("Intermediaries resource", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("get returns intermediary data", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: {
        intermediary: {
          id: "int-uuid",
          name: "PayPal",
          icon: "https://example.com/paypal.png",
          description: "Payment processor",
          color: "#003087",
          website: "https://paypal.com",
          domain: "paypal.com",
        },
      },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1.1.9" },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    const intermediary = await client.intermediaries.get("int-uuid");

    expect(intermediary.name).toBe("PayPal");
    expect(intermediary.domain).toBe("paypal.com");

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toContain("/v1/intermediaries/int-uuid");
  });
});
