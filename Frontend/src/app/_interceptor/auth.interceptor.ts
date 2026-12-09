import { Injectable } from '@angular/core';
import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
 
import { Router } from '@angular/router';
import { AuthService } from '../_services/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private authService: AuthService, private router: Router) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = this.authService.getToken();
    let authReq = req;

    if (token) {
      authReq = req.clone({
        setHeaders: { Authorization: `Bearer ${token}` }
      });
    }

    return next.handle(authReq).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error.status === 401) {
          const isLegacyControllerDbError =
            error?.error?.status === 'error' &&
            !!this.authService.getToken() &&
            !this.authService.isTokenExpired();
          if (!isLegacyControllerDbError) {
            // DAILY LOGIN EXPIRY: Clear stored auth data and redirect to login on 401
            this.authService.clearAuthData();
            this.router.navigate(['/auth/signin']);
          }
        }
        return throwError(error);
      })
    );
  }
}
