import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { environment } from '../../environments/environment';
import { EdicionPalmares, Premio, RankingNominaciones, Usuario } from '../models';

/** Premio aparte: se enseña en el palmarés pero no suma trofeos en la lista global. */
export const PREMIO_PISARRANAS = 'Mejor pisarranas de reparto';

export interface Participante extends Usuario {
  /** Premios ganados en todas las ediciones, del más reciente al más antiguo. */
  premios: (Premio & { anio: number })[];
  /** Trofeos que cuentan para el ranking global (sin pisarranas de reparto). */
  trofeos: number;
  /** Veces que ha ganado mejor pisarranas de reparto. */
  pisarranas: number;
}

/** Participantes y palmarés. Se cargan una vez y se comparten entre vistas. */
@Injectable({ providedIn: 'root' })
export class ParticipantesService {
  private http = inject(HttpClient);

  readonly usuarios = signal<Usuario[]>([]);
  readonly palmares = signal<EdicionPalmares[]>([]);
  /** Ranking histórico de nominaciones, ya ordenado por el servidor. */
  readonly nominaciones = signal<RankingNominaciones[]>([]);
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
    return this.usuarios().map((u) => {
      const premios = premiosPorUsuario.get(u.id) ?? [];
      const pisarranas = premios.filter((p) => p.categoria === PREMIO_PISARRANAS).length;
      return { ...u, premios, pisarranas, trofeos: premios.length - pisarranas };
    });
  });

  /** Ranking histórico por número de trofeos (pisarranas de reparto no cuenta). */
  readonly ranking = computed(() =>
    this.participantes()
      .filter((p) => p.trofeos)
      .sort((a, b) => b.trofeos - a.trofeos || a.display_name.localeCompare(b.display_name)),
  );

  /** Ranking aparte de mejor pisarranas de reparto (incluye ganadores sin cuenta, p. ej. Bazán). */
  readonly rankingPisarranas = computed(() => {
    const veces = new Map<string, { nombre: string; username: string | null; veces: number }>();
    for (const edicion of this.palmares()) {
      for (const premio of edicion.premios) {
        if (premio.categoria !== PREMIO_PISARRANAS) continue;
        const u = premio.usuarios[0];
        const clave = u?.username ?? premio.ganador;
        const fila = veces.get(clave) ?? { nombre: u?.display_name ?? premio.ganador, username: u?.username ?? null, veces: 0 };
        fila.veces++;
        veces.set(clave, fila);
      }
    }
    return [...veces.values()].sort((a, b) => b.veces - a.veces || a.nombre.localeCompare(b.nombre));
  });

  cargar(): void {
    if (this.cargado()) return;
    forkJoin({
      usuarios: this.http.get<Usuario[]>(`${environment.apiUrl}/usuarios`),
      palmares: this.http.get<EdicionPalmares[]>(`${environment.apiUrl}/palmares`),
      nominaciones: this.http.get<RankingNominaciones[]>(`${environment.apiUrl}/palmares/nominaciones`),
    }).subscribe(({ usuarios, palmares, nominaciones }) => {
      this.usuarios.set(usuarios);
      this.palmares.set(palmares);
      this.nominaciones.set(nominaciones);
      this.cargado.set(true);
    });
  }
}
