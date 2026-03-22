import type { HttpClient } from "../http-client.js";
import { Page } from "../pagination.js";
import type {
  EnrichmentFieldPath,
  IssueReport,
  IssueReportListResponse,
  IssueReportResponse,
  ListIssueReportsParams,
} from "../types/index.js";

export interface CreateIssueReportParams {
  /** The transaction ID to report an issue for. */
  transactionId: string;
  /** A description of what is wrong with the enrichment result. */
  description: string;
  /** Which enrichment fields are incorrect. */
  fields: EnrichmentFieldPath[];
}

export class IssueReports {
  constructor(private readonly http: HttpClient) {}

  /**
   * Report an issue with an enrichment result.
   *
   * @param params - The issue report details.
   * @returns The created issue report.
   *
   * @example
   * ```ts
   * const report = await triqai.issueReports.create({
   *   transactionId: "tx-uuid",
   *   description: "Merchant was identified incorrectly",
   *   fields: ["entities.merchant.data.name"],
   * });
   * console.log(report.id, report.status);
   * ```
   */
  async create(params: CreateIssueReportParams): Promise<IssueReport> {
    const resp = await this.http.post<IssueReportResponse>("/v1/report-issue", {
      transaction_id: params.transactionId,
      description: params.description,
      fields: params.fields,
    });
    return resp.data.data.issueReport;
  }

  /**
   * List issue reports with pagination.
   *
   * @returns A `Page` of issue reports. Use `.autoPaginate()` or
   * `for await...of` to iterate through all pages automatically.
   *
   * @example
   * ```ts
   * const page = await triqai.issueReports.list({ status: "pending" });
   * for (const report of page.data) {
   *   console.log(report.id, report.status);
   * }
   * ```
   */
  async list(params?: ListIssueReportsParams): Promise<Page<IssueReport>> {
    const fetchPage = async (page: number, size: number): Promise<Page<IssueReport>> => {
      const query: Record<string, unknown> = { page, size };
      if (params?.status) query.status = params.status;
      if (params?.transactionId) query.transaction_id = params.transactionId;

      const resp = await this.http.get<IssueReportListResponse>("/v1/report-issue", query);
      const pageInfo = {
        page: resp.data.meta.page,
        size: resp.data.meta.size,
        total: resp.data.meta.total,
        totalPages: resp.data.meta.totalPages,
      };
      return new Page(resp.data.data, pageInfo, fetchPage);
    };

    return fetchPage(params?.page ?? 1, params?.size ?? 25);
  }

  /**
   * Get a single issue report by ID.
   *
   * @param id - Issue report UUID.
   * @returns The issue report details.
   */
  async get(id: string): Promise<IssueReport> {
    const resp = await this.http.get<IssueReportResponse>(
      `/v1/report-issue/${encodeURIComponent(id)}`,
    );
    return resp.data.data.issueReport;
  }
}
