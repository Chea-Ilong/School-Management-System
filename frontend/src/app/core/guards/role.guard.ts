import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { SessionService } from '../services/session.service';
import { UserRole } from '../models/user.model';

export const roleGuard: CanActivateFn = (route) => {
  const session = inject(SessionService);
  const router = inject(Router);
  const allowedRoles = (route.data['roles'] as UserRole[] | undefined) ?? [];

  if (!session.token) return router.createUrlTree(['/auth/login']);
  if (!allowedRoles.length) return true;
  if (session.role && allowedRoles.includes(session.role as UserRole)) return true;

  // Signed in with another role: '/' opens that role's own dashboard.
  return router.createUrlTree(['/']);
};
