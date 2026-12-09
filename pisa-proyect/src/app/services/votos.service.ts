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

@Injectable({ providedIn: 'root' })
export class VotosService {
  private http = inject(HttpClient);

  /** Vota o cambia el voto. El servidor deduce la categoría y el votante. */
  votar(nominacionId: number): Observable<RespuestaVoto> {
    return this.http.post<RespuestaVoto>(`${environment.apiUrl}/votos`, { nominacion_id: nominacionId });
  }
}
