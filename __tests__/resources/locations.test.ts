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

describe("Locations resource", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("get returns location data", async () => {
    globalThis.fetch = mockFetch(200, {
      success: true,
      data: {
        location: {
          id: "loc-uuid",
          name: "Starbucks Reserve Roastery",
          formatted: "1124 Pike St, Seattle, WA 98101, USA",
          structured: {
            street: "1124 Pike St",
            city: "Seattle",
            state: "WA",
            postalCode: "98101",
            country: "US",
            countryName: "United States",
            coordinates: { latitude: 47.614, longitude: -122.326 },
            timezone: "America/Los_Angeles",
          },
        },
      },
      meta: { generatedAt: "2026-01-01T00:00:00Z", requestId: "r", version: "1.1.9" },
    });

    const client = new Triqai(TEST_KEY, { maxRetries: 0 });
    const location = await client.locations.get("loc-uuid");

    expect(location.name).toBe("Starbucks Reserve Roastery");
    expect(location.formatted).toContain("Seattle");
    expect(location.structured.city).toBe("Seattle");

    const call = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(call[0]).toContain("/v1/locations/loc-uuid");
  });
});
