import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SalesComponent } from './sales.component';
import { EnquiryComponent } from './enquiry/enquiry.component';
import { QuotationComponent } from './quotation/quotation.component';
import { AddenquiryComponent } from './enquiry/addenquiry/addenquiry.component';
import { AddquoteComponent } from './quotation/addquote/addquote.component';
import { OrdersComponent } from './orders/orders.component';
import { AddorderComponent } from './orders/addorder/addorder.component';
import { DeliveryComponent } from './delivery/delivery.component';
import { AdddeliveryComponent } from './delivery/adddelivery/adddelivery.component';
import { ReturnrequestComponent } from './returnrequest/returnrequest.component';
import { AddreturnComponent } from './returnrequest/addreturn/addreturn.component';
import { ArInvoiceComponent } from './ar-invoice/ar-invoice.component';
import { AddinvoiceComponent } from './ar-invoice/addinvoice/addinvoice.component';
import { CreditmemoComponent } from './creditmemo/creditmemo.component';
import { AddcreditComponent } from './creditmemo/addcredit/addcredit.component';
import { UnsavedChangesGuard } from '../_guard/unsaved-changes.guard';
import { AddAdvancePaymentComponent } from './advance-payment/add-advance-payment/add-advance-payment.component';
import { FindAdvancePaymentComponent } from './advance-payment/find-advance-payment/find-advance-payment.component';
import { ViewAdvancePaymentComponent } from './advance-payment/view-advance-payment/view-advance-payment.component';
import { AdvancePaymentComponent } from './advance-payment/advance-payment.component';

const routes: Routes = [
  { path: '', component: SalesComponent },
  { path: 'enquiry', component: EnquiryComponent },
  { path: 'enquiry/add', canDeactivate: [UnsavedChangesGuard], component: AddenquiryComponent },
  { path: 'enquiry/edit/:id', canDeactivate: [UnsavedChangesGuard], component: AddenquiryComponent },
  { path: 'quotation', component:QuotationComponent },
  { path: 'quotation/add', canDeactivate: [UnsavedChangesGuard], component: AddquoteComponent },
  { path: 'quotation/edit/:id',  canDeactivate: [UnsavedChangesGuard], component: AddquoteComponent },
  { path: 'orders', component:OrdersComponent },
  { path: 'orders/add', component: AddorderComponent },
  { path: 'orders/edit/:id', component: AddorderComponent },
  { path: 'delivery', component:DeliveryComponent },
  { path: 'delivery/add', component: AdddeliveryComponent },
  { path: 'delivery/edit/:id', component: AdddeliveryComponent },
  { path: 'returnrequest', component:ReturnrequestComponent },
  { path: 'returnrequest/add', component: AddreturnComponent },
  { path: 'returnrequest/edit/:id', component: AddreturnComponent },
  { path: 'invoice', component: ArInvoiceComponent },
  { path: 'invoice/add', component: AddinvoiceComponent },
  { path: 'invoice/edit/:id', component: AddinvoiceComponent },
  { path: 'credit', component: CreditmemoComponent },
  { path: 'credit/add', component: AddcreditComponent },
  { path: 'credit/edit/:id', component: AddcreditComponent },

{ path: 'advance-payment', component: AdvancePaymentComponent },
  { path: 'advance-payment/add', component: AddAdvancePaymentComponent },
   { path: 'advance-payment/edit/:id', component: AddAdvancePaymentComponent },
   
  { path: 'advance-payment/find', component: FindAdvancePaymentComponent },
  { path: 'advance-payment/view/:id', component: ViewAdvancePaymentComponent },
  
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class SalesRoutingModule { }
