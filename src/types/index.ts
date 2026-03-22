/**
 * Re-exports from the auto-generated OpenAPI types, plus hand-crafted
 * convenience aliases for the most common shapes users interact with.
 */

export type { components, operations, paths } from "./generated.js";
import type { components } from "./generated.js";

// ---------------------------------------------------------------------------
// Schema aliases
// ---------------------------------------------------------------------------

export type EnrichRequest = components["schemas"]["EnrichRequest"];
export type EnrichRequestOptions = components["schemas"]["EnrichRequestOptions"];
export type EnrichmentFilterOptions = components["schemas"]["EnrichmentFilterOptions"];
export type PrefilledMerchant = components["schemas"]["PrefilledMerchant"];
export type PrefilledLocation = components["schemas"]["PrefilledLocation"];
export type PrefilledIntermediary =
  { id?: string; name?: string; domain?: string } &
  ({ id: string } | { name: string } | { domain: string });

export type EnrichSuccessResponse = components["schemas"]["EnrichSuccessResponse"];
export type EnrichmentData = components["schemas"]["EnrichmentData"];
export type EnrichMeta = components["schemas"]["EnrichMeta"];

export type TransactionData = components["schemas"]["TransactionData"];
export type TransactionType = components["schemas"]["TransactionType"];
export type TransactionChannel = components["schemas"]["TransactionChannel"];
export type TransactionRecord = components["schemas"]["TransactionRecord"];
export type EnrichedTransaction = components["schemas"]["EnrichedTransaction"];
export type TransactionPagination = components["schemas"]["TransactionPagination"];
export type TransactionListResponse = components["schemas"]["TransactionListResponse"];
export type TransactionDetailResponse = components["schemas"]["TransactionDetailResponse"];
export type DeleteTransactionResponse = components["schemas"]["DeleteTransactionResponse"];

export type CategoryStructure = components["schemas"]["CategoryStructure"];
export type Category = components["schemas"]["Category"];
export type CategoryCode = components["schemas"]["CategoryCode"];
export type CategoryInfo = components["schemas"]["CategoryInfo"];
export type CategoryListResponse = components["schemas"]["CategoryListResponse"];

export type ConfidenceWithReasons = components["schemas"]["ConfidenceWithReasons"];
export type Subscription = components["schemas"]["Subscription"];
export type SubscriptionType = components["schemas"]["SubscriptionType"];

export type EntityResult = components["schemas"]["EntityResult"];
export type MerchantData = components["schemas"]["MerchantData"];
export type LocationData = components["schemas"]["LocationData"];
export type IntermediaryData = components["schemas"]["IntermediaryData"];
export type PersonData = components["schemas"]["PersonData"];
export type Coordinates = components["schemas"]["Coordinates"];
export type StructuredAddress = components["schemas"]["StructuredAddress"];
export type LocationRating = components["schemas"]["LocationRating"];

export type IntermediaryRecord = components["schemas"]["IntermediaryRecord"];

export type MerchantResponse = components["schemas"]["MerchantResponse"];
export type LocationResponse = components["schemas"]["LocationResponse"];
export type IntermediaryResponse = components["schemas"]["IntermediaryResponse"];

export type DuplicateRequestErrorResponse = components["schemas"]["DuplicateRequestErrorResponse"];
export type ClientDisconnectedErrorResponse = components["schemas"]["ClientDisconnectedErrorResponse"];

export type IssueReport = components["schemas"]["IssueReport"];
export type IssueReportStatus = components["schemas"]["IssueReportStatus"];
export type ReportIssueRequest = components["schemas"]["ReportIssueRequest"];
export type IssueReportResponse = components["schemas"]["IssueReportResponse"];
export type IssueReportListResponse = components["schemas"]["IssueReportListResponse"];
export type EnrichmentFieldPath = components["schemas"]["EnrichmentFieldPath"];
export type EnrichmentErrorCode = components["schemas"]["EnrichmentErrorCode"];

export type ErrorResponse = components["schemas"]["ErrorResponse"];
export type ErrorObject = components["schemas"]["ErrorObject"];
export type ResponseMeta = components["schemas"]["ResponseMeta"];
export type PaginationMeta = components["schemas"]["PaginationMeta"];

export type HealthResponse = components["schemas"]["HealthResponse"];
export type ApiInfoResponse = components["schemas"]["ApiInfoResponse"];

// ---------------------------------------------------------------------------
// SDK-specific types
// ---------------------------------------------------------------------------

export interface TriqaiConfig {
  /** Base URL for the Triqai API. Defaults to https://api.triqai.com */
  baseUrl?: string;
  /** Maximum number of automatic retries on retryable errors. Defaults to 3. */
  maxRetries?: number;
  /** Base delay in milliseconds for exponential backoff. Defaults to 500. */
  retryDelay?: number;
  /** Maximum delay in milliseconds for exponential backoff. Defaults to 30000. */
  maxRetryDelay?: number;
  /** Request timeout in milliseconds. Defaults to 60000. */
  timeout?: number;
  /** Additional default headers to include in every request. */
  defaultHeaders?: Record<string, string>;
  /** Called before every HTTP request. Useful for logging/debugging. */
  onRequest?: (request: RequestInfo) => void;
  /** Called after every HTTP response. Useful for logging/debugging. */
  onResponse?: (response: ResponseInfo) => void;
}

export interface RequestInfo {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: unknown;
}

export interface ResponseInfo {
  status: number;
  headers: Record<string, string>;
  body: unknown;
  durationMs: number;
  retryCount: number;
}

export interface RateLimitInfo {
  limit?: number;
  remaining?: number;
  reset?: string;
  scope?: "rps" | "concurrency";
  concurrencyLimit?: number;
  concurrencyRemaining?: number;
  retryAfter?: number;
}

export interface EnrichOptions {
  /** Bypass cached result. */
  force?: boolean;
  /** Idempotency key for safe retries. Must match ^[a-zA-Z0-9_-]{1,64}$. */
  idempotencyKey?: string;
}

export interface ListTransactionsParams {
  page?: number;
  size?: number;
  /** Inclusive lower bound (ISO 8601 timestamp or Date). */
  startDate?: string | Date;
  /** Inclusive upper bound (ISO 8601 timestamp or Date). */
  endDate?: string | Date;
}

export interface ListIssueReportsParams {
  page?: number;
  size?: number;
  status?: IssueReportStatus;
  transactionId?: string;
}
