import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { Categoria } from '../../../models';

export interface GuiaModalData {
  anio: number;
  categorias: Categoria[];
}

/** Guía de premios: qué se valora en cada categoría. */
@Component({
  selector: 'app-guia-modal',
  imports: [MatDialogModule],
  template: `
    <div class="guia">
      <header>
        <h2>📖 Guía de premios {{ data.anio }}</h2>
        <button class="cerrar" mat-dialog-close aria-label="Cerrar">✕</button>
      </header>
      <ol>
        @for (cat of data.categorias; track cat.id) {
          <li>
            <strong>{{ cat.nombre }}</strong>
            @if (cat.finalizada) {
              <!-- ya no se vota: sin etiqueta -->
            } @else if (cat.solo_admin) {
              <span class="velada">👑 Lo vota el admin</span>
            } @else if (!cat.votacion_abierta) {
              <span class="velada">🔒 Velada</span>
            }
            <p>{{ cat.descripcion || 'Sin descripción. Usa el sentido común (si te queda).' }}</p>
          </li>
        }
      </ol>
    </div>
  `,
  styles: `
    .guia { font-family: var(--font); color: var(--text); background: var(--surface); display: flex; flex-direction: column; max-height: 88vh; }
    header {
      display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      padding: 1rem 1.1rem; background: linear-gradient(135deg, var(--brand-dark), var(--brand)); color: #fff;
    }
    h2 { margin: 0; font-size: 1.15rem; font-weight: 900; }
    .cerrar { border: none; background: rgba(255, 255, 255, 0.18); color: #fff; width: 34px; height: 34px; border-radius: 50%; font-size: 1rem; cursor: pointer; }
    ol { margin: 0; padding: 0.4rem 1.1rem 1rem 2.5rem; overflow-y: auto; }
    li { padding: 0.7rem 0; border-bottom: 1px solid var(--border); }
    li:last-child { border: none; }
    li::marker { font-weight: 900; color: var(--brand); }
    strong { font-size: 0.98rem; }
    .velada { margin-left: 0.4rem; font-size: 0.7rem; font-weight: 800; color: var(--muted); }
    p { margin: 0.25rem 0 0; color: var(--muted); font-size: 0.88rem; line-height: 1.4; }
  `,
})
export class GuiaModalComponent {
  readonly data = inject<GuiaModalData>(MAT_DIALOG_DATA);
}
