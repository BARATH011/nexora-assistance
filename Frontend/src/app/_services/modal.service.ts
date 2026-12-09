import {
  ApplicationRef,
  ComponentFactoryResolver,
  Injectable,
  Injector,
} from '@angular/core';

import {
  Component,
  OnInit,
  Input,
  Output,
  EventEmitter,
  HostListener,
} from '@angular/core';
import { Router, ActivatedRoute, Params } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ModalComponent } from '../modal/modal.component';
import { RelationshipMapComponent } from '../reports/relationship-map/relationship-map.component';
import { SerialnoTranscationReportComponent } from '../reports/serialno-transcation-report/serialno-transcation-report.component';
import { BatchnoTranscationReportComponent } from '../reports/batchno-transcation-report/batchno-transcation-report.component';
import { ViewinvoiceComponent as ViewPurchaseInvoice } from '../purchase/ap-invoice/viewinvoice/viewinvoice.component';
import { ViewdeliveryComponent as ViewSalesDelivery } from '../sales/delivery/viewdelivery/viewdelivery.component';
import { ViewinvoiceComponent as ViewSalesInvoice } from '../sales/ar-invoice/viewinvoice/viewinvoice.component';
import { VieworderComponent as ViewPurchaseOrder } from '../purchase/orders/vieworder/vieworder.component';
import { ViewquoteComponent as ViewSalesQuote } from '../sales/quotation/viewquote/viewquote.component';
import { ViewquoteComponent as ViewPurhcaseQuote } from '../purchase/quotation/viewquote/viewquote.component';
import { VieworderComponent as ViewSalesOrder } from '../sales/orders/vieworder/vieworder.component';
import { ViewenquiryComponent as ViewSalesEnquiry } from '../sales/enquiry/viewenquiry/viewenquiry.component';
import { ViewcreditComponent as ViewSalesCredit } from '../sales/creditmemo/viewcredit/viewcredit.component';
import { ViewreturnComponent as ViewSalesReturn } from '../sales/returnrequest/viewreturn/viewreturn.component';
import { ViewindentComponent } from '../purchase/indent/viewindent/viewindent.component';
import { ViewenquiryComponent as ViewPurchaseEnquiry } from '../purchase/enquiry/viewenquiry/viewenquiry.component';
import { ViewreceiptComponent as ViewPurchaseReceipt } from '../purchase/goodsreceipt/viewreceipt/viewreceipt.component';
import { ViewcreditComponent as ViewPurchaseCredit } from '../purchase/creditmemo/viewcredit/viewcredit.component';
import { ViewreturnComponent as ViewPurchaseReturn } from '../purchase/goodsreturn/viewreturn/viewreturn.component';
import { ViewLogsComponent } from '../view-logs/view-logs.component';
import { AlertService } from './alert.service';
import { FinditemComponent } from '../masters/items/finditem/finditem.component';
import { ApiService } from './api.service';
import { ToastrService } from 'ngx-toastr';
import { TabService } from './tab.service';
import { ViewissueComponent } from '../material/issue/viewissue/viewissue.component';
import { ViewFueldistributionComponent } from '../maintenance/fuel-distribution/view-fueldistribution/view-fueldistribution.component';
import { ViewreceiptComponent as ViewMaterialReceipt } from '../material/mreceipt/viewreceipt/viewreceipt.component';
import { ViewJobCardComponent } from '../maintenance/job-card/view-job-card/view-job-card.component';
import { ViewMcarriedoutComponent } from '../maintenance/maintenance-carriedout/view-mcarriedout/view-mcarriedout.component';
import { ViewTrankerFuelComponent } from '../maintenance/tanker-fuel-transfer/view-tranker-fuel/view-tranker-fuel.component';
import { ViewtransferComponent as ViewMaterialTransfer } from '../material/transfer/viewtransfer/viewtransfer.component';
import { ViewAuthorizationComponent } from '../approval/view-authorization/view-authorization.component';
import { ViewItemComponent } from '../masters/items/view-item/view-item.component';
import { AddVehicleComponent } from '../maintenance/vehicle/add-vehicle/add-vehicle.component';
import { FindcaComponent } from '../masters/accounts/findca/findca.component';
import { FindTechspecComponent } from '../masters/technical-specification/find-techspec/find-techspec.component';
import { ViewjournalComponent } from '../finance/journal-entry/viewjournal/viewjournal.component';
import { FindmachineComponent } from '../masters/machines/findmachine/findmachine.component';
import { UomConversionService } from './uom-conversion.service';
import { RoundingService } from './rounding.service';
import { ViewJobtransmittalComponent } from '../projectmanangement/job-transmittal-sheet/view-jobtransmittal/view-jobtransmittal.component';
import { ViewJobcostingComponent } from '../projectmanangement/job-costing/view-jobcosting/view-jobcosting.component';
import { ViewAdvancePaymentComponent } from '../purchase/advance-payment/view-advance-payment/view-advance-payment.component';
import { ViewComparequoteComponent } from '../purchase/comparequote/view-comparequote/view-comparequote.component';
import { ViewIncomingComponent } from '../banking/incoming-payments/view-incoming/view-incoming.component';
import { ViewAdvancePaymentComponent as ViewSalesAdvancePayment } from '../sales/advance-payment/view-advance-payment/view-advance-payment.component';
import { ViewOutgoingComponent } from '../banking/outgoing-payments/view-outgoing/view-outgoing.component';
import { ViewReconcileComponent } from '../banking/banking-reconcile/view-reconcile/view-reconcile.component';
import { ViewJobWorkOrderComponent } from '../jobwork/job-work-order/view-job-work-order/view-job-work-order.component';
import { ViewJobWorkDeliveryComponent } from '../jobwork/job-work-delivery/view-job-work-delivery/view-job-work-delivery.component';
import { ViewJobworkMaterialreceiptComponent } from '../jobwork/jobwork-materialreceipt/view-jobwork-materialreceipt/view-jobwork-materialreceipt.component';
import { ViewDailyAttendanceComponent } from '../payroll/daily-attendance/view-daily-attendance/view-daily-attendance.component';
import { ViewMonthlyAttendanceComponent } from '../payroll/monthly-attendance/view-monthly-attendance/view-monthly-attendance.component';
import { ViewInstallReqComponent } from '../service/install-req/view-install-req/view-install-req.component';
import { ViewInstallAssignComponent } from '../service/install-assign/view-install-assign/view-install-assign.component';
import { ViewPreInstallCheckComponent } from '../service/pre-install-check/view-pre-install-check/view-pre-install-check.component';
import { ViewInstallCompletionComponent } from '../service/install-completion/view-install-completion/view-install-completion.component';
import { ViewServiceContractComponent } from '../service/service-contract/view-service-contract/view-service-contract.component';
import { ViewServiceCallComponent } from '../service/service-call/view-service-call/view-service-call.component';
import { ViewServiceExecutionComponent } from '../service/service-execution/view-service-execution/view-service-execution.component';
import { ViewEngineerAllocationComponent } from '../service/engineer-allocation/view-engineer-allocation/view-engineer-allocation.component';
import { ViewSpareRequestComponent } from '../service/spare-request/view-spare-request/view-spare-request.component';
import { ViewServiceCompletionComponent } from '../service/service-completion/view-service-completion/view-service-completion.component';
import { ViewServiceFeedbackComponent } from '../service/service-feedback/view-service-feedback/view-service-feedback.component';
import { ViewCustomerComplaintComponent } from '../service/customer-complaint/view-customer-complaint/view-customer-complaint.component';
import { ViewCorrectiveActionComponent } from '../service/corrective-action/view-corrective-action/view-corrective-action.component';
import { ViewBpOpeningComponent } from '../finance/bp-opening/view-bp-opening/view-bp-opening.component';
import { ViewStockOpeningComponent } from '../finance/stock-opening/view-stock-opening/view-stock-opening.component';
import { ViewpartnerComponent } from '../masters/businesspartner/viewpartner/viewpartner.component';
import { ViewSpareItemsComponent } from '../service/service-call/spare-items-modal/view-spare-items/view-spare-items.component';
import { ViewServiceInvoiceComponent } from '../service/service-invoice/view-service-invoice/view-service-invoice.component';
import { ViewSpareInvoiceComponent } from '../service/spare-invoice/view-spare-invoice/view-spare-invoice.component';
import { ViewcontraComponent } from '../finance/contra/viewcontra/viewcontra.component';
import { DateValidationService } from './date-validation.service';
@Injectable({
  providedIn: 'root',
})
export class ModalService {

  private openDocumentModals = new Map<string, any>();

  @Output() errors: Array<string> = [];
  @Input() fileExt: string = 'JPG, GIF, PNG, PDF, DOCX, DOC, XLSX, XLS';
  @Input() maxFiles: number = 5;
  @Input('tabId') tabId!: number;
  @Input() maxSize: number = 5; // 5MB
  @Output() uploadStatus = new EventEmitter();
  default_tax_code: any;
  openAccountSelectionModal: any;
  constructor(
    private modalService: NgbModal,
    private componentFactoryResolver: ComponentFactoryResolver,
    private appRef: ApplicationRef,
    private injector: Injector,
    private alertService: AlertService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private tabService: TabService,
    private uomService: UomConversionService,
    private roundingService: RoundingService,
    private dateValidationService: DateValidationService,
  ) {
    this.default_tax_code = this.tabService.getDefaultTaxCode();
    this.uomService.initialize();
  }

  showStaticModal(size: any, header: any, content: any) {
    const activeModal = this.modalService.open(content, {
      size: size,
      //backdrop: 'static',
      // container: 'nb-layout',
    });
    activeModal.componentInstance.title = header;
    activeModal.componentInstance.modalHeader = header;
    activeModal.componentInstance.modalContent = content;
    activeModal.componentInstance.modalType = 'Alert';
    //activeModal.componentInstance.onSubmitForm = this.test();
    return activeModal;
    /* activeModal.result.then((userResponse) => {
   // alert(`User's choice: ${userResponse}`)
          return userResponse;
      });*/

    /*activeModal.result.then((result) => {

    console.log(`User's choice: ${result}`);
             alert("result : ${result}");
      }, (reason) => {
        alert("reason :"+JSON.stringify(reason));
      });*/
  }

  alertModal(modelInfo: any, content: any) {
    //this.modalService.open(content);

    const activeModal = this.modalService.open(ModalComponent, {
      backdrop: 'static',
      //container: 'nb-layout',
    });

    activeModal.componentInstance.modelInfo = modelInfo;
    activeModal.componentInstance.modalContent = content;
    activeModal.componentInstance.modalType = 'Alert';
    return activeModal;
  }

  confirmModal(content: any) {
    const activeModal = this.modalService.open(ModalComponent, {
      backdrop: 'static',
      // container: 'nb-layout',
    });

    activeModal.componentInstance.modalHeader = 'Confirmation';
    activeModal.componentInstance.modalContent = content;
    activeModal.componentInstance.modalType = 'Confirm';

    return activeModal;
  }

  close() {
    this.modalService.dismissAll();
  }

  closePOEntry(parentComponent: any, document_type: any, document_id: any) {
    if (
      !parentComponent ||
      !parentComponent.model ||
      !parentComponent.model.items
    ) {
      console.error('Parent component or items array is undefined');
      this.alertService.showAlert(
        'Error',
        'Items could not be processed because the component is invalid.',
        'error',
      );
      return;
    }

    const items = parentComponent.model.items.filter(
      (existingItem: any) =>
        existingItem.item_id && existingItem.item_id !== '',
    );

    this.alertService
      .showConfirm('Are you sure?', 'Do you want to close this entry?')
      .then((result) => {
        if (result.isConfirmed) {
          this.alertService
            .promptForInput(
              'Enter comments',
              'Please enter a reason for closing:',
            )
            .then((inputResult) => {
              if (inputResult.isConfirmed) {
                const comment = inputResult.value?.trim();

                if (!comment) {
                  this.alertService.showAlert(
                    'Error',
                    'Comment is required to close.',
                    'error',
                  );
                  return;
                }

                if (!document_id) {
                  this.toastr.success('Entry has been closed.', 'Success');
                  parentComponent.back();
                } else {
                  this.apiService
                    .post(`${document_type}/closePOEntry/${document_id}`, {
                      comment,
                    })
                    .subscribe(
                      (data) => {
                        if (data.status === 'success') {
                          this.toastr.success(
                            'Entry has been closed.',
                            'Success',
                          );
                          const tabs = JSON.parse(
                            localStorage.getItem('openedTabs') || '[]',
                          );

                          const tabToClose = tabs.find(
                            (tab: any) => tab.title === 'Edit Purchase Orders',
                          );

                          if (tabToClose && tabToClose.id) {
                            this.tabService.closeTab(tabToClose.id);
                          }
                        } else {
                          this.toastr.error(data.message, 'Warning');
                        }
                      },
                      (error) => {
                        this.toastr.error('Failed to close entry.', 'Error');
                        console.error('API Error:', error);
                      },
                    );
                }
              } else {
                this.alertService.showAlert(
                  'Cancelled',
                  'Operation cancelled.',
                  'info',
                );
              }
            })
            .catch((err) => {
              console.error('Prompt error:', err);
              this.alertService.showAlert(
                'Error',
                'Unable to collect comments.',
                'error',
              );
            });
        }
      });
  }

  open(content: string, modalOptions: any) {
    const factory =
      this.componentFactoryResolver.resolveComponentFactory(ModalComponent);
    const componentRef = factory.create(this.injector);

    // Insert the component into the Angular application
    this.appRef.attachView(componentRef.hostView);

    // Append the DOM element to the body
    const domElem = (componentRef.hostView as any).rootNodes[0] as HTMLElement;
    document.body.appendChild(domElem);

    // Set modal properties
    componentRef.instance.modalHeader = modalOptions.modalHeader;
    componentRef.instance.loading = modalOptions.loading;
    componentRef.instance.footer = modalOptions.footer;
    componentRef.instance.btnName = modalOptions.btnName;

    // Insert the custom HTML content
    const contentContainer = domElem.querySelector('.modal-body');
    if (contentContainer) {
      contentContainer.innerHTML = content;
    }

    // Return a reference to the modal component instance
    return componentRef;
  }

  openRelationshipMap(base_type: any, base_id: any, type: any) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl',
    };
    const modalRef = this.modalService.open(
      RelationshipMapComponent,
      modalOptions,
    );
    modalRef.componentInstance.type = type;
    modalRef.componentInstance.base_type = base_type;
    modalRef.componentInstance.base_id = base_id;
  }

  openSerialNoReportModal(base_type: any, base_id: any) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl',
    };
    const modalRef = this.modalService.open(
      SerialnoTranscationReportComponent,
      modalOptions,
    );
    modalRef.componentInstance.base_type = base_type;
    modalRef.componentInstance.base_id = base_id;
  }
  openBatchNoReportModal(base_type: any, base_id: any) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl',
    };
    const modalRef = this.modalService.open(
      BatchnoTranscationReportComponent,
      modalOptions,
    );
    modalRef.componentInstance.base_type = base_type;
    modalRef.componentInstance.base_id = base_id;
  }

  openViewModel(base_type: any, base_id: any) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl',
    };
    let modalRef;
    if (base_type == 'Purchase Indent') {
      modalRef = this.modalService.open('AddindentComponent', modalOptions);
    } else if (base_type == 'Purchase Invoice') {
      modalRef = this.modalService.open('ViewPurchaseInvoice', modalOptions);
    } else if (base_type == 'Sales Delivery') {
      modalRef = this.modalService.open(ViewSalesDelivery, modalOptions);
    } else if (base_type == 'Sales Delivery') {
      modalRef = this.modalService.open('ViewSalesInvoice', modalOptions);
    }

    modalRef.componentInstance.itemId = base_id;
  }

  viewDocument(document_type: any, document_id: any) {
    const modalOptions = {
      keyboard: false,
      size: 'xl',
    };

    // Map document types to components
    const componentMap = {
      'Sales Enquiry': ViewSalesEnquiry,
      'Sales Quotation': ViewSalesQuote,
      'Sales Orders': ViewSalesOrder,
      'Sales Delivery': ViewSalesDelivery,
      'Sales Invoice': ViewSalesInvoice,
      'Sales Credit Memo': ViewSalesCredit,
      'Sales Return': ViewSalesReturn,
      'Return Request': ViewSalesReturn,
      'Sales Advance': ViewSalesAdvancePayment,
      'Purchase Indent': ViewindentComponent,
      'Purchase Enquiry': ViewPurchaseEnquiry,
      'Purchase Quotation': ViewPurhcaseQuote,
      'Purchase Compare Quotation': ViewComparequoteComponent,
      'Purchase Orders': ViewPurchaseOrder,
      'Purchase Receipt PO': ViewPurchaseReceipt,
      'Purchase Receipt': ViewPurchaseReceipt,
      'Purchase Invoice': ViewPurchaseInvoice,
      'Purchase Credit Memo': ViewPurchaseCredit,
      'Purchase Return': ViewPurchaseReturn,
      'Purchase Advance': ViewAdvancePaymentComponent,
      'Material Issue': ViewissueComponent,
      'Material Receipt': ViewMaterialReceipt,
      'Material Transfer': ViewMaterialTransfer,
      'Maintenance Carried Out': ViewMcarriedoutComponent,
      'Maintenance Carriedout': ViewMcarriedoutComponent,
      'Job Card': ViewJobCardComponent,
      'Fuel Distribution': ViewFueldistributionComponent,
      'Tanker Fuel Transfer': ViewTrankerFuelComponent,
      Items: ViewItemComponent,
      Vehicle: AddVehicleComponent,
      'Journal Entry': ViewjournalComponent,
      'Job Transmittal Sheet': ViewJobtransmittalComponent,
      'Job Costing': ViewJobcostingComponent,
      'Incoming Payment': ViewIncomingComponent,
      'Outgoing Payment': ViewOutgoingComponent,
      'Bank Reconcile': ViewReconcileComponent,
      'Job Work Order': ViewJobWorkOrderComponent,
      'Job Work Delivery': ViewJobWorkDeliveryComponent,
      'Job Work Material Receipt': ViewJobworkMaterialreceiptComponent,
      'Daily Attendance': ViewDailyAttendanceComponent,
      'Monthly Attendance': ViewMonthlyAttendanceComponent,
      'Installation Request': ViewInstallReqComponent,
      'Installation Assign': ViewInstallAssignComponent,
      'Pre-Installation Check': ViewPreInstallCheckComponent,
      'Installation Completion': ViewInstallCompletionComponent,
      'Service Contract': ViewServiceContractComponent,
      'Service Call': ViewServiceCallComponent,
      'Service Execution': ViewServiceExecutionComponent,
      'Engineer Allocation': ViewEngineerAllocationComponent,
      'Spare Request': ViewSpareRequestComponent,
      'Service Completion': ViewServiceCompletionComponent,
      'Service Feedback': ViewServiceFeedbackComponent,
      'Customer Complaint': ViewCustomerComplaintComponent,
      'Corrective Action': ViewCorrectiveActionComponent,
      'Bp Opening': ViewBpOpeningComponent,
      'Stock Opening': ViewStockOpeningComponent,
      'Customer': ViewpartnerComponent,
      'Spare Items': ViewSpareItemsComponent,
      'Service Invoice': ViewServiceInvoiceComponent,
      'Spare Invoice': ViewSpareInvoiceComponent,
      'Contra': ViewcontraComponent,
      'Contra Entry': ViewcontraComponent,
    };

    // Select the component based on the document type
    const pageComponent = componentMap[document_type];
    const modalKey = `${document_type}_${document_id}`;
    const existingModal = this.openDocumentModals.get(modalKey);

if (existingModal) {
  const modalElement = (existingModal as any)._windowCmptRef?.location?.nativeElement;
  const modalBorder = modalElement?.querySelector('.modal-border');

  if (modalBorder?.classList.contains('minimized')) {
    const minimizeButton = modalBorder.querySelector('.btn-minimize') as HTMLButtonElement | null;

    if (minimizeButton) {
      minimizeButton.click();
    }
  }

  return existingModal;
}

    if (pageComponent) {
      const modalRef = this.modalService.open(pageComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.documentModalKey = modalKey;

      if (document_type == 'Items') {
        modalRef.componentInstance.itemId = document_id;
      } else if (document_type == 'Vehicle') {
        modalRef.componentInstance.itemId = { id: document_id };
      } else if (document_type == 'Customer') {
        modalRef.componentInstance.itemId = document_id;
        modalRef.componentInstance.title = 'View Business Partner';
      } else {
        modalRef.componentInstance.document_id = document_id;
      }

      this.openDocumentModals.set(modalKey, modalRef);
      modalRef.result.finally(() => {
        this.openDocumentModals.delete(modalKey);
      });
    } else {
      console.error('No component found for document type:', document_type);
    }
      }

  viewDocumentLog(document_type: any, document_id: any) {
    const modalOptions = {
      keyboard: false,
      size: 'lg',
    };

    const modalRef = this.modalService.open(ViewLogsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = document_id;
    modalRef.componentInstance.document_type = document_type;
    let title: any = 'View Logs';
    if (document_type == 'purchaseorder') {
      title = 'View Logs - Purchase Order';
    } else if (document_type == 'service-call') {
      title = 'View Logs - Service Call';
    } else if (document_type == 'service-pms') {
      title = 'View Logs - PMS';
    } else if (document_type == 'service-amc') {
      title = 'View Logs - AMC';
    } else if (document_type == 'sparedelivery') {
      title = 'View Logs - Spare Delivery';
    } else if (document_type == 'serviceinvoice') {
      title = 'View Logs - Service Invoice';
    } else if (document_type == 'spareinvoice') {
      title = 'View Logs - Spare Invoice';
    } else if (document_type == 'installation-completion') {
      title = 'View Logs - Installation Completion';
    }
    modalRef.componentInstance.title = title;
  }
  resetItems(parentComponent: any) {
    if (
      !parentComponent ||
      !parentComponent.model ||
      !parentComponent.model.items
    ) {
      console.error('Parent component or items array is undefined');
      this.alertService.showAlert(
        'Error',
        'Items could not be reset because the component is invalid.',
        'error',
      );
      return;
    }

    const items = parentComponent.model.items.filter(
      (existingItem: any) =>
        existingItem.item_id && existingItem.item_id !== '',
    );

    if (items.length > 0) {
      this.alertService
        .showConfirm('Are you sure?', 'Do you want to reset the content Items?')
        .then((result) => {
          if (result.isConfirmed) {
            parentComponent.model.items = []; // Reset the items array
            parentComponent.addInput('');
          } else if (result.isDismissed) {
            this.alertService.showAlert(
              'Cancelled',
              'Your Record is safe.',
              'info',
            );
          }
        });
    }
  }

  withoutAlertResetItems(parentComponent: any) {
    const items = parentComponent.model.items.filter(
      (existingItem: any) =>
        existingItem.item_id && existingItem.item_id !== '',
    );

    parentComponent.model.items = []; // Reset the items array
    parentComponent.addInput('');
  }

  // calculateTaxTotal(item: any): number {
  //   const quantity = parseFloat(item.quantity) || 0;
  //   const unit_price = parseFloat(item.unit_price) || 0;
  //   const discount = parseFloat(item.discount) || 0;

  //   const tax_rate = parseFloat(item.tax_rate) || 0;
  //   let sub_total_amount = quantity * unit_price - discount;
  //   const tax_amount = (sub_total_amount * tax_rate) / 100;
  //   console.log('tax_rate:', tax_rate);
  //   console.log('tax_amount:', tax_amount);
  //   return tax_amount;
  // }
  calculateTaxTotal(item: any): number {

    return 0;
  }

  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.unit_price) || 0;
    const discount = parseFloat(item.discount) || 0;
    const tax_rate = parseFloat(item.tax_rate) || 0;
    let sub_total_amount = quantity * unit_price - discount;
    const tax_amount = (sub_total_amount * tax_rate) / 100;
    item.tax_amount = tax_amount;
    let total_amount = sub_total_amount;
    return total_amount;
  }


  //   selectMultipleItems(
  //     parentComponent: any,
  //     item_type: any = 3,
  //     page_type: any = '',
  //     tax_applicable_param?: any,
  //       duplicateCallbacks?: {
  //     checkDuplicate: (itemId: number) => boolean;
  //     showWarning: (message: string) => void;
  //   }
  //   ) {
  //     let modalOptions = {
  //       keyboard: false,
  //       size: 'lg',
  //     };
  //     let modalRef = this.modalService.open(FinditemComponent, modalOptions);
  //     modalRef.componentInstance.item_listed = item_type;
  //     modalRef.componentInstance.method = 'multipleSelect';
  //     // modalRef.componentInstance.existingLines = parentComponent.model.items.filter(
  //     // (item: any) => item.item_id && item.item_id !== ''
  //     // )
  //     modalRef.componentInstance.existingLines = parentComponent.model.items.filter(
  //     (item: any) => item.item_id && item.item_id !== '' && item.item_name && item.item_name !== ''
  //     )
  //     modalRef.componentInstance.selectedWarehouse.subscribe(
  //       (selectedFilteredItems: any) => {
  //         let close_flg = 0;
  //         let allItemsAdded = true;
  //   console.log('selectedFilteredItems item:', selectedFilteredItems);
  //     if (duplicateCallbacks) {
  //         const duplicateItems = selectedFilteredItems.filter((item: any) => {
  //           return duplicateCallbacks.checkDuplicate(item.id);
  //         });

  //         if (duplicateItems.length > 0) {
  //           const duplicateNames = duplicateItems.map((item: any) => item.name).join(', ');
  //           duplicateCallbacks.showWarning(`The following item(s) are already added: ${duplicateNames}`);

  //           // Filter out duplicate items
  //           selectedFilteredItems = selectedFilteredItems.filter((item: any) => {
  //             return !duplicateCallbacks.checkDuplicate(item.id);
  //           });

  //           if (selectedFilteredItems.length === 0) {
  //             return; // No new items to add
  //           }
  //         }
  //       }
  //         selectedFilteredItems.forEach(async (item) => {
  //           console.log('Processing item:', item);

  //           // ✅ Get tax_applicable from parameter
  //           let tax_applicable = tax_applicable_param;
  //           // console.log(
  //           //   'Using tax_applicable:',
  //           //   tax_applicable,
  //           //   'Type:',
  //           //   typeof tax_applicable,
  //           // );

  //           let uom_code_id;
  //          let tax_code = '9';
  //           // ✅ Purchase items (type 3) - UPDATED
  //           if (item_type == 3) {
  //             // console.log('🔍 Checking purchase tax applicability...');
  //             // console.log('tax_applicable value:', tax_applicable);
  //             // console.log('tax_applicable type:', typeof tax_applicable);

  //             // Add more detailed logging
  //             // console.log(
  //             //   '📋 parentComponent.default_tax_code:',
  //             //   parentComponent.default_tax_code,
  //             // );
  //             // console.log(
  //             //   '📋 localStorage default_tax_code:',
  //             //   localStorage.getItem('default_tax_code'),
  //             // );

  //             // Check all possible "No" values
  //             if (
  //               tax_applicable === 'No' ||
  //               tax_applicable === false ||
  //               tax_applicable === 'no' ||
  //               tax_applicable === 0
  //             ) {
  //               console.log('✅ Purchase: Tax NOT applicable');
  //               // Find NIL tax ID from tax_group_list
  //               const nilTax = parentComponent.tax_group_list?.find(
  //                 (t) =>
  //                   t.name?.toLowerCase().includes('nil') ||
  //                   t.code?.toLowerCase().includes('nil') ||
  //                   t.rate_percentage == 0,
  //               );
  //               tax_code = nilTax ? nilTax.id : '';
  //               console.log('Purchase: Using NIL tax code ID:', tax_code);
  //             } else {
  //               console.log('✅ Purchase: Tax IS applicable');

  //               // Try multiple sources for the tax code
  //               const taxFromLocalStorage =
  //                 localStorage.getItem('default_tax_code');
  //               const taxFromComponent = parentComponent.default_tax_code;

  //               console.log(
  //                 '📦 From localStorage (default_tax_code):',
  //                 taxFromLocalStorage,
  //               );
  //               console.log(
  //                 '📦 From component (default_tax_code):',
  //                 taxFromComponent,
  //               );

  //               // Use localStorage directly if component property is empty
  //               tax_code = taxFromComponent || taxFromLocalStorage || '';

  //               console.log('🎯 Purchase: Final tax_code to use:', tax_code);
  //             }
  //             uom_code_id = item.p_uom_name;
  //           }
  //           // ✅ Sales items (type 2) - YOUR CASE
  //           else if (item_type == 2) {
  //             console.log('🔍 Checking tax applicability...');
  //             console.log('tax_applicable value:', tax_applicable);
  //             console.log('tax_applicable type:', typeof tax_applicable);
  //   tax_code = '9'; 
  //             // Add more detailed logging
  //             // console.log('📋 parentComponent:', parentComponent);
  //             // console.log(
  //             //   '📋 parentComponent.default_sales_tax_code:',
  //             //   parentComponent.default_sales_tax_code,
  //             // );
  //             // console.log(
  //             //   '📋 localStorage default_sales_tax_code:',
  //             //   localStorage.getItem('default_sales_tax_code'),
  //             // );

  //             // Check if parentComponent has the property
  //             // console.log(
  //             //   '📋 Has default_sales_tax_code property:',
  //             //   'default_sales_tax_code' in parentComponent,
  //             // );
  //             // console.log('📋 All properties:', Object.keys(parentComponent));

  //             // Check all possible "No" values
  //             if (
  //               tax_applicable === 'No' ||
  //               tax_applicable === false ||
  //               tax_applicable === 'no' ||
  //               tax_applicable === 0
  //             ) {
  //               console.log('✅ Tax NOT applicable');
  //               // Find NIL tax ID from tax_group_list
  //               const nilTax = parentComponent.tax_group_list?.find(
  //                 (t) =>
  //                   t.name?.toLowerCase().includes('nil') ||
  //                   t.code?.toLowerCase().includes('nil') ||
  //                   t.rate_percentage == 0,
  //               );
  //               tax_code = nilTax ? nilTax.id : '';
  //               console.log('Using NIL tax code ID:', tax_code);
  //             } else {
  //               console.log('✅ Tax IS applicable');

  //               // Try multiple sources for the tax code
  //               const taxFromLocalStorage = localStorage.getItem(
  //                 'default_sales_tax_code',
  //               );
  //               const taxFromComponent = parentComponent.default_sales_tax_code;

  //               // console.log('📦 From localStorage:', taxFromLocalStorage);
  //               // console.log('📦 From component:', taxFromComponent);

  //               // Use localStorage directly if component property is empty
  //               // tax_code = taxFromComponent || taxFromLocalStorage || '';
  //  tax_code = '9';
  //               // console.log('🎯 Final tax_code to use:', tax_code);
  //             }
  //             uom_code_id = item.s_uom_name;
  //           }

  //           // console.log('🎯 Final tax_code ID:', tax_code);

  //           if (uom_code_id == '' || uom_code_id == null) {
  //             uom_code_id = item.uom_group_id;
  //           }

  //           let converted_uom_id = item.uom_group_id;
  //           let quantity = 1;
  //           let converted_qty = 1;

  //           // try {
  //           //   if (
  //           //     converted_uom_id != uom_code_id &&
  //           //     uom_code_id &&
  //           //     converted_uom_id
  //           //   ) {
  //           //     converted_qty = this.uomService.convertToBase(
  //           //       quantity,
  //           //       uom_code_id,
  //           //       converted_uom_id,
  //           //     );
  //           //   }
  //           // } catch (error) {
  //           //   console.warn(`UOM conversion failed:`, error);
  //           //   converted_qty = quantity;
  //           // }

  //           const tax_rate = parentComponent.getTaxRate(tax_code);
  //           console.log('Tax rate for code', tax_code, ':', tax_rate);

  //           console.log("item.item_id:" ,item.item_id)
  // const defaultWarehouseId = 8; 

  //           const item_new = {
  //             product_image: item?.product_image,
  //             technical_specification : item.specification,
  //             item_no: item.item_no,
  //             item_id: item.id,
  //             item_name: item.name,
  //             quantity: quantity,
  //             standard_price: item.item_cost,
  //             mrp_unit_price: item.mrp_unit_price,
  //             unit_price: item.mrp_unit_price || item.unit_price,
  //             selling_price: item.selling_unit_price,
  //             approval_price: item.approval_price,
  //             dealer_price: item.dealer_price,
  //             uom_code: uom_code_id || '',
  //             converted_uom_id: converted_uom_id,
  //             converted_qty: converted_qty,
  //             // tax_code: tax_code, // ✅ This will now have correct value
  //             // tax_rate: tax_rate,
  //             tax_code: tax_code, 
  //                     tax_rate: '0',
  //             // warehouse_id: item.warehouse_id,
  //              warehouse_id: item.warehouse_id || defaultWarehouseId, 
  //             inventory_account_id: item?.inventory_account_id,
  //             revenue_account_id: item?.revenue_account_id,
  //             costofgoods_account_id: item?.costofgoods_account_id,
  //             return_account_id: item?.return_account_id,
  //              purchase_account_id: item?.expense_account_id || item?.accounts?.expense_account_id,
  //             purchase_offset_account_id: item?.purchase_offset_account_id || item?.accounts?.purchase_offset_account_id,
  //             accounts: item?.accounts,
  //             stock_available: item?.stock_available,
  //               warehouse_stocks: item.warehouse_stocks || [], 
  //             i_minimum: item?.i_minimum,
  //             i_maximum: item?.i_maximum,
  //             discount: 0.0,
  //              discount_percent: 0,  
  //     total_after_discount: (quantity * (item.mrp_unit_price || item.unit_price || 0)), 
  //     total: 0, 
  //             remarks: '',
  //             base_type: '',
  //             item_type: item?.item_type,
  //             project_details: '',
  //             mailestone: '',
  //             cost_center_id: item?.cost_center_id,
  //             cost_center_name: item?.cost_center_name,
  //             cost_center_code: item?.cost_center_code,
  //             item_cost: item?.item_cost,
  //             profit_percent: item?.profit_percent,
  //             revision_flg: 1,
  //             manage_itemby_id: item?.manage_itemby_id,
  //           };

  //           if (item.manage_itemby_id == 1) {

  //           }
  //           else if (item.manage_itemby_id == 2) {
  //             item_new['serialno_setup'] = {
  //               doc_no: parentComponent?.docNo,
  //               item_id: item.id,
  //               item_name: item.name,
  //               item_no: item.item_no,
  //               remaining_created: 1,
  //               total_created: 0,
  //               warehouse_id: item.warehouse_id,
  //               warehouse_code: item.warehouse_code,
  //               warehouse_name: item.warehouse_name,
  //               total_needed: 1,
  //               quantity: 1,
  //               total_selected_qty: 0,
  //               remaining_qty: 1,
  //               unit_price: item.item_cost,
  //               createdBatches: []
  //             };
  //           }
  //           else if (item.manage_itemby_id == 3) {
  //             item_new['batches_setup'] = {
  //               doc_no: parentComponent?.model?.docNo,
  //               item_id: item.id,
  //               item_name: item.name,
  //               item_no: item.item_no,
  //               warehouse_id: item.warehouse_id,
  //               warehouse_code: item.warehouse_code,
  //               warehouse_name: item.warehouse_name,
  //               remaining_created: 1,
  //               total_created: 0,
  //               quantity: 1,
  //               total_selected_qty: 0,
  //               remaining_qty: 1,
  //               total_needed: 1,

  //               unit_price: item.item_cost,
  //               createdBatches: []
  //             };
  //           }

  //           console.log('New item with tax_code:', item_new.tax_code);
  //           //  alert(tax_code)

  //           // item_new['tax_amount'] = this.calculateTaxTotal(item_new);
  //           // item_new['total'] = this.calculateTotal(item_new);

  //           item_new['tax_amount'] = this.calculateTaxTotal(item_new);
  // item_new['total'] = item_new.total_after_discount + (item_new['tax_amount'] || 0);

  //           parentComponent.model.items = parentComponent.model.items.filter(
  //             (existingItem) =>
  //               existingItem.item_id && existingItem.item_id !== '',
  //           );
  // console.log('Existing items after filter:', item_new);
  //           parentComponent.model.items.push(item_new);

  //           /*
  //      ===============================================================
  //      🔥 IMPORTANT: AUTO CALCULATE UNIT PRICE WITH PROFIT_PERCENT
  //      ===============================================================
  //      */
  //           const newIndex = parentComponent.model.items.length - 1;
  //           // parentComponent.calculateUnitPrice(newIndex);   // <-- NEW LINE

  //           close_flg = 1;
  //         });

  //         if (close_flg === 1 && allItemsAdded) {
  //           parentComponent.addInput('');
  //           parentComponent.updateGrandTotal();
  //         }
  //       },
  //     );
  //   }

  ////warehouse fix///

  // selectMultipleItems(
  //   parentComponent: any,
  //   item_type: any = 3,
  //   page_type: any = '',
  //   tax_applicable_param?: any,
  //   duplicateCallbacks?: {
  //     checkDuplicate: (itemId: number) => boolean;
  //     showWarning: (message: string) => void;
  //   }
  // ) {
  //   let modalOptions = {
  //     keyboard: false,
  //     size: 'lg',
  //   };
  //   let modalRef = this.modalService.open(FinditemComponent, modalOptions);
  //   modalRef.componentInstance.item_listed = item_type;
  //   modalRef.componentInstance.method = 'multipleSelect';
  //   modalRef.componentInstance.existingLines = parentComponent.model.items.filter(
  //     (item: any) => item.item_id && item.item_id !== '' && item.item_name && item.item_name !== ''
  //   );

  //   modalRef.componentInstance.selectedWarehouse.subscribe(
  //     (selectedFilteredItems: any) => {
  //       let close_flg = 0;
  //       let allItemsAdded = true;

  //       console.log('selectedFilteredItems item:', selectedFilteredItems);

  //       if (duplicateCallbacks) {
  //         const duplicateItems = selectedFilteredItems.filter((item: any) => {
  //           return duplicateCallbacks.checkDuplicate(item.id);
  //         });

  //         if (duplicateItems.length > 0) {
  //           const duplicateNames = duplicateItems.map((item: any) => item.name).join(', ');
  //           duplicateCallbacks.showWarning(`The following item(s) are already added: ${duplicateNames}`);

  //           selectedFilteredItems = selectedFilteredItems.filter((item: any) => {
  //             return !duplicateCallbacks.checkDuplicate(item.id);
  //           });

  //           if (selectedFilteredItems.length === 0) {
  //             return;
  //           }
  //         }
  //       }

  //       selectedFilteredItems.forEach(async (item) => {
  //         console.log('Processing item:', item);

  //         let tax_applicable = tax_applicable_param;
  //         let uom_code_id;
  //         let tax_code = '9';

  //         // Purchase items (type 3)
  //         if (item_type == 3) {
  //           if (
  //             tax_applicable === 'No' ||
  //             tax_applicable === false ||
  //             tax_applicable === 'no' ||
  //             tax_applicable === 0
  //           ) {
  //             const nilTax = parentComponent.tax_group_list?.find(
  //               (t) =>
  //                 t.name?.toLowerCase().includes('nil') ||
  //                 t.code?.toLowerCase().includes('nil') ||
  //                 t.rate_percentage == 0,
  //             );
  //             tax_code = nilTax ? nilTax.id : '';
  //           } else {
  //             const taxFromLocalStorage = localStorage.getItem('default_tax_code');
  //             const taxFromComponent = parentComponent.default_tax_code;
  //             tax_code = taxFromComponent || taxFromLocalStorage || '';
  //           }
  //           uom_code_id = item.p_uom_name;
  //         }
  //         // Sales items (type 2)
  //         else if (item_type == 2) {
  //           tax_code = '9';
  //           if (
  //             tax_applicable === 'No' ||
  //             tax_applicable === false ||
  //             tax_applicable === 'no' ||
  //             tax_applicable === 0
  //           ) {
  //             const nilTax = parentComponent.tax_group_list?.find(
  //               (t) =>
  //                 t.name?.toLowerCase().includes('nil') ||
  //                 t.code?.toLowerCase().includes('nil') ||
  //                 t.rate_percentage == 0,
  //             );
  //             tax_code = nilTax ? nilTax.id : '';
  //           } else {
  //             tax_code = '9';
  //           }
  //           uom_code_id = item.s_uom_name;
  //         }

  //         if (uom_code_id == '' || uom_code_id == null) {
  //           uom_code_id = item.uom_group_id;
  //         }

  //         let converted_uom_id = item.uom_group_id;
  //         let quantity = 1;
  //         let converted_qty = 1;

  //         const tax_rate = parentComponent.getTaxRate(tax_code);
  //         console.log('Tax rate for code', tax_code, ':', tax_rate);
  //         console.log("item.item_id:", item.item_id);

  //         const defaultWarehouseId = 8;

  //         // 🔥 FIX: Ensure warehouse_stocks is properly set
  //         // If item doesn't have warehouse_stocks, fetch them or set default
  //         let warehouseStocks = item.warehouse_stocks || [];

  //         // If warehouse_stocks is empty but we have a warehouse_id, create a basic entry
  //         if (warehouseStocks.length === 0 && item.warehouse_id) {
  //           warehouseStocks = [{
  //             warehouse_id: item.warehouse_id,
  //             warehouse_name: this.getWarehouseName(parentComponent.warehouse_list, item.warehouse_id),
  //             stock_available: item.stock_available || 0,
  //             is_default: item.warehouse_id === defaultWarehouseId ? 1 : 0
  //           }];
  //         }

  //         // If still empty, use default warehouse
  //         if (warehouseStocks.length === 0) {
  //           // Get default warehouse from parent component's warehouse_list
  //           const defaultWarehouse = parentComponent.warehouse_list?.find((w: any) => w.id == defaultWarehouseId);
  //           if (defaultWarehouse) {
  //             warehouseStocks = [{
  //               warehouse_id: defaultWarehouseId,
  //               warehouse_name: defaultWarehouse.name,
  //               stock_available: 0,
  //               is_default: 1
  //             }];
  //           }
  //         }

  //         const item_new = {
  //           product_image: item?.product_image,
  //           technical_specification: item.specification,
  //           item_no: item.item_no,
  //           item_id: item.id,
  //           item_name: item.name,
  //           quantity: quantity,
  //           standard_price: item.item_cost,
  //           mrp_unit_price: item.mrp_unit_price,
  //           unit_price: item.mrp_unit_price || item.unit_price,
  //           selling_price: item.selling_unit_price,
  //           approval_price: item.approval_price,
  //           dealer_price: item.dealer_price,
  //           uom_code: uom_code_id || '',
  //           converted_uom_id: converted_uom_id,
  //           converted_qty: converted_qty,
  //           tax_code: tax_code,
  //           tax_rate: '0',
  //           // Set warehouse_id to default or first available
  //           warehouse_id: item.warehouse_id || (warehouseStocks.length > 0 ? warehouseStocks[0].warehouse_id : defaultWarehouseId),
  //           // 🔥 FIX: Set warehouse_stocks with proper data
  //           warehouse_stocks: warehouseStocks,
  //           inventory_account_id: item?.inventory_account_id,
  //           revenue_account_id: item?.revenue_account_id,
  //           costofgoods_account_id: item?.costofgoods_account_id,
  //           return_account_id: item?.return_account_id,
  //           purchase_account_id: item?.expense_account_id || item?.accounts?.expense_account_id,
  //           purchase_offset_account_id: item?.purchase_offset_account_id || item?.accounts?.purchase_offset_account_id,
  //           accounts: item?.accounts,
  //           stock_available: item?.stock_available || 0,
  //           i_minimum: item?.i_minimum,
  //           i_maximum: item?.i_maximum,
  //           discount: 0.0,
  //           discount_percent: 0,
  //           total_after_discount: (quantity * (item.mrp_unit_price || item.unit_price || 0)),
  //           total: 0,
  //           remarks: '',
  //           base_type: '',
  //           item_type: item?.item_type,
  //           project_details: '',
  //           mailestone: '',
  //           cost_center_id: item?.cost_center_id,
  //           cost_center_name: item?.cost_center_name,
  //           cost_center_code: item?.cost_center_code,
  //           item_cost: item?.item_cost,
  //           profit_percent: item?.profit_percent,
  //           revision_flg: 1,
  //           manage_itemby_id: item?.manage_itemby_id,
  //           // Add these fields for warehouse selection
  //           selected_warehouse_stock: 0,
  //           selected_warehouse_name: '',
  //         };

  //         // 🔥 Set default warehouse stock info
  //         if (item_new.warehouse_stocks && item_new.warehouse_stocks.length > 0) {
  //           const defaultStock = item_new.warehouse_stocks.find((s: any) => s.warehouse_id == item_new.warehouse_id);
  //           if (defaultStock) {
  //             item_new.selected_warehouse_stock = defaultStock.stock_available || 0;
  //             item_new.selected_warehouse_name = defaultStock.warehouse_name || '';
  //             item_new.stock_available = defaultStock.stock_available || 0;
  //           } else {
  //             // Use first available
  //             const firstStock = item_new.warehouse_stocks[0];
  //             item_new.warehouse_id = firstStock.warehouse_id;
  //             item_new.selected_warehouse_stock = firstStock.stock_available || 0;
  //             item_new.selected_warehouse_name = firstStock.warehouse_name || '';
  //             item_new.stock_available = firstStock.stock_available || 0;
  //           }
  //         }

  //         if (item.manage_itemby_id == 1) {
  //           // Handle as needed
  //         }
  //         else if (item.manage_itemby_id == 2) {
  //           item_new['serialno_setup'] = {
  //             doc_no: parentComponent?.docNo,
  //             item_id: item.id,
  //             item_name: item.name,
  //             item_no: item.item_no,
  //             remaining_created: 1,
  //             total_created: 0,
  //             warehouse_id: item_new.warehouse_id,
  //             warehouse_code: '',
  //             warehouse_name: item_new.selected_warehouse_name,
  //             total_needed: 1,
  //             quantity: 1,
  //             total_selected_qty: 0,
  //             remaining_qty: 1,
  //             unit_price: item.item_cost,
  //             createdBatches: []
  //           };
  //         }
  //         else if (item.manage_itemby_id == 3) {
  //           item_new['batches_setup'] = {
  //             doc_no: parentComponent?.model?.docNo,
  //             item_id: item.id,
  //             item_name: item.name,
  //             item_no: item.item_no,
  //             warehouse_id: item_new.warehouse_id,
  //             warehouse_code: '',
  //             warehouse_name: item_new.selected_warehouse_name,
  //             remaining_created: 1,
  //             total_created: 0,
  //             quantity: 1,
  //             total_selected_qty: 0,
  //             remaining_qty: 1,
  //             total_needed: 1,
  //             unit_price: item.item_cost,
  //             createdBatches: []
  //           };
  //         }

  //         console.log('New item with warehouse_stocks:', item_new.warehouse_stocks);

  //         item_new['tax_amount'] = this.calculateTaxTotal(item_new);
  //         item_new['total'] = item_new.total_after_discount + (item_new['tax_amount'] || 0);

  //         parentComponent.model.items = parentComponent.model.items.filter(
  //           (existingItem) =>
  //             existingItem.item_id && existingItem.item_id !== '',
  //         );
  //         console.log('Existing items after filter:', item_new);
  //         parentComponent.model.items.push(item_new);

  //         close_flg = 1;
  //       });

  //       if (close_flg === 1 && allItemsAdded) {
  //         parentComponent.addInput('');
  //         parentComponent.updateGrandTotal();
  //       }
  //     },
  //   );
  // }


  ///////////////WAREHOUSE WITH DROPDOWNLIST FIX////////////////


  selectMultipleItems(
    parentComponent: any,
    item_type: any = 3,
    page_type: any = '',
    tax_applicable_param?: any,
    duplicateCallbacks?: {
      checkDuplicate: (itemId: number) => boolean;
      showWarning: (message: string) => void;
    }
  ) {
    let modalOptions = {
      keyboard: false,
      size: 'lg',
    };
    let modalRef = this.modalService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.item_listed = item_type;
    modalRef.componentInstance.method = 'multipleSelect';
    modalRef.componentInstance.existingLines = parentComponent.model.items.filter(
      (item: any) => item.item_id && item.item_id !== '' && item.item_name && item.item_name !== ''
    );

    modalRef.componentInstance.selectedWarehouse.subscribe(
      async (selectedFilteredItems: any) => {
        let close_flg = 0;
        let allItemsAdded = true;

        console.log('selectedFilteredItems item:', selectedFilteredItems);

        if (duplicateCallbacks) {
          const duplicateItems = selectedFilteredItems.filter((item: any) => {
            return duplicateCallbacks.checkDuplicate(item.id);
          });

          if (duplicateItems.length > 0) {
            const duplicateNames = duplicateItems.map((item: any) => item.name).join(', ');
            duplicateCallbacks.showWarning(`The following item(s) are already added: ${duplicateNames}`);

            selectedFilteredItems = selectedFilteredItems.filter((item: any) => {
              return !duplicateCallbacks.checkDuplicate(item.id);
            });

            if (selectedFilteredItems.length === 0) {
              return;
            }
          }
        }

        const missingMrpItemNos: string[] = [];

        await Promise.all(selectedFilteredItems.map(async (item) => {
          console.log('Processing item:', item);

          let tax_applicable = tax_applicable_param;
          let uom_code_id;
          let tax_code = '9';

          // Purchase items (type 3)
          if (item_type == 3) {
            if (
              tax_applicable === 'No' ||
              tax_applicable === false ||
              tax_applicable === 'no' ||
              tax_applicable === 0
            ) {
              const nilTax = parentComponent.tax_group_list?.find(
                (t) =>
                  t.name?.toLowerCase().includes('nil') ||
                  t.code?.toLowerCase().includes('nil') ||
                  t.rate_percentage == 0,
              );
              tax_code = nilTax ? nilTax.id : '';
            } else {
              const taxFromLocalStorage = localStorage.getItem('default_tax_code');
              const taxFromComponent = parentComponent.default_tax_code;
              tax_code = taxFromComponent || taxFromLocalStorage || '';
            }
            uom_code_id = item.p_uom_name;
          }
          // Sales items (type 2)
          else if (item_type == 2) {
            tax_code = '9';
            if (
              tax_applicable === 'No' ||
              tax_applicable === false ||
              tax_applicable === 'no' ||
              tax_applicable === 0
            ) {
              const nilTax = parentComponent.tax_group_list?.find(
                (t) =>
                  t.name?.toLowerCase().includes('nil') ||
                  t.code?.toLowerCase().includes('nil') ||
                  t.rate_percentage == 0,
              );
              tax_code = nilTax ? nilTax.id : '';
            } else {
              tax_code = '9';
            }
            uom_code_id = item.s_uom_name;
          }

          if (uom_code_id == '' || uom_code_id == null) {
            uom_code_id = item.uom_group_id;
          }

          let converted_uom_id = item.uom_group_id;
          let quantity = 1;
          let converted_qty = 1;

          const tax_rate = parentComponent.getTaxRate(tax_code);
          console.log('Tax rate for code', tax_code, ':', tax_rate);
          console.log("item.item_id:", item.item_id);

          const defaultWarehouseId = 8;

          // 🔥 FIX: Get ALL warehouse stocks for this item
          // First check if item already has warehouse_stocks
          let warehouseStocks = item.warehouse_stocks || [];

          // If warehouse_stocks is empty, fetch them from API
          if (warehouseStocks.length === 0 && item.id) {
            try {
              const result = await this.apiService.get(`items/${item.id}/warehouse-stocks`).toPromise();
              if (result.status === 'success' && result.data && result.data.length > 0) {
                warehouseStocks = result.data;
                console.log('Fetched warehouse stocks from API:', warehouseStocks);
              }
            } catch (error) {
              console.error('Error fetching warehouse stocks:', error);
            }
          }

          // If still empty, create a fallback using the warehouse_list
          if (warehouseStocks.length === 0 && parentComponent.warehouse_list) {
            // Create warehouse stocks from the master warehouse list
            warehouseStocks = parentComponent.warehouse_list.map((wh: any) => ({
              warehouse_id: wh.id,
              warehouse_name: wh.name,
              warehouse_code: wh.code,
              stock_available: 0,
              is_default: wh.id === defaultWarehouseId ? 1 : 0
            }));
            console.log('Created warehouse stocks from warehouse_list:', warehouseStocks);
          }

          // If still empty, use default warehouse 8
          if (warehouseStocks.length === 0) {
            warehouseStocks = [{
              warehouse_id: defaultWarehouseId,
              warehouse_name: 'Peedampalli',
              warehouse_code: 'WHS008',
              stock_available: 0,
              is_default: 1
            }];
          }

          // Show ALL warehouses (Sales Order only): merge stock numbers into the full warehouse list
          if (typeof parentComponent.buildFullWarehouseStocks === 'function') {
            warehouseStocks = parentComponent.buildFullWarehouseStocks(warehouseStocks);
          }

          let peedampalliId = defaultWarehouseId;
          if (typeof parentComponent?.getPeedampalliWarehouseId === 'function') {
            peedampalliId = parentComponent.getPeedampalliWarehouseId();
          } else if (parentComponent?.peedampalliWarehouseId) {
            peedampalliId = parentComponent.peedampalliWarehouseId;
          }

          // Find the default warehouse (prefer warehouse 8 or is_default=1)
          let defaultWarehouse = warehouseStocks.find((w: any) => Number(w.warehouse_id) === Number(defaultWarehouseId));
          let selectedWarehouseId: any;
          let selectedStock = 0;
          let selectedName = 'Peedampalli';

          if (parentComponent?.types === 'sales_enquiry') {
            selectedWarehouseId = peedampalliId;
            const peedampalliStock = warehouseStocks.find((w: any) => Number(w.warehouse_id) === Number(peedampalliId));
            if (peedampalliStock) {
              selectedStock = peedampalliStock.stock_available || 0;
              selectedName = peedampalliStock.warehouse_name || 'Peedampalli';
            } else {
              const pWh = parentComponent.warehouse_list?.find((w: any) => Number(w.id) === Number(peedampalliId));
              selectedName = pWh ? (pWh.name || 'Peedampalli') : 'Peedampalli';
              selectedStock = 0;
            }
          } else {
            if (!defaultWarehouse) {
              defaultWarehouse = warehouseStocks.find((w: any) => w.is_default === 1);
            }
            if (!defaultWarehouse && warehouseStocks.length > 0) {
              defaultWarehouse = warehouseStocks[0];
            }
            selectedWarehouseId = defaultWarehouse ? defaultWarehouse.warehouse_id : defaultWarehouseId;
            selectedStock = defaultWarehouse ? defaultWarehouse.stock_available || 0 : 0;
            selectedName = defaultWarehouse ? defaultWarehouse.warehouse_name || '' : 'Peedampalli';
          }

          const item_new = {
            product_image: item?.product_image,
            technical_specification: item.specification,
            item_no: item.item_no,
            item_id: item.id,
            item_name: item.name,
            quantity: quantity,
            standard_price: item.item_cost,
            mrp_unit_price: item.mrp_unit_price,
            unit_price: item.mrp_unit_price || item.unit_price,
            selling_price: item.selling_unit_price,
            approval_price: item.approval_price,
            dealer_price: item.dealer_price,
            uom_code: uom_code_id || '',
            converted_uom_id: converted_uom_id,
            converted_qty: converted_qty,
            tax_code: tax_code,
            tax_rate: '0',
            warehouse_id: selectedWarehouseId,
            // 🔥 CRITICAL: Set ALL warehouse stocks for dropdown
            warehouse_stocks: warehouseStocks,
            inventory_account_id: item?.inventory_account_id,
            revenue_account_id: item?.revenue_account_id,
            costofgoods_account_id: item?.costofgoods_account_id,
            return_account_id: item?.return_account_id,
            purchase_account_id: item?.expense_account_id || item?.accounts?.expense_account_id,
            variance_account_id: item?.variance_account_id || item?.accounts?.variance_account_id,
            purchase_offset_account_id: item?.purchase_offset_account_id || item?.accounts?.purchase_offset_account_id,
            accounts: item?.accounts,
            stock_available: selectedStock,
            i_minimum: item?.i_minimum,
            i_maximum: item?.i_maximum,
            discount: 0.0,
            discount_percent: 0,
            // total_after_discount: (quantity * (item.mrp_unit_price || item.unit_price || 0)),
            total_after_discount: null,
            total: 0,
            remarks: '',
            base_type: '',
            item_type: item?.item_type,
            project_details: '',
            mailestone: '',
            cost_center_id: item?.cost_center_id,
            cost_center_name: item?.cost_center_name,
            cost_center_code: item?.cost_center_code,
            item_cost: item?.item_cost,
            profit_percent: item?.profit_percent,
            revision_flg: 1,
            manage_itemby_id: item?.manage_itemby_id,
            // Add these fields for warehouse selection
            selected_warehouse_stock: selectedStock,
            selected_warehouse_name: selectedName,
            motor_warranty: parentComponent.model.motor_warranty ?? null,
            other_parts_warranty: parentComponent.model.other_parts_warranty ?? null,
            consumable_warranty: parentComponent.model.consumable_warranty ?? null,
          };

          // Log for debugging
          console.log('New item with ALL warehouse stocks:', item_new.warehouse_stocks);

          if (item.manage_itemby_id == 1) {
            // Handle as needed
          }
          else if (item.manage_itemby_id == 2) {
            item_new['serialno_setup'] = {
              doc_no: parentComponent?.docNo,
              item_id: item.id,
              item_name: item.name,
              item_no: item.item_no,
              remaining_created: 1,
              total_created: 0,
              warehouse_id: selectedWarehouseId,
              warehouse_code: defaultWarehouse?.warehouse_code || '',
              warehouse_name: selectedName,
              total_needed: 1,
              quantity: 1,
              total_selected_qty: 0,
              remaining_qty: 1,
              unit_price: item.item_cost,
              createdBatches: []
            };
          }
          else if (item.manage_itemby_id == 3) {
            item_new['batches_setup'] = {
              doc_no: parentComponent?.model?.docNo,
              item_id: item.id,
              item_name: item.name,
              item_no: item.item_no,
              warehouse_id: selectedWarehouseId,
              warehouse_code: defaultWarehouse?.warehouse_code || '',
              warehouse_name: selectedName,
              remaining_created: 1,
              total_created: 0,
              quantity: 1,
              total_selected_qty: 0,
              remaining_qty: 1,
              total_needed: 1,
              unit_price: item.item_cost,
              createdBatches: []
            };
          }

          item_new['tax_amount'] = this.calculateTaxTotal(item_new);
          item_new['total'] = item_new.total_after_discount + (item_new['tax_amount'] || 0);

          parentComponent.model.items = parentComponent.model.items.filter(
            (existingItem) =>
              existingItem.item_id && existingItem.item_id !== '',
          );
          console.log('Existing items after filter:', item_new);
          parentComponent.model.items.push(item_new);

          // ⚠️ Collect item numbers with missing MRP
          const mrpVal = parseFloat(item_new.mrp_unit_price);
          if (!item_new.mrp_unit_price || isNaN(mrpVal) || mrpVal <= 0) {
            missingMrpItemNos.push(item_new.item_no);
          }

          close_flg = 1;
        }));

        if (close_flg === 1 && allItemsAdded) {
          parentComponent.addInput('');
          parentComponent.updateGrandTotal();
        }

        // ⚠️ Show ONE combined alert for all items missing MRP
        if (missingMrpItemNos.length > 0) {
          this.alertService.showAlert(
            'Price Missing!',
            `The following item(s) do not have a price (MRP) set: ${missingMrpItemNos.join(', ')}. Please update the price before saving.`,
            'warning'
          );
        }
      },
    );
  }

  // Helper method to get warehouse name from list
  private getWarehouseName(warehouseList: any[], warehouseId: number): string {
    if (!warehouseList || !warehouseId) return '';
    const warehouse = warehouseList.find((w: any) => w.id == warehouseId);
    return warehouse ? warehouse.name : '';
  }
  selectMultipleItemsWithVendorOrCustomer(
    parentComponent: any,
    vendor_id: any,
    item_type: any,
    page_type: any = '',
    tax_applicable_param?: any,
  ) {
    let modalOptions = {
      keyboard: false,
      size: 'lg',
    };
    let modalRef = this.modalService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.item_listed = item_type;
    modalRef.componentInstance.method = 'multipleSelect';
    modalRef.componentInstance.vendor_id = vendor_id; // Pass vendor_id to component
    modalRef.componentInstance.existingLines = parentComponent.model?.items || [];
    modalRef.componentInstance.alreadySelectedItems = (parentComponent.model?.items || [])
      .filter((line: any) => line.item_id && !line.is_deleted)
      .map((line: any) => Number(line.item_id));

    modalRef.componentInstance.selectedWarehouse.subscribe(
      (selectedFilteredItems: any) => {
        let close_flg = 0;
        let allItemsAdded = true;
        const duplicateItems: string[] = [];
        console.log('selectedFilteredItems item:', selectedFilteredItems);
        selectedFilteredItems.forEach(async (item) => {
          // Prevent duplicate additions
          const isDuplicate = (parentComponent.model?.items || []).some(
            (existingItem: any) => existingItem.item_id && existingItem.item_id == item.id && !existingItem.is_deleted
          );
          if (isDuplicate) {
            duplicateItems.push(item.item_no || item.name);
            return;
          }
          // console.log('Processing item:', item);

          // ✅ Get tax_applicable from parameter
          let tax_applicable = tax_applicable_param;
          // console.log(
          //   'Using tax_applicable:',
          //   tax_applicable,
          //   'Type:',
          //   typeof tax_applicable,
          // );

          let uom_code_id;
          let tax_code;

          // ✅ Purchase items (type 3) - UPDATED
          if (item_type == 3) {
            // console.log('🔍 Checking purchase tax applicability...');
            // console.log('tax_applicable value:', tax_applicable);
            // console.log('tax_applicable type:', typeof tax_applicable);

            // Add more detailed logging
            // console.log(
            //   '📋 parentComponent.default_tax_code:',
            //   parentComponent.default_tax_code,
            // );
            // console.log(
            //   '📋 localStorage default_tax_code:',
            //   localStorage.getItem('default_tax_code'),
            // );

            // Check all possible "No" values
            if (
              tax_applicable === 'No' ||
              tax_applicable === false ||
              tax_applicable === 'no' ||
              tax_applicable === 0
            ) {
              console.log('✅ Purchase: Tax NOT applicable');
              // Find NIL tax ID from tax_group_list
              const nilTax = parentComponent.tax_group_list?.find(
                (t) =>
                  t.name?.toLowerCase().includes('nil') ||
                  t.code?.toLowerCase().includes('nil') ||
                  t.rate_percentage == 0,
              );
              tax_code = nilTax ? nilTax.id : '';
              console.log('Purchase: Using NIL tax code ID:', tax_code);
            } else {
              console.log('✅ Purchase: Tax IS applicable');

              // Try multiple sources for the tax code
              const taxFromLocalStorage =
                localStorage.getItem('default_tax_code');
              const taxFromComponent = parentComponent.default_tax_code;

              // console.log(
              //   '📦 From localStorage (default_tax_code):',
              //   taxFromLocalStorage,
              // );
              // console.log(
              //   '📦 From component (default_tax_code):',
              //   taxFromComponent,
              // );

              // Use localStorage directly if component property is empty
              tax_code = taxFromComponent || taxFromLocalStorage || '';

              console.log('🎯 Purchase: Final tax_code to use:', tax_code);
            }
            uom_code_id = item.p_uom_name;
          }
          // ✅ Sales items (type 2) - YOUR CASE
          else if (item_type == 2) {
            // console.log('🔍 Checking tax applicability...');
            // console.log('tax_applicable value:', tax_applicable);
            // console.log('tax_applicable type:', typeof tax_applicable);

            // Add more detailed logging
            // console.log('📋 parentComponent:', parentComponent);
            // console.log(
            //   '📋 parentComponent.default_sales_tax_code:',
            //   parentComponent.default_sales_tax_code,
            // );
            // console.log(
            //   '📋 localStorage default_sales_tax_code:',
            //   localStorage.getItem('default_sales_tax_code'),
            // );

            // Check if parentComponent has the property
            // console.log(
            //   '📋 Has default_sales_tax_code property:',
            //   'default_sales_tax_code' in parentComponent,
            // );
            // console.log('📋 All properties:', Object.keys(parentComponent));

            // Check all possible "No" values
            if (
              tax_applicable === 'No' ||
              tax_applicable === false ||
              tax_applicable === 'no' ||
              tax_applicable === 0
            ) {
              console.log('✅ Tax NOT applicable');
              // Find NIL tax ID from tax_group_list
              const nilTax = parentComponent.tax_group_list?.find(
                (t) =>
                  t.name?.toLowerCase().includes('nil') ||
                  t.code?.toLowerCase().includes('nil') ||
                  t.rate_percentage == 0,
              );
              tax_code = nilTax ? nilTax.id : '';
              console.log('Using NIL tax code ID:', tax_code);
            } else {
              console.log('✅ Tax IS applicable');

              // Try multiple sources for the tax code
              const taxFromLocalStorage = localStorage.getItem(
                'default_sales_tax_code',
              );
              const taxFromComponent = parentComponent.default_sales_tax_code;

              console.log('📦 From localStorage:', taxFromLocalStorage);
              console.log('📦 From component:', taxFromComponent);

              // Use localStorage directly if component property is empty
              tax_code = taxFromComponent || taxFromLocalStorage || '';

              console.log('🎯 Final tax_code to use:', tax_code);
            }
            uom_code_id = item.s_uom_name;
          }

          console.log('🎯 Final tax_code ID:', tax_code);

          if (uom_code_id == '' || uom_code_id == null) {
            uom_code_id = item.uom_group_id;
          }

          let converted_uom_id = item.uom_group_id;
          let quantity = 1;
          let converted_qty = 1;

          try {
            if (
              converted_uom_id != uom_code_id &&
              uom_code_id &&
              converted_uom_id
            ) {
              converted_qty = this.uomService.convertToBase(
                quantity,
                uom_code_id,
                converted_uom_id,
              );
            }
          } catch (error) {
            console.warn(`UOM conversion failed:`, error);
            converted_qty = quantity;
          }

          const tax_rate = parentComponent.getTaxRate(tax_code);
          console.log('Tax rate for code', tax_code, ':', tax_rate);

          const defaultWarehouseId = 8; // Pedampalli
          let warehouseStocks = item.warehouse_stocks || [];

          if (warehouseStocks.length === 0 && parentComponent.warehouse_list) {
            warehouseStocks = parentComponent.warehouse_list.map((wh: any) => ({
              warehouse_id: wh.id,
              warehouse_name: wh.name,
              warehouse_code: wh.code,
              stock_available: 0,
              is_default: wh.id === defaultWarehouseId ? 1 : 0
            }));
          }

          if (warehouseStocks.length === 0) {
            warehouseStocks = [{
              warehouse_id: defaultWarehouseId,
              warehouse_name: 'Pedampalli',
              warehouse_code: 'WHS008',
              stock_available: 0,
              is_default: 1
            }];
          }

          let defaultWarehouse = item.warehouse_id
            ? warehouseStocks.find((w: any) => w.warehouse_id === item.warehouse_id)
            : null;
          if (!defaultWarehouse) {
            defaultWarehouse = warehouseStocks.find((w: any) => w.warehouse_id === defaultWarehouseId);
          }
          if (!defaultWarehouse) {
            defaultWarehouse = warehouseStocks.find((w: any) => w.is_default === 1);
          }
          if (!defaultWarehouse && warehouseStocks.length > 0) {
            defaultWarehouse = warehouseStocks[0];
          }

          const selectedWarehouseId = defaultWarehouse ? defaultWarehouse.warehouse_id : defaultWarehouseId;
          const selectedStock = defaultWarehouse ? defaultWarehouse.stock_available || 0 : 0;
          const selectedName = defaultWarehouse ? defaultWarehouse.warehouse_name || '' : 'Pedampalli';

          const item_new = {
            product_image: item?.product_image,
            item_no: item.item_no,
            item_id: item.id,
            item_name: item.name,
            msdc: item.msdc || item.supplier_model || '',
            quantity: quantity,
            // standard_price: item.item_cost,
            // unit_price: item.item_cost,
            unit_price: item.unit_price,
            selling_unit_price: item.selling_unit_price,
            uom_code: uom_code_id || '',
            converted_uom_id: converted_uom_id,
            converted_qty: converted_qty,
            tax_code: tax_code, // ✅ This will now have correct value
            tax_rate: tax_rate,
            warehouse_id: selectedWarehouseId,
            warehouse_stocks: warehouseStocks,
            selected_warehouse_stock: selectedStock,
            selected_warehouse_name: selectedName,
            inventory_account_id: item?.inventory_account_id,
            revenue_account_id: item?.revenue_account_id,
            costofgoods_account_id: item?.costofgoods_account_id,
            return_account_id: item?.return_account_id,
            purchase_account_id: item?.expense_account_id || item?.accounts?.expense_account_id,
            purchase_offset_account_id: item?.purchase_offset_account_id || item?.accounts?.purchase_offset_account_id,
            accounts: item?.accounts,
            stock_available: item?.stock_available,
            i_minimum: item?.i_minimum,
            i_maximum: item?.i_maximum,
            discount: 0.0,
            discount_percent: 0,
            total_after_discount: (quantity * (item.mrp_unit_price || item.unit_price || 0)),
            total: 0,
            remarks: '',
            base_type: '',
            item_type: item?.item_type,
            project_details: '',
            mailestone: '',
            cost_center_id: item?.cost_center_id,
            cost_center_name: item?.cost_center_name,
            cost_center_code: item?.cost_center_code,
            item_cost: item?.item_cost,
            profit_percent: item?.profit_percent,
            revision_flg: 1,
          };

          console.log('New item with tax_code:', item_new.tax_code);
          //  alert(tax_code)

          // item_new['tax_amount'] = this.calculateTaxTotal(item_new);
          // item_new['total'] = this.calculateTotal(item_new);

          item_new['tax_amount'] = this.calculateTaxTotal(item_new);
          item_new['total'] = item_new.total_after_discount + (item_new['tax_amount'] || 0);

          parentComponent.model.items = parentComponent.model.items.filter(
            (existingItem) =>
              existingItem.item_id && existingItem.item_id !== '',
          );

          parentComponent.model.items.push(item_new);

          /*
     ===============================================================
     🔥 IMPORTANT: AUTO CALCULATE UNIT PRICE WITH PROFIT_PERCENT
     ===============================================================
     */
          const newIndex = parentComponent.model.items.length - 1;
          // parentComponent.calculateUnitPrice(newIndex);   // <-- NEW LINE

          close_flg = 1;
        });

        if (duplicateItems.length > 0) {
          this.toastr.error(`"${duplicateItems.join(', ')}" is already added to this order.`, 'Validation Error');
        }

        if (close_flg === 1 && allItemsAdded) {
          parentComponent.addInput('');
          parentComponent.updateGrandTotal();
        }
      },
    );
  }
  selectMultipleItems_Machine(parentComponent: any) {
    let modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg',
    };

    let modalRef = this.modalService.open(FindmachineComponent, modalOptions);
    //modalRef.componentInstance.item_listed = item_type; //3-purchase item, 2-sales item, 1-inventroy item
    modalRef.componentInstance.method = 'multipleSelect';
    modalRef.componentInstance.selectedWarehouse.subscribe(
      (selectedFilteredItems: any) => {
        let close_flg = 0;

        let allItemsAdded = true; // Flag to track if all items are added

        selectedFilteredItems.forEach((item) => {
          const itemExists = parentComponent.model.machines.some(
            (existingMachine) => existingMachine.machine_id === item.id,
          );

          if (!itemExists) {
            // Push the item if it does not already exist

            const machine_new = {
              machine_id: item.id,
              machine_no: item.item_no,
              machine_name: item.description,
              machine_type: item.type,
              remarks: '',
            };
            console.log('machine_new:', machine_new);
            parentComponent.model.machines =
              parentComponent.model.machines.filter(
                (existingMachine) =>
                  existingMachine.machine_id &&
                  existingMachine.machine_id !== '',
              );

            parentComponent.model.machines.push(machine_new);
            close_flg = 1;
          } else {
            this.alertService.showAlert(
              'Warning!',
              `Item No ${item.item_no}, Item name ${item.name} already exists.`,
              'warning',
            );
            allItemsAdded = false;
          }
        });

        // Call `addInput` only after all items are processed
        // if (close_flg === 1 && allItemsAdded) {
        //   parentComponent.addInput('');
        //   parentComponent.updateGrandTotal();
        // }
      },
    );
  }
  //////Add BOM////

  // selectMultipleItems_product(parentComponent: any, item_type: any = 1) {   //for Inventory in item masters
  //   let modalOptions = {
  //     // backdrop: 'static',
  //     keyboard: false,
  //     size: 'lg'
  //   };
  //   let modalRef = this.modalService.open(FinditemComponent, modalOptions);
  //   modalRef.componentInstance.item_listed = item_type; //3-purchase item, 2-sales item, 1-inventroy item
  //   modalRef.componentInstance.method = "multipleSelect";
  //   modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {

  //     let close_flg = 0;

  //     let allItemsAdded = true;

  //     selectedFilteredItems.forEach((item) => {
  //       const itemExists = parentComponent.model.items.some(existingItem => existingItem.item_id === item.id);

  //       if (!itemExists) {

  //         const tax_rate = parentComponent.getTaxRate(this.default_tax_code);
  //         const item_new = {
  //           item_no: item.item_no,
  //           item_id: item.item_id,
  //           item_name: item.name,
  //           quantity: 1,
  //           unit_price: item.unit_price,
  //           uom_code: item.uom_group_id,
  //           tax_code: this.default_tax_code,
  //           tax_rate: tax_rate,
  //           warehouse_id: item.warehouse_id,
  //           inventory_account_id: item?.inventory_account_id,
  //           discount: 0.00,
  //           remarks: '',
  //           base_type: ''
  //         }
  //         console.log("item_new:", item_new)
  //         item_new['tax_amount'] = this.calculateTaxTotal(item_new);
  //         item_new['product_price'] = this.calculateTotal(item_new);
  //         parentComponent.model.items = parentComponent.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

  //         parentComponent.model.items.push(item_new);
  //         close_flg = 1;
  //       } else {
  //         this.alertService.showAlert("Warning!", `Item No ${item.item_no}, Item name ${item.name} already exists.`, "warning");
  //         allItemsAdded = false; // Set flag to false if any item already exists
  //       }
  //     });

  //     // Call `addInput` only after all items are processed
  //     if (close_flg === 1 && allItemsAdded) {
  //       parentComponent.addInput('');
  //       parentComponent.updateGrandTotal();
  //     }

  //   });
  // }

  selectMultipleItems_product(parentComponent: any, item_type: any = 1) {
    // for Inventory in item masters
    const modalOptions = {
      keyboard: false,
      size: 'lg',
    };

    const modalRef = this.modalService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.item_listed = item_type; // 3 - purchase, 2 - sales, 1 - inventory
    modalRef.componentInstance.method = 'multipleSelect';

    modalRef.componentInstance.selectedWarehouse.subscribe(
      (selectedFilteredItems: any[]) => {
        let close_flg = 0;
        let allItemsAdded = true;

        selectedFilteredItems.forEach((item) => {
          const itemExists = parentComponent.model.items.some(
            (existingItem) => existingItem.item_id === item.id,
          );

          if (!itemExists) {
            const tax_rate = parentComponent.getTaxRate(this.default_tax_code);

            const item_new = {
              item_no: item.item_no,
              item_id: item.id,
              item_name: item.name,
              quantity: 1,
              unit_price: item.unit_price,
              uom_code: item.uom_group_id,
              tax_code: this.default_tax_code,
              tax_rate: tax_rate,
              warehouse_id: item.warehouse_id,
              store_stock: item.stock_available,
              inventory_account_id: item?.inventory_account_id,
              discount: 0.0,
              remarks: '',
              base_type: '',
            };

            item_new['tax_amount'] = this.calculateTaxTotal(item_new);
            item_new['product_price'] = this.calculateTotal(item_new);

            parentComponent.model.items = parentComponent.model.items.filter(
              (existingItem) =>
                existingItem.item_id && existingItem.item_id !== '',
            );

            parentComponent.model.items.push(item_new);
            close_flg = 1;
          } else {
            allItemsAdded = false;
            this.alertService.showAlert(
              'Warning!',
              `Item No ${item.item_no}, Item name ${item.name} already exists.`,
              'warning',
            );
          }
        });

        if (close_flg === 1 && allItemsAdded) {
          parentComponent.addInput('');
          parentComponent.updateGrandTotal();
        }
      },
    );
  }

  selectMultipleItems_scrap(parentComponent: any, item_type: any = 1) {
    // for Inventory in item masters
    const modalOptions = {
      keyboard: false,
      size: 'lg',
    };

    const modalRef = this.modalService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.item_listed = item_type; // 3 - purchase, 2 - sales, 1 - inventory
    modalRef.componentInstance.method = 'multipleSelect';

    modalRef.componentInstance.selectedWarehouse.subscribe(
      (selectedFilteredItems: any[]) => {
        let close_flg = 0;
        let allItemsAdded = true;

        selectedFilteredItems.forEach((item) => {
          const itemExists = parentComponent.model.scrap.some(
            (existingItem) => existingItem.item_id === item.id,
          );

          if (!itemExists) {
            const tax_rate = parentComponent.getTaxRate(this.default_tax_code);

            const item_new = {
              item_no: item.item_no,
              item_id: item.id,
              item_name: item.name,
              quantity: 1,

              uom_code: item.uom_group_id,

              warehouse_id: item.warehouse_id,

              remarks: '',
            };

            parentComponent.model.scrap = parentComponent.model.scrap.filter(
              (existingItem) =>
                existingItem.item_id && existingItem.item_id !== '',
            );

            parentComponent.model.scrap.push(item_new);
            close_flg = 1;
          } else {
            allItemsAdded = false;
            this.alertService.showAlert(
              'Warning!',
              `Item No ${item.item_no}, Item name ${item.name} already exists.`,
              'warning',
            );
          }
        });

        if (close_flg === 1 && allItemsAdded) {
          parentComponent.addInput('');
          parentComponent.updateGrandTotal();
        }
      },
    );
  }

  selectMultipleItems_byproduct(parentComponent: any, item_type: any = 1) {
    // for Inventory in item masters
    const modalOptions = {
      keyboard: false,
      size: 'lg',
    };

    const modalRef = this.modalService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.item_listed = item_type; // 3 - purchase, 2 - sales, 1 - inventory
    modalRef.componentInstance.method = 'multipleSelect';

    modalRef.componentInstance.selectedWarehouse.subscribe(
      (selectedFilteredItems: any[]) => {
        let close_flg = 0;
        let allItemsAdded = true;

        selectedFilteredItems.forEach((item) => {
          const itemExists = parentComponent.model.byproduct.some(
            (existingItem) => existingItem.item_id === item.id,
          );

          if (!itemExists) {
            const tax_rate = parentComponent.getTaxRate(this.default_tax_code);

            const item_new = {
              item_no: item.item_no,
              item_id: item.id,
              item_name: item.name,
              quantity: 1,

              uom_code: item.uom_group_id,

              remarks: '',
            };

            parentComponent.model.byproduct =
              parentComponent.model.byproduct.filter(
                (existingItem) =>
                  existingItem.item_id && existingItem.item_id !== '',
              );

            parentComponent.model.byproduct.push(item_new);
            close_flg = 1;
          } else {
            allItemsAdded = false;
            this.alertService.showAlert(
              'Warning!',
              `Item No ${item.item_no}, Item name ${item.name} already exists.`,
              'warning',
            );
          }
        });

        if (close_flg === 1 && allItemsAdded) {
          parentComponent.addInput('');
          parentComponent.updateGrandTotal();
        }
      },
    );
  }

  ////Tech Spec////
  selectMultipleTechspecItems(parentComponent: any) {
    const modalOptions = {
      keyboard: false,
      size: 'lg',
    };

    const modalRef = this.modalService.open(
      FindTechspecComponent,
      modalOptions,
    );
    modalRef.componentInstance.method = 'multipleSelect';

    modalRef.componentInstance.selectedWarehouse.subscribe(
      (selectedFilteredItems: any[]) => {
        let close_flg = 0;
        let allItemsAdded = true;

        selectedFilteredItems.forEach((item) => {
          const techSpecExists = parentComponent.model.technical_spec.some(
            (existing) => existing.spec_id === item.id,
          );

          if (!techSpecExists) {
            const tech_spec_entry = {
              spec_id: item.id,
              spec_no: item.code,
              spec_name: item.description,
            };

            // Remove placeholder/empty entries
            parentComponent.model.technical_spec =
              parentComponent.model.technical_spec.filter(
                (existing) => existing.spec_id && existing.spec_id !== '',
              );

            parentComponent.model.technical_spec.push(tech_spec_entry);
            close_flg = 1;
          } else {
            allItemsAdded = false;
            parentComponent.alertService.showAlert(
              'Warning!',
              `Specification ${item.code} - ${item.description} already exists.`,
              'warning',
            );
          }
        });

        // Optional follow-up actions
        // if (close_flg === 1 && allItemsAdded) {
        //   parentComponent.addInput('');
        //   parentComponent.updateGrandTotal();
        // }
      },
    );
  }

  /////spareItems////
  selectMultipleSpareItems(parentComponent: any, item_type: any = 1) {
    const modalOptions = {
      keyboard: false,
      size: 'lg',
    };

    const modalRef = parentComponent.mService.open(
      FinditemComponent,
      modalOptions,
    );
    modalRef.componentInstance.item_group_id =
      parentComponent.model.item_group_id;
    modalRef.componentInstance.item_listed = item_type; // 3-purchase item, 2-sales item, 1-inventory item
    modalRef.componentInstance.method = 'multipleSelect';

    modalRef.componentInstance.selectedWarehouse.subscribe(
      (selectedFilteredItems: any[]) => {
        let close_flg = 0;
        let allItemsAdded = true;

        selectedFilteredItems.forEach((item) => {
          const spareExists = parentComponent.model.spare_items.some(
            (existing) => existing.item_id === item.id,
          );

          if (!spareExists) {
            const spareItemEntry = {
              item_id: item.id,
              item_no: item.item_no,
              item_name: item.name,
            };

            parentComponent.model.spare_items =
              parentComponent.model.spare_items.filter(
                (existing) => existing.item_id && existing.item_id !== '',
              );

            parentComponent.model.spare_items.push(spareItemEntry);
            close_flg = 1;
          } else {
            allItemsAdded = false;
            parentComponent.alertService.showAlert(
              'Warning!',
              `Spare item ${item.item_no} - ${item.name} already exists.`,
              'warning',
            );
          }
        });

        // if (close_flg === 1 && allItemsAdded) {
        //   parentComponent.addSpareInput('');
        // }
        // modalRef.close();
      },
    );
  }

  updateGrandTotal(parentComponent: any): void {
    let sub_total = parentComponent.model.items.reduce((sum, item) => {
      return sum + (parseFloat(item.total) || 0);
    }, 0);

    let tax_amount = parentComponent.model.items.reduce((sum, item) => {
      return sum + (parseFloat(item.tax_amount) || 0);
    }, 0);

    let freight = parseFloat(parentComponent.model.freight) || 0;
    let freight_tax_amount =
      parseFloat(parentComponent.model.freight_tax_amount) || 0;
    let round_off = parseFloat(parentComponent.model.round_off) || 0;

    let discount_percent =
      parseFloat(parentComponent.model.discount_percent) || 0;
    let discount = parseFloat(parentComponent.model.discount) || 0;

    // **Discount Calculation Logic**
    if (discount_percent > 0) {
      discount = sub_total * (discount_percent / 100);
      parentComponent.model.discount = this.formatNumber(discount);
    } else if (!parentComponent.model.discount) {
      // If no discount amount entered, default to 0
      discount = 0;
      parentComponent.model.discount = this.formatNumber(0);
    }

    let grandTotal =
      sub_total -
      discount +
      tax_amount +
      round_off +
      freight +
      freight_tax_amount;

    parentComponent.model.sub_total = this.formatNumber(sub_total);
    //parentComponent.model.tax = this.formatNumber(tax_amount);
    parentComponent.model.tax = this.formatNumber(
      tax_amount + freight_tax_amount,
    );

    // const roundedTotal = this.roundingService.roundToNearest(grandTotal);
    // let roundOff = this.roundingService.getRoundOffDifference(grandTotal, roundedTotal);
    // parentComponent.model.round_off = this.formatNumber(roundOff);
    parentComponent.model.total = this.formatNumber(grandTotal);
  }

  changeStringToFloat(inputvalue: any) {
    const rawValue = inputvalue.replace(/[^0-9.-]/g, '');
    return parseFloat(rawValue);
  }

  // updatePurchaseGrandTotal(parentComponent: any): void {
  //   let sub_total = 0;
  //   let tax_amount = 0;
  //   let total_footer_discount = 0;
  //   let freight_charges = parseFloat(parentComponent.model.freight) || 0;
  //   let freight_tax_amount = parseFloat(parentComponent.model.freight_tax_amount) || 0;
  //   let round_off = parseFloat(parentComponent.model.round_off) || 0;
  //   let discount_percent = parseFloat(parentComponent.model.discount_percent) || 0;
  //   let discount_amount = parseFloat(parentComponent.model.discount) || 0;
  //   let gross_amount = 0;

  //   // First pass: Calculate unit price or total based on what's provided
  //   parentComponent.model.items.forEach(item => {
  //     const quantity = parseFloat(item.quantity) || 0;
  //     const unit_price = parseFloat(item.unit_price) || 0;
  //     const item_total = parseFloat(item.total_after_discount) || 0;
  //     const entry_flg = item.entry_flg;
  //     if (unit_price > 0 && quantity > 0 && entry_flg != 'total') {
  //       // Calculate total from unit price and quantity
  //       item.unit_price = (unit_price);
  //       item.sub_total = (quantity * unit_price);
  //       item.total_after_discount = item.sub_total;
  //       item.total = item.sub_total; // Initialize total with sub_total
  //     } else if (item_total > 0 && quantity > 0 && entry_flg == 'total') {
  //       // Calculate unit price from total and quantity
  //       item.unit_price = (item_total / quantity);
  //       item.sub_total = (item_total);
  //       item.total_after_discount = (item_total);
  //       item.total = (item_total);
  //     } else {
  //       item.sub_total = 0;
  //       item.total = 0;
  //     }
  //   });

  //   // Second pass: Calculate discounts and taxes
  //   parentComponent.model.items.forEach(item => {
  //     const item_sub_total = parseFloat(item.sub_total) || 0;
  //     let item_discount_percent = parseFloat(item.discount_percent) || 0;
  //     let item_discount = parseFloat(item.discount) || 0;

  //     // Calculate item-level discounts
  //     if (item_sub_total > 0) {
  //       if (item_discount_percent > 0) {
  //         item.discount = ((item_sub_total * (item_discount_percent / 100)));
  //       } else if (item_discount > 0) {
  //         item.discount_percent = (((item_discount / item_sub_total) * 100));
  //       } else {
  //         item.discount = 0;
  //         item.discount_percent = 0;
  //       }
  //     } else {
  //       item.discount = 0;
  //       item.discount_percent = 0;
  //     }

  //     let total_after_discount = parseFloat(item.sub_total) - parseFloat(item.discount);
  //     item.total_after_discount = (total_after_discount);
  //     sub_total += total_after_discount;
  //   });

  //   // Calculate footer discount
  //   if (discount_amount > 0) {
  //     discount_percent = ((discount_amount / sub_total) * 100);
  //   }

  //   // Third pass: Apply footer discount and calculate taxes
  //   parentComponent.model.items.forEach(item => {
  //     let footer_discount = 0;
  //     if (sub_total > 0) {
  //       if (discount_percent > 0) {
  //         footer_discount = (item.total_after_discount * (discount_percent / 100));
  //       } else if (discount_amount > 0) {
  //         footer_discount = (((item.total_after_discount / sub_total) * discount_amount));
  //       }
  //     }

  //     item.footer_discount = footer_discount;
  //     total_footer_discount += footer_discount;

  //     // Update final total for the item
  //     const item_total = (item.total_after_discount - footer_discount);
  //     item.total = (item_total);

  //     // Calculate tax
  //     const tax_rate = parseFloat(item.tax_rate) || 0;
  //     const tax_amount1 = ((item_total * tax_rate / 100));
  //     item.tax_amount = tax_amount1;
  //     tax_amount += tax_amount1;

  //     gross_amount += item_total;
  //   });
  //   let down_payment = parentComponent.model.down_payment || 0
  //   // Calculate final grand total
  //   let grandTotal = ((sub_total - down_payment - total_footer_discount + tax_amount + round_off + freight_charges + freight_tax_amount));
  //   //let grandTotal = parseFloat((sub_total  + tax_amount - round_off + freight_charges + freight_tax_amount).toFixed(3));

  //   // Assign formatted values to model
  //   parentComponent.model.sub_total = this.formatNumber(sub_total);
  //   parentComponent.model.discount_percent = (discount_percent);
  //   parentComponent.model.discount = this.formatNumber(total_footer_discount);
  //   parentComponent.model.gross_amount = this.formatNumber(gross_amount);
  //   parentComponent.model.tax = this.formatNumber(tax_amount + freight_tax_amount);
  //   parentComponent.model.total = this.formatNumber(grandTotal);
  //   parentComponent.model.round_off = this.formatNumber(round_off);
  // }

  updatePurchaseGrandTotal(parentComponent: any): void {
    let sub_total = 0;
    let tax_amount = 0;
    let total_footer_discount = 0;
    let freight_charges = parseFloat(parentComponent.model.freight) || 0;
    let freight_tax_amount =
      parseFloat(parentComponent.model.freight_tax_amount) || 0;
    let round_off = parseFloat(parentComponent.model.round_off) || 0;
    let discount_percent =
      parseFloat(parentComponent.model.discount_percent) || 0;
    let discount_amount = parseFloat(parentComponent.model.discount) || 0;
    let gross_amount = 0;

    const items = parentComponent.activeItems || [];
    if (parentComponent.types == 'purchase_quotation' || parentComponent.types == 'purchase_order' || parentComponent.types == 'purchase_receipt' || parentComponent.types == 'purchase_invoice') {
      items.forEach((item) => {
        const quantity = parseFloat(item.quantity) || 0;
        const unit_price = parseFloat(item.unit_price) || 0;
        const item_total = parseFloat(item.total_after_discount) || 0;
        const entry_flg = item.entry_flg;

        if (unit_price > 0 && quantity > 0 && entry_flg != 'total') {
          item.unit_price = unit_price;
          item.sub_total = quantity * unit_price;
          item.total_after_discount = item.sub_total;
          item.total = item.sub_total;
        } else if (item_total > 0 && quantity > 0 && entry_flg == 'total') {
          item.unit_price = item_total / quantity;
          item.sub_total = item_total;
          item.total_after_discount = item_total;
          item.total = item_total;
        } else {
          item.sub_total = 0;
          item.total = 0;
        }
      });

      items.forEach((item) => {
        const item_sub_total = parseFloat(item.sub_total) || 0;
        let item_discount_percent = parseFloat(item.discount_percent) || 0;
        let item_discount = parseFloat(item.discount) || 0;

        if (item_sub_total > 0) {
          if (item_discount_percent > 0) {
            item.discount = item_sub_total * (item_discount_percent / 100);
          } else if (item_discount > 0) {
            item.discount_percent = (item_discount / item_sub_total) * 100;
          } else {
            item.discount = 0;
            item.discount_percent = 0;
          }
        } else {
          item.discount = 0;
          item.discount_percent = 0;
        }

        let total_after_discount = item_sub_total - item.discount;
        item.total_after_discount = total_after_discount;
        sub_total += total_after_discount;
      });

      if (discount_percent > 0 && discount_amount === 0) {
        discount_amount = sub_total * (discount_percent / 100);
      } else if (discount_amount > 0 && discount_percent === 0) {
        discount_percent =
          sub_total > 0 ? (discount_amount / sub_total) * 100 : 0;
      } else if (discount_percent > 0 && discount_amount > 0) {
        discount_amount = sub_total * (discount_percent / 100);
      }

      items.forEach((item) => {
        let footer_discount = 0;
        if (sub_total > 0 && discount_amount > 0) {
          footer_discount =
            (item.total_after_discount / sub_total) * discount_amount;
        }
        item.footer_discount = footer_discount;
        total_footer_discount += footer_discount;

        const item_total = item.total_after_discount - footer_discount;
        item.total = item_total;

        const tax_rate = parseFloat(item.tax_rate) || 0;
        const tax_amount1 = (item_total * tax_rate) / 100;
        item.tax_amount = tax_amount1;
        tax_amount += tax_amount1;

        gross_amount += item_total;
      });
    }

    sub_total = parentComponent.model.items.reduce((sum, item) => {
      return sum + (parseFloat(item.total_after_discount) || 0);
    }, 0);

    gross_amount = sub_total - discount_amount;
    tax_amount = parentComponent.model.items.reduce((sum, item) => {
      return sum + (parseFloat(item.tax_amount) || 0);
    }, 0);

    const down_payment = parentComponent.model.down_payment || 0;

    // const grandTotal = (sub_total - down_payment - total_footer_discount + tax_amount + round_off + freight_charges + freight_tax_amount);
    let gross_amount1 = 0;
    if (parentComponent.types == 'purchase_quotation') {
      parentComponent.model.gross_amount_dc = this.formatNumber(gross_amount);
      gross_amount1 =
        gross_amount * parseFloat(parentComponent.model.exchange_rate);
    } else {
      gross_amount1 = gross_amount;
    }

    const grandTotal =
      gross_amount1 -
      down_payment +
      tax_amount +
      round_off +
      freight_charges +
      freight_tax_amount;

    parentComponent.model.sub_total = this.formatNumber(sub_total);
    parentComponent.model.discount_percent =
      this.formatNumber(discount_percent);
    parentComponent.model.discount = this.formatNumber(discount_amount);
    parentComponent.model.gross_amount = this.formatNumber(gross_amount1);
    parentComponent.model.tax = this.formatNumber(
      tax_amount + freight_tax_amount,
    );
    parentComponent.model.total = this.formatNumber(grandTotal);
    parentComponent.model.round_off = this.formatNumber(round_off);

    if (parentComponent.types == 'purchase_order') {
      parentComponent.total_omr =
        parseFloat(parentComponent.model.total) *
        parseFloat(parentComponent.model.exchange_rate);
    }
  }

  // updatePurchaseGrandTotal(parentComponent: any): void {
  //   let sub_total = 0;
  //   let tax_amount = 0;
  //   let total_footer_discount = 0;
  //   let freight_charges = parseFloat(parentComponent.model.freight) || 0;
  //   let freight_tax_amount = parseFloat(parentComponent.model.freight_tax_amount) || 0;
  //   let round_off = parseFloat(parentComponent.model.round_off) || 0;
  //   let discount_percent = parseFloat(parentComponent.model.discount_percent) || 0;
  //   let discount_amount = parseFloat(parentComponent.model.discount) || 0;
  //   let gross_amount = 0;

  //   // **Step 1: First, Calculate Subtotal and Individual Discounts**
  //   parentComponent.model.items.forEach(item => {
  //     // Calculate sub total for each item
  //     const quantity = parseFloat(item.quantity) || 0;
  //     const unit_price = parseFloat(item.unit_price) || 0;

  //     item.sub_total = quantity * unit_price;

  //     const item_sub_total = parseFloat(item.sub_total) || 0;
  //     let item_discount_percent = parseFloat(item.discount_percent) || 0;
  //     let item_discount = parseFloat(item.discount) || 0;

  //     // **Ensure discount calculations only happen when sub_total > 0**
  //     if (item_sub_total > 0) {
  //       if (item_discount_percent > 0) {
  //         item.discount = parseFloat((item_sub_total * (item_discount_percent / 100)).toFixed(3));
  //       } else if (item_discount > 0) {
  //         item.discount_percent = parseFloat(((item_discount / item_sub_total) * 100).toFixed(3));
  //       } else {
  //         item.discount = 0;
  //         item.discount_percent = 0;
  //       }
  //     } else {
  //       item.discount = 0;
  //       item.discount_percent = 0;
  //     }

  //     // Calculate total after discount for the item
  //     item.total_after_discount = parseFloat((item.sub_total - item.discount).toFixed(3));
  //     sub_total += item.total_after_discount;
  //   });

  //   // **Step 2: Compute Footer Discount Correctly**
  //   // if (discount_percent > 0) {
  //   //   discount_amount = (sub_total * (discount_percent / 100));
  //   // }
  //   if (discount_amount > 0) {
  //     discount_percent = ((discount_amount / sub_total) * 100);
  //   }
  //   // **Step 3: Distribute Footer Discount Proportionally**
  //   parentComponent.model.items.forEach(item => {
  //     let footer_discount = 0;
  //     if (sub_total > 0) {
  //       if (discount_percent > 0) {
  //         footer_discount = (item.total_after_discount * (discount_percent / 100));
  //       } else if (discount_amount > 0) {
  //         footer_discount = (((item.total_after_discount / sub_total) * discount_amount));
  //       }
  //     }

  //     item.footer_discount = footer_discount;
  //     total_footer_discount += footer_discount;

  //     // Update final total for the item
  //     const item_total = ((item.total_after_discount - footer_discount));

  //     item.total = item_total;

  //     // **Step 4: Calculate Tax**
  //     const tax_rate = parseFloat(item.tax_rate) || 0;
  //     const tax_amount1 = ((item_total * tax_rate / 100));
  //     item.tax_amount = tax_amount1;
  //     tax_amount += tax_amount1;

  //     // **Step 5: Update Gross Amount**
  //     gross_amount += item_total;
  //   });

  //   // **Step 6: Calculate Final Grand Total**
  //   let grandTotal = parseFloat((sub_total - total_footer_discount + tax_amount - round_off + freight_charges + freight_tax_amount).toFixed(3));

  //   // **Step 7: Assign Formatted Values to Model**
  //   parentComponent.model.sub_total = this.formatNumber(sub_total);
  //   parentComponent.model.discount = this.formatNumber(total_footer_discount);
  //   //parentComponent.model.discount_percent = (discount_percent);
  //   parentComponent.model.gross_amount = this.formatNumber(gross_amount);
  //   parentComponent.model.tax = this.formatNumber(tax_amount + freight_tax_amount);
  //   //this.model.discount = this.formatNumber(total_footer_discount);
  //   parentComponent.model.total = this.formatNumber(grandTotal);
  // }

  // updateGrandTotal(parentComponent: any): void {
  //   let sub_total = parentComponent.model.items.reduce((sum, item) => {
  //     const itemTotal = parseFloat(item.total) || 0;
  //     console.log(`Item total: ${itemTotal}`);
  //     return sum + itemTotal;
  //   }, 0);
  //   console.log(parentComponent.model);

  //   let tax_amount = parentComponent.model.items.reduce((sum, item) => {
  //     const taxTotal = parseFloat(item.tax_amount) || 0;
  //     console.log(`Item total: ${taxTotal}`);
  //     return sum + taxTotal;
  //   }, 0);

  //   let freight = parseFloat(parentComponent.model.freight) || 0;
  //   let round_off = parseFloat(parentComponent.model.round_off) || 0;
  //   console.log("round_off:", round_off);
  //   let discount_percent = parseFloat(parentComponent.model.discount_percent) || 0;
  //   let discount = 0;
  //   if (discount_percent) {
  //     discount = sub_total * (discount_percent / 100);
  //     parentComponent.model.discount = this.formatNumber(discount);
  //   }
  //   else {
  //     discount = parseFloat(parentComponent.model.discount) || 0;
  //   }

  //   let grandTotal = sub_total - discount + tax_amount + round_off + freight;
  //   parentComponent.model.sub_total = this.formatNumber(sub_total);
  //   parentComponent.model.tax = this.formatNumber(tax_amount);
  //   parentComponent.model.total = this.formatNumber(grandTotal);
  // }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
      // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
    }
    return '';
  }

  validateDocumentAndPostingDate(
    parentComponentOrModel: any,
    showAlert: boolean = true
  ): boolean {
    const model = parentComponentOrModel?.model ? parentComponentOrModel.model : parentComponentOrModel;
    return this.dateValidationService.validateDocumentAndPostingDate(model, undefined, { showAlert });
  }

  validateDates(parentComponent: any) {
    if (parentComponent?.model) {
      const docDate =
        parentComponent.model.document_date ||
        parentComponent.model.doc_date ||
        parentComponent.model.invoice_date ||
        parentComponent.model.order_date ||
        parentComponent.model.quote_date;
      const postingDate = parentComponent.model.posting_date;
      if (docDate && postingDate && !this.dateValidationService.isValidDocumentDate(docDate, postingDate)) {
        parentComponent.dateError = 'Document Date should not exceed Posting Date.';
        return;
      }
    }

    const document_date = new Date(parentComponent.model?.document_date);
    const validUntilDate = new Date(parentComponent.model?.valid_until);
    const today = new Date();

    // Clear previous error
    parentComponent.dateError = '';

    // Check if the enquiry_date is in the future
    if (validUntilDate < document_date) {
      parentComponent.dateError =
        'Valid Until Date must be in the Document Date.';
      return;
    }

    // Check if the enquiry_date >= valid_until
    if (parentComponent.model?.valid_until && validUntilDate < document_date) {
      parentComponent.dateError =
        'Valid Until Date must be greater than or equal to the Document date.';
    }
  }

  validateDiscount(parentComponent: any, item: any) {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.unit_price) || 0;
    const discount = parseFloat(item.discount) || 0;
    let sub_total_amount = quantity * unit_price;

    if (discount > sub_total_amount) {
      this.alertService.showAlert(
        'Warning',
        `Discount cannot exceed the Line Total (${sub_total_amount}).`,
        'warning',
      );
      item.discount = 0; // Clear the error if discount is valid

      item.total = sub_total_amount;
      parentComponent.updateGrandTotal();
      return;
    } else {
      // item.total = this.calculateTotal(item);

      item.total = sub_total_amount - discount;
      parentComponent.updateGrandTotal();
    }
  }

  cancelEntry(
    parentComponent: any,
    document_type: any,
    document_id: any,
    onSuccessCallback?: (data: any) => void, // 👈 Added callback
  ) {
    if (
      !parentComponent ||
      !parentComponent.model ||
      !parentComponent.model.items
    ) {
      console.error('Parent component or items array is undefined');
      this.alertService.showAlert(
        'Error',
        'Items could not be reset because the component is invalid.',
        'error',
      );
      return;
    }

    const items = parentComponent.model.items.filter(
      (existingItem: any) =>
        existingItem.item_id && existingItem.item_id !== '',
    );

    this.alertService
      .showConfirm(
        'Are you sure?',
        `Do you want to cancel this ${document_type} entry?`,
      )
      .then((result) => {
        if (result.isConfirmed) {
          if (!document_id) {
            this.toastr.success('Entry has been cancelled.', 'Success');
            parentComponent.back();
          } else {
            this.apiService
              .get(`${document_type}/cancelEntry/${document_id}`)
              .subscribe(
                (data) => {
                  if (data.status === 'success') {
                    this.toastr.success(data.message, 'Success');
                    parentComponent.back();

                    // ✅ Call the callback to update the data list
                    if (onSuccessCallback) {
                      onSuccessCallback(data.data); // Send updated list
                    }
                  } else {
                    this.toastr.error(data.message, 'Warning');
                  }
                },
                (error) => {
                  console.error('Cancel API Error:', error);
                  this.toastr.error('Something went wrong.', 'Error');
                },
              );
          }
        } else if (result.isDismissed) {
          // Optional: handle dismiss
        }
      });
  }

  // Cancel that requires a reason/comment, POSTed as { comment }. Use this
  // (instead of cancelEntry) for document types whose backend cancelEntry
  // reverses accounting/stock and therefore requires a cancellation reason
  // (e.g. Sales Delivery).
  cancelEntryWithReason(
    parentComponent: any,
    document_type: any,
    document_id: any,
    onSuccessCallback?: (data: any) => void,
  ) {
    if (!parentComponent || !parentComponent.model) {
      console.error('Parent component or model is undefined');
      this.alertService.showAlert(
        'Error',
        'Entry could not be cancelled because the component is invalid.',
        'error',
      );
      return;
    }

    this.alertService
      .showConfirm(
        'Are you sure?',
        `Do you want to cancel this ${document_type} entry?`,
      )
      .then((result) => {
        if (!result.isConfirmed) {
          return;
        }

        if (!document_id) {
          this.toastr.success('Entry has been cancelled.', 'Success');
          parentComponent.back();
          return;
        }

        this.alertService
          .promptForInput(
            'Enter comments',
            'Please enter a reason for cancellation:',
          )
          .then((inputResult) => {
            if (!inputResult.isConfirmed) {
              return;
            }

            const comment = inputResult.value?.trim();
            if (!comment) {
              this.alertService.showAlert(
                'Error',
                'Comment is required to cancel.',
                'error',
              );
              return;
            }

            this.apiService
              .post(`${document_type}/cancelEntry/${document_id}`, {
                comment,
              })
              .subscribe(
                (data) => {
                  if (data.status === 'success') {
                    this.toastr.success(data.message, 'Success');

                    // Stay on the document and let the caller refresh it in
                    // place (e.g. re-fetch by id) so the now-Cancelled status
                    // and reversed values are visible. Do NOT navigate away
                    // here — parentComponent.back() would close this view's
                    // tab before the refresh below can show it.
                    if (onSuccessCallback) {
                      onSuccessCallback(data.data);
                    }
                  } else {
                    this.toastr.error(data.message, 'Warning');
                  }
                },
                (error) => {
                  console.error('Cancel API Error:', error);
                  this.toastr.error('Something went wrong.', 'Error');
                },
              );
          });
      });
  }

  closeEntry(
    parentComponent: any,
    document_type: any,
    document_id: any,
    onSuccessCallback?: (data: any) => void, // Optional: refresh data list
  ) {
    if (
      !parentComponent ||
      !parentComponent.model ||
      !parentComponent.model.items
    ) {
      console.error('Parent component or items array is undefined');
      this.alertService.showAlert(
        'Error',
        'Items could not be processed because the component is invalid.',
        'error',
      );
      return;
    }

    const items = parentComponent.model.items.filter(
      (existingItem: any) =>
        existingItem.item_id && existingItem.item_id !== '',
    );

    this.alertService
      .showConfirm(
        'Are you sure?',
        `Do you want to close this ${document_type} entry?`,
      )
      .then((result) => {
        if (result.isConfirmed) {
          this.alertService
            .promptForInput(
              'Enter comments',
              'Please enter a reason for closing:',
            )
            .then((inputResult) => {
              if (inputResult.isConfirmed) {
                const comment = inputResult.value?.trim();

                if (!comment) {
                  this.alertService.showAlert(
                    'Error',
                    'Comment is required to close.',
                    'error',
                  );
                  return;
                }

                if (!document_id) {
                  this.toastr.success('Entry has been closed.', 'Success');
                  parentComponent.back();
                } else {
                  this.apiService
                    .post(`${document_type}/closeEntry/${document_id}`, {
                      comment,
                    })
                    .subscribe(
                      (data) => {
                        if (data.status === 'success') {
                          this.toastr.success(
                            'Entry has been closed.',
                            'Success',
                          );
                          parentComponent.back();

                          // ✅ Refresh list if callback is provided
                          if (onSuccessCallback) {
                            onSuccessCallback(data.data);
                          }
                        } else {
                          this.toastr.error(data.message, 'Warning');
                        }
                      },
                      (error) => {
                        console.error('Close API Error:', error);
                        this.toastr.error('Something went wrong.', 'Error');
                      },
                    );
                }
              }
            });
        } else if (result.isDismissed) {
          // Optional: handle dismiss
        }
      });
  }

  cancelPOEntry(parentComponent: any, document_type: any, document_id: any) {
    if (
      !parentComponent ||
      !parentComponent.model ||
      !parentComponent.model.items
    ) {
      console.error('Parent component or items array is undefined');
      this.alertService.showAlert(
        'Error',
        'Items could not be reset because the component is invalid.',
        'error',
      );
      return;
    }

    const items = parentComponent.model.items.filter(
      (existingItem: any) =>
        existingItem.item_id && existingItem.item_id !== '',
    );

    this.alertService
      .showConfirm('Are you sure?', 'Do you want to cancel this entry?')
      .then((result) => {
        if (result.isConfirmed) {
          this.alertService
            .promptForInput(
              'Enter comments',
              'Please enter a reason for cancelling:',
            )
            .then((inputResult) => {
              if (inputResult.isConfirmed) {
                const comment = inputResult.value?.trim();

                if (!comment) {
                  this.alertService.showAlert(
                    'Error',
                    'Comment is required to cancel.',
                    'error',
                  );
                  return;
                }

                if (!document_id) {
                  this.toastr.success('Entry has been cancelled.', 'Success');
                } else {
                  // Step 3: Send comment to backend
                  this.apiService
                    .post(`${document_type}/cancelPOEntry/${document_id}`, {
                      comment,
                    })
                    .subscribe(
                      (data) => {
                        if (data.status === 'success') {
                          this.toastr.success(
                            'Entry has been cancelled.',
                            'Success',
                          );
                          const tabs = JSON.parse(
                            localStorage.getItem('openedTabs') || '[]',
                          );

                          const tabToClose = tabs.find(
                            (tab: any) => tab.title === 'Edit Purchase Orders',
                          );

                          if (tabToClose && tabToClose.id) {
                            this.tabService.closeTab(tabToClose.id);
                          }
                        } else {
                          this.toastr.error(data.message, 'Warning');
                        }
                      },
                      (error) => {
                        this.toastr.error('Failed to cancel entry.', 'Error');
                        console.error('API Error:', error);
                      },
                    );
                }
              } else {
                this.alertService.showAlert(
                  'Cancelled',
                  'Operation cancelled.',
                  'info',
                );
              }
            })
            .catch((err) => {
              console.error('Prompt error:', err);
              this.alertService.showAlert(
                'Error',
                'Unable to collect comments.',
                'error',
              );
            });
        }
      });
  }

  deleteItem(
    parentComponent: any,
    document_type: any,
    item_id: any,
    index: any,
  ): void {
    this.alertService
      .showConfirm('Are you sure?', 'Do you want to delete this row?')
      .then((result) => {
        if (result.isConfirmed) {
          if (item_id === '' || item_id === null || item_id === undefined) {
            // Remove the item from the array using splice
            parentComponent.model.items.splice(index, 1);
            setTimeout(() => parentComponent.updateGrandTotal(), 0);

            // Ensure change detection picks up the change
            parentComponent.model.items = [...parentComponent.model.items];
          } else {
            this.apiService
              .get(document_type + '/deleteItem/' + item_id)
              .subscribe(
                (data) => {
                  if (data.status == 'success') {
                    this.alertService.showAlert(
                      'Deleted!',
                      'Row has been deleted.',
                      'success',
                    );
                    parentComponent.model.items.splice(index, 1);
                    parentComponent.model.items = [
                      ...parentComponent.model.items,
                    ];
                    parentComponent.addInput('');
                    setTimeout(() => parentComponent.updateGrandTotal(), 0);
                  } else {
                    this.alertService.showAlert(
                      'Warning!',
                      data.message,
                      'error',
                    );
                  }
                },
                (error) => {
                  // Handle error scenario
                  console.error('Error deleting item:', error);
                  this.alertService.showAlert(
                    'Deleted!',
                    'Couldnot deleted this row.',
                    'success',
                  );
                },
              );
          }
        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });
  }
  // deleteItem(parentComponent: any, document_type: any, item_id: any, index: any): Promise<void> {
  //   return new Promise((resolve, reject) => {
  //     this.alertService.showConfirm('Are you sure?', 'Do you want to delete this row?').then((result) => {
  //       if (result.isConfirmed) {
  //         if (!item_id) {
  //           parentComponent.model.items.splice(index, 1);
  //           parentComponent.model.items = [...parentComponent.model.items];
  //           resolve();
  //         } else {
  //           this.apiService.get(document_type + '/deleteItem/' + item_id)
  //             .subscribe(
  //               data => {
  //                 if (data.status == 'success') {
  //                   this.alertService.showAlert('Deleted!', 'Row has been deleted.', 'success');
  //                   parentComponent.model.items.splice(index, 1);
  //                   parentComponent.model.items = [...parentComponent.model.items];
  //                   parentComponent.addInput('');
  //                   resolve();
  //                 } else {
  //                   this.alertService.showAlert('Warning!', data.message, 'error');
  //                   reject(data.message);
  //                 }
  //               },
  //               error => {
  //                 console.error('Error deleting item:', error);
  //                 this.alertService.showAlert('Error!', 'Could not delete this row.', 'error');
  //                 reject(error);
  //               }
  //             );
  //         }
  //       } else {
  //         reject('Cancelled');
  //       }
  //     });
  //   });
  // }

  viewApprovals(document_id, document_type) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg',
    };

    const modalRef = this.modalService.open(
      ViewAuthorizationComponent,
      modalOptions,
    );
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = document_id;
    modalRef.componentInstance.document_type = document_type;
  }

  async getCostingByCostcenterProjectId(
    cost_center_id: any,
    project_id: any,
  ): Promise<any> {
    return this.apiService
      .post('costcenter/getCostingByCostcenterProjectId', {
        cost_center_id: cost_center_id,
        project_id: project_id,
      })
      .toPromise()
      .then((data) => {
        return data;
      });
  }

  async getCostingByProjectId(project_id: any): Promise<any> {
    return this.apiService
      .post('costcenter/getCostingByProjectId', { project_id: project_id })
      .toPromise()
      .then((data) => {
        return data.data;
      });
  }

  async getPurchaseValueByProjectId(project_id: any, po_id: any): Promise<any> {
    return this.apiService
      .post('bpproject/getPurchaseValueByProjectId', {
        project_id: project_id,
        po_id: po_id,
      })
      .toPromise()
      .then((data) => {
        return data.data;
      });
  }

  viewRevisionDocument(document_type: any, document_id: any, revision_id: any) {
    const modalOptions = {
      keyboard: false,
      size: 'xl',
    };

    // Map document types to components
    const componentMap = {
      'Sales Enquiry': ViewSalesEnquiry,
      'Sales Quotation': ViewSalesQuote,
      'Sales Orders': ViewSalesOrder,
      'Sales Delivery': ViewSalesDelivery,
      'Sales Invoice': ViewSalesInvoice,
      'Sales Credit Memo': ViewSalesCredit,
      'Sales Return': ViewSalesReturn,
      'Return Request': ViewSalesReturn,
      'Purchase Indent': ViewindentComponent,
      'Purchase Enquiry': ViewPurchaseEnquiry,
      'Purchase Quotation': ViewPurhcaseQuote,
      'Purchase Orders': ViewPurchaseOrder,
      'Purchase Receipt PO': ViewPurchaseReceipt,
      'Purchase Receipt': ViewPurchaseReceipt,
      'Purchase Invoice': ViewPurchaseInvoice,
      'Purchase Credit Memo': ViewPurchaseCredit,
      'Purchase Return': ViewPurchaseReturn,
      'Material Issue': ViewissueComponent,
      'Material Receipt': ViewMaterialReceipt,
      'Material Transfer': ViewMaterialTransfer,
      'Maintenance Carried Out': ViewMcarriedoutComponent,
      'Maintenance Carriedout': ViewMcarriedoutComponent,
      'Job Card': ViewJobCardComponent,
      'Fuel Distribution': ViewFueldistributionComponent,
      'Tanker Fuel Transfer': ViewTrankerFuelComponent,
      Items: ViewItemComponent,
      Vehicle: AddVehicleComponent,
      'Journal Entry': ViewjournalComponent,
      'Job Transmittal Sheet': ViewJobtransmittalComponent,
      'Job Costing': ViewJobcostingComponent,
    };

    // Select the component based on the document type
    const pageComponent = componentMap[document_type];

    if (pageComponent) {
      const modalRef = this.modalService.open(pageComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;

      modalRef.componentInstance.document_id = document_id;
      modalRef.componentInstance.revision_id = revision_id;
    } else {
      console.error('No component found for document type:', document_type);
    }
  }
}
