import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Categoria } from '../models';

@Injectable({ providedIn: 'root' })
export class CategoriasService {
  private http = inject(HttpClient);

  /** Categorías con el voto del usuario logueado (y resultados si es admin). */
  listar(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(`${environment.apiUrl}/categorias`);
  }

  /** Solo admin: abre o cierra la votación de una categoría (para la velada). */
  setVotacionAbierta(categoriaId: number, abierta: boolean): Observable<unknown> {
    return this.http.patch(`${environment.apiUrl}/categorias/${categoriaId}`, { votacion_abierta: abierta });
  }

  /** Solo admin: guarda el ganador de una categoría (null = borrarlo). */
  guardarGanador(categoriaId: number, nominacionId: number | null): Observable<unknown> {
    return this.http.put(`${environment.apiUrl}/categorias/${categoriaId}/ganador`, { nominacion_id: nominacionId });
  }

  /** URL del vídeo de una nominación (lo sirve el backend, con sesión). */
  videoUrl(video: string): string {
    return `${environment.apiUrl}/videos/${video}`;
  }
}
