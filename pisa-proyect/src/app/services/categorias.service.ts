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
}
