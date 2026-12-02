import {
  Component,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MercadoService } from '../mercado.service';
import { Producto } from '../producto.model';

@Component({
  selector: 'app-detalle-mercado',
  imports: [RouterLink],
  templateUrl: './detalle-mercado.html',
  styleUrl: './detalle-mercado.css',
})
export class DetalleMercado {
  private readonly servicio = inject(MercadoService);
  private readonly router = inject(Router);

  readonly id = input.required<number, string>({ transform: numberAttribute });
  readonly producto = signal<Producto | null>(null);
  readonly cargando = signal(true);
  readonly errorCarga = signal('');
  readonly guardando = signal(false);
  readonly eliminando = signal(false);
  readonly mensaje = signal('');
  readonly errorAccion = signal('');

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.cargar(id));
    });
  }

  cambiarStock(input: HTMLInputElement): void {
    const producto = this.producto();

    if (!producto) {
      return;
    }

    const stock = Number(input.value);

    if (!Number.isInteger(stock) || stock < 0) {
      this.errorAccion.set('El stock debe ser un número entero mayor o igual a 0.');
      return;
    }

    this.guardando.set(true);
    this.mensaje.set('');
    this.errorAccion.set('');

    this.servicio.cambiar(producto.id, { stock }).subscribe({
      next: (actualizado) => {
        const productoActualizado = { ...producto, ...actualizado };
        this.producto.set(productoActualizado);
        this.servicio.reemplazarEnListado(productoActualizado);
        this.mensaje.set(`Stock actualizado a ${productoActualizado.stock}.`);
        this.guardando.set(false);
      },
      error: (error: Error) => {
        this.errorAccion.set(error.message);
        this.guardando.set(false);
      },
    });
  }

  eliminar(): void {
    const producto = this.producto();

    if (!producto) {
      return;
    }

    this.eliminando.set(true);
    this.mensaje.set('');
    this.errorAccion.set('');

    this.servicio.eliminar(producto.id).subscribe({
      next: () => {
        this.servicio.quitarDelListado(producto.id);
        void this.router.navigate(['/mercado']);
      },
      error: (error: Error) => {
        this.errorAccion.set(error.message);
        this.eliminando.set(false);
      },
    });
  }

  private cargar(id: number): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.producto.set(null);
    this.mensaje.set('');
    this.errorAccion.set('');

    this.servicio.porId(id).subscribe({
      next: (producto) => {
        this.producto.set(producto);
        this.cargando.set(false);
      },
      error: (error: Error) => {
        this.errorCarga.set(error.message);
        this.cargando.set(false);
      },
    });
  }
}
