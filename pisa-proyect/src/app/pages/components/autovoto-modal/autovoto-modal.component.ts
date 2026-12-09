import { Component, inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

export interface AutovotoModalData {
  paso: number;
  total: number;
  texto: string;
}

/** Los avisos que salen uno tras otro cuando intentas votarte a ti mismo. Cierra con `true` si sigues. */
@Component({
  selector: 'app-autovoto-modal',
  imports: [MatDialogModule],
  template: `
    <div class="modal">
      <span class="paso">Aviso {{ data.paso }} de {{ data.total }}</span>
      <div class="emoji">{{ emojis[(data.paso - 1) % emojis.length] }}</div>
      <h2>{{ data.texto }}</h2>
      <div class="acciones">
        <button class="btn btn-ghost" [mat-dialog-close]="false">Soy legal</button>
        <button class="btn incel" [mat-dialog-close]="true">Soy un puto incel</button>
      </div>
    </div>
  `,
  styles: `
    .modal {
      padding: 1.4rem 1.2rem 1.2rem;
      text-align: center;
      color: #fff;
      background: linear-gradient(160deg, #4a0d63, #7a1fa2);
      font-family: var(--font);
      animation: temblar 0.4s ease-in-out;
    }
    .paso { font-size: 0.75rem; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: var(--gold); }
    .emoji { font-size: 4.5rem; margin: 0.5rem 0; }
    h2 { font-size: 1.35rem; font-weight: 900; margin: 0 0 1.3rem; line-height: 1.25; }
    .acciones { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
    .incel { background: var(--danger); }
    @keyframes temblar {
      20% { transform: translateX(-8px) rotate(-1deg); }
      40% { transform: translateX(8px) rotate(1deg); }
      60% { transform: translateX(-5px); }
      80% { transform: translateX(5px); }
    }
  `,
})
export class AutovotoModalComponent {
  readonly data = inject<AutovotoModalData>(MAT_DIALOG_DATA);
  readonly emojis = ['🤨', '🏚️', '🤡', '🍆', '☭'];
}
