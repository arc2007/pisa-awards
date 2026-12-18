import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Autovoto, Categoria, Nominacion } from '../../models';
import { CategoriasService } from '../../services/categorias.service';
import { MS_REDOBLE, SonidosService } from '../../services/sonidos.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { lanzarConfeti } from '../../shared/confeti';

/** Cada "diapositiva" de la gala. */
type Paso =
  | { tipo: 'portada' }
  | { tipo: 'titulo'; cat: number }
  | { tipo: 'nominados'; cat: number }
  | { tipo: 'resultado'; cat: number }
  | { tipo: 'verguenza' }
  | { tipo: 'fin' };

/**
 * Modo gala (solo admin, pensado para el PC conectado a la tele).
 * Por cada categoría: título → nominados (vídeos o fotos) → desvelar votos y ganador.
 * Teclado: → / espacio avanza, ← retrocede, Inicio/Fin portada/muro de la vergüenza, F pantalla completa.
 */
@Component({
  selector: 'app-gala',
  imports: [RouterLink, AvatarComponent],
  templateUrl: './gala.component.html',
  styleUrl: './gala.component.scss',
  host: { '(document:keydown)': 'tecla($event)' },
})
export class GalaComponent implements OnInit {
  private http = inject(HttpClient);
  private categoriasService = inject(CategoriasService);
  readonly sonidos = inject(SonidosService);
  private destroyRef = inject(DestroyRef);

  readonly categorias = signal<Categoria[]>([]);
  readonly autovotos = signal<Autovoto[]>([]);
  readonly indice = signal(0);
  /**
   * Fases del paso de resultado:
   * sobre → (cornudos, si alguien se votó a sí mismo en esta categoría) → redoble → votos.
   */
  readonly fase = signal<'sobre' | 'cornudos' | 'redoble' | 'votos'>('sobre');
  readonly desvelado = computed(() => this.fase() === 'votos');

  readonly anio = computed(() => this.categorias()[0]?.anio ?? new Date().getFullYear());

  readonly pasos = computed<Paso[]>(() => [
    { tipo: 'portada' },
    ...this.categorias().flatMap((_, cat): Paso[] => [
      { tipo: 'titulo', cat },
      { tipo: 'nominados', cat },
      { tipo: 'resultado', cat },
    ]),
    { tipo: 'verguenza' },
    { tipo: 'fin' },
  ]);

  readonly paso = computed(() => this.pasos()[this.indice()] ?? { tipo: 'portada' as const });
  readonly cat = computed(() => {
    const p = this.paso();
    return 'cat' in p ? this.categorias()[p.cat] : undefined;
  });

  /** Nominados ordenados por votos, con % para las barras. */
  readonly ranking = computed(() => {
    const c = this.cat();
    if (!c) return [];
    const votos = new Map((c.resultados ?? []).map((r) => [r.id, r.votos]));
    const max = Math.max(1, ...votos.values());
    return c.nominados
      .map((n) => ({ nom: n, votos: votos.get(n.id) ?? 0 }))
      .sort((a, b) => b.votos - a.votos)
      .map((r) => ({ ...r, pct: (r.votos / max) * 100, masVotado: r.votos > 0 && r.votos === max }))
      // Si ya hay ganador guardado (desempate en persona), manda ese.
      .map((r) => ({ ...r, ganador: c.ganador_nominacion_id ? r.nom.id === c.ganador_nominacion_id : r.masVotado }));
  });
  /** Empate a votos sin ganador decidido todavía: hay que votar en persona. */
  readonly empate = computed(
    () => !this.cat()?.ganador_nominacion_id && this.ranking().filter((r) => r.masVotado).length > 1,
  );
  readonly empatadosLista = computed(() => this.ranking().filter((r) => r.masVotado));
  readonly totalVotos = computed(() => this.ranking().reduce((s, r) => s + r.votos, 0));
  readonly ganadores = computed(() => this.ranking().filter((r) => r.ganador));
  /** Los que se han votado a sí mismos en la categoría actual (uno por persona). */
  readonly cornudos = computed(() => {
    const nombre = this.cat()?.nombre;
    const porPersona = new Map<string, Autovoto>();
    for (const a of this.autovotos().filter((a) => a.categoria === nombre)) {
      const previo = porPersona.get(a.username);
      porPersona.set(a.username, previo ? { ...previo, veces: previo.veces + a.veces } : a);
    }
    return [...porPersona.values()];
  });
  /**
   * Rejilla de nominados (sin vídeos): columnas y filas fijas para que quepan todos en pantalla.
   * Con muchos, más columnas que filas (la tele es apaisada).
   */
  readonly rejilla = computed(() => {
    const n = Math.max(this.cat()?.nominados.length ?? 1, 1);
    const cols = n <= 5 ? n : Math.ceil(Math.sqrt(n * 2.5));
    return { cols, filas: Math.ceil(n / cols), muchos: n > 8 };
  });
  readonly numeroCat = computed(() => {
    const p = this.paso();
    return 'cat' in p ? p.cat + 1 : 0;
  });

  ngOnInit(): void {
    this.cargar();
    this.sonidos.cargarExternos();
    this.sonidos.cargarGala();
    // Mientras se vota en directo, los resultados se refrescan solos.
    const timer = setInterval(() => {
      if (this.paso().tipo === 'nominados' && this.cat()?.votacion_abierta) this.cargar();
    }, 4000);
    this.destroyRef.onDestroy(() => {
      clearInterval(timer);
      this.sonidos.callarGala();
    });
  }

  cargar(): void {
    this.categoriasService.listar().subscribe((cats) => this.categorias.set(cats));
    this.http
      .get<Autovoto[]>(`${environment.apiUrl}/gala/autovotos`)
      .subscribe((a) => this.autovotos.set(a));
  }

  siguiente(): void {
    const p = this.paso();
    // En el resultado: sobre → cornudos → votos; después pasa de categoría.
    if (p.tipo === 'resultado') {
      if (this.fase() === 'sobre') return this.abrirSobre();
      if (this.fase() === 'cornudos') return this.desvelar();
      if (this.fase() === 'redoble') return;
    }
    this.ir(this.indice() + 1);
  }

  anterior(): void {
    this.ir(this.indice() - 1);
  }

  ir(i: number): void {
    if (i < 0 || i >= this.pasos().length) return;
    this.sonidos.callarGala(); // la fanfarria y los aplausos no siguen en la diapositiva siguiente
    this.indice.set(i);
    this.fase.set('sobre');
    const p = this.paso();
    if (p.tipo === 'resultado' || p.tipo === 'verguenza') this.cargar(); // votos al día
    if (p.tipo === 'titulo') this.sonidos.sonar('tap');
  }

  /** Primer "Desvelar": si alguien se votó a sí mismo aquí, salen antes los cornudos. */
  abrirSobre(): void {
    this.http.get<Autovoto[]>(`${environment.apiUrl}/gala/autovotos`).subscribe((a) => {
      this.autovotos.set(a);
      if (this.cornudos().length) {
        this.fase.set('cornudos');
        this.sonidos.sonar('autovoto');
      } else {
        this.desvelar();
      }
    });
  }

  desvelar(): void {
    this.cargar();
    this.fase.set('redoble');
    this.sonidos.sonar('redoble');
    setTimeout(() => {
      this.fase.set('votos');
      this.sonidos.sonar('revelar');
      if (this.empate()) return; // no hay confeti hasta que se desempate
      if (this.ganadores().length) lanzarConfeti();
      // Un ganador claro se guarda solo (para el palmarés).
      const c = this.cat();
      const unico = this.ganadores();
      if (c && !c.ganador_nominacion_id && unico.length === 1) {
        this.categoriasService.guardarGanador(c.id, unico[0].nom.id).subscribe(() => this.cargar());
      }
    }, MS_REDOBLE); // el ganador sale con el platillo del redoble
  }

  /** Desempate votado en persona: el admin elige el ganador y queda guardado. */
  elegirGanador(nominacionId: number | null): void {
    const c = this.cat();
    if (!c) return;
    this.categoriasService.guardarGanador(c.id, nominacionId).subscribe(() => {
      // Actualiza ya la categoría para que se vea al instante, y luego recarga.
      this.categorias.update((cats) =>
        cats.map((x) => (x.id === c.id ? { ...x, ganador_nominacion_id: nominacionId } : x)),
      );
      if (nominacionId) {
        this.sonidos.sonar('revelar');
        lanzarConfeti();
      }
      this.cargar();
    });
  }

  /** Categorías "historia": se abren aquí para que voten en directo desde el móvil. */
  cambiarVotacion(abierta: boolean): void {
    const c = this.cat();
    if (!c) return;
    this.categoriasService.setVotacionAbierta(c.id, abierta).subscribe(() => this.cargar());
  }

  videoUrl(nom: Nominacion): string {
    return this.categoriasService.videoUrl(nom.video_url!);
  }

  pantallaCompleta(): void {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }

  tecla(ev: KeyboardEvent): void {
    if ((ev.target as HTMLElement)?.tagName === 'VIDEO' && ev.key === ' ') return; // pausar vídeo
    if (ev.key === 'ArrowRight' || ev.key === ' ' || ev.key === 'PageDown') {
      ev.preventDefault();
      this.siguiente();
    } else if (ev.key === 'ArrowLeft' || ev.key === 'PageUp') {
      ev.preventDefault();
      this.anterior();
    } else if (ev.key === 'Home') {
      this.ir(0);
    } else if (ev.key === 'End') {
      this.ir(this.pasos().findIndex((p) => p.tipo === 'verguenza')); // muro de la vergüenza
    } else if (ev.key.toLowerCase() === 'f') {
      this.pantallaCompleta();
    }
  }
}
