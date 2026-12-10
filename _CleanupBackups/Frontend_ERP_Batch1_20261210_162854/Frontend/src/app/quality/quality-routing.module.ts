import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { InspectionComponent } from './inspection/inspection.component';
import { AddInspectionComponent } from './inspection/add-inspection/add-inspection.component';
import { InwardInspectionComponent } from './inward-inspection/inward-inspection.component';
import { AddInwardInspectionComponent } from './inward-inspection/add-inward-inspection/add-inward-inspection.component';
import { ParameterComponent } from './masters/parameter/parameter.component';
import { ControlplanComponent } from './masters/controlplan/controlplan.component';
import { AddControlPlanComponent } from './masters/controlplan/add-control-plan/add-control-plan.component';

const routes: Routes = [
  { path: 'inspection', component: InspectionComponent },
  { path: 'inspection/add', component: AddInspectionComponent },
  { path: 'inward-inspection', component: InwardInspectionComponent },
  { path: 'inward-inspection/add', component: AddInwardInspectionComponent },
  { path: 'parameter', component: ParameterComponent },
  { path: 'controlplan', component: ControlplanComponent },
  { path: 'controlplan/add', component: AddControlPlanComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class QualityRoutingModule { }
