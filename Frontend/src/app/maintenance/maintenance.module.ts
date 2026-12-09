import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';

import { MaintenanceRoutingModule } from './maintenance-routing.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../theme/shared/shared.module';
import { VehicleComponent } from './vehicle/vehicle.component';
import { CategoryComponent } from './category/category.component';
import { MaintenancePlanComponent } from './maintenance-plan/maintenance-plan.component';
import { FuelDistributionComponent } from './fuel-distribution/fuel-distribution.component';
import { JobCardComponent } from './job-card/job-card.component';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { MaintenanceCarriedoutComponent } from './maintenance-carriedout/maintenance-carriedout.component';
import { AddMplanComponent } from './maintenance-plan/add-mplan/add-mplan.component';
import { AddMcarriedoutComponent } from './maintenance-carriedout/add-mcarriedout/add-mcarriedout.component';
import { AddJobCardComponent } from './job-card/add-job-card/add-job-card.component';
import { AddDistributionComponent } from './fuel-distribution/add-distribution/add-distribution.component';
import { LogSheetComponent } from './log-sheet/log-sheet.component';
import { AddLogSheetComponent } from './log-sheet/add-log-sheet/add-log-sheet.component';
import { MobilizationComponent } from './mobilization/mobilization.component';
import { AddMobilizationComponent } from './mobilization/add-mobilization/add-mobilization.component';
import { TankerFuelTransferComponent } from './tanker-fuel-transfer/tanker-fuel-transfer.component';
import { AddTankerFuelComponent } from './tanker-fuel-transfer/add-tanker-fuel/add-tanker-fuel.component';
import { ViewTrankerFuelComponent } from './tanker-fuel-transfer/view-tranker-fuel/view-tranker-fuel.component';
import { FuelSummaryReportsComponent } from './fuel-summary-reports/fuel-summary-reports.component';


@NgModule({
  declarations: [
    CategoryComponent,
    VehicleComponent,
    MaintenancePlanComponent,
    AddMplanComponent,
    MaintenanceCarriedoutComponent,
    AddMcarriedoutComponent,
    JobCardComponent,
    AddJobCardComponent,
    LogSheetComponent,
    AddLogSheetComponent,
    MobilizationComponent,
    AddMobilizationComponent,
    FuelDistributionComponent,
    AddDistributionComponent,
    TankerFuelTransferComponent,
    AddTankerFuelComponent,
    //ViewTrankerFuelComponent,
    FuelSummaryReportsComponent,
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    NgbModule,
    MaintenanceRoutingModule
  ],
  exports: [
    CategoryComponent,
    VehicleComponent,
    MaintenancePlanComponent,
    AddMplanComponent,
    MaintenanceCarriedoutComponent,
    AddMcarriedoutComponent,
    JobCardComponent,
    AddJobCardComponent,
    LogSheetComponent,
    AddLogSheetComponent,
    MobilizationComponent,
    AddMobilizationComponent,
    FuelDistributionComponent,
    AddDistributionComponent,
    TankerFuelTransferComponent,
    AddTankerFuelComponent,
    //ViewTrankerFuelComponent,
    FuelSummaryReportsComponent
  ]
})
export class MaintenanceModule { }
