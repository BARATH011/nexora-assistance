import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';

import { ServiceRoutingModule } from './service-routing.module';
import { SharedModule } from '../theme/shared/shared.module';
import { InstallReqComponent } from './install-req/install-req.component';
import { AddInstallReqComponent } from './install-req/add-install-req/add-install-req.component';
import { InstallAssignComponent } from './install-assign/install-assign.component';
import { AddInstallAssignComponent } from './install-assign/add-install-assign/add-install-assign.component';
import { PreInstallCheckComponent } from './pre-install-check/pre-install-check.component';
import { AddPreInstallCheckComponent } from './pre-install-check/add-pre-install-check/add-pre-install-check.component';
import { InstallCompletionComponent } from './install-completion/install-completion.component';
import { AddInstallCompletionComponent } from './install-completion/add-install-completion/add-install-completion.component';
import { ServiceTypeComponent } from './service-type/service-type.component';
import { AddServiceTypeComponent } from './service-type/add-service-type/add-service-type.component';
import { ServiceContractComponent } from './service-contract/service-contract.component';
import { AddServiceContractComponent } from './service-contract/add-service-contract/add-service-contract.component';
import { ServiceCallComponent } from './service-call/service-call.component';
import { AddServiceCallComponent } from './service-call/add-service-call/add-service-call.component';
import { EngineerAllocationComponent } from './engineer-allocation/engineer-allocation.component';
import { AddEngineerAllocationComponent } from './engineer-allocation/add-engineer-allocation/add-engineer-allocation.component';
import { ServiceExecutionComponent } from './service-execution/service-execution.component';
import { AddServiceExecutionComponent } from './service-execution/add-service-execution/add-service-execution.component';
import { SpareRequestComponent } from './spare-request/spare-request.component';
import { AddSpareRequestComponent } from './spare-request/add-spare-request/add-spare-request.component';
import { ServiceCompletionComponent } from './service-completion/service-completion.component';
import { AddServiceCompletionComponent } from './service-completion/add-service-completion/add-service-completion.component';
import { ServiceFeedbackComponent } from './service-feedback/service-feedback.component';
import { AddServiceFeedbackComponent } from './service-feedback/add-service-feedback/add-service-feedback.component';
import { CustomerComplaintComponent } from './customer-complaint/customer-complaint.component';
import { AddCustomerComplaintComponent } from './customer-complaint/add-customer-complaint/add-customer-complaint.component';
import { CorrectiveActionComponent } from './corrective-action/corrective-action.component';
import { AddCorrectiveActionComponent } from './corrective-action/add-corrective-action/add-corrective-action.component';
import { FindInstallReqComponent } from './install-req/find-install-req/find-install-req.component';
import { FindInstallAssignComponent } from './install-assign/find-install-assign/find-install-assign.component';
import { FindEngineerAllocationComponent } from './engineer-allocation/find-engineer-allocation/find-engineer-allocation.component';
import { FindServiceCallComponent } from './service-call/find-service-call/find-service-call.component';
import { FindServiceExecutionComponent } from './service-execution/find-service-execution/find-service-execution.component';
import { FindServiceCompletionComponent } from './service-completion/find-service-completion/find-service-completion.component';
import { FindCustomerComplaintComponent } from './customer-complaint/find-customer-complaint/find-customer-complaint.component';
import { FindServiceContractComponent } from './service-contract/find-service-contract/find-service-contract.component';
import { ViewInstallReqComponent } from './install-req/view-install-req/view-install-req.component';
import { ViewInstallAssignComponent } from './install-assign/view-install-assign/view-install-assign.component';
import { ViewPreInstallCheckComponent } from './pre-install-check/view-pre-install-check/view-pre-install-check.component';
import { ViewInstallCompletionComponent } from './install-completion/view-install-completion/view-install-completion.component';
import { ViewServiceContractComponent } from './service-contract/view-service-contract/view-service-contract.component';
import { ViewServiceCallComponent } from './service-call/view-service-call/view-service-call.component';
import { ViewServiceExecutionComponent } from './service-execution/view-service-execution/view-service-execution.component';
import { ViewEngineerAllocationComponent } from './engineer-allocation/view-engineer-allocation/view-engineer-allocation.component';
import { ViewSpareRequestComponent } from './spare-request/view-spare-request/view-spare-request.component';
import { ViewServiceCompletionComponent } from './service-completion/view-service-completion/view-service-completion.component';
import { ViewServiceFeedbackComponent } from './service-feedback/view-service-feedback/view-service-feedback.component';
import { ViewCustomerComplaintComponent } from './customer-complaint/view-customer-complaint/view-customer-complaint.component';
import { ViewCorrectiveActionComponent } from './corrective-action/view-corrective-action/view-corrective-action.component';
import { FindInstallCompletionComponent } from './install-completion/find-install-completion/find-install-completion.component';
// import { AddInstallAssignComponent } from './install-assign/add-install-assign/add-install-assign.component';
import {ViewSpareItemsComponent} from './service-call/spare-items-modal/view-spare-items/view-spare-items.component';
import { AddserviceinvoiceComponent } from './service-invoice/add-service-invoice/add-service-invoice.component';
import { ServiceInvoiceComponent } from './service-invoice/service-invoice.component';
import { FindServiceInvoiceComponent } from './service-invoice/find-service-invoice/find-service-invoice.component';
import { PMSComponent } from './pms/pms.component';
import { AddPmsComponent } from './pms/add-pms/add-pms.component';
import { ViewPmsComponent } from './pms/view-pms/view-pms.component';
import { FindPmsComponent } from './pms/find-pms/find-pms.component';
import { AmcComponent } from './amc/amc.component';
import { AddAmcComponent } from './amc/add-amc/add-amc.component';
import { FindAmcComponent } from './amc/find-amc/find-amc.component';
import { ViewAmcComponent } from './amc/view-amc/view-amc.component';
import { SpareInvoiceComponent } from './spare-invoice/spare-invoice.component';
import { AddSpareInvoiceComponent } from './spare-invoice/add-spare-invoice/add-spare-invoice.component';
import { ViewSpareInvoiceComponent } from './spare-invoice/view-spare-invoice/view-spare-invoice.component';
import { SpareDeliveryComponent } from './spare-delivery/spare-delivery.component';
import { AddSpareDeliveryComponent } from './spare-delivery/add-spare-delivery/add-spare-delivery.component';
import { FindSpareDeliveryComponent } from './spare-delivery/find-spare-delivery/find-spare-delivery.component';


@NgModule({
  declarations: [InstallReqComponent, AddInstallReqComponent,  InstallAssignComponent, AddInstallAssignComponent,
    PreInstallCheckComponent, AddPreInstallCheckComponent, InstallCompletionComponent, AddInstallCompletionComponent, ServiceTypeComponent,
    AddServiceTypeComponent, ServiceContractComponent, AddServiceContractComponent, ServiceCallComponent,
    AddServiceCallComponent, EngineerAllocationComponent, AddEngineerAllocationComponent,
    ServiceExecutionComponent, AddServiceExecutionComponent,
   SpareRequestComponent, AddSpareRequestComponent,
   ServiceCompletionComponent, AddServiceCompletionComponent,
   ServiceFeedbackComponent, AddServiceFeedbackComponent,PMSComponent,FindPmsComponent,
   CustomerComplaintComponent, AddCustomerComplaintComponent,
   CorrectiveActionComponent, AddCorrectiveActionComponent,
   FindInstallReqComponent, FindInstallAssignComponent,ViewPmsComponent,AddPmsComponent,
   FindEngineerAllocationComponent, FindServiceCallComponent, FindServiceExecutionComponent,
   FindServiceCompletionComponent, FindCustomerComplaintComponent, FindServiceContractComponent,
   ViewInstallReqComponent, ViewInstallAssignComponent, ViewPreInstallCheckComponent,
   ViewInstallCompletionComponent, ViewServiceContractComponent,
   ViewServiceCallComponent, ViewServiceExecutionComponent,
   ViewEngineerAllocationComponent, ViewSpareRequestComponent,
   ViewServiceCompletionComponent, ViewServiceFeedbackComponent,
   ViewCustomerComplaintComponent, ViewCorrectiveActionComponent,FindInstallCompletionComponent,ViewSpareItemsComponent,
   AddserviceinvoiceComponent,ServiceInvoiceComponent,AmcComponent,AddAmcComponent,FindAmcComponent,
   ViewAmcComponent,SpareInvoiceComponent,AddSpareInvoiceComponent,ViewSpareInvoiceComponent,FindServiceInvoiceComponent,
   SpareDeliveryComponent,AddSpareDeliveryComponent,FindSpareDeliveryComponent,

  ],
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    NgbModule,
    SharedModule,
    ServiceRoutingModule,
  ],
})
export class ServiceModule {}
