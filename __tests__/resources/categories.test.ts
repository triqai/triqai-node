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

describe("Categories resource", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("list returns categories, total, and categoryVersion", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: {
        categories: [
          { name: "Food & Dining", type: "expense", level: 1, parent: null, description: "Restaurants and groceries", mcc: 5812, sic: 5812, naics: 722515 },
          { name: "Shopping", type: "expense", level: 1, parent: null, description: "Retail purchases", mcc: 5411, sic: 5411, naics: 445110 },
        ],
        total: 2,
      },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1.1.9", categoryVersion: "2026.1" },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    const result = await client.categories.list();

    expect(result.categories).toHaveLength(2);
    expect(result.categories[0]!.name).toBe("Food & Dining");
    expect(result.total).toBe(2);
    expect(result.categoryVersion).toBe("2026.1");

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toContain("/v1/categories");
    expect(call[1].method).toBe("GET");
  });
});
