import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';

export interface UsuarioSesion {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface RespuestaLogin extends UsuarioSesion {
  accessToken: string;
  refreshToken: string;
}

const API = 'https://dummyjson.com';
const CLAVE = 'taller10-sesion';

function leerSesion(): RespuestaLogin | null {
  try {
    const guardada = localStorage.getItem(CLAVE);
    return guardada ? (JSON.parse(guardada) as RespuestaLogin) : null;
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly http = inject(HttpClient);
  private readonly datos = signal<RespuestaLogin | null>(leerSesion());

  readonly usuario = computed<UsuarioSesion | null>(() => {
    const sesion = this.datos();
    if (!sesion) {
      return null;
    }

    return {
      id: sesion.id,
      username: sesion.username,
      firstName: sesion.firstName,
      lastName: sesion.lastName,
      email: sesion.email,
    };
  });

  readonly token = computed(() => this.datos()?.accessToken ?? null);
  readonly estaAutenticado = computed(() => this.token() !== null);

  iniciar(username: string, password: string, expiresInMins = 30): Observable<RespuestaLogin> {
    return this.http
      .post<RespuestaLogin>(`${API}/auth/login`, { username, password, expiresInMins })
      .pipe(tap((respuesta) => this.guardar(respuesta)));
  }

  cerrar(): void {
    this.guardar(null);
  }

  private guardar(sesion: RespuestaLogin | null): void {
    this.datos.set(sesion);

    try {
      if (sesion) {
        localStorage.setItem(CLAVE, JSON.stringify(sesion));
      } else {
        localStorage.removeItem(CLAVE);
      }
    } catch {}
  }
}
