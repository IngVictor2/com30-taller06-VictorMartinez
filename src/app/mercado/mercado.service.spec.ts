import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MercadoService, mensajeDeError } from './mercado.service';
import { Producto } from './producto.model';

describe('MercadoService', () => {
  let servicio: MercadoService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(MercadoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('arma el listado inicial con limit 0 y select', async () => {
    servicio.productos();
    TestBed.tick();

    const peticion = http.expectOne(
      (req) => req.url === 'https://dummyjson.com/products/category/groceries'
    );

    expect(peticion.request.method).toBe('GET');
    expect(peticion.request.params.get('limit')).toBe('0');
    expect(peticion.request.params.get('select')).toBe('title,price,stock');

    peticion.flush({
      products: [
        { id: 16, title: 'Apple', price: 1.99, stock: 8 },
        { id: 23, title: 'Eggs', price: 2.99, stock: 9 },
        { id: 26, title: 'Green Chili Pepper', price: 0.99, stock: 3 },
        { id: 20, title: 'Cooking Oil', price: 4.99, stock: 10 },
      ],
      total: 4,
      skip: 0,
      limit: 4,
    });

    await TestBed.inject(ApplicationRef).whenStable();
    TestBed.tick();
    expect(servicio.productos().length).toBe(4);
    expect(servicio.reponer()).toBe(3);
  });

  it('envía la búsqueda y el orden como parámetros', async () => {
    servicio.buscar('pepper');
    servicio.ordenar('desc');
    servicio.limitar(3);
    servicio.productos();
    TestBed.tick();

    const peticion = http.expectOne(
      (req) => req.url === 'https://dummyjson.com/products/search'
    );

    expect(peticion.request.params.get('q')).toBe('pepper');
    expect(peticion.request.params.get('sortBy')).toBe('price');
    expect(peticion.request.params.get('order')).toBe('desc');
    expect(peticion.request.params.get('limit')).toBe('3');

    peticion.flush({
      products: [
        { id: 25, title: 'Green Bell Pepper', price: 1.29, stock: 33 },
        { id: 26, title: 'Green Chili Pepper', price: 0.99, stock: 3 },
      ],
      total: 2,
      skip: 0,
      limit: 2,
    });

    await TestBed.inject(ApplicationRef).whenStable();
    TestBed.tick();
    expect(servicio.productos().length).toBe(2);
  });

  it('actualiza el estado local con el alta, el cambio y la eliminación', () => {
    servicio.listado.set({
      products: [{ id: 16, title: 'Apple', price: 1.99, stock: 8 }],
      total: 1,
      skip: 0,
      limit: 1,
    });

    servicio.agregarAlListado({ id: 195, title: 'Guayaba', price: 2.5, stock: 40 });
    expect(servicio.productos().map((producto) => producto.id)).toEqual([195, 16]);
    expect(servicio.listado.value()?.total).toBe(2);

    servicio.reemplazarEnListado({ id: 16, title: 'Apple', price: 1.99, stock: 20 });
    expect(servicio.productos().find((producto) => producto.id === 16)?.stock).toBe(20);

    servicio.quitarDelListado(195);
    expect(servicio.productos().map((producto) => producto.id)).toEqual([16]);
    expect(servicio.listado.value()?.total).toBe(1);
  });

  it('convierte un 404 en un mensaje legible', () => {
    let mensaje = '';

    servicio.porId(999).subscribe({
      error: (error: Error) => {
        mensaje = error.message;
      },
    });

    const peticion = http.expectOne('https://dummyjson.com/products/999');
    peticion.flush(
      { message: "Product with id '999' not found" },
      { status: 404, statusText: 'Not Found' }
    );

    expect(mensaje).toBe("404 · Product with id '999' not found");
  });

  it('envía el alta con la categoría groceries y devuelve el id', () => {
    let producto: Producto | undefined;

    servicio.crear({ title: 'Guayaba', price: 2.5, stock: 40 }).subscribe((respuesta) => {
      producto = respuesta;
    });

    const peticion = http.expectOne('https://dummyjson.com/products/add');

    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual({
      title: 'Guayaba',
      price: 2.5,
      stock: 40,
      category: 'groceries',
    });

    peticion.flush({ id: 195, title: 'Guayaba', price: 2.5, stock: 40 });
    expect(producto?.id).toBe(195);
  });

  it('distingue la falta de conexión de un error del servidor', () => {
    expect(mensajeDeError(new HttpErrorResponse({ status: 0 }))).toContain('Sin conexión');
    expect(mensajeDeError(new HttpErrorResponse({ status: 503 }))).toContain('Error 503');
  });
});
