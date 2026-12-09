import { Routes } from '@angular/router';
import { LoginComponent } from './pages/login/login.component';
import { CategoriasListComponent } from './pages/categorias-list/categorias-list.component';
import { authGuard, guestGuard } from './services/auth.guard';

export const routes: Routes = [
  { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
  { path: 'categorias', component: CategoriasListComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'categorias' },
];
