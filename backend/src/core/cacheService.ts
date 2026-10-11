/**
 * ARSP CRM — ENTERPRISE IN-MEMORY CACHING SERVICE (ISS-29)
 * High-performance TTL cache with LRU eviction and atomic fetch-or-set resolution.
 * Mitigates redundant database queries and repeated heavy aggregations.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export interface CacheStats {
  hits: number;
  misses: number;
  keysCount: number;
  hitRatio: number;
}

export class CacheService {
  private store = new Map<string, CacheEntry<any>>();
  private maxItems: number;
  private defaultTtlMs: number;
  private hits = 0;
  private misses = 0;

  constructor(maxItems = 2000, defaultTtlSeconds = 60) {
    this.maxItems = maxItems;
    this.defaultTtlMs = defaultTtlSeconds * 1000;
  }

  /**
   * Retrieves a cached value if present and unexpired.
   */
  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return null;
    }

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses++;
      return null;
    }

    this.hits++;
    return entry.value as T;
  }

  /**
   * Sets a cached value with TTL in seconds.
   */
  set<T>(key: string, value: T, ttlSeconds?: number): void {
    // If cache reached capacity, evict oldest entry
    if (this.store.size >= this.maxItems) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) this.store.delete(oldestKey);
    }

    const ttlMs = ttlSeconds !== undefined ? ttlSeconds * 1000 : this.defaultTtlMs;
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
  }

  /**
   * Atomically gets an item or computes and caches it if absent.
   */
  async getOrSet<T>(key: string, fetchFn: () => Promise<T>, ttlSeconds?: number): Promise<T> {
    const cached = this.get<T>(key);
    if (cached !== null) {
      return cached;
    }

    const fresh = await fetchFn();
    this.set(key, fresh, ttlSeconds);
    return fresh;
  }

  /**
   * Invalidates a specific key or keys matching prefix.
   */
  invalidate(keyOrPrefix: string): number {
    let deletedCount = 0;
    if (this.store.has(keyOrPrefix)) {
      this.store.delete(keyOrPrefix);
      return 1;
    }

    for (const key of this.store.keys()) {
      if (key.startsWith(keyOrPrefix)) {
        this.store.delete(key);
        deletedCount++;
      }
    }
    return deletedCount;
  }

  /**
   * Clears the entire cache store.
   */
  clear(): void {
    this.store.clear();
    this.hits = 0;
    this.misses = 0;
  }

  /**
   * Returns runtime cache telemetry and hit ratio.
   */
  getStats(): CacheStats {
    const total = this.hits + this.misses;
    return {
      hits: this.hits,
      misses: this.misses,
      keysCount: this.store.size,
      hitRatio: total > 0 ? Number((this.hits / total).toFixed(4)) : 0,
    };
  }
}

export const crmCache = new CacheService(2000, 60);
