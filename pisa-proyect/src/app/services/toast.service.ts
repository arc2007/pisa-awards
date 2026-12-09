import { Injectable, signal } from '@angular/core';

export interface Toast {
  texto: string;
  tipo: 'ok' | 'error' | 'pillado';
}

/** Mensajes cortos que aparecen abajo y se van solos. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly actual = signal<Toast | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  mostrar(texto: string, tipo: Toast['tipo'] = 'ok', ms = 2800): void {
    clearTimeout(this.timer);
    this.actual.set({ texto, tipo });
    this.timer = setTimeout(() => this.actual.set(null), ms);
  }
}
