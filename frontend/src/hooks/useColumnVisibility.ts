import { useState, useEffect, useCallback } from 'react';

export interface ColumnDefinition {
  id: string;
  label: string;
  defaultVisible?: boolean;
  alwaysVisible?: boolean;
}

export interface UseColumnVisibilityResult {
  columns: ColumnDefinition[];
  visibleColumnIds: Set<string>;
  isVisible: (id: string) => boolean;
  toggleColumn: (id: string) => void;
  setColumnVisibility: (id: string, visible: boolean) => void;
  resetToDefaults: () => void;
  showAllColumns: () => void;
  visibleCount: number;
  totalConfigurableCount: number;
}

/**
 * Hook to manage table column visibility preferences with local storage persistence.
 * @param tableKey Unique identifier for the table (e.g. 'leads', 'customers', 'deals')
 * @param initialColumns Array of column definitions
 */
export function useColumnVisibility(
  tableKey: string,
  initialColumns: ColumnDefinition[]
): UseColumnVisibilityResult {
  const storageKey = `arsp_table_columns_${tableKey}`;

  const getDefaultColumnIds = useCallback((): Set<string> => {
    return new Set(
      initialColumns
        .filter(c => c.alwaysVisible || c.defaultVisible !== false)
        .map(c => c.id)
    );
  }, [initialColumns]);

  const [visibleColumnIds, setVisibleColumnIds] = useState<Set<string>>(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const set = new Set<string>(parsed);
          // Always ensure alwaysVisible columns are present
          initialColumns.forEach(c => {
            if (c.alwaysVisible) set.add(c.id);
          });
          return set;
        }
      }
    } catch {
      // Fallback on parse failure
    }
    return getDefaultColumnIds();
  });

  // Persist to local storage
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(Array.from(visibleColumnIds)));
    } catch {
      // Ignore local storage errors (e.g. quota, private browsing)
    }
  }, [storageKey, visibleColumnIds]);

  const isVisible = useCallback(
    (id: string) => {
      const col = initialColumns.find(c => c.id === id);
      if (col?.alwaysVisible) return true;
      return visibleColumnIds.has(id);
    },
    [initialColumns, visibleColumnIds]
  );

  const toggleColumn = useCallback(
    (id: string) => {
      const col = initialColumns.find(c => c.id === id);
      if (col?.alwaysVisible) return; // Cannot toggle locked columns

      setVisibleColumnIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) {
          // Prevent hiding all columns - keep at least 1 configurable column visible
          const configurableVisible = Array.from(next).filter(
            colId => !initialColumns.find(c => c.id === colId)?.alwaysVisible
          );
          if (configurableVisible.length > 1) {
            next.delete(id);
          }
        } else {
          next.add(id);
        }
        return next;
      });
    },
    [initialColumns]
  );

  const setColumnVisibility = useCallback(
    (id: string, visible: boolean) => {
      const col = initialColumns.find(c => c.id === id);
      if (col?.alwaysVisible) return;

      setVisibleColumnIds(prev => {
        const next = new Set(prev);
        if (visible) {
          next.add(id);
        } else {
          const configurableVisible = Array.from(next).filter(
            colId => !initialColumns.find(c => c.id === colId)?.alwaysVisible
          );
          if (configurableVisible.length > 1) {
            next.delete(id);
          }
        }
        return next;
      });
    },
    [initialColumns]
  );

  const resetToDefaults = useCallback(() => {
    setVisibleColumnIds(getDefaultColumnIds());
  }, [getDefaultColumnIds]);

  const showAllColumns = useCallback(() => {
    setVisibleColumnIds(new Set(initialColumns.map(c => c.id)));
  }, [initialColumns]);

  const configurableColumns = initialColumns.filter(c => !c.alwaysVisible);
  const visibleConfigurableCount = configurableColumns.filter(c =>
    visibleColumnIds.has(c.id)
  ).length;

  return {
    columns: initialColumns,
    visibleColumnIds,
    isVisible,
    toggleColumn,
    setColumnVisibility,
    resetToDefaults,
    showAllColumns,
    visibleCount: visibleConfigurableCount,
    totalConfigurableCount: configurableColumns.length,
  };
}
