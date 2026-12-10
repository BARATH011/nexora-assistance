import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { BillOfMaterialsComponent } from './bill-of-materials/bill-of-materials.component';
import { AddbomComponent } from './bill-of-materials/addbom/addbom.component';
import { WorkorderGenerationComponent } from './workorder-generation/workorder-generation.component';
import { WorkorderComponent } from './workorder/workorder.component';
import { MonthlyPlanComponent } from './monthly-plan/monthly-plan.component';
import { DailyPlanComponent } from './daily-plan/daily-plan.component';
import { MaterialRequistionComponent } from './material-requistion/material-requistion.component';
import { ProductionIndentComponent } from './production-indent/production-indent.component';
import { MaterialIssueComponent } from './material-issue/material-issue.component';
import { AddmissueComponent } from './material-issue/addmissue/addmissue.component';
import { AddmrComponent } from './material-requistion/addmr/addmr.component';
import { AddpindentComponent } from './production-indent/addpindent/addpindent.component';
import { AddDailyplanComponent } from './daily-plan/add-dailyplan/add-dailyplan.component';
import { AddMonthlyplanComponent } from './monthly-plan/add-monthlyplan/add-monthlyplan.component';
import { AddWoComponent } from './workorder/add-wo/add-wo.component';
import { AddWogComponent } from './workorder-generation/add-wog/add-wog.component';
import { WipComponent } from './wip/wip.component';
import { AddWipComponent } from './wip/add-wip/add-wip.component';
import { ItemConversionComponent } from './item-conversion/item-conversion.component';
import { AddItemConversionComponent } from './item-conversion/add-item-conversion/add-item-conversion.component';
import { RejectionEntryComponent } from './rejection-entry/rejection-entry.component';
import { AddRejectionComponent } from './rejection-entry/add-rejection/add-rejection.component';

const routes: Routes = [
  { path: 'bom', component: BillOfMaterialsComponent },
  { path: 'bom/add', component: AddbomComponent },
  { path: 'bom/edit/:id', component: AddbomComponent },
  { path: 'wog', component: WorkorderGenerationComponent },
  { path: 'wog/add', component: AddWogComponent },
  { path: 'wog/edit/:id', component: AddWogComponent },
  { path: 'wo', component: WorkorderComponent },
  { path: 'wo/add', component: AddWoComponent },
  { path: 'wo/edit/:id', component: AddWoComponent },
  { path: 'monthly-plan', component: MonthlyPlanComponent },
  { path: 'monthly-plan/add', component: AddMonthlyplanComponent },
  { path: 'monthly-plan/edit/:id', component: AddMonthlyplanComponent },
  { path: 'daily-plan', component: DailyPlanComponent },
  { path: 'daily-plan/add', component: AddDailyplanComponent },
  { path: 'daily-plan/edit/:id', component: AddDailyplanComponent },
  { path: 'mr-general', component: MaterialRequistionComponent },
  { path: 'mr-general/add', component: AddmrComponent },
  { path: 'mr-general/edit/:id', component: AddmrComponent },
  { path: 'mr-production', component: ProductionIndentComponent },
  { path: 'mr-production/add', component: AddpindentComponent },
  { path: 'mr-production/edit/:id', component: AddpindentComponent },
  { path: 'material-issue', component: MaterialIssueComponent },
  { path: 'material-issue/add', component: AddmissueComponent },
  { path: 'material-issue/edit/:id', component: AddmissueComponent },

  { path: 'wip', component: WipComponent },
  { path: 'wip/add', component: AddWipComponent },
  { path: 'wip/edit/:id', component: AddWipComponent },

  { path: 'item-conversion', component: ItemConversionComponent },
  { path: 'item-conversion/add', component: AddItemConversionComponent },
  { path: 'item-conversion/edit/:id', component: AddItemConversionComponent },
  { path: 'rejection-entry', component: RejectionEntryComponent },
  { path: 'rejection-entry/add', component: AddRejectionComponent },
  { path: 'rejection-entry/edit/:id', component: AddRejectionComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ProductionRoutingModule { }
