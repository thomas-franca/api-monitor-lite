import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const isRootRequest = request.url.includes('/root/');
  const token = localStorage.getItem(
    isRootRequest ? 'api_monitor_lite_root_token' : 'api_monitor_lite_token',
  );

  if (!token) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    }),
  ).pipe(
    catchError((error: unknown) => {
      if (
        !isRootRequest &&
        error instanceof HttpErrorResponse &&
        error.status === 423
      ) {
        auth.markClientBlocked(error.error?.reason ?? 'No reason provided');
        void router.navigateByUrl('/blocked');
      }

      return throwError(() => error);
    }),
  );
};
