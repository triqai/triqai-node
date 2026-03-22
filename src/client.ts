import type { HttpResponse } from "./http-client.js";
import { HttpClient } from "./http-client.js";
import { Categories } from "./resources/categories.js";
import { Intermediaries } from "./resources/intermediaries.js";
import { IssueReports } from "./resources/issue-reports.js";
import { Locations } from "./resources/locations.js";
import { Merchants } from "./resources/merchants.js";
import { Transactions } from "./resources/transactions.js";
import type {
  ApiInfoResponse,
  HealthResponse,
  TriqaiConfig,
} from "./types/index.js";

/**
 * The Triqai SDK client.
 *
 * @example
 * ```ts
 * import Triqai from "triqai";
 *
 * const triqai = new Triqai("triq_your_api_key");
 *
 * const result = await triqai.transactions.enrich({
 *   title: "STARBUCKS SEATTLE WA",
 *   country: "US",
 *   type: "expense",
 * });
 * ```
 */
export class Triqai {
  /** Enrich, list, get, and delete transactions. */
  readonly transactions: Transactions;
  /** List the full category taxonomy. */
  readonly categories: Categories;
  /** Look up merchant details by ID. */
  readonly merchants: Merchants;
  /** Look up location details by ID. */
  readonly locations: Locations;
  /** Look up intermediary (payment processor) details by ID. */
  readonly intermediaries: Intermediaries;
  /** Create and manage enrichment issue reports. */
  readonly issueReports: IssueReports;

  private readonly http: HttpClient;

  /**
   * Create a new Triqai SDK client.
   *
   * @param apiKey - Your Triqai API key (starts with `triq_`). Get one at https://triqai.com/dashboard
   * @param config - Optional configuration (base URL, retry settings, hooks).
   */
  constructor(apiKey: string, config?: TriqaiConfig) {
    this.http = new HttpClient(apiKey, config);
    this.transactions = new Transactions(this.http);
    this.categories = new Categories(this.http);
    this.merchants = new Merchants(this.http);
    this.locations = new Locations(this.http);
    this.intermediaries = new Intermediaries(this.http);
    this.issueReports = new IssueReports(this.http);
  }

  /**
   * Check the API health status.
   *
   * @returns Health status including service name and version.
   *
   * @example
   * ```ts
   * const health = await triqai.health();
   * console.log(health.data.status); // "healthy"
   * console.log(health.data.version); // "1.1.9"
   * ```
   */
  async health(): Promise<HealthResponse> {
    const resp = await this.http.get<HealthResponse>("/health");
    return resp.data;
  }

  /**
   * Get API version and endpoint directory.
   *
   * @returns API version info and available endpoint paths.
   *
   * @example
   * ```ts
   * const info = await triqai.apiInfo();
   * console.log(info.data.version); // "v1"
   * console.log(info.data.endpoints);
   * ```
   */
  async apiInfo(): Promise<ApiInfoResponse> {
    const resp = await this.http.get<ApiInfoResponse>("/v1");
    return resp.data;
  }

  /**
   * Make a raw GET request to any API path.
   * Useful for accessing endpoints not yet covered by a resource class.
   *
   * @param path - API path (e.g. "/v1/some-endpoint").
   * @param query - Optional query parameters.
   * @returns The full HTTP response including headers and rate limit info.
   */
  async rawGet<T = unknown>(
    path: string,
    query?: Record<string, unknown>,
  ): Promise<HttpResponse<T>> {
    return this.http.get<T>(path, query);
  }

  /**
   * Make a raw POST request to any API path.
   * Useful for accessing endpoints not yet covered by a resource class.
   *
   * @param path - API path (e.g. "/v1/some-endpoint").
   * @param body - Request body.
   * @returns The full HTTP response including headers and rate limit info.
   */
  async rawPost<T = unknown>(
    path: string,
    body?: unknown,
  ): Promise<HttpResponse<T>> {
    return this.http.post<T>(path, body);
  }

  /**
   * Make a raw DELETE request to any API path.
   * Useful for accessing endpoints not yet covered by a resource class.
   *
   * @param path - API path (e.g. "/v1/some-resource/uuid").
   * @returns The full HTTP response including headers and rate limit info.
   */
  async rawDelete<T = unknown>(path: string): Promise<HttpResponse<T>> {
    return this.http.delete<T>(path);
  }
}
