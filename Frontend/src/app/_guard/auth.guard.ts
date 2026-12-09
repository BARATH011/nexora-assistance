import { ActivatedRouteSnapshot, CanActivate, CanActivateChild, Router, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../_services/auth.service';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate, CanActivateChild {
  constructor(private authService: AuthService, private router: Router) { }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    return this.validateToken(state.url);
  }

  canActivateChild(childRoute: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    return this.validateToken(state.url);
  }

  private validateToken(redirectUrl: string): boolean {
    const token = this.authService.getToken();

    if (token && !this.authService.isTokenExpired(token)) {
      // DAILY LOGIN EXPIRY: Compare stored loginDate with today's date
      const storedLoginDate = localStorage.getItem('loginDate');
      if (storedLoginDate) {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        const todayDate = `${year}-${month}-${day}`;

        if (storedLoginDate !== todayDate) {
          this.authService.clearAuthData();
          this.router.navigate(['/auth/signin'], { queryParams: { returnUrl: redirectUrl } });
          return false;
        }
      }
      return true;
    }

    this.authService.clearAuthData();
    this.router.navigate(['/auth/signin'], { queryParams: { returnUrl: redirectUrl } });
    return false;
  }
  // canActivate(
  //   route: ActivatedRouteSnapshot,
  //   state: RouterStateSnapshot): boolean {
  //     const token = this.authService.getToken();
  //   if (!token || this.authService.isTokenExpired(token)) {
  //     this.router.navigate(['/auth/signin']);
  //     return false;
  //   }
  //   return true;
    
  // }
  
};
