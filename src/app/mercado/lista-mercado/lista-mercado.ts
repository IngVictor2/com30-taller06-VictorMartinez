import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MercadoService, OrdenPrecio, mensajeDeError } from '../mercado.service';
import { Producto } from '../producto.model';

@Component({
  selector: 'app-lista-mercado',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './lista-mercado.html',
  styleUrl: './lista-mercado.css',
})
export class ListaMercado {
  private readonly servicio = inject(MercadoService);
  private readonly fb = inject(FormBuilder);

  readonly listado = this.servicio.listado;
  readonly productos = this.servicio.productos;
  readonly reponer = this.servicio.reponer;

  readonly busqueda = new FormControl('', { nonNullable: true });
  readonly orden = new FormControl<OrdenPrecio>('', { nonNullable: true });
  readonly limite = new FormControl(0, { nonNullable: true });

  readonly filtros = new FormGroup({
    q: this.busqueda,
    orden: this.orden,
    limite: this.limite,
  });

  readonly formulario = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.minLength(2), Validators.pattern(/\S/)]],
    price: [0, [Validators.required, Validators.min(0.01)]],
    stock: [0, [Validators.required, Validators.min(0)]],
  });

  readonly creando = signal(false);
  readonly guardandoId = signal<number | null>(null);
  readonly eliminandoId = signal<number | null>(null);
  readonly mensaje = signal('');
  readonly errorAccion = signal('');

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
    this.filtros.reset({ q: '', orden: '', limite: 0 });
    this.servicio.limpiarFiltros();
  }

  crear(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const { title, price, stock } = this.formulario.getRawValue();
    this.creando.set(true);
    this.mensaje.set('');
    this.errorAccion.set('');

    this.servicio.crear({ title: title.trim(), price, stock }).subscribe({
      next: (producto) => {
        this.servicio.agregarAlListado(producto);
        this.mensaje.set(
          `Alta confirmada · ${producto.title} #${producto.id} · $${producto.price.toFixed(2)} · stock ${producto.stock}`
        );
        this.formulario.reset({ title: '', price: 0, stock: 0 });
        this.creando.set(false);
      },
      error: (error: Error) => {
        this.errorAccion.set(error.message);
        this.creando.set(false);
      },
    });
  }

  cambiarStock(producto: Producto, input: HTMLInputElement): void {
    const stock = Number(input.value);

    if (!Number.isInteger(stock) || stock < 0) {
      this.errorAccion.set('El stock debe ser un número entero mayor o igual a 0.');
      return;
    }

    this.guardandoId.set(producto.id);
    this.mensaje.set('');
    this.errorAccion.set('');

    this.servicio.cambiar(producto.id, { stock }).subscribe({
      next: (actualizado) => {
        const productoActualizado = { ...producto, ...actualizado };
        this.servicio.reemplazarEnListado(productoActualizado);
        this.mensaje.set(
          `Stock actualizado · ${productoActualizado.title} #${productoActualizado.id} · ${productoActualizado.stock}`
        );
        this.guardandoId.set(null);
      },
      error: (error: Error) => {
        this.errorAccion.set(error.message);
        this.guardandoId.set(null);
      },
    });
  }

  eliminar(producto: Producto): void {
    this.eliminandoId.set(producto.id);
    this.mensaje.set('');
    this.errorAccion.set('');

    this.servicio.eliminar(producto.id).subscribe({
      next: () => {
        this.servicio.quitarDelListado(producto.id);
        this.mensaje.set(`Producto eliminado · ${producto.title} #${producto.id}`);
        this.eliminandoId.set(null);
      },
      error: (error: Error) => {
        this.errorAccion.set(error.message);
        this.eliminandoId.set(null);
      },
    });
  }
}
