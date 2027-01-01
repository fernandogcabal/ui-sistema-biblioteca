import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';

import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const token = authService.isLoggedIn() ? authService.getToken() : null;

  const authReq = token
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
        },
      })
    : req;

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      const isLoginRequest = /\/login(?:\?|$)/.test(req.url);

      // El backend responde 403 (no 401) cuando el token falta, es inválido o expiró
      const isAuthError = error.status === 401 || error.status === 403;

      if (isAuthError && !isLoginRequest) {
        const currentToken = authService.getToken();

        // Si el token ya había expirado, isLoggedIn() lo borró y ambos son null.
        // Si son distintos, hubo un login nuevo mientras tanto y no cerramos esa sesión.
        if (currentToken === token) {
          authService.logout();
          router.navigate(['/login']);
        }
      }

      return throwError(() => error);
    }),
  );
};
