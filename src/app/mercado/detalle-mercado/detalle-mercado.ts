import { Component, effect, inject, input, numberAttribute, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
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

  readonly id = input.required<number, string>({ transform: numberAttribute });
  readonly producto = signal<Producto | null>(null);
  readonly cargando = signal(true);
  readonly errorCarga = signal('');

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.cargar(id));
    });
  }

  private cargar(id: number): void {
    this.cargando.set(true);
    this.errorCarga.set('');
    this.producto.set(null);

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
