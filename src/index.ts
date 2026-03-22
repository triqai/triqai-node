import { Triqai } from "./client.js";

export { Triqai };
export default Triqai;

export {
  TriqaiError,
  AuthenticationError,
  AuthorizationError,
  InsufficientCreditsError,
  NotFoundError,
  ValidationError,
  ClientDisconnectedError,
  DuplicateRequestError,
  RateLimitError,
  InternalServerError,
  ServiceUnavailableError,
  GatewayTimeoutError,
  ConnectionError,
  TimeoutError,
} from "./errors.js";
export type { RawErrorObject, RawResponseMeta } from "./errors.js";

export type { HttpResponse } from "./http-client.js";

export { Page } from "./pagination.js";
export type { PageInfo } from "./pagination.js";

export type { CreateIssueReportParams } from "./resources/issue-reports.js";

export type {
  // SDK config types
  TriqaiConfig,
  RequestInfo,
  ResponseInfo,
  RateLimitInfo,
  EnrichOptions,
  ListTransactionsParams,
  ListIssueReportsParams,
  // Enrichment request types
  EnrichRequest,
  EnrichRequestOptions,
  EnrichmentFilterOptions,
  PrefilledMerchant,
  PrefilledLocation,
  PrefilledIntermediary,
  // Enrichment response types
  EnrichSuccessResponse,
  EnrichmentData,
  EnrichMeta,
  EnrichmentErrorCode,
  // Transaction types
  TransactionData,
  TransactionType,
  TransactionChannel,
  TransactionRecord,
  EnrichedTransaction,
  TransactionPagination,
  TransactionListResponse,
  TransactionDetailResponse,
  DeleteTransactionResponse,
  // Category types
  CategoryStructure,
  Category,
  CategoryCode,
  CategoryInfo,
  CategoryListResponse,
  // Confidence / subscription
  ConfidenceWithReasons,
  Subscription,
  SubscriptionType,
  // Entity types
  EntityResult,
  MerchantData,
  LocationData,
  IntermediaryData,
  IntermediaryRecord,
  PersonData,
  Coordinates,
  StructuredAddress,
  LocationRating,
  // Entity response types
  MerchantResponse,
  LocationResponse,
  IntermediaryResponse,
  // Issue report types
  IssueReport,
  IssueReportStatus,
  IssueReportResponse,
  IssueReportListResponse,
  ReportIssueRequest,
  EnrichmentFieldPath,
  // Error response types
  ErrorResponse,
  ErrorObject,
  DuplicateRequestErrorResponse,
  ClientDisconnectedErrorResponse,
  // Meta types
  ResponseMeta,
  PaginationMeta,
  // Utility response types
  HealthResponse,
  ApiInfoResponse,
} from "./types/index.js";
