import type { HttpClient } from "../http-client.js";
import type { MerchantData, MerchantResponse } from "../types/index.js";

export class Merchants {
  constructor(private readonly http: HttpClient) {}

  /**
   * Get a merchant by ID.
   *
   * @param id - Merchant UUID.
   * @returns The merchant data (name, icon, website, domain, aliases, etc.).
   *
   * @example
   * ```ts
   * const merchant = await triqai.merchants.get("550e8400-e29b-41d4-a716-446655440000");
   * console.log(merchant.name, merchant.website);
   * ```
   */
  async get(id: string): Promise<MerchantData> {
    const resp = await this.http.get<MerchantResponse>(
      `/v1/merchants/${encodeURIComponent(id)}`,
    );
    return resp.data.data.merchant;
  }
}
