import { CUSTOM_ELEMENTS_SCHEMA, NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { QuillModule } from 'ngx-quill';
import { SalesRoutingModule } from './sales-routing.module';
import { SalesComponent } from './sales.component';
import { AddenquiryComponent } from './enquiry/addenquiry/addenquiry.component';
import { SharedModule } from '../theme/shared/shared.module';
import { DateFormatPipe } from '../_pipe/date-format.pipe';
import { EnquiryComponent } from './enquiry/enquiry.component';
import { AddquoteComponent } from './quotation/addquote/addquote.component';
import { AddorderComponent } from './orders/addorder/addorder.component';
import { FindenquiryComponent } from './enquiry/findenquiry/findenquiry.component';
import { FindquoteComponent } from './quotation/findquote/findquote.component';
import { AdddeliveryComponent } from './delivery/adddelivery/adddelivery.component';
import { FindorderComponent } from './orders/findorder/findorder.component';
import { ItemstableComponent } from './itemstable/itemstable.component';
import { FinddeliveryComponent } from './delivery/finddelivery/finddelivery.component';
import { ViewinvoiceComponent } from './ar-invoice/viewinvoice/viewinvoice.component';
import { ViewdeliveryComponent } from './delivery/viewdelivery/viewdelivery.component';
import { ViewcreditComponent } from './creditmemo/viewcredit/viewcredit.component';
import { ViewquoteComponent } from './quotation/viewquote/viewquote.component';
import { VieworderComponent } from './orders/vieworder/vieworder.component';
import { ViewenquiryComponent } from './enquiry/viewenquiry/viewenquiry.component';
import { ViewreturnComponent } from './returnrequest/viewreturn/viewreturn.component';
import { FindInvoiceComponent } from './ar-invoice/find-invoice/find-invoice.component';
import { FindSalesOrderComponent } from './orders/find-sales-order/find-sales-order.component';
import { QuotationComponent } from './quotation/quotation.component';
import { OrdersComponent } from './orders/orders.component';
import { DeliveryComponent } from './delivery/delivery.component';
import { ReturnrequestComponent } from './returnrequest/returnrequest.component';
import { AddreturnComponent } from './returnrequest/addreturn/addreturn.component';
import { ArInvoiceComponent } from './ar-invoice/ar-invoice.component';
import { AddinvoiceComponent } from './ar-invoice/addinvoice/addinvoice.component';
import { CreditmemoComponent } from './creditmemo/creditmemo.component';
import { AddcreditComponent } from './creditmemo/addcredit/addcredit.component';
import { FormatOnBlurDirective } from '../_directive/format-on-blur.directive';
import { AdvancePaymentComponent } from './advance-payment/advance-payment.component';
import { AddAdvancePaymentComponent } from './advance-payment/add-advance-payment/add-advance-payment.component';
import { FindAdvancePaymentComponent } from './advance-payment/find-advance-payment/find-advance-payment.component';
import { ViewAdvancePaymentComponent } from './advance-payment/view-advance-payment/view-advance-payment.component';
@NgModule({
  declarations: [
    EnquiryComponent,
    AddenquiryComponent,
    FindenquiryComponent,

    QuotationComponent,
    AddquoteComponent,
    FindquoteComponent,

    OrdersComponent,
    AddorderComponent,
    FindorderComponent,

    DeliveryComponent,
    AdddeliveryComponent,
    FinddeliveryComponent,

    ReturnrequestComponent,
    AddreturnComponent,
    ViewreturnComponent,

    ArInvoiceComponent,
    AddinvoiceComponent,
    FindInvoiceComponent,
    ViewinvoiceComponent,

    AdvancePaymentComponent,
    AddAdvancePaymentComponent,
    FindAdvancePaymentComponent,
    ViewAdvancePaymentComponent,

    CreditmemoComponent,
    AddcreditComponent,
    

    SalesComponent,
    //EnquiryComponent ,
    //AddenquiryComponent,
    ViewdeliveryComponent,
    ViewcreditComponent,
    ViewquoteComponent,
    VieworderComponent,
    ViewenquiryComponent,
    ViewreturnComponent,
    FinddeliveryComponent,
    FindenquiryComponent,
    FindquoteComponent,
    FindorderComponent,
    FindSalesOrderComponent,
    ItemstableComponent,
 
    //DateFormatPipe 
    //FormatOnBlurDirective,
  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    SharedModule,
    NgbModule,
    SalesRoutingModule,
      QuillModule.forRoot()
  ],
  exports: [
    EnquiryComponent,
    AddenquiryComponent,
   
    QuotationComponent,
    AddquoteComponent,
   
    OrdersComponent,
    AddorderComponent,
   
    DeliveryComponent,
    AdddeliveryComponent,
   
    ReturnrequestComponent,
    AddreturnComponent,
    
    ArInvoiceComponent,
    AddinvoiceComponent,
   
    CreditmemoComponent,
    AddcreditComponent,
  
    //DateFormatPipe // Export the custom pipe if you need it in other modules
    //FormatOnBlurDirective,
  ]
})
export class SalesModule { }
