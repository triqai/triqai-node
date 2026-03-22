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

describe("IssueReports resource", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("create sends the correct body with snake_case field names", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: {
        issueReport: {
          id: "report-1",
          transactionId: "tx-1",
          description: "Wrong merchant",
          fields: ["entities.merchant.data.name"],
          status: "pending",
          statusMessage: null,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1.1.9" },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    const report = await client.issueReports.create({
      transactionId: "tx-1",
      description: "Wrong merchant",
      fields: ["entities.merchant.data.name"],
    });

    expect(report.id).toBe("report-1");
    expect(report.status).toBe("pending");

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toContain("/v1/report-issue");
    expect(call[1].method).toBe("POST");
    const body = JSON.parse(call[1].body);
    expect(body.transaction_id).toBe("tx-1");
    expect(body.description).toBe("Wrong merchant");
    expect(body.fields).toEqual(["entities.merchant.data.name"]);
  });

  it("list returns a Page of issue reports", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: [
        { id: "r-1", transactionId: "tx-1", description: "Wrong", fields: [], status: "pending", statusMessage: null, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z" },
      ],
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1", page: 1, size: 25, total: 1, totalPages: 1 },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    const page = await client.issueReports.list({ status: "pending" });

    expect(page.data).toHaveLength(1);
    expect(page.data[0]!.id).toBe("r-1");
    expect(page.pageInfo.total).toBe(1);

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toContain("status=pending");
  });

  it("list passes transaction_id filter", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: [],
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1", page: 1, size: 25, total: 0, totalPages: 0 },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    await client.issueReports.list({ transactionId: "tx-123" });

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toContain("transaction_id=tx-123");
  });

  it("get returns a single issue report", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: {
        issueReport: {
          id: "report-1",
          transactionId: "tx-1",
          description: "Wrong category",
          fields: ["transaction.category.primary.name"],
          status: "reviewing",
          statusMessage: "Under review",
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-02T00:00:00Z",
        },
      },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1.1.9" },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    const report = await client.issueReports.get("report-1");

    expect(report.id).toBe("report-1");
    expect(report.status).toBe("reviewing");

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toContain("/v1/report-issue/report-1");
  });
});
