import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface RespuestaVoto {
  categoria_id: number;
  nominacion_id: number;
  /** true si te has votado a ti mismo (cuenta, pero sale en la gala). */
  autovoto: boolean;
}

export interface Escrutinio {
  /** Gente que ya ha votado todas las categorías abiertas. */
  completos: number;
  /** Ranas que pueden votar (sin contar pisarranas de reparto). */
  total: number;
}

@Injectable({ providedIn: 'root' })
export class VotosService {
  private http = inject(HttpClient);

  /** Cuántas ranas han votado ya todas las categorías abiertas. */
  escrutinio(): Observable<Escrutinio> {
    return this.http.get<Escrutinio>(`${environment.apiUrl}/votos/escrutinio`);
  }

  /** Vota o cambia el voto. El servidor deduce la categoría y el votante. */
  votar(nominacionId: number): Observable<RespuestaVoto> {
    return this.http.post<RespuestaVoto>(`${environment.apiUrl}/votos`, { nominacion_id: nominacionId });
  }
}
