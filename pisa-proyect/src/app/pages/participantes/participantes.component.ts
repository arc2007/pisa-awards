import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ParticipantesService } from '../../services/participantes.service';
import { AvatarComponent } from '../../shared/avatar.component';

@Component({
  selector: 'app-participantes',
  imports: [RouterLink, AvatarComponent],
  template: `
    <h1 class="titulo">Las ranas 🐸</h1>
    <p class="sub">Toca a alguien para ver sus trofeos.</p>

    @if (!servicio.cargado()) {
      <p class="sub">Cargando…</p>
    }

    <div class="grid">
      @for (p of internos(); track p.id) {
        <a class="persona card" [routerLink]="['/participantes', p.username]">
          <app-avatar [username]="p.username" [nombre]="p.display_name" />
          <strong>{{ p.display_name }}</strong>
          <span class="trofeos" [class.cero]="!p.premios.length">🏆 {{ p.premios.length }}</span>
        </a>
      }
    </div>

    @if (externos().length) {
      <h2 class="seccion">Pisarranas de reparto</h2>
      <div class="grid">
        @for (p of externos(); track p.id) {
          <a class="persona card" [routerLink]="['/participantes', p.username]">
            <app-avatar [username]="p.username" [nombre]="p.display_name" />
            <strong>{{ p.display_name }}</strong>
            <span class="trofeos" [class.cero]="!p.premios.length">🏆 {{ p.premios.length }}</span>
          </a>
        }
      </div>
    }
  `,
  styles: `
    .titulo { font-size: 1.6rem; font-weight: 900; }
    .sub { color: var(--muted); margin: 0.2rem 0 1rem; }
    .seccion { font-size: 1.1rem; font-weight: 800; margin: 1.5rem 0 0.8rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 0.7rem; }
    .persona {
      display: flex; flex-direction: column; align-items: center; gap: 0.4rem;
      padding: 0.9rem 0.5rem; text-decoration: none; color: var(--text); text-align: center;
      --avatar: 72px; transition: transform 0.1s;
      &:active { transform: scale(0.96); }
      strong { font-size: 0.85rem; line-height: 1.2; }
    }
    .trofeos { font-size: 0.75rem; font-weight: 800; color: #8a5a00; background: #fff1cc; padding: 2px 8px; border-radius: 999px; }
    .trofeos.cero { color: var(--muted); background: var(--surface-2); }
  `,
})
export class ParticipantesComponent {
  readonly servicio = inject(ParticipantesService);
  readonly internos = computed(() => this.servicio.participantes().filter((p) => p.rol !== 'externo'));
  readonly externos = computed(() => this.servicio.participantes().filter((p) => p.rol === 'externo'));

  constructor() {
    this.servicio.cargar();
  }
}
