import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { SesionService } from './sesion.service';

function esRutaProtegida(url: string): boolean {
  return /\/auth\//.test(url) && !url.includes('/auth/login');
}

export const tokenInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(SesionService).token();

  if (!token || !esRutaProtegida(req.url)) {
    return next(req);
  }

  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};

export const sesionExpiradaInterceptor: HttpInterceptorFn = (req, next) => {
  if (!esRutaProtegida(req.url)) {
    return next(req);
  }

  const sesion = inject(SesionService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        sesion.cerrar();
        const mensaje =
          typeof error.error?.message === 'string'
            ? error.error.message
            : typeof error.error === 'string'
              ? error.error
              : 'La sesión venció.';
        router.navigate(['/taller10/ingreso'], { queryParams: { motivo: mensaje } });
      }

      return throwError(() => error);
    })
  );
};
