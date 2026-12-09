import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { JobworkMaterialreceiptComponent } from './jobwork-materialreceipt/jobwork-materialreceipt.component';
import { AddJobworkMaterialreceiptComponent } from './jobwork-materialreceipt/add-jobwork-materialreceipt/add-jobwork-materialreceipt.component';
import { JobworkMaterialreturnComponent } from './jobwork-materialreturn/jobwork-materialreturn.component';
import { AddJobworkMaterialreturnComponent } from './jobwork-materialreturn/add-jobwork-materialreturn/add-jobwork-materialreturn.component';

import { JobWorkDeliveryComponent } from './job-work-delivery/job-work-delivery.component';
import { AddJobWorkDeliveryComponent } from './job-work-delivery/add-job-work-delivery/add-job-work-delivery.component';
import { JobWorkOrderComponent } from './job-work-order/job-work-order.component';
import { AddJobWorkOrderComponent } from './job-work-order/add-job-work-order/add-job-work-order.component';
import { JobworkConsumptionReportComponent } from './jobwork-consumption-report/jobwork-consumption-report.component';
import { JobworkOutstandingReportComponent } from './jobwork-outstanding-report/jobwork-outstanding-report.component';

const routes: Routes = [
  { path: 'job-work-delivery', component: JobWorkDeliveryComponent },
  { path: 'job-work-delivery/add', component: AddJobWorkDeliveryComponent },
  { path: 'job-work-delivery/edit/:id', component: AddJobWorkDeliveryComponent },

  { path: 'job-work-order', component: JobWorkOrderComponent },
  { path: 'job-work-order/add', component: AddJobWorkOrderComponent },
  { path: 'job-work-order/edit/:id', component: AddJobWorkOrderComponent },

  { path: 'jobwork-materialreceipt', component: JobworkMaterialreceiptComponent },
  { path: 'jobwork-materialreceipt/add', component: AddJobworkMaterialreceiptComponent },
  { path: 'jobwork-materialreturn', component: JobworkMaterialreturnComponent },
  { path: 'jobwork-materialreturn/add', component: AddJobworkMaterialreturnComponent },

  { path: 'jobwork-consumption-report', component: JobworkConsumptionReportComponent },
  { path: 'jobwork-outstanding-report', component: JobworkOutstandingReportComponent },

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class JobworkRoutingModule { }
