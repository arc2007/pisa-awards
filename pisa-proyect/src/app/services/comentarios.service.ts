import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Comentario, Gif } from '../models';

@Injectable({ providedIn: 'root' })
export class ComentariosService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/comentarios`;

  /** Sin `desde`: los últimos mensajes. Con `desde`: solo los nuevos (para el polling). */
  listar(categoriaId: number, desde?: number): Observable<Comentario[]> {
    const params: Record<string, number> = { categoria_id: categoriaId };
    if (desde) params['desde'] = desde;
    return this.http.get<Comentario[]>(this.url, { params });
  }

  /** Número de comentarios por categoría del año actual. */
  conteos(): Observable<Record<number, number>> {
    return this.http.get<Record<number, number>>(`${this.url}/conteos`);
  }

  enviar(categoriaId: number, texto: string, gif?: Gif): Observable<Comentario> {
    return this.http.post<Comentario>(this.url, {
      categoria_id: categoriaId,
      texto,
      gif: gif && { url: gif.url, ancho: gif.ancho, alto: gif.alto },
    });
  }

  borrar(id: number): Observable<unknown> {
    return this.http.delete(`${this.url}/${id}`);
  }

  /** Búsqueda en Klipy (vacío = populares). */
  buscarGifs(q: string): Observable<Gif[]> {
    return this.http.get<Gif[]>(`${environment.apiUrl}/gifs`, { params: { q } });
  }
}
