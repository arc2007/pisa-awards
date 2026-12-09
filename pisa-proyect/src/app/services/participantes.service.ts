import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { environment } from '../../environments/environment';
import { EdicionPalmares, Premio, Usuario } from '../models';

export interface Participante extends Usuario {
  /** Premios ganados en todas las ediciones, del más reciente al más antiguo. */
  premios: (Premio & { anio: number })[];
}

/** Participantes y palmarés. Se cargan una vez y se comparten entre vistas. */
@Injectable({ providedIn: 'root' })
export class ParticipantesService {
  private http = inject(HttpClient);

  readonly usuarios = signal<Usuario[]>([]);
  readonly palmares = signal<EdicionPalmares[]>([]);
  readonly cargado = signal(false);

  readonly participantes = computed<Participante[]>(() => {
    const premiosPorUsuario = new Map<number, Participante['premios']>();
    for (const edicion of this.palmares()) {
      for (const premio of edicion.premios) {
        for (const u of premio.usuarios) {
          const lista = premiosPorUsuario.get(u.id) ?? [];
          lista.push({ ...premio, anio: edicion.anio });
          premiosPorUsuario.set(u.id, lista);
        }
      }
    }
    return this.usuarios().map((u) => ({ ...u, premios: premiosPorUsuario.get(u.id) ?? [] }));
  });

  /** Ranking histórico por número de trofeos. */
  readonly ranking = computed(() =>
    this.participantes()
      .filter((p) => p.premios.length)
      .sort((a, b) => b.premios.length - a.premios.length || a.display_name.localeCompare(b.display_name)),
  );

  cargar(): void {
    if (this.cargado()) return;
    forkJoin({
      usuarios: this.http.get<Usuario[]>(`${environment.apiUrl}/usuarios`),
      palmares: this.http.get<EdicionPalmares[]>(`${environment.apiUrl}/palmares`),
    }).subscribe(({ usuarios, palmares }) => {
      this.usuarios.set(usuarios);
      this.palmares.set(palmares);
      this.cargado.set(true);
    });
  }
}
