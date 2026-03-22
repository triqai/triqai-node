/**
 * Pagination helpers for list endpoints.
 *
 * Provides a `Page<T>` type with metadata and an `autoPaginate()` method
 * that returns an async iterator walking through all pages automatically.
 */

export interface PageInfo {
  page: number;
  size: number;
  total: number;
  totalPages: number;
}

export class Page<T> {
  readonly data: T[];
  readonly pageInfo: PageInfo;

  private readonly _fetchPage: (page: number, size: number) => Promise<Page<T>>;

  constructor(
    data: T[],
    pageInfo: PageInfo,
    fetchPage: (page: number, size: number) => Promise<Page<T>>,
  ) {
    this.data = data;
    this.pageInfo = pageInfo;
    this._fetchPage = fetchPage;
  }

  get hasNextPage(): boolean {
    return this.pageInfo.page < this.pageInfo.totalPages;
  }

  get hasPreviousPage(): boolean {
    return this.pageInfo.page > 1;
  }

  async nextPage(): Promise<Page<T>> {
    if (!this.hasNextPage) {
      return new Page<T>([], this.pageInfo, this._fetchPage);
    }
    return this._fetchPage(this.pageInfo.page + 1, this.pageInfo.size);
  }

  async previousPage(): Promise<Page<T>> {
    if (!this.hasPreviousPage) {
      return new Page<T>([], this.pageInfo, this._fetchPage);
    }
    return this._fetchPage(this.pageInfo.page - 1, this.pageInfo.size);
  }

  /**
   * Returns an async iterator that yields every item across all pages,
   * starting from the current page.
   *
   * ```ts
   * for await (const item of page.autoPaginate()) {
   *   console.log(item);
   * }
   * ```
   */
  async *autoPaginate(): AsyncGenerator<T, void, unknown> {
    let current: Page<T> = this;
    while (true) {
      for (const item of current.data) {
        yield item;
      }
      if (!current.hasNextPage) break;
      current = await current.nextPage();
    }
  }

  /**
   * Symbol.asyncIterator so `Page` itself can be used in `for await...of`.
   */
  [Symbol.asyncIterator](): AsyncIterableIterator<T> {
    return this.autoPaginate();
  }
}
