import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import { FECHA_VELADA } from '../../config';
import { Categoria, Nominacion } from '../../models';
import { AuthService } from '../../services/auth.service';
import { CategoriasService } from '../../services/categorias.service';
import { ComentariosService } from '../../services/comentarios.service';
import { SonidosService } from '../../services/sonidos.service';
import { ToastService } from '../../services/toast.service';
import { Escrutinio, VotosService } from '../../services/votos.service';
import { AvatarComponent } from '../../shared/avatar.component';
import { lanzarConfeti } from '../../shared/confeti';
import { ChatModalComponent, ChatModalData } from '../components/chat-modal/chat-modal.component';
import { FinVotacionComponent } from '../components/fin-votacion/fin-votacion.component';
import { GuiaModalComponent, GuiaModalData } from '../components/guia-modal/guia-modal.component';
import { AutovotoModalComponent, AutovotoModalData } from '../components/autovoto-modal/autovoto-modal.component';
import { VotarModalComponent, VotarModalData } from '../components/votar-modal/votar-modal.component';

/** Avisos que salen uno tras otro al intentar votarte a ti mismo. */
const AVISOS_AUTOVOTO = [
  '¿Seguro que quieres ser tan retrasado de votarte a ti mismo?',
  '¿De verdad no tienes suficiente con que no te quieran en casa?',
  '¿Serás imbécil?',
  'Por tu culpa a Botas no se le levanta.',
  'Puto Mario comunista.',
];

const FRASES_AUTOVOTO = [
  '🤡 Te has votado a ti mismo. Esto saldrá en la velada.',
  '📸 Captura hecha. Tu autovoto queda para la historia.',
  '🐸 Rana egocéntrica detectada. Lo sabrá todo el mundo.',
];

@Component({
  selector: 'app-categorias-list',
  imports: [AvatarComponent, FinVotacionComponent],
  templateUrl: './categorias-list.component.html',
  styleUrls: ['./categorias-list.component.scss'],
})
export class CategoriasListComponent implements OnInit {
  private dialog = inject(MatDialog);
  private destroyRef = inject(DestroyRef);
  private categoriasService = inject(CategoriasService);
  private votosService = inject(VotosService);
  private comentariosService = inject(ComentariosService);
  private sonidos = inject(SonidosService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);

  readonly isAdmin = this.auth.isAdmin;
  readonly categorias = signal<Categoria[]>([]);
  readonly loading = signal(true);
  readonly categoriaAbierta = signal<number | null>(null);
  /** Comentarios por categoría (para el contador del botón de chat). */
  readonly conteoComentarios = signal<Record<number, number>>({});
  /** Escrutinio: cuántas ranas han votado ya todo. */
  readonly escrutinio = signal<Escrutinio | null>(null);
  /** Animación cutre al terminar de votar todas las categorías abiertas. */
  readonly celebrando = signal(false);
  readonly anio = computed(() => this.categorias()[0]?.anio ?? new Date().getFullYear());

  /** Ya hay palmarés: se puede mirar todo, pero no votar. */
  readonly finalizada = computed(() => !!this.categorias()[0]?.finalizada);

  /** Progreso: solo cuentan las categorías que ya se pueden votar. */
  readonly votables = computed(() =>
    this.categorias().filter((c) => !c.finalizada && c.votacion_abierta && (!c.solo_admin || this.isAdmin())),
  );
  readonly votadas = computed(() => this.votables().filter((c) => c.haVotado).length);
  readonly enVelada = computed(() => this.categorias().filter((c) => !c.votacion_abierta).length);
  readonly progreso = computed(() =>
    this.votables().length ? Math.round((this.votadas() / this.votables().length) * 100) : 0,
  );

  /** Días que faltan para la velada (0 = hoy, negativo = ya pasó). */
  readonly diasVelada = Math.ceil(
    (new Date(FECHA_VELADA).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000,
  );
  readonly fechaVelada = FECHA_VELADA.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

  ngOnInit(): void {
    this.cargarCategorias();
    this.cargarEscrutinio();

    // En la velada el admin abre categorías: al volver a la app se ve el estado nuevo.
    const alVolver = () => {
      if (document.visibilityState !== 'visible') return;
      this.cargarCategorias();
      this.cargarEscrutinio();
    };
    document.addEventListener('visibilitychange', alVolver);
    this.destroyRef.onDestroy(() => document.removeEventListener('visibilitychange', alVolver));
  }

  /**
   * Bloqueada para mí: historia que aún no se ha abierto o premio que solo vota el admin
   * (el admin siempre puede verlas).
   */
  bloqueada(cat: Categoria): boolean {
    return !cat.finalizada && (!cat.votacion_abierta || cat.solo_admin) && !this.isAdmin();
  }

  toggleCategoria(cat: Categoria): void {
    if (cat.solo_admin && this.bloqueada(cat)) {
      this.toast.mostrar('👑 Este premio lo decide el admin');
      return;
    }
    if (this.bloqueada(cat)) {
      this.toast.mostrar('🔒 Esta se vota en la velada');
      this.cargarCategorias(); // por si ya la han abierto
      return;
    }
    this.categoriaAbierta.update((abierta) => (abierta === cat.id ? null : cat.id));
  }

  miVotoDescripcion(cat: Categoria): string | null {
    return cat.nominados.find((n) => n.id === cat.miVotoNominacionId)?.descripcion ?? null;
  }

  esMiNominacion(nom: Nominacion): boolean {
    const yo = this.auth.usuario()?.id;
    return nom.usuarios.some((u) => u.id === yo);
  }

  /** Votos de una nominación (solo admin) y % sobre el máximo, para la barra. */
  resultado(cat: Categoria, nom: Nominacion): { votos: number; pct: number } | null {
    if (!cat.resultados) return null;
    const votos = cat.resultados.find((r) => r.id === nom.id)?.votos ?? 0;
    const max = Math.max(1, ...cat.resultados.map((r) => r.votos));
    return { votos, pct: (votos / max) * 100 };
  }

  cambiarVotacion(cat: Categoria, abierta: boolean): void {
    this.categoriasService.setVotacionAbierta(cat.id, abierta).subscribe({
      next: () => {
        this.toast.mostrar(abierta ? '🔓 Votación abierta' : '🔒 Votación cerrada');
        this.cargarCategorias();
      },
      error: (err) => this.toast.mostrar(err.error?.error || 'No se pudo cambiar la votación', 'error'),
    });
  }

  abrirChat(cat: Categoria): void {
    const data: ChatModalData = { categoriaId: cat.id, categoriaNombre: cat.nombre };
    this.dialog
      .open(ChatModalComponent, {
        data,
        width: '520px',
        maxWidth: '96vw',
        height: '88vh',
        panelClass: 'chat-dialog',
        autoFocus: false,
      })
      .afterClosed()
      .subscribe(() => this.cargarConteos());
  }

  abrirGuia(): void {
    const data: GuiaModalData = { anio: this.anio(), categorias: this.categorias() };
    this.dialog.open(GuiaModalComponent, {
      data,
      width: '560px',
      maxWidth: '96vw',
      maxHeight: '88vh',
      panelClass: 'guia-dialog',
      autoFocus: false,
    });
  }

  private cargarEscrutinio(): void {
    this.votosService.escrutinio().subscribe({ next: (e) => this.escrutinio.set(e), error: () => {} });
  }

  private cargarConteos(): void {
    this.comentariosService.conteos().subscribe({ next: (c) => this.conteoComentarios.set(c), error: () => {} });
  }

  videoUrl(video: string): string {
    return this.categoriasService.videoUrl(video);
  }

  abrirModal(cat: Categoria, nom: Nominacion): void {
    if (cat.finalizada || !cat.votacion_abierta || cat.miVotoNominacionId === nom.id) return;
    if (this.esMiNominacion(nom)) return this.avisoAutovoto(cat, nom, 0);

    const data: VotarModalData = {
      modo: cat.haVotado ? 'editar' : 'votar',
      categoriaNombre: cat.nombre,
      nominacionDescripcion: nom.descripcion,
      usuarios: nom.usuarios,
    };

    this.dialog
      .open(VotarModalComponent, { data, width: '420px', maxWidth: '94vw', panelClass: 'votar-dialog' })
      .afterClosed()
      .subscribe((confirmado) => {
        if (confirmado) this.votar(cat, nom);
      });
  }

  /** Cadena de avisos: si aguantas los 5 con "Soy un puto incel", se vota. */
  private avisoAutovoto(cat: Categoria, nom: Nominacion, i: number): void {
    if (i === AVISOS_AUTOVOTO.length) return this.votar(cat, nom);
    const data: AutovotoModalData = { paso: i + 1, total: AVISOS_AUTOVOTO.length, texto: AVISOS_AUTOVOTO[i] };
    this.dialog
      .open(AutovotoModalComponent, { data, width: '420px', maxWidth: '94vw', panelClass: 'votar-dialog' })
      .afterClosed()
      .subscribe((sigue) => {
        if (sigue) this.avisoAutovoto(cat, nom, i + 1);
        else this.toast.mostrar('😇 Bien hecho, eres legal');
      });
  }

  private cargarCategorias(): void {
    this.categoriasService.listar().subscribe({
      next: (cats) => {
        this.categorias.set(cats);
        this.loading.set(false);
        this.cargarConteos();
      },
      error: () => {
        this.loading.set(false);
        this.toast.mostrar('Error cargando categorías', 'error');
      },
    });
  }

  private votar(cat: Categoria, nom: Nominacion): void {
    this.votosService.votar(nom.id).subscribe({
      next: ({ autovoto, nominacion_id }) => {
        // El servidor puede cambiar el voto (premio trampa: Mario → un Alberto).
        const redirigido = nominacion_id !== nom.id;
        if (redirigido) {
          this.sonidos.sonar('voto');
          this.toast.mostrar('🤡 ¿Mario? Querrás decir Alberto. Voto corregido.', 'pillado', 4000);
          lanzarConfeti(60);
        } else if (autovoto) {
          this.sonidos.sonar('autovoto');
          this.toast.mostrar(FRASES_AUTOVOTO[Math.floor(Math.random() * FRASES_AUTOVOTO.length)], 'pillado', 4000);
        } else {
          this.sonidos.sonar('voto');
          this.toast.mostrar(cat.haVotado ? '✏️ Voto cambiado' : '✅ Voto guardado');
          if (!cat.haVotado) lanzarConfeti(60);
        }

        const eraUltima = !cat.haVotado && this.votables().length > 0 && this.votadas() === this.votables().length - 1;
        if (eraUltima) setTimeout(() => this.celebrando.set(true), 600);
        this.cargarEscrutinio();

        if (this.isAdmin()) {
          this.cargarCategorias(); // el admin necesita los resultados recalculados
          return;
        }
        this.categorias.update((cats) =>
          cats.map((c) => (c.id === cat.id ? { ...c, haVotado: true, miVotoNominacionId: nominacion_id } : c)),
        );
      },
      error: (err) => this.toast.mostrar(err.error?.error || 'Error al votar', 'error'),
    });
  }
}
