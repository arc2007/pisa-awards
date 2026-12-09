import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Solo deja pasar si hay sesión; si no, al login. */
export const authGuard: CanActivateFn = () =>
  inject(AuthService).usuario() ? true : inject(Router).createUrlTree(['/login']);

/** Si ya hay sesión, el login lleva directamente a las categorías. */
export const guestGuard: CanActivateFn = () =>
  inject(AuthService).usuario() ? inject(Router).createUrlTree(['/categorias']) : true;
