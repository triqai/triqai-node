import { describe, expect, it, vi } from "vitest";
import { Page } from "../src/pagination.js";

function makePage(
  data: number[],
  page: number,
  totalPages: number,
  fetchPage: (p: number, s: number) => Promise<Page<number>>,
): Page<number> {
  return new Page(data, { page, size: 2, total: totalPages * 2, totalPages }, fetchPage);
}

describe("Page", () => {
  it("exposes data and pageInfo", () => {
    const page = makePage([1, 2], 1, 3, async () => makePage([], 1, 1, async () => makePage([], 1, 1, vi.fn())));
    expect(page.data).toEqual([1, 2]);
    expect(page.pageInfo.page).toBe(1);
    expect(page.pageInfo.totalPages).toBe(3);
  });

  it("hasNextPage / hasPreviousPage", () => {
    const noop = vi.fn();
    const first = makePage([1, 2], 1, 3, noop);
    expect(first.hasNextPage).toBe(true);
    expect(first.hasPreviousPage).toBe(false);

    const middle = makePage([3, 4], 2, 3, noop);
    expect(middle.hasNextPage).toBe(true);
    expect(middle.hasPreviousPage).toBe(true);

    const last = makePage([5, 6], 3, 3, noop);
    expect(last.hasNextPage).toBe(false);
    expect(last.hasPreviousPage).toBe(true);
  });

  it("nextPage returns empty when on last page", async () => {
    const noop = vi.fn();
    const last = makePage([5, 6], 3, 3, noop);
    const next = await last.nextPage();
    expect(next.data).toEqual([]);
    expect(noop).not.toHaveBeenCalled();
  });

  it("previousPage returns empty when on first page", async () => {
    const noop = vi.fn();
    const first = makePage([1, 2], 1, 3, noop);
    const prev = await first.previousPage();
    expect(prev.data).toEqual([]);
    expect(noop).not.toHaveBeenCalled();
  });

  it("nextPage calls fetchPage with correct args", async () => {
    const fetchPage = vi.fn(async (p: number, s: number) =>
      makePage([p * 10], p, 3, fetchPage),
    );
    const first = makePage([1, 2], 1, 3, fetchPage);
    const second = await first.nextPage();
    expect(fetchPage).toHaveBeenCalledWith(2, 2);
    expect(second.data).toEqual([20]);
  });

  it("autoPaginate iterates through all pages", async () => {
    const pages: Record<number, number[]> = {
      1: [1, 2],
      2: [3, 4],
      3: [5],
    };
    const fetchPage = vi.fn(async (p: number, s: number): Promise<Page<number>> =>
      makePage(pages[p] ?? [], p, 3, fetchPage),
    );
    const first = makePage(pages[1]!, 1, 3, fetchPage);

    const all: number[] = [];
    for await (const item of first.autoPaginate()) {
      all.push(item);
    }
    expect(all).toEqual([1, 2, 3, 4, 5]);
  });

  it("Symbol.asyncIterator works with for-await-of", async () => {
    const fetchPage = vi.fn(async (p: number, s: number): Promise<Page<number>> =>
      makePage(p === 2 ? [3] : [], p, 2, fetchPage),
    );
    const first = makePage([1, 2], 1, 2, fetchPage);

    const all: number[] = [];
    for await (const item of first) {
      all.push(item);
    }
    expect(all).toEqual([1, 2, 3]);
  });
});
