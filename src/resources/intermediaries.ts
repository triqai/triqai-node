import type { HttpClient } from "../http-client.js";
import type { IntermediaryData, IntermediaryResponse } from "../types/index.js";

export class Intermediaries {
  constructor(private readonly http: HttpClient) {}

  /**
   * Get an intermediary (payment processor / platform) by ID.
   *
   * @param id - Intermediary UUID.
   * @returns The intermediary data (name, icon, description, website, domain, etc.).
   *
   * @example
   * ```ts
   * const intermediary = await triqai.intermediaries.get("550e8400-...");
   * console.log(intermediary.name); // "PayPal", "Square", etc.
   * ```
   */
  async get(id: string): Promise<IntermediaryData> {
    const resp = await this.http.get<IntermediaryResponse>(
      `/v1/intermediaries/${encodeURIComponent(id)}`,
    );
    return resp.data.data.intermediary;
  }
}
