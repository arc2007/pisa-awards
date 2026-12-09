import { Routes } from '@angular/router';
import { ShellComponent } from './layout/shell.component';
import { LoginComponent } from './pages/login/login.component';
import { CategoriasListComponent } from './pages/categorias-list/categorias-list.component';
import { adminGuard, authGuard, guestGuard } from './services/auth.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  {
    // Modo gala: pantalla completa, sin cabecera ni pestañas (para el PC/tele).
    path: 'gala',
    canActivate: [authGuard, adminGuard],
    loadComponent: () => import('./pages/gala/gala.component').then((m) => m.GalaComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: 'votar', component: CategoriasListComponent },
      {
        path: 'participantes',
        loadComponent: () =>
          import('./pages/participantes/participantes.component').then((m) => m.ParticipantesComponent),
      },
      {
        path: 'participantes/:username',
        loadComponent: () => import('./pages/participantes/perfil.component').then((m) => m.PerfilComponent),
      },
      {
        path: 'palmares',
        loadComponent: () => import('./pages/palmares/palmares.component').then((m) => m.PalmaresComponent),
      },
      { path: '', pathMatch: 'full', redirectTo: 'votar' },
    ],
  },
  { path: '**', redirectTo: 'votar' },
];
