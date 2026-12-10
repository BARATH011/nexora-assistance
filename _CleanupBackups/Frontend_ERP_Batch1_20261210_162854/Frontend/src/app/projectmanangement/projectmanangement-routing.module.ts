import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { JobTransmittalSheetComponent } from './job-transmittal-sheet/job-transmittal-sheet.component';
import { JobCostingComponent } from './job-costing/job-costing.component';
import { AddJobtransmittalComponent } from './job-transmittal-sheet/add-jobtransmittal/add-jobtransmittal.component';
import { AddJobcostingComponent } from './job-costing/add-jobcosting/add-jobcosting.component';
import { JobEstimateComponent } from './job-estimate/job-estimate.component';
import { AddJobestimateComponent } from './job-estimate/add-jobestimate/add-jobestimate.component';
import { JobCostingReportsComponent } from './job-costing-reports/job-costing-reports.component';
import { JobCostingDetailsReportsComponent } from './job-costing-details-reports/job-costing-details-reports.component';

const routes: Routes = [
   { path: 'job-transmittal', component: JobTransmittalSheetComponent },
    { path: 'job-transmittal/add', component: AddJobtransmittalComponent },
    { path: 'job-transmittal/edit/:id', component: AddJobtransmittalComponent },
    { path: 'job-costing', component: JobCostingComponent },
    { path: 'job-costing/add', component: AddJobcostingComponent },
    { path: 'job-costing/edit/:id', component: AddJobcostingComponent },
    { path: 'job-estimates', component: JobEstimateComponent },
    { path: 'job-estimates/add', component: AddJobestimateComponent },
    { path: 'job-estimates/edit/:id', component: AddJobestimateComponent },

    { path: 'job-costing-reports', component: JobCostingReportsComponent },
     { path: 'job-costing-details', component: JobCostingDetailsReportsComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ProjectmanangementRoutingModule { }
