import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MreceiptComponent } from './mreceipt/mreceipt.component';
import { AddreceiptComponent } from './mreceipt/addreceipt/addreceipt.component';
import { IssueComponent } from './issue/issue.component';
import { AddissueComponent } from './issue/addissue/addissue.component';
import { TransferComponent } from './transfer/transfer.component';
import { AddtransferComponent } from './transfer/addtransfer/addtransfer.component';
import { TransferRequestComponent } from './transfer-request/transfer-request.component';
import { AddrequestComponent } from './transfer-request/addrequest/addrequest.component';
import { CustomerReceiptComponent } from './customer-receipt/customer-receipt.component';
import { AddCreceiptComponent } from './customer-receipt/add-creceipt/add-creceipt.component';

const routes: Routes = [
  { path: 'receipt', component: MreceiptComponent },
  { path: 'receipt/add', component: AddreceiptComponent },
  { path: 'receipt/edit/:id', component: AddreceiptComponent },
  { path: 'issue', component: IssueComponent },
  { path: 'issue/add', component: AddissueComponent },
  { path: 'issue/edit/:id', component: AddissueComponent },
  { path: 'transfer', component: TransferComponent },
  { path: 'transfer/add', component: AddtransferComponent },
  { path: 'transfer/edit/:id', component: AddtransferComponent },
  { path: 'transfer-request', component: TransferRequestComponent },
  { path: 'transfer-request/add', component: AddrequestComponent },
  { path: 'transfer-request/edit/:id', component: AddrequestComponent },

   { path: 'customer-receipt', component: CustomerReceiptComponent },
  { path: 'customer-receipt/add', component: AddCreceiptComponent },
  { path: 'customer-receipt/edit/:id', component: AddCreceiptComponent },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MaterialRoutingModule { }
