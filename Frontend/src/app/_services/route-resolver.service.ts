import { Injectable, Type } from '@angular/core';
import { Route, Router } from '@angular/router';
import DashboardComponent from '../demo/dashboard/dashboard.component';
import { NexoraAiChatbotComponent } from '../nexora-ai-chatbot/nexora-ai-chatbot.component';
import { DatabaseConnectionsComponent } from '../database-connections/database-connections.component';
import { DatameshExplorerComponent } from '../datamesh-explorer/datamesh-explorer.component';
import { WebsettingsComponent } from '../settings/websettings/websettings.component';
import { ProfileComponent } from '../settings/profile/profile.component';
import { TableListComponent } from '../settings/table-list/table-list.component';
import { ExcelUploadComponent } from '../settings/excel-upload/excel-upload.component';
import { ColorSettingsComponent } from '../settings/color-settings/color-settings.component';
import { FaqComponent } from '../settings/faq/faq.component';

@Injectable({
  providedIn: 'root',
})
export class RouteResolverService {
  constructor(private router: Router) {}

  async getComponentFromRoutename(route: string): Promise<Type<any>> {
    switch (route) {
      case 'dashboard':
        return DashboardComponent;
      case 'nexora-assistance':
        return NexoraAiChatbotComponent;
      case 'databases':
        return DatabaseConnectionsComponent;
      case 'datamesh':
        return DatameshExplorerComponent;
      default:
        throw new Error('Unknown route: ' + route);
    }
  }

  async getComponentFromRoute(key: string): Promise<any> {
    const cleanedKey = this.cleanKey(key);
    const allRoutes = await this.resolveAllRoutes();
    const routeConfig = this.findRouteConfig(allRoutes, cleanedKey);

    if (routeConfig?.component) {
      return routeConfig.component;
    }

    switch (cleanedKey) {
      case 'dashboard':
        return DashboardComponent;
      case 'nexora-assistance':
        return NexoraAiChatbotComponent;
      case 'databases':
        return DatabaseConnectionsComponent;
      case 'datamesh':
        return DatameshExplorerComponent;
      case '/settings/websettings':
      case 'settings/websettings':
        return WebsettingsComponent;
      case '/settings/profile':
      case 'settings/profile':
        return ProfileComponent;
      case '/settings/table-list':
      case 'settings/table-list':
        return TableListComponent;
      case '/settings/excel-upload':
      case 'settings/excel-upload':
        return ExcelUploadComponent;
      case '/settings/faq':
      case 'settings/faq':
        return FaqComponent;
      case '/settings/colors':
      case 'settings/colors':
        return ColorSettingsComponent;
      default:
        return null;
    }
  }

  private async resolveAllRoutes(): Promise<Route[]> {
    const routes = [...this.router.config];
    return await this.resolveLazyRoutes(routes);
  }

  private async resolveLazyRoutes(routes: Route[]): Promise<Route[]> {
    const resolvedRoutes: Route[] = [...routes];
    for (const route of routes) {
      if (route.loadChildren && typeof route.loadChildren === 'function') {
        const module = await route.loadChildren();
        const childRoutes = (module as any)?.routes || [];
        resolvedRoutes.push(...childRoutes);
      }
      if (route.children) {
        const childResolvedRoutes = await this.resolveLazyRoutes(route.children);
        resolvedRoutes.push(...childResolvedRoutes);
      }
    }
    return resolvedRoutes;
  }

  private findRouteConfig(routes: Route[], key: string): Route | null {
    for (const route of routes) {
      if (route.path === key) {
        return route;
      }
      if (route.children) {
        const childMatch = this.findRouteConfig(route.children, key);
        if (childMatch) {
          return childMatch;
        }
      }
    }
    return null;
  }

  private cleanKey(key: string): string {
    if (!key) return '';
    key = key.startsWith('/dashboard') ? key.replace('/', '') : key;
    key = key.startsWith('/nexora-assistance') ? key.replace('/', '') : key;
    key = key.startsWith('/databases') ? key.replace('/', '') : key;
    key = key.startsWith('/datamesh') ? key.replace('/', '') : key;
    return key;
  }
}
