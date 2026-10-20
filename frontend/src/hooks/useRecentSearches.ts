import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

export interface RecentSearchItem {
  id: string;
  query: string;
  timestamp: number;
}

const MAX_RECENT_ITEMS = 8;

export function useRecentSearches() {
  const { tenantId, currentUser } = useAuth();
  const userId = currentUser?.id || 'anonymous';
  const effectiveTenant = tenantId || 'global';
  const storageKey = `arsp_recent_searches_${effectiveTenant}_${userId}`;

  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>([]);

  // Load from scoped localStorage
  const loadSearches = useCallback((): RecentSearchItem[] => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          item => item && typeof item.query === 'string' && item.query.trim().length > 0
        );
      }
      return [];
    } catch {
      return [];
    }
  }, [storageKey]);

  useEffect(() => {
    setRecentSearches(loadSearches());
  }, [loadSearches]);

  // Add search query
  const addSearch = useCallback(
    (query: string) => {
      const q = (query || '').trim();
      // Avoid storing very short queries, empty strings, passwords, or tokens
      if (!q || q.length < 2 || q.length > 80) return;
      if (/password|token|bearer|secret/i.test(q)) return;

      setRecentSearches(prev => {
        // Remove existing duplicate
        const filtered = prev.filter(item => item.query.toLowerCase() !== q.toLowerCase());
        const newItem: RecentSearchItem = {
          id: `recent-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          query: q,
          timestamp: Date.now(),
        };
        const updated = [newItem, ...filtered].slice(0, MAX_RECENT_ITEMS);
        try {
          localStorage.setItem(storageKey, JSON.stringify(updated));
        } catch (e) {
          console.warn('[useRecentSearches] Failed to persist recent search:', e);
        }
        return updated;
      });
    },
    [storageKey]
  );

  // Remove individual search query
  const removeSearch = useCallback(
    (id: string) => {
      setRecentSearches(prev => {
        const updated = prev.filter(item => item.id !== id);
        try {
          localStorage.setItem(storageKey, JSON.stringify(updated));
        } catch (e) {
          console.warn('[useRecentSearches] Failed to update storage:', e);
        }
        return updated;
      });
    },
    [storageKey]
  );

  // Clear all recent searches
  const clearAllSearches = useCallback(() => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(storageKey);
    } catch (e) {
      console.warn('[useRecentSearches] Failed to clear storage:', e);
    }
  }, [storageKey]);

  return {
    recentSearches,
    addSearch,
    removeSearch,
    clearAllSearches,
  };
}
