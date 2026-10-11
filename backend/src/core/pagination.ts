import { Request } from 'express';

export interface PaginationAndSortParams {
  page: number;
  limit: number;
  offset: number;
  sortBy: string;
  sortOrder: 'ASC' | 'DESC';
  search: string;
}

/**
 * Standardized pagination, sorting, and search parser for ARSP-CRM.
 * Enforces:
 * - Minimum page = 1
 * - Strict limit cap = 100 (default 50, or 20 if page passed without limit)
 * - Safe sort column allowlist with camelCase -> snake_case translation
 * - Safe sort order normalization ('ASC' | 'DESC')
 * - Safe trimmed search query string
 */
export function parsePaginationAndSort(
  query: any,
  allowedSortColumns: string[],
  defaultSortColumn: string = 'created_at'
): PaginationAndSortParams {
  const page = Math.max(1, parseInt(query?.page as string, 10) || 1);
  const rawLimit = parseInt(query?.limit as string, 10);
  const defaultLimit = query?.page ? 20 : 50;
  const limit = Math.min(100, Math.max(1, isNaN(rawLimit) ? defaultLimit : rawLimit));
  const offset = (page - 1) * limit;

  // Normalize column mapping (e.g. camelCase -> snake_case)
  const rawSortBy = typeof query?.sortBy === 'string' ? query.sortBy.trim() : '';
  const snakeSortBy = rawSortBy ? rawSortBy.replace(/[A-Z]/g, (letter: string) => `_${letter.toLowerCase()}`) : '';

  let sortBy = defaultSortColumn;
  if (snakeSortBy && allowedSortColumns.includes(snakeSortBy)) {
    sortBy = snakeSortBy;
  } else if (rawSortBy && allowedSortColumns.includes(rawSortBy)) {
    sortBy = rawSortBy;
  }

  const rawOrder = typeof query?.sortOrder === 'string' ? query.sortOrder.trim().toUpperCase() : '';
  const sortOrder: 'ASC' | 'DESC' = rawOrder === 'ASC' ? 'ASC' : 'DESC';

  const search = typeof query?.search === 'string' ? query.search.trim() : '';

  return {
    page,
    limit,
    offset,
    sortBy,
    sortOrder,
    search,
  };
}

export interface StandardPaginationEnvelope<T> {
  success: boolean;
  count: number;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: T[];
}

export function buildPaginationEnvelope<T>(
  data: T[],
  total: number,
  page: number,
  limit: number
): StandardPaginationEnvelope<T> {
  const totalPages = Math.ceil(total / limit) || 1;
  return {
    success: true,
    count: data.length,
    total,
    page,
    limit,
    totalPages,
    data,
  };
}
