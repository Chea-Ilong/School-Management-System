import { Injectable } from '@angular/core';

export interface RequestCacheEntry {
  expiresAt: number;
  value: unknown;
}

@Injectable({ providedIn: 'root' })
export class RequestCacheService {
  private readonly cache = new Map<string, RequestCacheEntry>();
  private readonly inflight = new Map<string, Promise<unknown>>();
  private readonly maxEntries = 300;

  get(key: string): RequestCacheEntry | undefined {
    this.pruneExpired();
    return this.cache.get(key);
  }

  set(key: string, entry: RequestCacheEntry): void {
    this.pruneExpired();

    if (this.cache.size >= this.maxEntries) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, entry);
  }

  getInflight(key: string): Promise<unknown> | undefined {
    return this.inflight.get(key);
  }

  setInflight(key: string, request: Promise<unknown>): void {
    this.inflight.set(key, request);
  }

  clearInflight(key: string): void {
    this.inflight.delete(key);
  }

  clear(): void {
    this.cache.clear();
    this.inflight.clear();
  }

  private pruneExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (entry.expiresAt <= now) {
        this.cache.delete(key);
      }
    }
  }
}
