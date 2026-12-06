import { httpResource } from '@angular/common/http';
import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ListaProductos } from '../producto.model';
import { SesionService } from '../sesion.service';

const API = 'https://dummyjson.com';

@Component({
  selector: 'app-taller10-inventario',
  imports: [RouterLink],
  templateUrl: './inventario.html',
  styleUrl: './inventario.css',
})
export class Inventario {
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  readonly usuario = this.sesion.usuario;

  readonly inventario = httpResource<ListaProductos>(() => ({
    url: `${API}/auth/products/category/groceries`,
    params: { limit: 0, select: 'title,price,stock' },
  }));

  readonly productos = computed(() =>
    this.inventario.hasValue() ? this.inventario.value().products : []
  );

  readonly total = computed(() =>
    this.inventario.hasValue() ? this.inventario.value().total : 0
  );

  readonly reponer = computed(
    () => this.productos().filter((producto) => producto.stock < 10).length
  );

  salir(): void {
    this.sesion.cerrar();
    this.router.navigate(['/taller10/ingreso']);
  }
}
