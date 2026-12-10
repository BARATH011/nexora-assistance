import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PurchaseRoutingModule } from './purchase-routing.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { SharedModule } from '../theme/shared/shared.module';
import { RequestComponent } from './request/request.component';
import { QuotationComponent } from './quotation/quotation.component';
import { OrdersComponent } from './orders/orders.component';
import { AddrequestComponent } from './request/addrequest/addrequest.component';
import { AddquoteComponent } from './quotation/addquote/addquote.component';
import { AddorderComponent } from './orders/addorder/addorder.component';
import { FindquoteComponent } from './quotation/findquote/findquote.component';
import { GoodsreceiptComponent } from './goodsreceipt/goodsreceipt.component';
import { AddreceiptComponent } from './goodsreceipt/addreceipt/addreceipt.component';
import { FindorderComponent } from './orders/findorder/findorder.component';
import { EnquiryComponent } from './enquiry/enquiry.component';
import { AddenquiryComponent } from './enquiry/addenquiry/addenquiry.component';
import { AddindentComponent } from './indent/addindent/addindent.component';
import { FindindentComponent } from './indent/findindent/findindent.component';
import { FindenquiryComponent } from './enquiry/findenquiry/findenquiry.component';
import { ViewinvoiceComponent } from './ap-invoice/viewinvoice/viewinvoice.component';
import { ViewquoteComponent } from './quotation/viewquote/viewquote.component';
import { VieworderComponent } from './orders/vieworder/vieworder.component';
import { ViewreceiptComponent } from './goodsreceipt/viewreceipt/viewreceipt.component';
import { ViewcreditComponent } from './creditmemo/viewcredit/viewcredit.component';
import { FindreceiptComponent } from './goodsreceipt/findreceipt/findreceipt.component';
import { AddinvoiceComponent } from './ap-invoice/addinvoice/addinvoice.component';
import { FindinvoiceComponent } from './ap-invoice/findinvoice/findinvoice.component';
import { ViewreturnComponent } from './goodsreturn/viewreturn/viewreturn.component';
import { ViewenquiryComponent } from './enquiry/viewenquiry/viewenquiry.component';
import { IndentComponent } from './indent/indent.component';
import { ComparequoteComponent } from './comparequote/comparequote.component';
import { AddcompareComponent } from './comparequote/addcompare/addcompare.component';
import { GoodsreturnComponent } from './goodsreturn/goodsreturn.component';
import { AddreturnComponent } from './goodsreturn/addreturn/addreturn.component';
import { ApInvoiceComponent } from './ap-invoice/ap-invoice.component';
import { CreditmemoComponent } from './creditmemo/creditmemo.component';
import { AddcreditComponent } from './creditmemo/addcredit/addcredit.component';

import { QuillModule } from 'ngx-quill';
import { FormatOnBlurDirective } from '../_directive/format-on-blur.directive';
import { AdvancePaymentComponent } from './advance-payment/advance-payment.component';
import { AddAdvancePaymentComponent } from './advance-payment/add-advance-payment/add-advance-payment.component';
import { ViewAdvancePaymentComponent } from './advance-payment/view-advance-payment/view-advance-payment.component';
import { ViewComparequoteComponent } from './comparequote/view-comparequote/view-comparequote.component';
import { LandedcostComponent } from './landedcost/landedcost.component';
import { AddLandedcostComponent } from './landedcost/add-landedcost/add-landedcost.component';
import { AddServiceInvoiceComponent } from './service-invoice/add-service-invoice/add-service-invoice.component';
import { PurchaseServiceInvoiceComponent } from './service-invoice/service-invoice.component';
@NgModule({
  declarations: [
    IndentComponent,
    AddindentComponent,
    FindindentComponent,

    EnquiryComponent,
    AddenquiryComponent,
    FindenquiryComponent,

    QuotationComponent,
    AddquoteComponent,
    FindquoteComponent,
    ViewquoteComponent,

    ComparequoteComponent,
    AddcompareComponent,
    ViewComparequoteComponent,

    OrdersComponent,
    AddorderComponent,
    FindorderComponent,
    VieworderComponent,

    ApInvoiceComponent,
    AddinvoiceComponent,
    FindinvoiceComponent,
    ViewinvoiceComponent,

    GoodsreceiptComponent,
    AddreceiptComponent,
    FindreceiptComponent,
    ViewreceiptComponent,

    CreditmemoComponent,
    AddcreditComponent,
    ViewcreditComponent,
    ViewreturnComponent,
    ViewenquiryComponent,

    GoodsreturnComponent,
    AddreturnComponent,

    RequestComponent,
    AddrequestComponent,



    //FormatOnBlurDirective,
    AdvancePaymentComponent,
    AddAdvancePaymentComponent,
    ViewAdvancePaymentComponent,

    LandedcostComponent,
    AddLandedcostComponent,

          PurchaseServiceInvoiceComponent,
    AddServiceInvoiceComponent,

  ],
  imports: [

    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    NgbModule,
    PurchaseRoutingModule,
    QuillModule.forRoot() // Initialize ngx-quill
  ],
  exports: [
    IndentComponent,
    AddindentComponent,

    EnquiryComponent,
    AddenquiryComponent,

    QuotationComponent,
    AddquoteComponent,

    ComparequoteComponent,
    AddcompareComponent,

    OrdersComponent,
    AddorderComponent,

    GoodsreceiptComponent,
    AddreceiptComponent,

    GoodsreturnComponent,
    AddreturnComponent,

    ApInvoiceComponent,
    AddinvoiceComponent,

  
    CreditmemoComponent,
    AddcreditComponent,
    //FormatOnBlurDirective,
  ],
})
export class PurchaseModule { }
