import { firstValueFrom, Observable } from 'rxjs';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export const TTL_SHORT = 10_000;
export const TTL_MEDIUM = 20_000;
export const TTL_LONG = 30_000;

export const unwrapApiResponse = async <T>(source: Observable<ApiResponse<T>>): Promise<T> => {
  const response = await firstValueFrom(source);
  if (!response.success) throw new Error(response.message || 'API Error');
  return response.data;
};
