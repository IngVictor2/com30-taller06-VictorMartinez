import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SesionService } from './sesion.service';

export const autenticadoGuard: CanActivateFn = (_ruta, estado) => {
  const sesion = inject(SesionService);

  if (sesion.estaAutenticado()) {
    return true;
  }

  return inject(Router).createUrlTree(['/taller10/ingreso'], {
    queryParams: { volver: estado.url },
  });
};
