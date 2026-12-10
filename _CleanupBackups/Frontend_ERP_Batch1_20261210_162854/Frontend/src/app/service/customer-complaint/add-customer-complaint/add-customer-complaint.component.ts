import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  QueryList,
  SimpleChanges,
  ViewChild,
  ViewChildren,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm, FormBuilder, FormGroup } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import {
  NgbActiveModal,
  NgbModal,
  NgbModalOptions,
} from '@ng-bootstrap/ng-bootstrap';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { UsersService } from 'src/app/_services/users.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindServiceContractComponent } from '../../service-contract/find-service-contract/find-service-contract.component';
import { FindServiceCallComponent } from '../../service-call/find-service-call/find-service-call.component';
import { FindServiceCompletionComponent } from '../../service-completion/find-service-completion/find-service-completion.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
// import { FindservicecallComponent } from 'src/app/service/servicecalls/findservicecall/findservicecall.component';
// import { FindservicecompletionComponent } from 'src/app/service/service-completion/findservicecompletion/findservicecompletion.component';
// import { FindservicecontractComponent } from 'src/app/service/service-contract/findservicecontract/findservicecontract.component';
// import { FindinvoiceComponent } from 'src/app/accounts/invoice/findinvoice/findinvoice.component';

@Component({
  selector: 'app-add-customer-complaint',
  templateUrl: './add-customer-complaint.component.html',
  styleUrls: ['./add-customer-complaint.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe],
})
export class AddCustomerComplaintComponent {
  // ========== SECTION 1: ViewChild & Template Variables ==========
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  // ========== SECTION 2: Input Properties ==========
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  // ========== SECTION 3: Component State Variables ==========
  // Context Menu
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  // Button Configs
  buttonConfig = { name: 'Back', onclickevent: () => this.back() };
  iconButtonConfig = [
    { name: 'Print', onclickevent: () => this.printRecord() },
    { name: 'Excel', onclickevent: () => this.excelRecord() },
    { name: 'PDF', onclickevent: () => this.viewReport() },
    { name: 'Find', onclickevent: () => this.findRecord() },
    { name: 'Add New', onclickevent: () => this.addNewRecord() },
    { name: 'First Record', onclickevent: () => this.firstRecord() },
    { name: 'Previous Record', onclickevent: () => this.previousRecord() },
    { name: 'Next Record', onclickevent: () => this.nextRecord() },
    { name: 'Last Record', onclickevent: () => this.lastRecord() },
    { name: 'Duplicate', onclickevent: () => this.duplicateRecord() },
    { name: 'Back', onclickevent: () => this.back() },
  ];

  // Data & UI State
  inputValue: string = '';
  isReadOnly: boolean = true;
  print_flg: boolean;
  loading = false;
  returnUrl: string | undefined;
  errors: Array<string> = [];
  editMode: boolean = false;
  searchIconActive: boolean;
  current_date = new Date();
  id: any;
  btnName: any;
  is_disabled: boolean = false;

  // File & Attachments
  fileUrl = DattaConfig.fileUrl;
  types = 'customer_complaint';
  fileExt: string = 'JPG, GIF, PNG, PDF, DOC, DOCX, XLS, XLSX';
  maxFiles: number = 5;
  maxSize: number = 10;
  contractSearchIconActive: boolean;
  serviceCallSearchIconActive: boolean;
  serviceCompletionSearchIconActive: boolean;
  invoiceSearchIconActive: boolean;
  assignedToSearchIconActive: boolean;

  // Dropdown Lists
  complaint_source_list = ['Phone', 'Email', 'WhatsApp', 'Walk-In'];
  complaint_type_list = ['Service', 'Product', 'Billing', 'Behaviour'];
  complaint_priority_list = ['Low', 'Medium', 'High', 'Critical'];
  complaint_status_list = [
    'Open',
    'In Progress',
    'Resolved',
    'Closed',
    'Escalated',
  ];
  customer_list: any = [];
  branch_list: any = [];

  // User & Permission
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};

  // Form & Model
  customerComplaintForm!: FormGroup;
  model: any = {
    status: 'Open',
    complaint_num: '',
    complaint_date: new Date().toISOString().slice(0, 10),
    owner_id: null,
    owner: { last_name: '', first_name: '' },

    // HEADER - Customer fields
    customer_id: '',
    customer: null,
    customer_code: '',
    customer_name: '',
    branch_location: '',
    contact_person: '',
    mobile_num: '',
    email_id: '',

    // HEADER - Reference fields
    contract_id: '',
    contract: null,
    contract_reference: '',
    service_call_id: '',
    service_call: null,
    service_call_num: '',
    service_completion_id: '',
    service_completion: null,
    service_completion_num: '',
    invoice_id: '',
    invoice: null,
    invoice_bill_num: '',

    // HEADER - Complaint details
    complaint_source: '',
    complaint_type: '',
    complaint_priority: 'Medium',
    complaint_status: 'Open',
    resolution_date: '',

    // COMPLAINT TAB
    complaint_details: {
      complaint_description: '',
      customer_expectation: '',
    },

    // RESOLUTION DETAILS TAB
    resolution_details: {
      assigned_to_id: '',
      assigned_to: null,
      resolution_details: '',
      resolution_date: '',
    },

    // REMARKS & ATTACHMENTS TAB
    remarks_attachments: {
      internal_remarks: '',
      attachments_list: [],
    },
  };

  // Subscription
  private subscription: Subscription;

  // ========== SECTION 4: Constructor & Dependencies ==========
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    private iconButtonService: IconButtonService,
    private loadingService: LoadingService,
    private tabService: TabService,
    private userService: UsersService,
    private fb: FormBuilder,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.login_user = this.userService.getEmpDetails();
  }

  // ========== SECTION 5: Angular Lifecycle Hooks ==========
  ngOnInit() {
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.customerComplaintForm = this.fb.group({
      complaint_date: [''],
      resolution_date: [''],
    });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      if (this.itemId != 0) this.setupEditMode(this.itemId);
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  // ========== SECTION 6: Initialization Methods ==========
  private initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status !== 'Open';
        this.initializeContextMenus();
      }
    });
  }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1(
      'customer_complaint',
      this.model,
    );
    this.contextMainMenuOptions =
      this.contextMenuService.getContextMenuOptions1(
        'customer_complaint',
        this.model,
      );
  }

  // ========== SECTION 7: Setup Methods ==========
  setupAddMode() {
    this.is_disabled = false;
    this.btnName = 'Save';
    this.getNextItem();
    this.editMode = true;
    this.resetModel();
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    this.editMode = true;
    this.btnName = 'Update';
    this.getItemData(itemId);
  }

  private resetModel() {
    this.model = {
      status: 'Open',
      complaint_num: '',
      complaint_date: this.current_date.toISOString().slice(0, 10),
      owner_id: this.login_user?.id,
      owner: this.login_user || { last_name: '', first_name: '' },

      // HEADER - Customer fields
      customer_id: '',
      customer: null,
      customer_code: '',
      customer_name: '',
      branch_location: '',
      contact_person: '',
      mobile_num: '',
      email_id: '',

      // HEADER - Reference fields
      contract_id: '',
      contract: null,
      contract_reference: '',
      service_call_id: '',
      service_call: null,
      service_call_num: '',
      service_completion_id: '',
      service_completion: null,
      service_completion_num: '',
      invoice_id: '',
      invoice: null,
      invoice_bill_num: '',

      // HEADER - Complaint details
      complaint_source: '',
      complaint_type: '',
      complaint_priority: 'Medium',
      complaint_status: 'Open',
      resolution_date: '',

      // COMPLAINT TAB
      complaint_details: {
        complaint_description: '',
        customer_expectation: '',
      },

      // RESOLUTION DETAILS TAB
      resolution_details: {
        assigned_to_id: '',
        assigned_to: null,
        resolution_details: '',
        resolution_date: '',
      },

      // REMARKS & ATTACHMENTS TAB
      remarks_attachments: {
        internal_remarks: '',
        attachments_list: [],
      },
    };
  }

  // ========== SECTION 8: Data Fetching Methods ==========
  getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe((data) => {
      var dataList = data.data;
      this.branch_list = dataList?.userbranch_list;
    });
  }

  getNextItem() {
    this.apiService
      .post('documentnumbering/getNextItem', {
        code_type: 'CC',
        menu_id: this.menuId,
      })
      .subscribe((data) => {
        if (data.data != '') {
          this.model.complaint_num = data.data;
        } else {
          this.model.complaint_num = '';
          this.alertService.showAlert(
            'Warning!',
            'Please set the Document number format.',
            'warning',
          );
        }
      });
  }

  getItemData(item_id: any) {
    this.apiService.get('customer-complaint/' + item_id).subscribe((data) => {
      const responseData = data.data;

      this.model = {
        status: responseData.status || 'Open',
        cancel_reason: responseData.cancel_reason || '',
        complaint_num: responseData.complaint_num || '',
        complaint_date:
          responseData.complaint_date ||
          this.current_date.toISOString().slice(0, 10),
        owner_id: responseData.owner_id || this.login_user?.id,
        owner: responseData.owner ||
          this.login_user || { last_name: '', first_name: '' },

        // HEADER - Customer fields
        customer_id: responseData.customer_id || '',
        customer: responseData.customer || null,
        customer_code: responseData.customer_code || '',
        customer_name: responseData.customer_name || '',
        branch_location: responseData.branch_location || '',
        contact_person: responseData.contact_person || '',
        mobile_num: responseData.mobile_num || '',
        email_id: responseData.email_id || '',

        // HEADER - Reference fields
        contract_id: responseData.contract_id || '',
        contract: responseData.contract || null,
        contract_reference: responseData.contract_reference || '',
        service_call_id: responseData.service_call_id || '',
        service_call: responseData.service_call || null,
        service_call_num: responseData.service_call_num || '',
        service_completion_id: responseData.service_completion_id || '',
        service_completion: responseData.service_completion || null,
        service_completion_num: responseData.service_completion_num || '',
        invoice_id: responseData.invoice_id || '',
        invoice: responseData.invoice || null,
        invoice_bill_num: responseData.invoice_bill_num || '',

        // HEADER - Complaint details
        complaint_source: responseData.complaint_source || '',
        complaint_type: responseData.complaint_type || '',
        complaint_priority: responseData.complaint_priority || 'Medium',
        complaint_status: responseData.complaint_status || 'Open',
        resolution_date: responseData.resolution_date || '',

        // COMPLAINT TAB
        complaint_details: responseData.complaint_details || {
          complaint_description: responseData.complaint_description || '',
          customer_expectation: responseData.customer_expectation || '',
        },

        // RESOLUTION DETAILS TAB
        resolution_details: responseData.resolution_details || {
          assigned_to_id: responseData.assigned_to_id || '',
          assigned_to: responseData.assigned_to || null,
          resolution_details: responseData.resolution_details || '',
          resolution_date: responseData.resolution_date || '',
        },

        // REMARKS & ATTACHMENTS TAB
        remarks_attachments: responseData.remarks_attachments || {
          internal_remarks: responseData.internal_remarks || '',
          attachments_list: responseData.attachments_list || [],
        },
      };

      // Remove old fields if they exist at root level
      delete this.model.complaint_description;
      delete this.model.customer_expectation;
      delete this.model.assigned_to_id;
      delete this.model.assigned_to;
      delete this.model.resolution_details;
      delete this.model.internal_remarks;
      delete this.model.attachments_list;

      this.initializeContextMenus();
    });
  }

  // ========== SECTION 9: CRUD Operations ==========
  saveFormsubmit(f: NgForm) {
    if (!this.model.customer_id) {
      this.alertService.showAlert(
        'Warning!',
        `Customer is required.`,
        'warning',
      );
      return;
    }

    const itemId = this.model.id;
    if (itemId == '' || itemId == undefined) {
      this.saveItem(this.model);
    } else {
      this.updateItem(this.model);
    }
  }

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('customer-complaint/add', model).subscribe(
      (data) => {
        if (data.status == 'success') {
          this.toastr.success(data.message, 'Success');
          this.back();
        } else {
          this.toastr.error(data.message, 'Error');
        }
        this.loadingService.hide();
      },
      (error) => {
        this.loadingService.hide();
        this.toastr.error('Error saving customer complaint', 'Error');
      },
    );
  }

  updateItem(model: any) {
    this.loadingService.show();
    const itemId = model.id;

    this.apiService
      .post('customer-complaint/update/' + itemId, model)
      .subscribe({
        next: (data) => {
          if (data.status == 'success') {
            this.toastr.success(data.message, 'Success');
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating customer complaint:', error);
        },
        complete: () => {
          this.loadingService.hide();
        },
      });
  }

  // ========== SECTION 10: Modal & Selection Methods ==========
  openAddModal(type: string): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };

    switch (type) {
      case 'customer':
        this.openCustomerModal(modalOptions);
        break;
      case 'contract':
        this.openContractModal(modalOptions);
        break;
      case 'service_call':
        this.openServiceCallModal(modalOptions);
        break;
      case 'service_completion':
        this.openServiceCompletionModal(modalOptions);
        break;
      case 'invoice':
        this.openInvoiceModal(modalOptions);
        break;
        case 'assigned_to':
      this.openAssignedToModal(modalOptions);
      break;

    }
  }

  private openCustomerModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Customer';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadCustomerDetails(item);
      modalRef.close();
    });
  }

  private openContractModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(
      FindServiceContractComponent,
      modalOptions,
    );
    modalRef.componentInstance.modalRef = modalRef;

    if (this.model.customer_id) {
      modalRef.componentInstance.customer_id = this.model.customer_id;
    }

    modalRef.componentInstance.selectedServiceContract.subscribe(
      (item: any) => {
        this.loadContractDetails(item);
        modalRef.close();
      },
    );
  }

  private openServiceCallModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindServiceCallComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;

    if (this.model.customer_id) {
      modalRef.componentInstance.customer_id = this.model.customer_id;
    }

    modalRef.componentInstance.selectedServiceCall.subscribe((item: any) => {
      this.loadServiceCallDetails(item);
      modalRef.close();
    });
  }

  private openServiceCompletionModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(
      FindServiceCompletionComponent,
      modalOptions,
    );
    modalRef.componentInstance.modalRef = modalRef;

    if (this.model.customer_id) {
      modalRef.componentInstance.customer_id = this.model.customer_id;
    }

    modalRef.componentInstance.selectedServiceCompletion.subscribe(
      (item: any) => {
        this.loadServiceCompletionDetails(item);
        modalRef.close();
      },
    );
  }

  private openInvoiceModal(modalOptions: NgbModalOptions) {
    // const modalRef = this.mService.open(FindinvoiceComponent, modalOptions);
    // modalRef.componentInstance.modalRef = modalRef;
    // modalRef.componentInstance.selectedInvoice.subscribe((item: any) => {
    //   this.loadInvoiceDetails(item);
    //   modalRef.close();
    // });
  }

  private openAssignedToModal(modalOptions: NgbModalOptions) {
  const modalRef = this.mService.open(FindempComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  modalRef.componentInstance.employee_type = 'Employee';
  modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    this.loadAssignedToDetails(item);
    modalRef.close();
  });
}

  // ========== SECTION 11: Data Loading Methods ==========
loadCustomerDetails(customer: any) {
  this.model.customer = customer;
  this.model.customer_id = customer.id;
  this.model.customer_code = customer.code;
  this.model.customer_name = customer.name;
  this.model.contact_person = customer.contact_person || '';
  this.model.mobile_num = customer.phone || '';
  this.model.email_id = customer.email || '';
  this.model.branch_location = customer.branch || '';
  
  // RESET all reference fields when customer changes
  this.model.contract = null;
  this.model.contract_id = '';
  this.model.contract_reference = '';
  
  this.model.service_call = null;
  this.model.service_call_id = '';
  this.model.service_call_num = '';
  
  this.model.service_completion = null;
  this.model.service_completion_id = '';
  this.model.service_completion_num = '';
  
  this.model.invoice = null;
  this.model.invoice_id = '';
  this.model.invoice_bill_num = '';
  
  this.model.resolution_details.assigned_to = null;
  this.model.resolution_details.assigned_to_id = '';
  
  this.toastr.info('Customer changed. Please select references.', 'Info');
}
  toggleContractSearchIcon(active: boolean) {
    this.contractSearchIconActive = active;
  }

  onContractKeyDown(event: KeyboardEvent) {
    const inputElement = event.target as HTMLInputElement;
    if (
      (event.key === 'Tab' || event.key === 'Enter') &&
      inputElement.value.trim() === ''
    ) {
      event.preventDefault();
      this.openAddModal('contract');
    }
  }

  loadContractDetails(contract: any) {
    console.log('contract', contract);

    if (!contract) return;

    this.model.contract = contract;
    this.model.contract_id = contract.id;
    this.model.contract_reference =
      contract.contract_code || contract.contract_num;

    if (!this.model.customer_id && contract.customer) {
      this.loadCustomerDetails(contract.customer);
    }
  }

  toggleServiceCallSearchIcon(active: boolean) {
    this.serviceCallSearchIconActive = active;
  }

  onServiceCallKeyDown(event: KeyboardEvent) {
    const inputElement = event.target as HTMLInputElement;
    if (
      (event.key === 'Tab' || event.key === 'Enter') &&
      inputElement.value.trim() === ''
    ) {
      event.preventDefault();
      this.openAddModal('service_call');
    }
  }

  loadServiceCallDetails(serviceCall: any) {
    console.log('serviceCall', serviceCall);

    if (!serviceCall) return;

    this.model.service_call = serviceCall;
    this.model.service_call_id = serviceCall.id;
    this.model.service_call_num = serviceCall.service_call_num;

    if (!this.model.customer_id && serviceCall.customer) {
      this.loadCustomerDetails(serviceCall.customer);
    }
  }

  toggleServiceCompletionSearchIcon(active: boolean) {
    this.serviceCompletionSearchIconActive = active;
  }

  onServiceCompletionKeyDown(event: KeyboardEvent) {
    const inputElement = event.target as HTMLInputElement;
    if (
      (event.key === 'Tab' || event.key === 'Enter') &&
      inputElement.value.trim() === ''
    ) {
      event.preventDefault();
      this.openAddModal('service_completion');
    }
  }

  loadServiceCompletionDetails(serviceCompletion: any) {
    console.log('serviceCompletion', serviceCompletion);

    if (!serviceCompletion) return;

    this.model.service_completion = serviceCompletion;
    this.model.service_completion_id = serviceCompletion.id;
    this.model.service_completion_num = serviceCompletion.completion_num;

    // Load service call details from completion
    if (serviceCompletion.service_call) {
      this.model.service_call = serviceCompletion.service_call;
      this.model.service_call_id = serviceCompletion.service_call.id;
      this.model.service_call_num =
        serviceCompletion.service_call.service_call_num;

      // Load customer details from service call if not already loaded
      if (!this.model.customer_id && serviceCompletion.service_call.customer) {
        this.loadCustomerDetails(serviceCompletion.service_call.customer);
      }
    }
  }
  toggleInvoiceSearchIcon(active: boolean) {
    this.invoiceSearchIconActive = active;
  }

  onInvoiceKeyDown(event: KeyboardEvent) {
    const inputElement = event.target as HTMLInputElement;
    if (
      (event.key === 'Tab' || event.key === 'Enter') &&
      inputElement.value.trim() === ''
    ) {
      event.preventDefault();
      this.openAddModal('invoice');
    }
  }

  loadInvoiceDetails(invoice: any) {
    console.log('invoice', invoice);

    if (!invoice) return;

    this.model.invoice = invoice;
    this.model.invoice_id = invoice.id;
    this.model.invoice_bill_num = invoice.invoice_num || invoice.bill_num;

    if (!this.model.customer_id && invoice.customer) {
      this.loadCustomerDetails(invoice.customer);
    }
  }

  toggleAssignedToSearchIcon(active: boolean) {
  this.assignedToSearchIconActive = active;
}

onAssignedToKeyDown(event: KeyboardEvent) {
  const inputElement = event.target as HTMLInputElement;
  if ((event.key === 'Tab' || event.key === 'Enter') && inputElement.value.trim() === '') {
    event.preventDefault();
    this.openAddModal('assigned_to');
  }
}

loadAssignedToDetails(employee: any) {
  console.log("assignedTo", employee);
  
  if (!employee) return;

  this.model.resolution_details.assigned_to = employee;
  this.model.resolution_details.assigned_to_id = employee.id;
}


  // ========== SECTION 12: UI & Event Handlers ==========
  onKeyDown(event: KeyboardEvent, modelType: string) {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType);
    }
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(
      event,
      this.findNo,
      'customer-complaint',
    );
    this.isReadOnly = true;
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    if (this.contextMenuOptions) {
      this.contextMenu.show(event, item, this.contextMenuOptions);
    }
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
  }
  updateAttachments(updatedAttachments: any[]) {
    this.model.remarks_attachments.attachments_list = updatedAttachments;
  }
  // ========== SECTION 13: Context Menu Handlers ==========
  onOptionSelected(data: any): void {
    const option = data.option;

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(
          this,
          'customer-complaint',
          this.model.id,
          () => { this.getItemData(this.model.id); },
        );
        break;
      case 'close':
        this.modalService.closeEntry(
          this,
          'customer-complaint',
          this.model.id,
          (updatedList) => {},
        );
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap(
          'customer_complaint',
          this.model.id,
          'service',
        );
        break;
    }
  }

  // ========== SECTION 14: Navigation Methods ==========
  back() {
    this.tabService.back('service/customer-complaint', this.tabId);
  }

  send() {
    this.ngForm.onSubmit(undefined);
  }

  // ========== SECTION 15: Icon Button Methods ==========
  findRecord() {
    this.title = 'View Customer Complaint';
    this.isReadOnly = false;
    this.iconButtonService.findRecord(
      this.findNo,
      this.iconButtonService.model,
      'customer-complaint',
    );
  }

  addNewRecord() {
    this.title = 'Add Customer Complaint';
    this.iconButtonService.addNewRecord(
      'customer-complaint',
      this,
      this.model.id,
    );
  }

  previousRecord() {
    this.title = 'View Customer Complaint';
    this.iconButtonService.previousRecord(this.model.id, 'customer-complaint');
  }

  nextRecord() {
    this.title = 'View Customer Complaint';
    this.iconButtonService.nextRecord(this.model.id, 'customer-complaint');
  }

  firstRecord() {
    this.title = 'View Customer Complaint';
    this.iconButtonService.firstRecord('customer-complaint', this.model.id);
  }

  async lastRecord() {
    this.title = 'View Customer Complaint';
    await this.iconButtonService.lastRecord(
      this.model.id,
      'customer-complaint',
    );
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'customer-complaint');
  }

  async duplicateRecord() {
    this.title = 'Add Customer Complaint';
    await this.iconButtonService.duplicateRecord(
      'customer-complaint',
      this.model,
    );
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'customer_complaint');
  }
}
