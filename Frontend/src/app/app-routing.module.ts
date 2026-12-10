import { NgModule } from '@angular/core';
import { Routes, RouterModule, PreloadAllModules } from '@angular/router';
import { AdminComponent } from './theme/layout/admin/admin.component';
import { GuestComponent } from './theme/layout/guest/guest.component';
import { AuthGuard } from './_guard/auth.guard';
import { DynamicTabsComponent } from './dynamic-tabs/dynamic-tabs.component';
import { TabsComponent } from './dynamic-tabs/tabs/tabs.component';
import { RedirectGuard } from './_guard/redirect.guard';

const userMenuView = localStorage.getItem('userMenuView');

const routes: Routes = [
  {
    path: '',
    component: AdminComponent,
    canActivate: [AuthGuard],
    canActivateChild: [AuthGuard],
    // canActivate: [RedirectGuard],
    children: [
      {
        path: '',
        canActivateChild: [AuthGuard],
        redirectTo: userMenuView == 'menuview' ? 'dashboard' : 'dynamic-tabs',
        pathMatch: 'full',
      },
      { path: 'dashboard', runGuardsAndResolvers: 'always', canActivate: [AuthGuard, RedirectGuard], canActivateChild: [AuthGuard], loadComponent: () => import('./demo/dashboard/dashboard.component').then(m => m.default) },
      { path: 'settings', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./settings/settings.module').then(m => m.SettingsModule) },
      { path: 'dynamic-tabs', canActivate: [AuthGuard], canActivateChild: [AuthGuard], component: DynamicTabsComponent },
      { path: 'tabs', canActivate: [AuthGuard], canActivateChild: [AuthGuard], component: TabsComponent },
      // { path:'users', canActivate: [AuthGuard], component : UsersComponent },
      // { path:'branch',  canActivate: [AuthGuard] , component : BranchComponent },
      // { path:'items',  canActivate: [AuthGuard], component : ItemsComponent },
      // { path:'itemgroups',  canActivate: [AuthGuard], component : ItemgroupComponent },
      // { path:'uomgroups', canActivate: [AuthGuard], component : UomgroupComponent },
      // { path:'shippingtypes', canActivate: [AuthGuard], component : ShippingtypesComponent },
      // { path:'departments', canActivate: [AuthGuard], component : DepartmentsComponent },
      // { path:'businesspartner', canActivate: [AuthGuard], component : BusinesspartnerComponent },
      // { path:'paymentterms', canActivate: [AuthGuard], component : PaymenttermsComponent },
      // { path:'warehouses', canActivate: [AuthGuard], component : WarehousesComponent },
      // { path:'users/add',  canActivate: [AuthGuard], component : AddComponent },
      // { path:'chartsaccounts',  canActivate: [AuthGuard], component : AccountsComponent },
      // { path:'employees',  canActivate: [AuthGuard], component : EmployeesComponent },
      {
        path: 'basic',
        loadChildren: () =>
          import('./demo/ui-elements/ui-basic/ui-basic.module').then(
            (m) => m.UiBasicModule,
          ),
      },
      {
        path: 'forms',
        loadChildren: () =>
          import('./demo/pages/form-elements/form-elements.module').then(
            (m) => m.FormElementsModule,
          ),
      },
      {
        path: 'tables',
        loadChildren: () =>
          import('./demo/pages/tables/tables.module').then(
            (m) => m.TablesModule,
          ),
      },
      {
        path: 'apexchart',
        loadComponent: () =>
          import('./demo/chart/apex-chart/apex-chart.component'),
      },
      {
        path: 'sample-page',
        loadComponent: () =>
          import('./demo/extra/sample-page/sample-page.component'),
      },
    ],
  },
  {
    path: '',
    component: GuestComponent,
    children: [
      {
        path: 'auth',
        loadChildren: () =>
          import('./demo/pages/authentication/authentication.module').then(
            (m) => m.AuthenticationModule,
          ),
      },
    ],
  },
  // { path: 'sales', loadChildren: () => import('./sales/sales.module').then(m => m.SalesModule) },


];

@NgModule({
  imports: [RouterModule.forRoot(routes, {
    preloadingStrategy: PreloadAllModules
  })],
  exports: [RouterModule],
})
export class AppRoutingModule { }
