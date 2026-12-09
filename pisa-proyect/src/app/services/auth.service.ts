import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Usuario } from '../models';

interface Sesion {
  token: string;
  usuario: Usuario;
}

const STORAGE_KEY = 'sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private sesion = signal<Sesion | null>(leerSesionGuardada());

  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly token = computed(() => this.sesion()?.token ?? null);
  readonly isAdmin = computed(() => this.usuario()?.rol === 'admin');

  login(username: string, password: string): Observable<Sesion> {
    return this.http
      .post<Sesion>(`${environment.apiUrl}/auth/login`, { username, password })
      .pipe(tap((sesion) => this.guardar(sesion)));
  }

  logout(): void {
    if (this.token()) {
      // Avisamos al servidor, pero no esperamos: la sesión local se cierra ya.
      this.http.post(`${environment.apiUrl}/auth/logout`, {}).subscribe({ error: () => {} });
    }
    this.guardar(null);
  }

  /** Cierra la sesión local sin llamar al servidor (p. ej. cuando el token ya no vale). */
  olvidarSesion(): void {
    this.guardar(null);
  }

  private guardar(sesion: Sesion | null): void {
    this.sesion.set(sesion);
    try {
      if (sesion) localStorage.setItem(STORAGE_KEY, JSON.stringify(sesion));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // localStorage puede no estar disponible (modo privado); la sesión vive solo en memoria.
    }
  }
}

function leerSesionGuardada(): Sesion | null {
  try {
    localStorage.removeItem('usuario'); // formato antiguo, sin token
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Sesion) : null;
  } catch {
    return null;
  }
}
