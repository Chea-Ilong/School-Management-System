import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, defer, firstValueFrom, from } from 'rxjs';
import { environment } from '../../../environments/environment';
import { normalizeHttpError } from '../utils/http-error';
import { RequestCacheService } from './request-cache.service';

interface CacheOptions {
  cacheKey?: string;
  cacheTtlMs?: number;
  noCache?: boolean;
}

const DEFAULT_GET_CACHE_TTL_MS = 15_000;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly requestCache = inject(RequestCacheService);

  get<T>(path: string, options: CacheOptions = {}): Observable<T> {
    const url = `${environment.apiUrl}${path}`;
    const ttlMs = options.noCache ? 0 : (options.cacheTtlMs ?? DEFAULT_GET_CACHE_TTL_MS);

    return defer(() =>
      from(
        ttlMs > 0
          ? this.getCached<T>(url, options.cacheKey || path, ttlMs)
          : this.request<T>(() => this.http.get<T>(url))
      )
    );
  }

  post<T>(path: string, body: unknown): Observable<T> {
    const url = `${environment.apiUrl}${path}`;
    return defer(() => from(this.mutate<T>(() => this.http.post<T>(url, body))));
  }

  put<T>(path: string, body: unknown): Observable<T> {
    const url = `${environment.apiUrl}${path}`;
    return defer(() => from(this.mutate<T>(() => this.http.put<T>(url, body))));
  }

  delete<T>(path: string): Observable<T> {
    const url = `${environment.apiUrl}${path}`;
    return defer(() => from(this.mutate<T>(() => this.http.delete<T>(url))));
  }

  clearCache(): void {
    this.requestCache.clear();
  }

  private async getCached<T>(url: string, key: string, ttlMs: number): Promise<T> {
    const now = Date.now();
    const cached = this.requestCache.get(key);

    if (cached && cached.expiresAt > now) {
      return cached.value as T;
    }

    const pending = this.requestCache.getInflight(key);
    if (pending) {
      return pending as Promise<T>;
    }

    const request = this.request<T>(() => this.http.get<T>(url))
      .then((value) => {
        this.requestCache.set(key, { value, expiresAt: now + ttlMs });
        this.requestCache.clearInflight(key);
        return value;
      })
      .catch((error) => {
        this.requestCache.clearInflight(key);
        throw error;
      });

    this.requestCache.setInflight(key, request);
    return request;
  }

  private async mutate<T>(factory: () => Observable<T>): Promise<T> {
    const result = await this.request(factory);
    this.clearCache();
    return result;
  }

  private async request<T>(factory: () => Observable<T>): Promise<T> {
    try {
      return await firstValueFrom(factory());
    } catch (error) {
      throw normalizeHttpError(error);
    }
  }
}
