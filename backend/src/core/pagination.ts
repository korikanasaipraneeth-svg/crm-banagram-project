import { Request, Response, NextFunction } from 'express';

export interface PaginationAndSortParams {
  page: number;
  limit: number;
  offset: number;
  sortBy: string;
  sortOrder: 'ASC' | 'DESC';
  search: string;
}

/**
 * Validates whether a value is a valid ISO 8601 or parsable date string.
 */
export function isValidIsoDate(str: any): boolean {
  if (typeof str !== 'string' || !str.trim()) return false;
  // Disallow purely numeric strings or obvious non-dates
  if (/^\d+$/.test(str.trim()) && str.length < 8) return false;
  const d = new Date(str);
  return !isNaN(d.getTime());
}

/**
 * Standardized pagination, sorting, and search parser for ARSP-CRM.
 * Enforces:
 * - Minimum page = 1
 * - Strict limit cap = 100 (default 50, or 20 if page passed without limit)
 * - Safe offset handling (clamped to >= 0)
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
  
  // Safe offset handling: support direct offset parameter with non-negative clamping
  const rawOffset = parseInt(query?.offset as string, 10);
  const offset = !isNaN(rawOffset) ? Math.max(0, rawOffset) : (page - 1) * limit;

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

/**
 * Middleware: Validates query parameters for GET requests (A4).
 * Rejects invalid dates, negative offsets, and invalid pagination numbers with 400 VALIDATION_ERROR.
 */
export function validatePaginationQuery(req: Request, res: Response, next: NextFunction): void {
  const q = req.query as Record<string, any>;
  if (!q) return next();

  if (q.page !== undefined && q.page !== '') {
    const p = Number(q.page);
    if (isNaN(p) || p < 1 || !Number.isInteger(p)) {
      res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        error: "Query parameter 'page' must be a positive integer greater than or equal to 1.",
        message: "Query parameter 'page' must be a positive integer greater than or equal to 1.",
      });
      return;
    }
  }

  if (q.limit !== undefined && q.limit !== '') {
    const l = Number(q.limit);
    if (isNaN(l) || l < 1 || !Number.isInteger(l)) {
      res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        error: "Query parameter 'limit' must be a positive integer greater than or equal to 1.",
        message: "Query parameter 'limit' must be a positive integer greater than or equal to 1.",
      });
      return;
    }
  }

  if (q.offset !== undefined && q.offset !== '') {
    const o = Number(q.offset);
    if (isNaN(o) || o < 0 || !Number.isInteger(o)) {
      res.status(400).json({
        success: false,
        code: 'VALIDATION_ERROR',
        error: "Query parameter 'offset' must be a non-negative integer.",
        message: "Query parameter 'offset' must be a non-negative integer.",
      });
      return;
    }
  }

  const dateFields = ['startDate', 'endDate', 'from', 'to', 'dueDate', 'createdAfter', 'createdBefore'];
  for (const field of dateFields) {
    if (q[field] !== undefined && q[field] !== '') {
      if (!isValidIsoDate(q[field])) {
        res.status(400).json({
          success: false,
          code: 'VALIDATION_ERROR',
          error: `Invalid date format for query parameter '${field}'. Expected a valid ISO-8601 date string.`,
          message: `Invalid date format for query parameter '${field}'. Expected a valid ISO-8601 date string.`,
        });
        return;
      }
    }
  }

  next();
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
