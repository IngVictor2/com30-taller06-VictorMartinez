import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MercadoService } from '../mercado.service';
import { DetalleMercado } from './detalle-mercado';

describe('DetalleMercado', () => {
  async function crearComponente(servicio: MercadoService) {
    await TestBed.configureTestingModule({
      imports: [DetalleMercado],
      providers: [provideRouter([]), { provide: MercadoService, useValue: servicio }],
    }).compileComponents();

    const fixture = TestBed.createComponent(DetalleMercado);
    fixture.componentRef.setInput('id', 26);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    return fixture;
  }

  it('muestra el producto cargado y su estado de stock', async () => {
    const servicio = {
      porId: vi.fn(() =>
        of({ id: 26, title: 'Green Chili Pepper', price: 0.99, stock: 3 })
      ),
    } as unknown as MercadoService;

    const fixture = await crearComponente(servicio);
    const texto = (fixture.nativeElement as HTMLElement).textContent;

    expect(servicio.porId).toHaveBeenCalledWith(26);
    expect(texto).toContain('Green Chili Pepper');
    expect(texto).toContain('0.99');
    expect(texto).toContain('Reponer');
  });

  it('muestra el mensaje del 404 sin dejar la pantalla en blanco', async () => {
    const servicio = {
      porId: vi.fn(() => throwError(() => new Error("404 · Product with id '999' not found"))),
    } as unknown as MercadoService;

    const fixture = await crearComponente(servicio);
    const texto = (fixture.nativeElement as HTMLElement).textContent;

    expect(texto).toContain('No se pudo cargar el producto');
    expect(texto).toContain("404 · Product with id '999' not found");
  });
});
