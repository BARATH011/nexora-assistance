import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RequestComponent } from './request/request.component';
import { PurchaseComponent } from './purchase.component';
import { AddrequestComponent } from './request/addrequest/addrequest.component';
import { QuotationComponent } from './quotation/quotation.component';
import { AddquoteComponent } from './quotation/addquote/addquote.component';
import { OrdersComponent } from './orders/orders.component';
import { AddorderComponent } from './orders/addorder/addorder.component';
import { GoodsreceiptComponent } from './goodsreceipt/goodsreceipt.component';
import { AddreceiptComponent } from './goodsreceipt/addreceipt/addreceipt.component';
import { EnquiryComponent } from './enquiry/enquiry.component';
import { AddenquiryComponent } from './enquiry/addenquiry/addenquiry.component';
import { GoodsreturnComponent } from './goodsreturn/goodsreturn.component';
import { AddreturnComponent } from './goodsreturn/addreturn/addreturn.component';
import { ApInvoiceComponent } from './ap-invoice/ap-invoice.component';
import { AddinvoiceComponent } from './ap-invoice/addinvoice/addinvoice.component';
import { IndentComponent } from './indent/indent.component';
import { AddindentComponent } from './indent/addindent/addindent.component';
import { ComparequoteComponent } from './comparequote/comparequote.component';
import { AddcompareComponent } from './comparequote/addcompare/addcompare.component';
import { CreditmemoComponent } from './creditmemo/creditmemo.component';
import { AddcreditComponent } from './creditmemo/addcredit/addcredit.component';
import { UnsavedChangesGuard } from '../_guard/unsaved-changes.guard';
import { AdvancePaymentComponent } from './advance-payment/advance-payment.component';
import { AddAdvancePaymentComponent } from './advance-payment/add-advance-payment/add-advance-payment.component';
import { LandedcostComponent } from './landedcost/landedcost.component';
import { AddLandedcostComponent } from './landedcost/add-landedcost/add-landedcost.component';
import { PurchaseServiceInvoiceComponent } from './service-invoice/service-invoice.component';
import { AddServiceInvoiceComponent } from './service-invoice/add-service-invoice/add-service-invoice.component';
const routes: Routes = [
  { path: '', component: PurchaseComponent },
  { path: 'indent', component: IndentComponent },
  { path: 'indent/add', component: AddindentComponent },
  { path: 'indent/edit/:id', component: AddindentComponent },
  { path: 'request', component: RequestComponent },
  { path: 'request/add', component: AddrequestComponent },
  { path: 'request/edit/:id', component: AddrequestComponent },
  { path: 'enquiry', component: EnquiryComponent },
  { path: 'enquiry/add', component: AddenquiryComponent },
  { path: 'enquiry/edit/:id', component: AddenquiryComponent },
  { path: 'quotation', component: QuotationComponent },
  { path: 'quotation/add', component: AddquoteComponent },
  { path: 'quotation/edit/:id', component: AddquoteComponent },
  { path: 'comparequotation', component: ComparequoteComponent },
  { path: 'comparequotation/add', component: AddcompareComponent },
  { path: 'comparequotation/edit/:id', component: AddcompareComponent },
  { path: 'orders', component: OrdersComponent },
  { path: 'orders/add', component: AddorderComponent },
  { path: 'orders/edit/:id', component: AddorderComponent },
  { path: 'receipt', component: GoodsreceiptComponent },
  { path: 'receipt/add', component: AddreceiptComponent },
  { path: 'receipt/edit/:id', component: AddreceiptComponent },
  { path: 'return', component: GoodsreturnComponent },
  { path: 'return/add', component: AddreturnComponent },
  { path: 'return/edit/:id', component: AddreturnComponent },
  { path: 'invoice', component: ApInvoiceComponent },
  { path: 'invoice/add', component: AddinvoiceComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'invoice/edit/:id', component: AddinvoiceComponent, canDeactivate: [UnsavedChangesGuard] },
  { path: 'creditmemo', component: CreditmemoComponent },
  { path: 'creditmemo/add', component: AddcreditComponent },
  { path: 'creditmemo/edit/:id', component: AddcreditComponent },

   { path: 'advancepay', component: AdvancePaymentComponent },
  { path: 'advancepay/add', component: AddAdvancePaymentComponent },
  { path: 'advancepay/edit/:id', component: AddAdvancePaymentComponent },

    { path: 'serviceinvoice', component: PurchaseServiceInvoiceComponent },
  { path: 'serviceinvoice/add', component: AddServiceInvoiceComponent },
  { path: 'serviceinvoice/edit/:id', component: AddServiceInvoiceComponent },


    { path: 'landedcost', component: LandedcostComponent },
  { path: 'landedcost/add', component: AddLandedcostComponent },
  { path: 'landedcost/edit/:id', component: AddLandedcostComponent },

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class PurchaseRoutingModule { }
