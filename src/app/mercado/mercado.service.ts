import { HttpClient, HttpErrorResponse, httpResource } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, throwError } from 'rxjs';
import { ListaProductos, NuevoProducto, Producto } from './producto.model';

const API = 'https://dummyjson.com';
const CATEGORIA = 'groceries';

export type OrdenPrecio = '' | 'asc' | 'desc';

@Injectable({ providedIn: 'root' })
export class MercadoService {
  private readonly http = inject(HttpClient);

  readonly busqueda = signal('');
  readonly orden = signal<OrdenPrecio>('');
  readonly limite = signal(0);

  readonly listado = httpResource<ListaProductos>(() => {
    const q = this.busqueda().trim();
    const orden = this.orden();
    const limite = this.limite();
    const params: Record<string, string | number> = { limit: limite };

    if (q) {
      params['q'] = q;
    } else {
      params['select'] = 'title,price,stock';
    }

    if (orden) {
      params['sortBy'] = 'price';
      params['order'] = orden;
    }

    return {
      url: q ? `${API}/products/search` : `${API}/products/category/${CATEGORIA}`,
      params,
    };
  });

  readonly productos = computed(() =>
    this.listado.hasValue() ? this.listado.value().products : []
  );

  readonly reponer = computed(() => this.productos().filter((producto) => producto.stock < 10).length);

  buscar(q: string): void {
    this.busqueda.set(q.trim());
  }

  ordenar(orden: OrdenPrecio): void {
    this.orden.set(orden);
  }

  limitar(limite: number): void {
    this.limite.set(limite);
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.orden.set('');
    this.limite.set(0);
  }

  porId(id: number): Observable<Producto> {
    return this.conMensaje(this.http.get<Producto>(`${API}/products/${id}`));
  }

  crear(datos: NuevoProducto): Observable<Producto> {
    return this.conMensaje(
      this.http.post<Producto>(`${API}/products/add`, { ...datos, category: CATEGORIA })
    );
  }

  cambiar(id: number, cambios: { stock: number }): Observable<Producto> {
    return this.conMensaje(this.http.patch<Producto>(`${API}/products/${id}`, cambios));
  }

  eliminar(id: number): Observable<Producto> {
    return this.conMensaje(this.http.delete<Producto>(`${API}/products/${id}`));
  }

  agregarAlListado(producto: Producto): void {
    this.listado.update((actual) =>
      actual
        ? {
            ...actual,
            products: [producto, ...actual.products],
            total: actual.total + 1,
          }
        : actual
    );
  }

  reemplazarEnListado(producto: Producto): void {
    this.listado.update((actual) =>
      actual
        ? {
            ...actual,
            products: actual.products.map((item) =>
              item.id === producto.id ? { ...item, ...producto } : item
            ),
          }
        : actual
    );
  }

  quitarDelListado(id: number): void {
    this.listado.update((actual) => {
      if (!actual || !actual.products.some((producto) => producto.id === id)) {
        return actual;
      }

      return {
        ...actual,
        products: actual.products.filter((producto) => producto.id !== id),
        total: Math.max(0, actual.total - 1),
      };
    });
  }

  private conMensaje<T>(fuente: Observable<T>): Observable<T> {
    return fuente.pipe(
      catchError((error: HttpErrorResponse) => throwError(() => new Error(mensajeDeError(error))))
    );
  }
}

export function mensajeDeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Sin conexión · No se pudo comunicar con el mercado. Verifique su red.';
    }

    const detalle = typeof error.error?.message === 'string' ? error.error.message : '';

    if (error.status === 404) {
      return `404 · ${detalle || 'El producto solicitado no existe.'}`;
    }

    if (error.status >= 500) {
      return `Error ${error.status} · El mercado no está disponible. Intente de nuevo más tarde.`;
    }

    return detalle || `Error ${error.status} · No se pudo completar la solicitud.`;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Ocurrió un error inesperado.';
}
