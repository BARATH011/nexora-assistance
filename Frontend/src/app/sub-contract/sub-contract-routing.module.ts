import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { JobOrderComponent } from './job-order/job-order.component';
import { AddJobOrderComponent } from './job-order/add-job-order/add-job-order.component';
import { JoborderAmendmentComponent } from './joborder-amendment/joborder-amendment.component';
import { AddJobOrderAmendmentComponent } from './joborder-amendment/add-job-order-amendment/add-job-order-amendment.component';
import { JobOrderDcComponent } from './job-order-dc/job-order-dc.component';
import { AddJobOrderDcComponent } from './job-order-dc/add-job-order-dc/add-job-order-dc.component';

// import { MaterialIssueComponent } from './material-issue/material-issue.component';
// import { JobOrderDcComponent } from './job-order-dc/job-order-dc.component';
// import { GrnComponent } from './grn/grn.component';
// import { JobWorkBillComponent } from './job-work-bill/job-work-bill.component';
// import { MaterialReturnComponent } from './material-return/material-return.component';
// import { StockSummaryComponent } from './stock-summary/stock-summary.component';

const routes: Routes = [
  { path: 'job-order', component: JobOrderComponent },
  { path: 'job-order/add', component: AddJobOrderComponent },
  { path: 'job-order/edit', component: AddJobOrderComponent },
  { path: 'joborder-amendment', component: JoborderAmendmentComponent },
  { path: 'joborder-amendment/add', component: AddJobOrderAmendmentComponent },
   { path: 'job-order-dc', component: JobOrderDcComponent },
  { path: 'job-order-dc/add', component: AddJobOrderDcComponent },
   { path: 'job-order-dc/edit', component: AddJobOrderDcComponent },
  // { path: 'material-issue', component: MaterialIssueComponent },
  // { path: 'job-order-dc', component: JobOrderDcComponent },
  // { path: 'grn', component: GrnComponent },
  // { path: 'job-work-bill', component: JobWorkBillComponent },
  // { path: 'material-return', component: MaterialReturnComponent },
  // { path: 'stock-summary', component: StockSummaryComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class SubContractRoutingModule { }
