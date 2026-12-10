import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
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
import { AddServiceExecutionComponent } from './service-execution/add-service-execution/add-service-execution.component';
import { ServiceExecutionComponent } from './service-execution/service-execution.component';
import { AddSpareRequestComponent } from './spare-request/add-spare-request/add-spare-request.component';
import { SpareRequestComponent } from './spare-request/spare-request.component';
import { ServiceCompletionComponent } from './service-completion/service-completion.component';
import { AddServiceCompletionComponent } from './service-completion/add-service-completion/add-service-completion.component';
import { ServiceFeedbackComponent } from './service-feedback/service-feedback.component';
import { AddServiceFeedbackComponent } from './service-feedback/add-service-feedback/add-service-feedback.component';
import { CustomerComplaintComponent } from './customer-complaint/customer-complaint.component';
import { AddCustomerComplaintComponent } from './customer-complaint/add-customer-complaint/add-customer-complaint.component';
import { CorrectiveActionComponent } from './corrective-action/corrective-action.component';
import { AddCorrectiveActionComponent } from './corrective-action/add-corrective-action/add-corrective-action.component';
import {ViewSpareItemsComponent} from './service-call/spare-items-modal/view-spare-items/view-spare-items.component';
import { AddserviceinvoiceComponent } from './service-invoice/add-service-invoice/add-service-invoice.component';
import { ServiceInvoiceComponent } from './service-invoice/service-invoice.component';
import { PMSComponent } from './pms/pms.component';
import { AddPmsComponent } from './pms/add-pms/add-pms.component';
import { AmcComponent } from './amc/amc.component';
import { AddAmcComponent } from './amc/add-amc/add-amc.component';
import { ViewPmsComponent } from './pms/view-pms/view-pms.component';
import { SpareInvoiceComponent } from './spare-invoice/spare-invoice.component';
import { AddSpareInvoiceComponent } from './spare-invoice/add-spare-invoice/add-spare-invoice.component';
import { ViewSpareInvoiceComponent } from './spare-invoice/view-spare-invoice/view-spare-invoice.component';
import { SpareDeliveryComponent } from './spare-delivery/spare-delivery.component';
import { AddSpareDeliveryComponent } from './spare-delivery/add-spare-delivery/add-spare-delivery.component';

const routes: Routes = [
 { path: 'install-req', component: InstallReqComponent },
{ path: 'install-req/add', component: AddInstallReqComponent },
{ path: 'install-req/edit/:id', component: AddInstallReqComponent },
  { path: 'install-assign', component: InstallAssignComponent },
  { path: 'install-assign/add', component: AddInstallAssignComponent },
  { path: 'install-assign/edit/:id', component: AddInstallAssignComponent },
    { path: 'pre-install-check', component: PreInstallCheckComponent },
  { path: 'pre-install-check/add', component: AddPreInstallCheckComponent },
  { path: 'pre-install-check/edit/:id', component: AddPreInstallCheckComponent },
    { path: 'install-completion', component: InstallCompletionComponent },
  { path: 'install-completion/add', component: AddInstallCompletionComponent },
  { path: 'install-completion/edit/:id', component: AddInstallCompletionComponent },

   { path: 'service-type', component: ServiceTypeComponent },
  { path: 'service-type/add', component: AddServiceTypeComponent
   },
  { path: 'service-type/edit/:id', component: AddServiceTypeComponent },

  { path: 'service-contract', component: ServiceContractComponent },
  { path: 'service-contract/add', component: AddServiceContractComponent
   },
  { path: 'service-contract/edit/:id', component: AddServiceContractComponent },

   { path: 'service-call', component: ServiceCallComponent },
  { path: 'service-call/add', component: AddServiceCallComponent
   },
  { path: 'service-call/edit/:id', component: AddServiceCallComponent },

  { path: 'engineer-allocation', component: EngineerAllocationComponent },
  { path: 'engineer-allocation/add', component: AddEngineerAllocationComponent },
  { path: 'engineer-allocation/edit/:id', component: AddEngineerAllocationComponent },

   { path: 'service/service-execution', component: ServiceExecutionComponent },
  { path: 'service-execution/add', component: AddServiceExecutionComponent },
  { path: 'service-execution/edit/:id', component: AddServiceExecutionComponent },

    { path: 'spare-request', component: SpareRequestComponent },
  { path: 'spare-request/add', component: AddSpareRequestComponent },
  { path: 'spare-request/edit/:id', component: AddSpareRequestComponent },

   { path: 'service-completion', component: ServiceCompletionComponent },
  { path: 'service-completion/add', component: AddServiceCompletionComponent },
  { path: 'service-completion/edit/:id', component: AddServiceCompletionComponent },


  { path: 'service-feedback', component: ServiceFeedbackComponent },
  { path: 'service-feedback/add', component: AddServiceFeedbackComponent },
  { path: 'service-feedback/edit/:id', component: AddServiceFeedbackComponent },

    { path: 'customer-complaint', component: CustomerComplaintComponent },
  { path: 'customer-complaint/add', component: AddCustomerComplaintComponent },
  { path: 'customer-complaint/edit/:id', component: AddCustomerComplaintComponent },

    { path: 'corrective-action', component: CorrectiveActionComponent },
  { path: 'corrective-action/add', component: AddCorrectiveActionComponent },
  { path: 'corrective-action/edit/:id', component: AddCorrectiveActionComponent },

  {path:'service-invoice', component: ServiceInvoiceComponent},
  {path:'service-invoice/add', component: AddserviceinvoiceComponent},
  { path: 'service-invoice/edit/:id', component: AddserviceinvoiceComponent },

    {path:'pms', component: PMSComponent},
  {path:'pms/add', component: AddPmsComponent},
  { path: 'pms/edit/:id', component: AddPmsComponent },

      {path:'amc', component: AmcComponent},
  {path:'amc/add', component: AddAmcComponent},
  { path: 'amc/edit/:id', component: AddAmcComponent },

   {path:'spare-invoice', component: SpareInvoiceComponent},
  {path:'spare-invoice/add', component: AddSpareInvoiceComponent},
  { path: 'spare-invoice/edit/:id', component: AddSpareInvoiceComponent },
  {path:'spare-delivery', component: SpareDeliveryComponent},
  {path:'spare-delivery/add', component: AddSpareDeliveryComponent},
  { path: 'spare-delivery/edit/:id', component: AddSpareDeliveryComponent },


];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ServiceRoutingModule { }