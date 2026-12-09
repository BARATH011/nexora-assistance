import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { TabService } from 'src/app/_services/tab.service';

@Injectable({
  providedIn: 'root',
})
export class RedirectGuard implements CanActivate {
  constructor(private tabService: TabService, private router: Router) {}

  canActivate(): boolean {
    const usermenu = this.tabService.getUserMenuView(); // Get user menu preference

    if (usermenu === 'tabview') {
      this.router.navigate(['/dynamic-tabs']); // Redirect to Dynamic Tabs
      return false; // Prevents loading standalone /dashboard
    }
    return true; // Allow /dashboard to load for menuview
  }
}
