import { Component, computed, input, signal } from '@angular/core';

/** Foto de perfil (assets/fotos-perfil/<username>.png) o iniciales si no hay foto. */
@Component({
  selector: 'app-avatar',
  template: `
    @if (!sinFoto()) {
      <img [src]="'assets/fotos-perfil/' + username() + '.png'" [alt]="nombre()" loading="lazy" (error)="sinFoto.set(true)" />
    } @else {
      <span>{{ iniciales() }}</span>
    }
  `,
  styles: `
    :host {
      display: inline-grid;
      place-items: center;
      width: var(--avatar, 40px);
      height: var(--avatar, 40px);
      border-radius: 50%;
      overflow: hidden;
      flex-shrink: 0;
      background: var(--brand-2);
      color: #fff;
      font-weight: 800;
      font-size: calc(var(--avatar, 40px) * 0.38);
      box-shadow: 0 0 0 2px var(--surface);
    }
    img { width: 100%; height: 100%; object-fit: cover; }
  `,
})
export class AvatarComponent {
  readonly username = input.required<string>();
  readonly nombre = input<string>('');
  readonly sinFoto = signal(false);
  readonly iniciales = computed(() =>
    (this.nombre() || this.username())
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join(''),
  );
}
