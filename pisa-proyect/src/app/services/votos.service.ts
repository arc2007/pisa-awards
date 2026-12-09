import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class VotosService {
  private http = inject(HttpClient);

  /** Vota o cambia el voto. El servidor deduce la categoría y el votante. */
  votar(nominacionId: number): Observable<{ categoria_id: number; nominacion_id: number }> {
    return this.http.post<{ categoria_id: number; nominacion_id: number }>(`${environment.apiUrl}/votos`, {
      nominacion_id: nominacionId,
    });
  }
}
