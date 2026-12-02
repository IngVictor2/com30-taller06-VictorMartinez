import { Component, computed, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MercadoService, OrdenPrecio, mensajeDeError } from '../mercado.service';

@Component({
  selector: 'app-lista-mercado',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './lista-mercado.html',
  styleUrl: './lista-mercado.css',
})
export class ListaMercado {
  private readonly servicio = inject(MercadoService);

  readonly listado = this.servicio.listado;
  readonly productos = this.servicio.productos;
  readonly reponer = this.servicio.reponer;

  readonly busqueda = new FormControl('', { nonNullable: true });
  readonly orden = new FormControl<OrdenPrecio>('', { nonNullable: true });
  readonly limite = new FormControl(0, { nonNullable: true });

  readonly errorListado = computed(() => {
    const error = this.listado.error();
    return error ? mensajeDeError(error) : '';
  });

  buscar(): void {
    this.servicio.buscar(this.busqueda.value);
  }

  cambiarOrden(): void {
    this.servicio.ordenar(this.orden.value);
  }

  cambiarLimite(): void {
    this.servicio.limitar(this.limite.value);
  }

  limpiarFiltros(): void {
    this.busqueda.reset('');
    this.orden.reset('');
    this.limite.reset(0);
    this.servicio.limpiarFiltros();
  }
}
