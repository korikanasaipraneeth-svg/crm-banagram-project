import { useState, useEffect, useCallback, useTransition } from 'react';

export interface UseUrlFilterStateOptions<F extends Record<string, string>> {
  initialSearch?: string;
  initialFilters?: F;
  initialPage?: number;
  initialSortBy?: string;
  initialSortOrder?: 'ASC' | 'DESC';
  prefix?: string;
}

export interface UseUrlFilterStateResult<F extends Record<string, string>> {
  search: string;
  setSearch: (search: string) => void;
  filters: F;
  setFilter: (key: keyof F, value: string) => void;
  page: number;
  setPage: (page: number) => void;
  sortBy: string;
  sortOrder: 'ASC' | 'DESC';
  setSorting: (column: string, order?: 'ASC' | 'DESC') => void;
  resetAll: () => void;
  isPending: boolean;
}

/**
 * Standardized URL synchronization hook for ARSP CRM tables, search & filters (ISS-25).
 * Automatically reads and writes state to URL query parameters so that:
 * - Filter state is retained across page reloads
 * - Shareable deep links with active filters work reliably
 * - Page navigation preserves active query parameters
 */
export function useUrlFilterState<F extends Record<string, string>>(
  options: UseUrlFilterStateOptions<F> = {}
): UseUrlFilterStateResult<F> {
  const {
    initialSearch = '',
    initialFilters = {} as F,
    initialPage = 1,
    initialSortBy = 'createdAt',
    initialSortOrder = 'DESC',
  } = options;

  const [isPending, startTransition] = useTransition();

  // Helper to read initial URL params
  const getParams = useCallback(() => {
    if (typeof window === 'undefined') return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, []);

  const [search, setSearchState] = useState<string>(() => {
    const params = getParams();
    return params.get('q') || params.get('search') || initialSearch;
  });

  const [filters, setFiltersState] = useState<F>(() => {
    const params = getParams();
    const loaded = { ...initialFilters };
    for (const key of Object.keys(initialFilters)) {
      const val = params.get(key);
      if (val !== null && val !== undefined) {
        (loaded as any)[key] = val;
      }
    }
    return loaded;
  });

  const [page, setPageState] = useState<number>(() => {
    const params = getParams();
    const p = parseInt(params.get('page') || '', 10);
    return isNaN(p) || p < 1 ? initialPage : p;
  });

  const [sortBy, setSortByState] = useState<string>(() => {
    const params = getParams();
    return params.get('sortBy') || initialSortBy;
  });

  const [sortOrder, setSortOrderState] = useState<'ASC' | 'DESC'>(() => {
    const params = getParams();
    const ord = params.get('sortOrder')?.toUpperCase();
    return ord === 'ASC' ? 'ASC' : initialSortOrder;
  });

  // Sync to URL
  const syncToUrl = useCallback((
    newSearch: string,
    newFilters: F,
    newPage: number,
    newSortBy: string,
    newSortOrder: 'ASC' | 'DESC'
  ) => {
    if (typeof window === 'undefined') return;

    const currentUrl = new URL(window.location.href);
    const params = currentUrl.searchParams;

    // Search
    if (newSearch && newSearch.trim()) {
      params.set('q', newSearch.trim());
    } else {
      params.delete('q');
      params.delete('search');
    }

    // Filters
    for (const [key, val] of Object.entries(newFilters)) {
      if (val && val !== 'ALL' && val !== '') {
        params.set(key, val);
      } else {
        params.delete(key);
      }
    }

    // Page
    if (newPage > 1) {
      params.set('page', String(newPage));
    } else {
      params.delete('page');
    }

    // Sort
    if (newSortBy && newSortBy !== initialSortBy) {
      params.set('sortBy', newSortBy);
    } else {
      params.delete('sortBy');
    }

    if (newSortOrder && newSortOrder !== initialSortOrder) {
      params.set('sortOrder', newSortOrder);
    } else {
      params.delete('sortOrder');
    }

    const newRelativePathQuery = currentUrl.pathname + (params.toString() ? `?${params.toString()}` : '');
    window.history.replaceState({ ...window.history.state }, '', newRelativePathQuery);
  }, [initialSortBy, initialSortOrder]);

  const setSearch = useCallback((val: string) => {
    startTransition(() => {
      setSearchState(val);
      setPageState(1);
      syncToUrl(val, filters, 1, sortBy, sortOrder);
    });
  }, [filters, sortBy, sortOrder, syncToUrl]);

  const setFilter = useCallback((key: keyof F, value: string) => {
    startTransition(() => {
      const nextFilters = { ...filters, [key]: value };
      setFiltersState(nextFilters);
      setPageState(1);
      syncToUrl(search, nextFilters, 1, sortBy, sortOrder);
    });
  }, [filters, search, sortBy, sortOrder, syncToUrl]);

  const setPage = useCallback((p: number) => {
    startTransition(() => {
      const validPage = Math.max(1, p);
      setPageState(validPage);
      syncToUrl(search, filters, validPage, sortBy, sortOrder);
    });
  }, [search, filters, sortBy, sortOrder, syncToUrl]);

  const setSorting = useCallback((col: string, ord?: 'ASC' | 'DESC') => {
    startTransition(() => {
      const nextOrder = ord || (col === sortBy && sortOrder === 'ASC' ? 'DESC' : 'ASC');
      setSortByState(col);
      setSortOrderState(nextOrder);
      syncToUrl(search, filters, page, col, nextOrder);
    });
  }, [search, filters, page, sortBy, sortOrder, syncToUrl]);

  const resetAll = useCallback(() => {
    startTransition(() => {
      setSearchState('');
      setFiltersState({ ...initialFilters });
      setPageState(1);
      setSortByState(initialSortBy);
      setSortOrderState(initialSortOrder);
      syncToUrl('', initialFilters, 1, initialSortBy, initialSortOrder);
    });
  }, [initialFilters, initialSortBy, initialSortOrder, syncToUrl]);

  // Listen to popstate (back/forward browser navigation)
  useEffect(() => {
    const handlePopState = () => {
      const params = getParams();
      setSearchState(params.get('q') || params.get('search') || initialSearch);
      
      const loaded = { ...initialFilters };
      for (const key of Object.keys(initialFilters)) {
        const val = params.get(key);
        if (val !== null && val !== undefined) {
          (loaded as any)[key] = val;
        }
      }
      setFiltersState(loaded);

      const p = parseInt(params.get('page') || '', 10);
      setPageState(isNaN(p) || p < 1 ? initialPage : p);
      setSortByState(params.get('sortBy') || initialSortBy);
      const ord = params.get('sortOrder')?.toUpperCase();
      setSortOrderState(ord === 'ASC' ? 'ASC' : initialSortOrder);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [getParams, initialFilters, initialPage, initialSearch, initialSortBy, initialSortOrder]);

  return {
    search,
    setSearch,
    filters,
    setFilter,
    page,
    setPage,
    sortBy,
    sortOrder,
    setSorting,
    resetAll,
    isPending,
  };
}
