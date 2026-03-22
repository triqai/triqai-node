import type { HttpClient } from "../http-client.js";
import { Page } from "../pagination.js";
import type {
  DeleteTransactionResponse,
  EnrichedTransaction,
  EnrichOptions,
  EnrichRequest,
  EnrichSuccessResponse,
  ListTransactionsParams,
  TransactionDetailResponse,
  TransactionListResponse,
} from "../types/index.js";

export class Transactions {
  constructor(private readonly http: HttpClient) {}

  /**
   * Enrich a transaction with merchant, category, location, and entity data.
   *
   * @param request - The transaction to enrich (title, country, type, and optional options).
   * @param options - Optional enrichment controls (force bypass cache, idempotency key).
   * @returns The enriched transaction data.
   *
   * @example
   * ```ts
   * const result = await triqai.transactions.enrich({
   *   title: "STARBUCKS SEATTLE WA",
   *   country: "US",
   *   type: "expense",
   * });
   * console.log(result.data.entities);
   * ```
   */
  async enrich(
    request: EnrichRequest,
    options?: EnrichOptions,
  ): Promise<EnrichSuccessResponse> {
    const headers: Record<string, string> = {};
    const query: Record<string, unknown> = {};

    if (options?.idempotencyKey) {
      headers["Idempotency-Key"] = options.idempotencyKey;
    }
    if (options?.force) {
      query.force = "true";
    }

    const resp = await this.http.postWithHeaders<EnrichSuccessResponse>(
      "/v1/transactions/enrich",
      request,
      headers,
      Object.keys(query).length > 0 ? query : undefined,
    );
    return resp.data;
  }

  /**
   * List enriched transactions with pagination.
   *
   * @returns A `Page` of enriched transactions. Use `.autoPaginate()` or
   * `for await...of` to iterate through all pages automatically.
   *
   * @example
   * ```ts
   * const page = await triqai.transactions.list({ size: 10 });
   * console.log(page.data); // first 10 transactions
   *
   * // Auto-paginate through all:
   * for await (const tx of page) {
   *   console.log(tx.id, tx.raw);
   * }
   * ```
   */
  async list(params?: ListTransactionsParams): Promise<Page<EnrichedTransaction>> {
    const fetchPage = async (page: number, size: number): Promise<Page<EnrichedTransaction>> => {
      const query: Record<string, unknown> = {
        page,
        size,
      };
      if (params?.startDate) {
        query.startDate =
          params.startDate instanceof Date
            ? params.startDate.toISOString()
            : params.startDate;
      }
      if (params?.endDate) {
        query.endDate =
          params.endDate instanceof Date
            ? params.endDate.toISOString()
            : params.endDate;
      }

      const resp = await this.http.get<TransactionListResponse>("/v1/transactions", query);
      const { transactions, pagination } = resp.data.data;
      return new Page(transactions, pagination, fetchPage);
    };

    return fetchPage(params?.page ?? 1, params?.size ?? 25);
  }

  /**
   * Get a single transaction by ID.
   *
   * @param id - Transaction UUID.
   * @returns The enriched transaction record.
   */
  async get(id: string): Promise<EnrichedTransaction> {
    const resp = await this.http.get<TransactionDetailResponse>(
      `/v1/transactions/${encodeURIComponent(id)}`,
    );
    return resp.data.data.transaction;
  }

  /**
   * Delete a transaction by ID.
   *
   * @param id - Transaction UUID.
   * @returns Confirmation with the deleted transaction ID.
   */
  async delete(id: string): Promise<{ deleted: true; transactionId: string }> {
    const resp = await this.http.delete<DeleteTransactionResponse>(
      `/v1/transactions/${encodeURIComponent(id)}`,
    );
    return resp.data.data;
  }
}
