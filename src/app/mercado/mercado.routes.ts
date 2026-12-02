import { Routes } from '@angular/router';
import { ListaMercado } from './lista-mercado/lista-mercado';

export const mercadoRoutes: Routes = [
  {
    path: '',
    component: ListaMercado,
    title: 'Mercado · COM30',
  },
];
