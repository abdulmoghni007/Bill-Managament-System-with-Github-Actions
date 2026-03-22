import { inject } from '@angular/core';
import { Router, CanActivateFn, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route: ActivatedRouteSnapshot) => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const expectedRoles = route.data['roles'] as Array<string>;

    const userRole = authService.getUserRole();

    if (!userRole || !expectedRoles.includes(userRole)) {
        // Redirect to dashboard or show unauthorized message
        // For now, redirect to dashboard
        return router.createUrlTree(['/dashboard']);
    }

    return true;
};
