import type { HttpClient } from "../http-client.js";
import type { CategoryInfo, CategoryListResponse } from "../types/index.js";

export class Categories {
  constructor(private readonly http: HttpClient) {}

  /**
   * List all available transaction categories.
   *
   * Returns the full category tree used for transaction classification,
   * including MCC, SIC, and NAICS codes.
   *
   * @returns Array of category info objects and the total count.
   *
   * @example
   * ```ts
   * const { categories, total } = await triqai.categories.list();
   * console.log(`${total} categories available`);
   * ```
   */
  async list(): Promise<{ categories: CategoryInfo[]; total: number; categoryVersion: string }> {
    const resp = await this.http.get<CategoryListResponse>("/v1/categories");
    return {
      categories: resp.data.data.categories,
      total: resp.data.data.total,
      categoryVersion: resp.data.meta.categoryVersion,
    };
  }
}
