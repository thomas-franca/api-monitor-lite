import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { RootService } from '../services/root.service';

export const passwordChangeGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated) {
    return router.createUrlTree(['/login']);
  }

  return auth.mustChangePassword ? true : router.createUrlTree(['/']);
};

export const blockedGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated) {
    return router.createUrlTree(['/login']);
  }

  return auth.isClientBlocked ? true : router.createUrlTree(['/']);
};

export const rootGuard: CanActivateFn = () => {
  const root = inject(RootService);
  const router = inject(Router);

  return root.isAuthenticated ? true : router.createUrlTree(['/root/login']);
};

export const rootGuestGuard: CanActivateFn = () => {
  const root = inject(RootService);
  const router = inject(Router);

  return root.isAuthenticated ? router.createUrlTree(['/root/clients']) : true;
};
