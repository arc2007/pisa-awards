import { Component, DestroyRef, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { Comentario, Gif } from '../../../models';
import { AuthService } from '../../../services/auth.service';
import { ComentariosService } from '../../../services/comentarios.service';
import { ToastService } from '../../../services/toast.service';
import { AvatarComponent } from '../../../shared/avatar.component';

export interface ChatModalData {
  categoriaId: number;
  categoriaNombre: string;
}

/** Cada cuánto se preguntan los mensajes nuevos mientras el chat está abierto. */
const POLLING_MS = 4000;
/** Espera tras dejar de escribir antes de buscar GIFs (la clave de Klipy tiene cupo por hora). */
const ESPERA_BUSQUEDA_MS = 600;

/** Chat de un premio: mensajes de texto y GIFs. Sin sockets: polling solo mientras está abierto. */
@Component({
  selector: 'app-chat-modal',
  templateUrl: './chat-modal.component.html',
  styleUrls: ['./chat-modal.component.scss'],
  imports: [MatDialogModule, FormsModule, AvatarComponent],
})
export class ChatModalComponent implements OnInit {
  readonly data = inject<ChatModalData>(MAT_DIALOG_DATA);
  private comentariosService = inject(ComentariosService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  private lista = viewChild<ElementRef<HTMLElement>>('lista');

  readonly yo = this.auth.usuario;
  readonly isAdmin = this.auth.isAdmin;
  readonly comentarios = signal<Comentario[]>([]);
  readonly cargando = signal(true);
  readonly enviando = signal(false);
  texto = '';

  readonly panelGifs = signal(false);
  readonly gifs = signal<Gif[]>([]);
  readonly buscandoGifs = signal(false);
  readonly errorGifs = signal<string | null>(null);
  busqueda = '';
  private timerBusqueda?: ReturnType<typeof setTimeout>;
  private gifsCargados = false;

  ngOnInit(): void {
    this.comentariosService.listar(this.data.categoriaId).subscribe({
      next: (cs) => {
        this.comentarios.set(cs);
        this.cargando.set(false);
        this.bajar(true);
      },
      error: () => {
        this.cargando.set(false);
        this.toast.mostrar('No se pudieron cargar los comentarios', 'error');
      },
    });

    const timer = setInterval(() => document.visibilityState === 'visible' && this.traerNuevos(), POLLING_MS);
    this.destroyRef.onDestroy(() => {
      clearInterval(timer);
      clearTimeout(this.timerBusqueda);
    });
  }

  esMio(c: Comentario): boolean {
    return c.usuario.id === this.yo()?.id;
  }

  puedeBorrar(c: Comentario): boolean {
    return this.esMio(c) || this.isAdmin();
  }

  /** "hace un momento", "14:32" o "lun 14:32". */
  hora(c: Comentario): string {
    const fecha = new Date(c.creado_en.replace(' ', 'T') + 'Z');
    const hoy = new Date().toDateString() === fecha.toDateString();
    const hm = fecha.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    return hoy ? hm : `${fecha.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' })} ${hm}`;
  }

  /** El anterior es de la misma persona: no se repite avatar ni nombre. */
  seguido(i: number): boolean {
    const cs = this.comentarios();
    return i > 0 && cs[i - 1].usuario.id === cs[i].usuario.id;
  }

  enviar(gif?: Gif): void {
    const texto = this.texto.trim();
    if ((!texto && !gif) || this.enviando()) return;

    this.enviando.set(true);
    this.comentariosService.enviar(this.data.categoriaId, gif ? '' : texto, gif).subscribe({
      next: (c) => {
        this.enviando.set(false);
        if (!gif) this.texto = '';
        this.panelGifs.set(false);
        this.anadir([c]);
        this.bajar(true);
      },
      error: (err) => {
        this.enviando.set(false);
        this.toast.mostrar(err.error?.error || 'No se pudo enviar', 'error');
      },
    });
  }

  borrar(c: Comentario): void {
    if (!confirm('¿Borrar este comentario?')) return;
    this.comentariosService.borrar(c.id).subscribe({
      next: () => this.comentarios.update((cs) => cs.filter((x) => x.id !== c.id)),
      error: (err) => this.toast.mostrar(err.error?.error || 'No se pudo borrar', 'error'),
    });
  }

  alternarGifs(): void {
    this.panelGifs.update((v) => !v);
    if (this.panelGifs() && !this.gifsCargados) this.buscarGifs('');
  }

  alEscribirBusqueda(): void {
    clearTimeout(this.timerBusqueda);
    this.timerBusqueda = setTimeout(() => this.buscarGifs(this.busqueda), ESPERA_BUSQUEDA_MS);
  }

  private buscarGifs(q: string): void {
    this.buscandoGifs.set(true);
    this.errorGifs.set(null);
    this.comentariosService.buscarGifs(q.trim()).subscribe({
      next: (gifs) => {
        this.gifsCargados = true;
        this.gifs.set(gifs);
        this.buscandoGifs.set(false);
        if (!gifs.length) this.errorGifs.set('Sin resultados 🐸');
      },
      error: (err) => {
        this.buscandoGifs.set(false);
        this.gifs.set([]);
        this.errorGifs.set(err.error?.error || 'No se pudieron cargar los GIFs');
      },
    });
  }

  private traerNuevos(): void {
    const ultimo = this.comentarios().at(-1)?.id;
    this.comentariosService.listar(this.data.categoriaId, ultimo).subscribe({
      next: (nuevos) => {
        if (!nuevos.length) return;
        const abajo = this.estaAbajo();
        this.anadir(nuevos);
        this.bajar(abajo);
      },
      error: () => {}, // el siguiente intento lo vuelve a probar
    });
  }

  /** Añade sin duplicar (el polling puede traer uno que acabo de enviar). */
  private anadir(nuevos: Comentario[]): void {
    this.comentarios.update((cs) => {
      const ids = new Set(cs.map((c) => c.id));
      return [...cs, ...nuevos.filter((c) => !ids.has(c.id))];
    });
  }

  private estaAbajo(): boolean {
    const el = this.lista()?.nativeElement;
    return !el || el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  /** Baja al último mensaje (si el usuario estaba leyendo arriba, no se le mueve). */
  private bajar(forzar: boolean): void {
    if (!forzar) return;
    setTimeout(() => {
      const el = this.lista()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }

  /** Cuando carga un GIF cambia la altura: si estaba abajo, sigue abajo. */
  alCargarImagen(): void {
    if (this.estaAbajo()) return;
    const el = this.lista()?.nativeElement;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 400) el.scrollTop = el.scrollHeight;
  }
}
