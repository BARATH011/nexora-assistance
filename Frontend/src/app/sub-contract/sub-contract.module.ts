import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';

import { SubContractRoutingModule } from './sub-contract-routing.module';
import { SharedModule } from '../theme/shared/shared.module';
import { JobOrderComponent } from './job-order/job-order.component';
import { AddJobOrderComponent } from './job-order/add-job-order/add-job-order.component';
import { JoborderAmendmentComponent } from './joborder-amendment/joborder-amendment.component';
import { FindComponentRoutingComponent } from './job-order/find-component-routing/find-component-routing.component';
import { FindJobOrderComponent } from './joborder-amendment/find-job-order/find-job-order.component';
import { JobOrderDcComponent } from './job-order-dc/job-order-dc.component';


// import { MaterialIssueComponent } from './material-issue/material-issue.component';
// import { JobOrderDcComponent } from './job-order-dc/job-order-dc.component';
// import { GrnComponent } from './grn/grn.component';
// import { JobWorkBillComponent } from './job-work-bill/job-work-bill.component';
// import { MaterialReturnComponent } from './material-return/material-return.component';
// import { StockSummaryComponent } from './stock-summary/stock-summary.component';

@NgModule({
  declarations: [
    JobOrderComponent,
    JoborderAmendmentComponent,
    FindComponentRoutingComponent,
    FindJobOrderComponent,
    JobOrderDcComponent
    // MaterialIssueComponent,
    // JobOrderDcComponent,
    // GrnComponent,
    // JobWorkBillComponent,
    // MaterialReturnComponent,
    // StockSummaryComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    NgbModule,
    SharedModule,
    SubContractRoutingModule
  ]
})
export class SubContractModule { }
