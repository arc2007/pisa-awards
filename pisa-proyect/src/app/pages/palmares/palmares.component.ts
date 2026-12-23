import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ParticipantesService } from '../../services/participantes.service';
import { AvatarComponent } from '../../shared/avatar.component';

@Component({
  selector: 'app-palmares',
  imports: [RouterLink, AvatarComponent],
  template: `
    <h1 class="titulo">Palmarés 🏆</h1>

    @if (podio().length) {
      <section class="podio">
        @for (p of podio(); track p.id; let i = $index) {
          <a class="escalon" [class]="'escalon puesto-' + (i + 1)" [routerLink]="['/participantes', p.username]">
            <span class="medalla">{{ ['🥇', '🥈', '🥉'][i] }}</span>
            <app-avatar [username]="p.username" [nombre]="p.display_name" />
            <strong>{{ p.display_name }}</strong>
            <span class="num">{{ p.trofeos }} trofeos</span>
            <div class="base">{{ i + 1 }}</div>
          </a>
        }
      </section>

      <ol class="ranking card" start="4">
        @for (p of resto(); track p.id) {
          <li>
            <a [routerLink]="['/participantes', p.username]">
              <app-avatar [username]="p.username" [nombre]="p.display_name" />
              <span class="nombre">{{ p.display_name }}</span>
              <span class="num">🏆 {{ p.trofeos }}</span>
            </a>
          </li>
        }
      </ol>
    }

    @if (servicio.rankingPisarranas().length) {
      <h2>Pisarranas de reparto 🛵</h2>
      <p class="nota">Va aparte: no suma en la lista global.</p>
      <ol class="ranking pisarranas card">
        @for (p of servicio.rankingPisarranas(); track p.nombre) {
          <li>
            @if (p.username) {
              <a [routerLink]="['/participantes', p.username]">
                <app-avatar [username]="p.username" [nombre]="p.nombre" />
                <span class="nombre">{{ p.nombre }}</span>
                <span class="num">🛵 {{ p.veces }}</span>
              </a>
            } @else {
              <a>
                <app-avatar [username]="''" [nombre]="p.nombre" />
                <span class="nombre">{{ p.nombre }}</span>
                <span class="num">🛵 {{ p.veces }}</span>
              </a>
            }
          </li>
        }
      </ol>
    }

    @if (servicio.nominaciones().length) {
      <h2>Ranking de nominaciones 🎯</h2>
      <p class="nota">
        Desde {{ primerAnioNominaciones() }}: de antes solo se guardaron los ganadores. Sin contar pisarranas de reparto.
      </p>
      <ol class="ranking nominaciones card">
        @for (p of servicio.nominaciones(); track p.id) {
          <li>
            <a [routerLink]="['/participantes', p.username]">
              <app-avatar [username]="p.username" [nombre]="p.display_name" />
              <span class="nombre">
                {{ p.display_name }}
                <small>
                  @for (a of p.porAnio; track a.anio) {
                    <span>{{ a.anio }}: {{ a.n }}</span>
                  }
                </small>
              </span>
              <span class="num">🎯 {{ p.total }}</span>
            </a>
          </li>
        }
      </ol>
    }

    <h2>Por año</h2>
    <div class="anios">
      @for (e of servicio.palmares(); track e.anio) {
        <button class="chip" [class.activo]="anioSeleccionado() === e.anio" (click)="anioSeleccionado.set(e.anio)">
          {{ e.anio }}
        </button>
      }
    </div>

    @if (edicion(); as e) {
      <ul class="premios">
        @for (premio of e.premios; track premio.id) {
          <li class="card">
            <span class="categoria">{{ premio.categoria }}</span>
            <div class="ganador">
              @for (u of premio.usuarios; track u.id) {
                <app-avatar [username]="u.username" [nombre]="u.display_name" />
              }
              <strong>{{ premio.ganador }}</strong>
            </div>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    .titulo { font-size: 1.6rem; font-weight: 900; margin-bottom: 1rem; }
    h2 { font-size: 1.1rem; font-weight: 800; margin: 1.6rem 0 0.7rem; }

    .podio { display: grid; grid-template-columns: 1fr 1fr 1fr; align-items: end; gap: 0.5rem; margin-bottom: 1rem; }
    .escalon {
      display: flex; flex-direction: column; align-items: center; text-align: center; gap: 0.25rem;
      color: var(--text); text-decoration: none; --avatar: 64px;
      strong { font-size: 0.85rem; line-height: 1.15; }
      .num { font-size: 0.72rem; color: var(--muted); font-weight: 700; }
      .medalla { font-size: 1.6rem; }
      .base {
        width: 100%; margin-top: 0.3rem; border-radius: 12px 12px 0 0;
        display: grid; place-items: center; font-size: 1.6rem; font-weight: 900; color: #fff;
        background: linear-gradient(180deg, var(--brand), var(--brand-dark));
      }
    }
    .puesto-1 { order: 2; --avatar: 84px; .base { height: 90px; background: linear-gradient(180deg, var(--gold), #c98f00); } }
    .puesto-2 { order: 1; .base { height: 64px; } }
    .puesto-3 { order: 3; .base { height: 46px; } }

    .ranking {
      margin: 0; padding: 0.3rem 0; list-style: none; counter-reset: puesto 3;
      li { counter-increment: puesto; border-bottom: 1px solid var(--border); }
      li:last-child { border: none; }
      a { display: flex; align-items: center; gap: 0.7rem; padding: 0.55rem 1rem; color: var(--text); text-decoration: none; --avatar: 36px; }
      a::before { content: counter(puesto); width: 1.4rem; font-weight: 900; color: var(--muted); }
      .nombre { flex: 1; font-weight: 600; }
      .num { font-weight: 800; color: #8a5a00; font-size: 0.85rem; }
    }

    .nota { margin: -0.4rem 0 0.6rem; font-size: 0.8rem; color: var(--muted); }
    .ranking.pisarranas, .ranking.nominaciones { counter-reset: puesto 0; }
    .nominaciones small { display: flex; flex-wrap: wrap; gap: 0 0.7rem; font-size: 0.72rem; font-weight: 600; color: var(--muted); }
    .anios { display: flex; gap: 0.5rem; overflow-x: auto; padding-bottom: 0.3rem; margin-bottom: 0.8rem; }
    .anios .chip { border: none; padding: 0.5rem 1rem; font-size: 0.9rem; background: var(--surface); color: var(--muted); cursor: pointer; box-shadow: var(--shadow); }
    .anios .chip.activo { background: var(--brand); color: #fff; }

    .premios { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.55rem; }
    .premios li { padding: 0.75rem 1rem; }
    .categoria { display: block; font-size: 0.72rem; font-weight: 800; color: var(--brand); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 0.35rem; }
    .ganador { display: flex; align-items: center; gap: 0.5rem; --avatar: 34px; strong { font-size: 1rem; } }
  `,
})
export class PalmaresComponent {
  readonly servicio = inject(ParticipantesService);

  readonly podio = computed(() => this.servicio.ranking().slice(0, 3));
  readonly resto = computed(() => this.servicio.ranking().slice(3));

  readonly primerAnioNominaciones = computed(() =>
    Math.min(...this.servicio.nominaciones().flatMap((p) => p.porAnio.map((a) => a.anio))),
  );

  private seleccion = signal<number | null>(null);
  readonly anioSeleccionado = Object.assign(
    computed(() => this.seleccion() ?? this.servicio.palmares()[0]?.anio ?? null),
    { set: (anio: number) => this.seleccion.set(anio) },
  );
  readonly edicion = computed(() => this.servicio.palmares().find((e) => e.anio === this.anioSeleccionado()));

  constructor() {
    this.servicio.cargar();
  }
}
