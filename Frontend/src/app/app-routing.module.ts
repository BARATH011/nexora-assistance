import { NgModule } from '@angular/core';
import { Routes, RouterModule, PreloadAllModules } from '@angular/router';
import { AdminComponent } from './theme/layout/admin/admin.component';
import { GuestComponent } from './theme/layout/guest/guest.component';
import { UsersComponent } from './masters/users/users.component';
import { BranchComponent } from './masters/branch/branch.component';
import { ItemsComponent } from './masters/items/items.component';
import { AddComponent } from './users/add/add.component';
import { AuthGuard } from './_guard/auth.guard';
import { ItemgroupComponent } from './masters/itemgroup/itemgroup.component';
import { ShippingtypesComponent } from './masters/shippingtypes/shippingtypes.component';
import { DepartmentsComponent } from './masters/departments/departments.component';
import { BusinesspartnerComponent } from './masters/businesspartner/businesspartner.component';
import { UomgroupComponent } from './masters/uomgroup/uomgroup.component';
import { PaymenttermsComponent } from './masters/paymentterms/paymentterms.component';
import { WarehousesComponent } from './masters/warehouses/warehouses.component';
import { AccountsComponent } from './masters/accounts/accounts.component';
import { EmployeesComponent } from './masters/employees/employees.component';
import { TabContentComponent } from './dynamic-tabs/tab-content/tab-content.component';
import { DynamicTabsComponent } from './dynamic-tabs/dynamic-tabs.component';
import { TabsComponent } from './dynamic-tabs/tabs/tabs.component';
import { RedirectGuard } from './_guard/redirect.guard';
import { TabService } from './_services/tab.service';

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
      { path: 'payroll', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./payroll/payroll.module').then(m => m.PayrollModule) },
      { path: 'maintenance', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./maintenance/maintenance.module').then(m => m.MaintenanceModule) },
      { path: 'projectmanage', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./projectmanangement/projectmanangement.module').then(m => m.ProjectmanangementModule) },

      { path: 'dashboard', runGuardsAndResolvers: 'always', canActivate: [AuthGuard, RedirectGuard], canActivateChild: [AuthGuard], loadComponent: () => import('./demo/dashboard/dashboard.component').then(m => m.default) },
      { path: 'sales', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./sales/sales.module').then(m => m.SalesModule) },
      { path: 'purchase', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./purchase/purchase.module').then(m => m.PurchaseModule) },
      { path: 'masters', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./masters/masters.module').then(m => m.MastersModule) },
      { path: 'reports', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./reports/reports.module').then(m => m.ReportsModule) },
      { path: 'finance', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./finance/finance.module').then(m => m.FinanceModule) },
      { path: 'material', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./material/material.module').then(m => m.MaterialModule) },
      { path: 'payments', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./banking/banking.module').then(m => m.BankingModule) },
      { path: 'settings', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./settings/settings.module').then(m => m.SettingsModule) },
      { path: 'approval', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./approval/approval.module').then(m => m.ApprovalModule) },
      { path: 'messages', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./alertmanagement/alertmanagement.module').then(m => m.AlertmanagementModule) },
      { path: 'productions', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./production/production.module').then(m => m.ProductionModule) },
      { path: 'crm', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./crm/crm.module').then(m => m.CrmModule) },
      { path: 'jobwork', runGuardsAndResolvers: 'always', canActivate: [AuthGuard], canActivateChild: [AuthGuard], loadChildren: () => import('./jobwork/jobwork.module').then(m => m.JobworkModule) },
      {
        path: 'sub-contract',
        runGuardsAndResolvers: 'always',
        canActivate: [AuthGuard],
        canActivateChild: [AuthGuard],
        loadChildren: () => import('./sub-contract/sub-contract.module').then(m => m.SubContractModule)
      },
      {
        path: 'quality',
        runGuardsAndResolvers: 'always',
        canActivate: [AuthGuard],
        canActivateChild: [AuthGuard],
        loadChildren: () => import('./quality/quality.module').then(m => m.QualityModule)
      },

      // {
      //   path: 'users',
      //   loadComponent: () => import('./masters/users/users.component'),
      // },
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
