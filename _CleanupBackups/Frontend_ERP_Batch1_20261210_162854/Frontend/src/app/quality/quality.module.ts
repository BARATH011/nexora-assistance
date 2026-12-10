import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { QualityRoutingModule } from './quality-routing.module';

import { InspectionComponent } from './inspection/inspection.component';
import { AddInspectionComponent } from './inspection/add-inspection/add-inspection.component';
import { InwardInspectionComponent } from './inward-inspection/inward-inspection.component';
import { AddInwardInspectionComponent } from './inward-inspection/add-inward-inspection/add-inward-inspection.component';

@NgModule({
  declarations: [
    // InspectionComponent,
    // AddInspectionComponent,
    // InwardInspectionComponent,
    // AddInwardInspectionComponent
  ],
  imports: [
    CommonModule,
    QualityRoutingModule
  ]
})
export class QualityModule { }
