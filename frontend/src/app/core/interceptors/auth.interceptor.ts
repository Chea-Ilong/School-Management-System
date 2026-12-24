import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { RequestCacheService } from '../services/request-cache.service';
import { SessionService } from '../services/session.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const session = inject(SessionService);
  const requestCache = inject(RequestCacheService);
  const router = inject(Router);
  const token = session.token;
  const isLoginRequest = request.url.endsWith('/auth/login');
  const outgoingRequest = token
    ? request.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      })
    : request;

  return next(outgoingRequest).pipe(
    catchError((error) => {
      if (error instanceof HttpErrorResponse && error.status === 401 && !isLoginRequest) {
        requestCache.clear();
        session.clearSession();
        void router.navigateByUrl('/auth/login');
      }
      return throwError(() => error);
    })
  );
};
