import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Solo deja pasar si hay sesión; si no, al login. */
export const authGuard: CanActivateFn = () =>
  inject(AuthService).usuario() ? true : inject(Router).createUrlTree(['/login']);

/** Solo admins (modo gala). */
export const adminGuard: CanActivateFn = () =>
  inject(AuthService).isAdmin() ? true : inject(Router).createUrlTree(['/votar']);

/** Si ya hay sesión, el login lleva directamente a votar. */
export const guestGuard: CanActivateFn = () =>
  inject(AuthService).usuario() ? inject(Router).createUrlTree(['/votar']) : true;
