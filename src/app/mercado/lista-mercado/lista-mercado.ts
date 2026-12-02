import { Component, computed, inject } from '@angular/core';
import { MercadoService, mensajeDeError } from '../mercado.service';

@Component({
  selector: 'app-lista-mercado',
  templateUrl: './lista-mercado.html',
  styleUrl: './lista-mercado.css',
})
export class ListaMercado {
  private readonly servicio = inject(MercadoService);

  readonly listado = this.servicio.listado;
  readonly productos = this.servicio.productos;
  readonly reponer = this.servicio.reponer;

  readonly errorListado = computed(() => {
    const error = this.listado.error();
    return error ? mensajeDeError(error) : '';
  });
}
