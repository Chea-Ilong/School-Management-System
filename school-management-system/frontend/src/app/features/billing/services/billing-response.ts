import { HttpParams } from '@angular/common/http';

export const buildParams = (paramsObj?: Record<string, string | number | boolean | null | undefined>): HttpParams => {
  let params = new HttpParams();
  Object.entries(paramsObj || {}).forEach(([key, value]) => {
    if (value !== null && value !== undefined) params = params.set(key, String(value));
  });
  return params;
};

export const extractList = <T>(response: unknown): T[] => {
  if (Array.isArray(response)) return response as T[];
  if (!response || typeof response !== 'object') return [];

  const directData = (response as { data?: unknown }).data;
  if (Array.isArray(directData)) return directData as T[];
  if (directData && typeof directData === 'object') {
    const nestedData = (directData as { data?: unknown }).data;
    if (Array.isArray(nestedData)) return nestedData as T[];
  }

  return [];
};

export const extractItem = <T>(response: unknown): T => {
  if (response && typeof response === 'object' && 'data' in response) {
    const data = (response as { data?: unknown }).data;
    if (data) return data as T;
  }
  return response as T;
};
