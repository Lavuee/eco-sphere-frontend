import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { map, take } from 'rxjs';

export const adminGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return authService.userProfile$.pipe(
    take(1),
    map(userProfile => {
      // Check if user exists AND role is 'admin'
      if (userProfile && userProfile.role === 'admin') {
        return true;
      } else {
        // If they are just a normal user trying to hack in, redirect them
        router.navigate(['/feed']);
        return false;
      }
    })
  );
};