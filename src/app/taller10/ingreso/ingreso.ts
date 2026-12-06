import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { SesionService } from '../sesion.service';

@Component({
  selector: 'app-taller10-ingreso',
  imports: [ReactiveFormsModule],
  templateUrl: './ingreso.html',
  styleUrl: './ingreso.css',
})
export class Ingreso {
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);

  readonly volver = input<string>();
  readonly motivo = input<string>();

  readonly enviando = signal(false);
  readonly error = signal('');

  readonly formulario = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  enviar(): void {
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const { username, password } = this.formulario.getRawValue();
    this.enviando.set(true);
    this.error.set('');

    this.sesion.iniciar(username.trim(), password).subscribe({
      next: () => this.router.navigateByUrl(this.volver() || '/taller10/inventario'),
      error: (error: HttpErrorResponse) => {
        this.enviando.set(false);
        this.error.set(
          error.status === 0
            ? 'Sin conexión. Verifique su red.'
            : (error.error?.message ?? `Error ${error.status}`)
        );
      },
    });
  }
}
