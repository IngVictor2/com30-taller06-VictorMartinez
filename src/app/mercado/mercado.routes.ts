import { Routes } from '@angular/router';
import { DetalleMercado } from './detalle-mercado/detalle-mercado';
import { ListaMercado } from './lista-mercado/lista-mercado';

export const mercadoRoutes: Routes = [
  {
    path: '',
    component: ListaMercado,
    title: 'Mercado · COM30',
  },
  {
    path: ':id',
    component: DetalleMercado,
    title: 'Detalle de producto · Mercado',
  },
];
