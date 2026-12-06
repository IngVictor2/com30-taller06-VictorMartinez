import { Routes } from '@angular/router';
import { autenticadoGuard } from './guards';

export const taller10Routes: Routes = [
  { path: '', redirectTo: 'ingreso', pathMatch: 'full' },
  {
    path: 'ingreso',
    title: 'Ingreso · Taller 10',
    loadComponent: () => import('./ingreso/ingreso').then((modulo) => modulo.Ingreso),
  },
  {
    path: 'inventario',
    title: 'Inventario · Taller 10',
    canActivate: [autenticadoGuard],
    loadComponent: () => import('./inventario/inventario').then((modulo) => modulo.Inventario),
  },
];
