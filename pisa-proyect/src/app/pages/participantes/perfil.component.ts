import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Categoria } from '../../models';
import { CategoriasService } from '../../services/categorias.service';
import { ParticipantesService } from '../../services/participantes.service';
import { AvatarComponent } from '../../shared/avatar.component';

@Component({
  selector: 'app-perfil',
  imports: [RouterLink, AvatarComponent],
  template: `
    <a routerLink="/participantes" class="volver">← Ranas</a>

    @if (persona(); as p) {
      <section class="cabecera card">
        <app-avatar [username]="p.username" [nombre]="p.display_name" />
        <h1>{{ p.display_name }}</h1>
        <p>{{ p.rol === 'externo' ? 'Pisarrana de reparto' : '@' + p.username }}</p>
        <div class="stats">
          <div><strong>{{ p.trofeos }}</strong><span>trofeos</span></div>
          <div><strong>{{ anios().length }}</strong><span>años ganando</span></div>
          <div><strong>{{ numNominaciones() }}</strong><span>nominaciones {{ anioActual() }}</span></div>
        </div>
      </section>

      @if (nominaciones().length) {
        <h2>Nominado en {{ anioActual() }}</h2>
        <ul class="lista card">
          @for (n of nominaciones(); track n.id) {
            <li><span class="cat">{{ n.categoria }}</span>{{ n.descripcion }}</li>
          }
        </ul>
      }

      <h2>Vitrina de trofeos</h2>
      @if (p.premios.length) {
        @for (anio of anios(); track anio) {
          <div class="anio">
            <span class="anio-num">{{ anio }}</span>
            <div class="trofeos">
              @for (premio of premiosDe(anio); track premio.id) {
                <span class="trofeo">🏆 {{ premio.categoria }}</span>
              }
            </div>
          </div>
        }
      } @else {
        <p class="vacio">Ni un trofeo todavía. Este año es el bueno 🐸</p>
      }
    } @else if (servicio.cargado()) {
      <p class="vacio">No existe esa rana.</p>
    }
  `,
  styles: `
    .volver { display: inline-block; margin-bottom: 0.8rem; color: var(--brand); font-weight: 800; text-decoration: none; }
    .cabecera {
      display: flex; flex-direction: column; align-items: center; text-align: center;
      padding: 1.4rem 1rem 1rem; --avatar: 120px;
      background: linear-gradient(160deg, var(--brand-dark), var(--brand)); color: #fff;
      app-avatar { box-shadow: 0 0 0 4px var(--gold); }
      h1 { margin-top: 0.8rem; font-size: 1.6rem; font-weight: 900; }
      p { margin: 0.2rem 0 1rem; opacity: 0.8; }
    }
    .stats {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; width: 100%;
      div { display: flex; flex-direction: column; background: rgba(255,255,255,0.12); border-radius: 12px; padding: 0.5rem; }
      strong { font-size: 1.4rem; font-weight: 900; color: var(--gold); }
      span { font-size: 0.7rem; opacity: 0.85; }
    }
    h2 { font-size: 1.1rem; font-weight: 800; margin: 1.4rem 0 0.7rem; }
    .lista { list-style: none; margin: 0; padding: 0.4rem 0; li { padding: 0.6rem 1rem; border-bottom: 1px solid var(--border); } li:last-child { border: none; } }
    .cat { display: block; font-size: 0.72rem; font-weight: 800; color: var(--brand); text-transform: uppercase; letter-spacing: 0.5px; }
    .anio { display: flex; gap: 0.8rem; align-items: flex-start; margin-bottom: 0.7rem; }
    .anio-num { font-weight: 900; color: var(--brand); padding-top: 0.35rem; min-width: 3rem; }
    .trofeos { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .trofeo { background: #fff1cc; color: #6b4600; border-radius: 999px; padding: 0.35rem 0.75rem; font-size: 0.82rem; font-weight: 700; }
    .vacio { color: var(--muted); }
  `,
})
export class PerfilComponent {
  readonly servicio = inject(ParticipantesService);
  private categoriasService = inject(CategoriasService);

  /** Viene de la ruta /participantes/:username. */
  readonly username = input.required<string>();

  private categorias = signal<Categoria[]>([]);
  readonly anioActual = computed(() => this.categorias()[0]?.anio ?? new Date().getFullYear());

  readonly persona = computed(() => this.servicio.participantes().find((p) => p.username === this.username()));
  readonly anios = computed(() => [...new Set(this.persona()?.premios.map((p) => p.anio))]);

  /** Nominaciones de este año (las de la velada solo salen cuando se abren). */
  readonly nominaciones = computed(() =>
    this.categorias()
      .filter((c) => !c.solo_admin) // ahí está nominado todo el mundo
      .flatMap((c) =>
      c.nominados
        .filter((n) => n.usuarios.some((u) => u.username === this.username()))
        .map((n) => ({ id: n.id, categoria: c.nombre, descripcion: n.descripcion })),
    ),
  );

  /** Premios a los que está nominado (varias historias en el mismo premio cuentan como una). */
  readonly numNominaciones = computed(() => new Set(this.nominaciones().map((n) => n.categoria)).size);

  constructor() {
    this.servicio.cargar();
    this.categoriasService.listar().subscribe((cats) => this.categorias.set(cats));
  }

  premiosDe(anio: number) {
    return this.persona()?.premios.filter((p) => p.anio === anio) ?? [];
  }
}
