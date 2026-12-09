import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';



import { JobworkRoutingModule } from './jobwork-routing.module';
import { ViewJobworkMaterialreceiptComponent } from './jobwork-materialreceipt/view-jobwork-materialreceipt/view-jobwork-materialreceipt.component';
import { ViewJobworkMaterialreturnComponent } from './jobwork-materialreturn/view-jobwork-materialreturn/view-jobwork-materialreturn.component';
import { FindJobWorkOrderComponent } from './job-work-order/find-job-work-order/find-job-work-order.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '../theme/shared/shared.module';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { QuillModule } from 'ngx-quill';
import { JobWorkOrderComponent } from './job-work-order/job-work-order.component';
import { AddJobWorkOrderComponent } from './job-work-order/add-job-work-order/add-job-work-order.component';
import { JobworkMaterialreceiptComponent } from './jobwork-materialreceipt/jobwork-materialreceipt.component';
import { AddJobworkMaterialreceiptComponent } from './jobwork-materialreceipt/add-jobwork-materialreceipt/add-jobwork-materialreceipt.component';
import { JobworkOutstandingReportComponent } from './jobwork-outstanding-report/jobwork-outstanding-report.component';
import { JobworkConsumptionReportComponent } from './jobwork-consumption-report/jobwork-consumption-report.component';


@NgModule({
  declarations: [
    // JobWorkOrderComponent,
    // AddJobWorkOrderComponent,
    JobworkOutstandingReportComponent,
    JobworkConsumptionReportComponent,
    JobworkMaterialreceiptComponent,
    AddJobworkMaterialreceiptComponent,
    ViewJobworkMaterialreceiptComponent,
    ViewJobworkMaterialreturnComponent,
    FindJobWorkOrderComponent],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    JobworkRoutingModule,
    NgbModule,
    QuillModule.forRoot()
  ]
})
export class JobworkModule { }
