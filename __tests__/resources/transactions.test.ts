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

describe("Transactions resource", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("enrich sends correct request", async () => {
    const responseBody = {
      success: true,
      partial: false,
      data: {
        transaction: {
          category: { primary: { name: "Food", code: { mcc: 5812, sic: 5812, naics: 722515 } }, secondary: null, tertiary: null, confidence: { value: 90, reasons: [] } },
          subscription: { recurring: false, type: null },
          channel: "in_store",
          confidence: { value: 85, reasons: [] },
        },
        entities: [],
      },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "req_1", version: "1.1.9", categoryVersion: "2026.1" },
    };
    globalThis.fetch = mockFetch(200, responseBody);

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    const result = await client.transactions.enrich({
      title: "STARBUCKS",
      country: "US",
      type: "expense",
    });

    expect(result.success).toBe(true);
    expect(result.data.transaction.category.primary.name).toBe("Food");

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[1].method).toBe("POST");
    expect(call[0]).toContain("/v1/transactions/enrich");
    const body = JSON.parse(call[1].body);
    expect(body.title).toBe("STARBUCKS");
  });

  it("enrich passes idempotency key and force flag", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      partial: false,
      data: { transaction: { category: { primary: { name: "X", code: { mcc: 0, sic: 0, naics: 0 } }, secondary: null, tertiary: null, confidence: { value: 0, reasons: [] } }, subscription: { recurring: false, type: null }, channel: "unknown", confidence: { value: 0, reasons: [] } }, entities: [] },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1", categoryVersion: "1" },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    await client.transactions.enrich(
      { title: "TEST", country: "US", type: "expense" },
      { idempotencyKey: "my-key-123", force: true },
    );

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[1].headers["Idempotency-Key"]).toBe("my-key-123");
    expect(call[0]).toContain("force=true");
  });

  it("list returns a Page with data", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: {
        transactions: [
          { id: "tx-1", raw: "TEST", country: "US", direction: "expense", status: "success", partial: false, errors: [], processingTimeMs: 100, createdAt: "2026-01-01T00:00:00Z" },
        ],
        pagination: { page: 1, size: 25, total: 1, totalPages: 1 },
      },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1" },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    const page = await client.transactions.list();

    expect(page.data).toHaveLength(1);
    expect(page.data[0]!.id).toBe("tx-1");
    expect(page.pageInfo.total).toBe(1);
    expect(page.hasNextPage).toBe(false);
  });

  it("get returns a single transaction", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: {
        transaction: { id: "tx-1", raw: "TEST", country: "US", direction: "expense", status: "success", partial: false, errors: [], processingTimeMs: 50, createdAt: "2026-01-01T00:00:00Z" },
      },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1" },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    const tx = await client.transactions.get("tx-1");

    expect(tx.id).toBe("tx-1");
    expect(tx.raw).toBe("TEST");
  });

  it("delete returns confirmation", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: { deleted: true, transactionId: "tx-1" },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1" },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    const result = await client.transactions.delete("tx-1");

    expect(result.deleted).toBe(true);
    expect(result.transactionId).toBe("tx-1");
  });
});
