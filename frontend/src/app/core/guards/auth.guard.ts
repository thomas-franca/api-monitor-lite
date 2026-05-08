import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated) {
    if (auth.mustChangePassword) {
      return router.createUrlTree(['/change-password']);
    }

    if (auth.isClientBlocked) {
      return router.createUrlTree(['/blocked']);
    }

    return true;
  }

  return router.createUrlTree(['/login']);
};
