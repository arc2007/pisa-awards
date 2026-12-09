import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { SonidosService } from '../services/sonidos.service';
import { ToastService } from '../services/toast.service';
import { AvatarComponent } from '../shared/avatar.component';

/** Marco de la app en el móvil: cabecera arriba, pestañas abajo. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, AvatarComponent],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
  host: { '(document:click)': 'alPulsar($event)' },
})
export class ShellComponent implements OnInit {
  private router = inject(Router);
  readonly auth = inject(AuthService);
  readonly sonidos = inject(SonidosService);
  readonly toast = inject(ToastService);

  readonly pestanas = [
    { ruta: '/votar', icono: '🗳️', texto: 'Votar' },
    { ruta: '/participantes', icono: '🐸', texto: 'Ranas' },
    { ruta: '/palmares', icono: '🏆', texto: 'Palmarés' },
  ];

  ngOnInit(): void {
    this.sonidos.cargarExternos();
  }

  /** Cada toque en algo pulsable suena a un efecto aleatorio. */
  alPulsar(ev: MouseEvent): void {
    const objetivo = ev.target as HTMLElement | null;
    if (objetivo?.closest('button, a, [role="button"], .pulsable') && !objetivo.closest('[data-sin-sonido]')) {
      this.sonidos.sonar('tap');
    }
  }

  salir(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
