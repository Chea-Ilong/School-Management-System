import { inject } from '@angular/core';
import { ApiService } from './api.service';
import { unwrapApiResponse } from './api-response';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  rows: T[];
  meta: PaginationMeta;
}

// Base for the per-feature API classes: unwraps { success, data } and shares the
// response cache, which is keyed by request path and emptied by any write.
export abstract class FeatureApi {
  private readonly api = inject(ApiService);

  protected get<T>(path: string, cacheTtlMs?: number): Promise<T> {
    return unwrapApiResponse<T>(this.api.get(path, { cacheTtlMs }));
  }

  protected post<T>(path: string, body: unknown): Promise<T> {
    return unwrapApiResponse<T>(this.api.post(path, body));
  }

  protected put<T>(path: string, body: unknown): Promise<T> {
    return unwrapApiResponse<T>(this.api.put(path, body));
  }

  protected delete<T>(path: string): Promise<T> {
    return unwrapApiResponse<T>(this.api.delete(path));
  }

  // List endpoints answer with a bare array unless the backend paginated the result.
  protected async getPage<T>(path: string, page: number, limit: number, cacheTtlMs: number): Promise<PaginatedResult<T>> {
    const response = await this.get<T[] | PaginatedResult<T>>(`${path}?page=${page}&limit=${limit}`, cacheTtlMs);

    if (Array.isArray(response)) {
      return { rows: response, meta: { page, limit, total: response.length, totalPages: 1 } };
    }

    return response;
  }
}
