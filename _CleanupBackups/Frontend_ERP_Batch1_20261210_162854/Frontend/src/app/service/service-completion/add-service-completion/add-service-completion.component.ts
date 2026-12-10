import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm, FormBuilder, FormGroup } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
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
import { FindServiceCallComponent } from '../../service-call/find-service-call/find-service-call.component';
import { FindServiceExecutionComponent } from '../../service-execution/find-service-execution/find-service-execution.component';
// import { FindjobcardComponent } from 'src/app/service/jobcard/findjobcard/findjobcard.component';
// import { FindservicecallComponent } from 'src/app/service/servicecalls/findservicecall/findservicecall.component';

@Component({
  selector: 'app-add-service-completion',
  templateUrl: './add-service-completion.component.html',
  styleUrls: ['./add-service-completion.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddServiceCompletionComponent {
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
    { name: 'Back', onclickevent: () => this.back() }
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
  types = "service_completion";
  feedbackTypes = "service_completion_feedback";
  fileExt: string = "JPG, GIF, PNG, PDF, DOC, DOCX, XLS, XLSX";
  maxFiles: number = 5;
  maxSize: number = 10;

  // Dropdown Lists
  service_type_list = ['Breakdown', 'Preventive', 'AMC', 'MMC'];
  service_status_list = ['Completed'];
  customer_confirmation_list = ['Accepted', 'Not Accepted'];
  customer_feedback_list = ['Excellent', 'Good', 'Average', 'Poor'];
  customer_list: any = [];
  branch_list: any = [];
  serviceCallSearchIconActive: boolean = false;
  jobCardSearchIconActive: boolean = false;
  // User & Permission
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};

  // Form & Model
  serviceCompletionForm!: FormGroup;
model: any = {
  status: 'Open',
  completion_num: '',
  completion_date: new Date().toISOString().slice(0, 10),
  owner_id: null,
  owner: { last_name: '', first_name: '' },
  
  // HEADER - References
  service_call_id: '',
  service_call: null,
  service_call_num: '',
  job_card_id: '',
  job_card: null,
  job_card_num: '',
  
  // HEADER - Customer fields
  customer_id: '',
  customer: null,
  customer_code: '',
  customer_name: '',
  branch_location: '',
  contact_person: '',
  mobile_num: '',
  email_id: '',
  
  // HEADER - Service details
  service_type: 'Breakdown',
  service_status: 'Completed',
  
  // // WORK DETAILS TAB
  // work_details: {
  //   work_performed: '',
  //   spare_parts_used: '',
  //   technician_notes: ''
  // },
  
  // // COMPLETION ITEMS TAB - Array of objects
  // completion_items: [{
  //   id: '',
  //   sr_no: 1,
  //   description: '',
  //   quantity: 1,
  //   unit: '',
  //   remarks: '',
  //   is_deleted: false
  // }],
  
  // CUSTOMER FEEDBACK TAB
  customer_feedback: {
    customer_confirmation: '',
    customer_feedback: '',
    attachments_list: []
  },
  
  // REMARKS & ATTACHMENTS TAB
  remarks_attachments: {
    internal_remarks: '',
    customer_remarks: '',
    attachments_list: []
  }
};
  // Completion Items Table
  completionItems: any[] = [];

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
    this.serviceCompletionForm = this.fb.group({
      completion_date: [''],
      service_call_num: [''],
      job_card_num: ['']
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
        this.is_disabled = this.model.status !== "Open";
        this.initializeContextMenus();
      }
    });
  }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_completion', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_completion', this.model);
  }

  // ========== SECTION 7: Setup Methods ==========
  setupAddMode() {
    this.is_disabled = false;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    this.resetModel();
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);
  }

private resetModel() {
  this.model = {
    status: 'Open',
    completion_num: '',
    completion_date: this.current_date.toISOString().slice(0, 10),
    owner_id: this.login_user?.id,
    owner: this.login_user || { last_name: '', first_name: '' },
    
    // HEADER - References
    service_call_id: '',
    service_call: null,
    service_call_num: '',
    job_card_id: '',
    job_card: null,
    job_card_num: '',
    
    // HEADER - Customer fields
    customer_id: '',
    customer: null,
    customer_code: '',
    customer_name: '',
    branch_location: '',
    contact_person: '',
    mobile_num: '',
    email_id: '',
    
    // HEADER - Service details
    service_type: 'Breakdown',
    service_status: 'Completed',
    
    // WORK DETAILS TAB
    work_details: {
      work_performed: '',
      spare_parts_used: '',
      technician_notes: ''
    },
    
    // COMPLETION ITEMS TAB
    completion_items: [{
      id: '',
      sr_no: 1,
      description: '',
      quantity: 1,
      unit: '',
      remarks: '',
      is_deleted: false
    }],
    
    // CUSTOMER FEEDBACK TAB
    customer_feedback: {
      customer_confirmation: '',
      customer_feedback: '',
      attachments_list: []
    },
    
    // REMARKS & ATTACHMENTS TAB
    remarks_attachments: {
      internal_remarks: '',
      customer_remarks: '',
      attachments_list: []
    }
  };
  
  this.completionItems = this.model.completion_items;
}

  // ========== SECTION 8: Data Fetching Methods ==========
  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(data => {
        var dataList = data.data;
        this.branch_list = dataList?.userbranch_list;
      });
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: 'SCMP', menu_id: this.menuId })
      .subscribe(data => {
        if (data.data != '') {
          this.model.completion_num = data.data;
        } else {
          this.model.completion_num = '';
          this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
        }
      });
  }

getItemData(item_id: any) {
  this.apiService.get('service-completion/' + item_id)
    .subscribe(data => {
      const responseData = data.data;
      
      this.model = {
        status: responseData.status || 'Open',
        completion_num: responseData.completion_num || '',
        completion_date: responseData.completion_date || this.current_date.toISOString().slice(0, 10),
        owner_id: responseData.owner_id || this.login_user?.id,
        owner: responseData.owner || this.login_user || { last_name: '', first_name: '' },
        
        // HEADER - References
        service_call_id: responseData.service_call_id || '',
        service_call: responseData.service_call || null,
        service_call_num: responseData.service_call_num || '',
        job_card_id: responseData.job_card_id || '',
        job_card: responseData.job_card || null,
        job_card_num: responseData.job_card_num || '',
        
        // HEADER - Customer fields
        customer_id: responseData.customer_id || '',
        customer: responseData.customer || null,
        customer_code: responseData.customer_code || '',
        customer_name: responseData.customer_name || '',
        branch_location: responseData.branch_location || '',
        contact_person: responseData.contact_person || '',
        mobile_num: responseData.mobile_num || '',
        email_id: responseData.email_id || '',
        
        // HEADER - Service details
        service_type: responseData.service_type || 'Breakdown',
        service_status: responseData.service_status || 'Completed',
        
        // WORK DETAILS TAB
        work_details: responseData.work_details || {
          work_performed: responseData.work_performed || '',
          spare_parts_used: responseData.spare_parts_used || '',
          technician_notes: responseData.technician_notes || ''
        },
        
        // COMPLETION ITEMS TAB
        completion_items: responseData.completion_items || responseData.completion_items || [{
          id: '',
          sr_no: 1,
          description: '',
          quantity: 1,
          unit: '',
          remarks: '',
          is_deleted: false
        }],
        
        // CUSTOMER FEEDBACK TAB
        customer_feedback: responseData.customer_feedback || {
          customer_confirmation: responseData.customer_confirmation || '',
          customer_feedback: responseData.customer_feedback || '',
          attachments_list: responseData.feedback_attachments_list || []
        },
        
        // REMARKS & ATTACHMENTS TAB
        remarks_attachments: responseData.remarks_attachments || {
          internal_remarks: responseData.internal_remarks || '',
          customer_remarks: responseData.customer_remarks || '',
          attachments_list: responseData.attachments_list || []
        }
      };
      
      // Remove old fields
      delete this.model.work_performed;
      delete this.model.spare_parts_used;
      delete this.model.technician_notes;
      delete this.model.customer_confirmation;
      delete this.model.customer_feedback;
      delete this.model.feedback_attachments_list;
      delete this.model.internal_remarks;
      delete this.model.customer_remarks;
      delete this.model.attachments_list;
      
      this.completionItems = this.model.completion_items;
      this.initializeContextMenus();
    });
}

  // ========== SECTION 9: CRUD Operations ==========
saveFormsubmit(f: NgForm) {
  if (!this.model.service_call_id) {
    this.alertService.showAlert("Warning!", `Service Call is required.`, "warning");
    return;
  }

  const itemId = this.model.id;
  
  // Ensure completion_items is set
  this.model.completion_items = this.completionItems;

  if (itemId == "" || itemId == undefined) {
    this.saveItem(this.model);
  } else {
    this.updateItem(this.model);
  }
}
  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('service-completion/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          this.toastr.error('Error saving service completion', 'Error');
        }
      );
  }

  updateItem(model: any) {
    this.loadingService.show();
    const itemId = model.id;

    this.apiService.post('service-completion/update/' + itemId, model)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating service completion:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  // ========== SECTION 10: Modal & Selection Methods ==========
  openAddModal(type: string): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };

    switch (type) {
      case 'service_call':
        this.openServiceCallModal(modalOptions);
        break;
      case 'job_card':
        this.openJobCardModal(modalOptions);
        break;
      case 'customer':
        this.openCustomerModal(modalOptions);
        break;
    }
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

private openJobCardModal(modalOptions: NgbModalOptions) {
  const modalRef = this.mService.open(FindServiceExecutionComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  

  if (this.model.customer_id) {
    modalRef.componentInstance.customer_id = this.model.customer_id;
  }
  
  modalRef.componentInstance.selectedServiceExecution.subscribe((item: any) => {
    this.loadJobCardDetails(item);
    modalRef.close();
  });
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

  // ========== SECTION 11: Data Loading Methods ==========
  toggleServiceCallSearchIcon(active: boolean) {
  this.serviceCallSearchIconActive = active;
}

onServiceCallKeyDown(event: KeyboardEvent) {
  const inputElement = event.target as HTMLInputElement;
  if ((event.key === 'Tab' || event.key === 'Enter') && inputElement.value.trim() === '') {
    event.preventDefault();
    this.openAddModal('service_call');
  }
}

loadServiceCallDetails(serviceCall: any) {
  console.log("serviceCall", serviceCall);
  
  if (!serviceCall) return;

  // Header references
  this.model.service_call = serviceCall;
  this.model.service_call_id = serviceCall.id;
  this.model.service_call_num = serviceCall.service_call_num;
  
  // Header customer fields
  this.model.customer_id = serviceCall.customer_id;
  this.model.customer = serviceCall.customer;
  this.model.customer_code = serviceCall.customer?.code || '';
  this.model.customer_name = serviceCall.customer_name;
  this.model.contact_person = serviceCall.contact_person || '';
  this.model.mobile_num = serviceCall.mobile_num || '';
  this.model.email_id = serviceCall.email_id || '';
  this.model.branch_location = serviceCall.branch_location || '';
  
  // Header service details
  this.model.service_type = serviceCall.call_type || 'Breakdown';
  
  // Reset job card when service call changes
  this.model.job_card = null;
  this.model.job_card_id = '';
  this.model.job_card_num = '';
  
  this.toastr.success('Service Call loaded successfully', 'Success');
}

toggleJobCardSearchIcon(active: boolean) {
  this.jobCardSearchIconActive = active;
}

onJobCardKeyDown(event: KeyboardEvent) {
  const inputElement = event.target as HTMLInputElement;
  if ((event.key === 'Tab' || event.key === 'Enter') && inputElement.value.trim() === '') {
    event.preventDefault();
    this.openAddModal('job_card');
  }
}
loadJobCardDetails(jobCard: any) {
  console.log("jobCard", jobCard);
  
  if (!jobCard) return;

  // Job card references
  this.model.job_card = jobCard;
  this.model.job_card_id = jobCard.id;
  this.model.job_card_num = jobCard.job_card_num;
  
  // Load service call details from job card (SERVICE CALL IS READONLY FROM JOB CARD)
  if (jobCard.service_call) {
    this.model.service_call = jobCard.service_call;
    this.model.service_call_id = jobCard.service_call.id;
    this.model.service_call_num = jobCard.service_call.service_call_num;
    
    // Load customer details from service call
    if (jobCard.service_call.customer) {
      this.model.customer = jobCard.service_call.customer;
      this.model.customer_id = jobCard.service_call.customer.id;
      this.model.customer_code = jobCard.service_call.customer.code || '';
      this.model.customer_name = jobCard.service_call.customer.name || '';
    }
    
    // Load contact details
    this.model.contact_person = jobCard.service_call.contact_person || '';
    this.model.mobile_num = jobCard.service_call.mobile_num || '';
    this.model.email_id = jobCard.service_call.email_id || '';
    this.model.branch_location = jobCard.service_call.branch_location || '';
    
    // Load service details
    this.model.service_type = jobCard.service_call.call_type || '';
  }
  
  this.toastr.success('Job Card loaded successfully', 'Success');
}

loadCustomerDetails(customer: any) {
  // Header fields
  this.model.customer = customer;
  this.model.customer_id = customer.id;
  this.model.customer_code = customer.code;
  this.model.customer_name = customer.name;
  
  // Header contact fields
  this.model.contact_person = customer.contact_person || '';
  this.model.mobile_num = customer.phone || '';
  this.model.email_id = customer.email || '';
  this.model.branch_location = customer.branch || '';
  
  // RESET service call and job card when customer changes
  this.model.service_call = null;
  this.model.service_call_id = '';
  this.model.service_call_num = '';
  this.model.job_card = null;
  this.model.job_card_id = '';
  this.model.job_card_num = '';
  
  // Reset service type to default
  this.model.service_type = 'Breakdown';
  
  this.toastr.info('Customer changed. Please select a Job Card.', 'Info');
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
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'service-completion');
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

updateFeedbackAttachments(updatedAttachments: any[]) {
  this.model.customer_feedback.attachments_list = updatedAttachments;
}
  // ========== SECTION 13: Table Methods ==========
addCompletionItem() {
  const newItem = {
    id: '',
    sr_no: this.model.completion_items.length + 1,
    description: '',
    quantity: 1,
    unit: '',
    remarks: '',
    is_deleted: false
  };
  this.model.completion_items.push(newItem);
  this.completionItems = this.model.completion_items;
}

removeCompletionItem(index: number) {
  if (this.model.completion_items.length > 1) {
    this.model.completion_items.splice(index, 1);
    // Re-number items
    this.model.completion_items.forEach((item, idx) => {
      item.sr_no = idx + 1;
    });
    this.completionItems = this.model.completion_items;
  }
}

  // ========== SECTION 14: Context Menu Handlers ==========
  onOptionSelected(data: any): void {
    const option = data.option;
    
    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "service-completion", this.model.id, (updatedList) => { this.getItemData(this.model.id); });
        break;
      case 'close':
        this.modalService.closeEntry(this, "service-completion", this.model.id, (updatedList) => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("service_completion", this.model.id, "service");
        break;
    }
  }

  // ========== SECTION 15: Navigation Methods ==========
  back() {
    this.tabService.back('service/service-completion', this.tabId);
  }

  send() { 
    this.ngForm.onSubmit(undefined); 
  }

  // ========== SECTION 16: Icon Button Methods ==========
  findRecord() {
    this.title = "View Service Completion";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-completion');
  }

  addNewRecord() {
    this.title = "Add Service Completion";
    this.iconButtonService.addNewRecord('service-completion', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Service Completion";
    this.iconButtonService.previousRecord(this.model.id, 'service-completion');
  }

  nextRecord() {
    this.title = "View Service Completion";
    this.iconButtonService.nextRecord(this.model.id, 'service-completion');
  }

  firstRecord() {
    this.title = "View Service Completion";
    this.iconButtonService.firstRecord('service-completion', this.model.id);
  }

  async lastRecord() {
    this.title = "View Service Completion";
    await this.iconButtonService.lastRecord(this.model.id, 'service-completion');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-completion');
  }

  async duplicateRecord() {
    this.title = "Add Service Completion";
    await this.iconButtonService.duplicateRecord('service-completion', this.model);
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_completion');
  }
}