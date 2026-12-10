import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MaintenancePlanComponent } from './maintenance-plan/maintenance-plan.component';
import { MaintenanceCarriedoutComponent } from './maintenance-carriedout/maintenance-carriedout.component';
import { JobCardComponent } from './job-card/job-card.component';
import { LogSheetComponent } from './log-sheet/log-sheet.component';
import { MobilizationComponent } from './mobilization/mobilization.component';
import { FuelDistributionComponent } from './fuel-distribution/fuel-distribution.component';
import { AddMplanComponent } from './maintenance-plan/add-mplan/add-mplan.component';
import { AddMcarriedoutComponent } from './maintenance-carriedout/add-mcarriedout/add-mcarriedout.component';
import { AddJobCardComponent } from './job-card/add-job-card/add-job-card.component';
import { AddLogSheetComponent } from './log-sheet/add-log-sheet/add-log-sheet.component';
import { AddMobilizationComponent } from './mobilization/add-mobilization/add-mobilization.component';
import { AddDistributionComponent } from './fuel-distribution/add-distribution/add-distribution.component';
import { VehicleComponent } from './vehicle/vehicle.component';
import { PmChecklistComponent } from './pm-checklist/pm-checklist.component';
import { AddVehicleComponent } from './vehicle/add-vehicle/add-vehicle.component';
import { AddChecklistComponent } from './pm-checklist/add-checklist/add-checklist.component';
import { CategoryComponent } from './category/category.component';
import { AddCategoryComponent } from './category/add-category/add-category.component';
import { ActivityComponent } from './activity/activity.component';
import { AddActivityComponent } from './activity/add-activity/add-activity.component';
import { FleetHistoryReportsComponent } from './fleet-history-reports/fleet-history-reports.component';
import { UnsavedChangesGuard } from '../_guard/unsaved-changes.guard';
import { VehicleEquipmentReportsComponent } from './vehicle-equipment-reports/vehicle-equipment-reports.component';
import { FleetHistorydetailsReportsComponent } from './fleet-historydetails-reports/fleet-historydetails-reports.component';
import { TankerFuelTransferComponent } from './tanker-fuel-transfer/tanker-fuel-transfer.component';
import { AddTankerFuelComponent } from './tanker-fuel-transfer/add-tanker-fuel/add-tanker-fuel.component';
import { FuelSummaryReportsComponent } from './fuel-summary-reports/fuel-summary-reports.component';
import { JobacardSheetComponent } from './jobacard-sheet/jobacard-sheet.component';
import { MaintenancecarriedSheetComponent } from './maintenancecarried-sheet/maintenancecarried-sheet.component';
import { JobcardDetailsReportsComponent } from './jobcard-details-reports/jobcard-details-reports.component';

const routes: Routes = [
  { path: 'maintenance-plan', component: MaintenancePlanComponent },
  { path: 'maintenance-plan/add', component: AddMplanComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'maintenance-plan/edit/:id', component: AddMplanComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'maintenance-carried', component: MaintenanceCarriedoutComponent },
  { path: 'maintenance-carried/add', component: AddMcarriedoutComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'maintenance-carried/edit/:id', component: AddMcarriedoutComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'job-card', component: JobCardComponent },
  { path: 'job-card/add', component: AddJobCardComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'job-card/edit/:id', component: AddJobCardComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'log-sheet', component: LogSheetComponent },
  { path: 'log-sheet/add', component: AddLogSheetComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'log-sheet/edit/:id', component: AddLogSheetComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'mobilization', component: MobilizationComponent },
  { path: 'mobilization/add', component: AddMobilizationComponent, canDeactivate: [UnsavedChangesGuard]  },
  { path: 'mobilization/edit/:id', component: AddMobilizationComponent, canDeactivate: [UnsavedChangesGuard]  },
  { path: 'fuel-distribution', component: FuelDistributionComponent },
  { path: 'fuel-distribution/add', component: AddDistributionComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'fuel-distribution/edit/:id', component: AddDistributionComponent, canDeactivate: [UnsavedChangesGuard] },

  { path: 'tanker-fuel-transfer', component: TankerFuelTransferComponent },
  { path: 'tanker-fuel-transfer/add', component: AddTankerFuelComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'tanker-fuel-transfer/edit/:id', component: AddTankerFuelComponent, canDeactivate: [UnsavedChangesGuard] },

   ,
      ,

  { path: 'vehicles', component: VehicleComponent },
  { path: 'vehicles/add', component: AddVehicleComponent },
  { path: 'vehicles/edit/:id', component: AddVehicleComponent },
  { path: 'pm-checklist', component: PmChecklistComponent },
  { path: 'pm-checklist/add', component: AddChecklistComponent },
  { path: 'pm-checklist/edit/:id', component: AddChecklistComponent },

  { path: 'category', component: CategoryComponent },
  { path: 'category/add', component: AddCategoryComponent },
  { path: 'category/edit/:id', component: AddCategoryComponent },
  { path: 'activity', component: ActivityComponent },
  { path: 'activity/add', component: AddActivityComponent },
  { path: 'activity/edit/:id', component: AddActivityComponent },

  { path: 'fleet-history-reports', component: FleetHistoryReportsComponent },
  { path: 'vehicle-equipment-reports', component: VehicleEquipmentReportsComponent },
  { path: 'fleet-details-reports', component: FleetHistorydetailsReportsComponent },
  { path: 'fuel-summary-reports', component: FuelSummaryReportsComponent },

  { path: 'jobcard-sheet', component: JobacardSheetComponent },
  { path: 'maintenancecarried-sheet', component: MaintenancecarriedSheetComponent },
  { path: 'jobcard-details-reports', component: JobcardDetailsReportsComponent },
  
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MaintenanceRoutingModule { }
