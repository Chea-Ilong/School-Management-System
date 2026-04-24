import { HttpErrorResponse } from '@angular/common/http';

interface ApiErrorBody {
  message?: string;
  data?: { field?: string; message?: string }[];
}

export const extractErrorMessage = (error: unknown): string => {
  if (error instanceof Error && !(error instanceof HttpErrorResponse)) {
    return error.message;
  }

  if (error instanceof HttpErrorResponse) {
    const body = error.error as ApiErrorBody | undefined;

    if (Array.isArray(body?.data) && body.data.length) {
      return body.data.map((item) => item.message || item.field || 'Invalid value').join(', ');
    }

    if (typeof body?.message === 'string' && body.message.trim()) {
      return body.message;
    }

    if (typeof error.error === 'string' && error.error.trim()) {
      return error.error;
    }

    if (error.status === 0) {
      return 'Unable to reach the server. Check the backend URL and network connection.';
    }

    if (error.status === 401) {
      return 'Your session has expired. Please sign in again.';
    }
  }

  return 'Something went wrong. Please try again.';
};

export const normalizeHttpError = (error: unknown): Error => new Error(extractErrorMessage(error));
