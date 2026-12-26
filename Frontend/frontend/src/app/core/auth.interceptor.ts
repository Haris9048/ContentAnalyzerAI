import { inject } from '@angular/core';
import {
  HttpErrorResponse,
  HttpInterceptorFn
} from '@angular/common/http';
import { catchError, throwError } from 'rxjs';

import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (
  request,
  next
) => {
  const auth = inject(AuthService);
  const token = localStorage.getItem('growthlens_token');

  if (token) {
    request = request.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
  }

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      // An expired or invalid token: clear the session and go to login.
      // Login/register calls are skipped so a wrong password still
      // shows its own error message.
      const isAuthCall = request.url.includes('/api/auth/');

      if (error.status === 401 && token && !isAuthCall) {
        auth.logout();
      }

      return throwError(() => error);
    })
  );
};