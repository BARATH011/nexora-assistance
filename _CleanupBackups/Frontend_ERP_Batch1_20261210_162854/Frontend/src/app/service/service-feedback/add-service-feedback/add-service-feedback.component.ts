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
import { FindServiceCompletionComponent } from '../../service-completion/find-service-completion/find-service-completion.component';
// import { FindservicecallComponent } from 'src/app/service/servicecalls/findservicecall/findservicecall.component';
// import { FindservicecompletionComponent } from 'src/app/service/service-completion/findservicecompletion/findservicecompletion.component';

@Component({
  selector: 'app-add-service-feedback',
  templateUrl: './add-service-feedback.component.html',
  styleUrls: ['./add-service-feedback.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddServiceFeedbackComponent {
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
  types = "service_feedback";
  fileExt: string = "JPG, GIF, PNG, PDF, DOC, DOCX, XLS, XLSX";
  maxFiles: number = 5;
  maxSize: number = 10;
serviceCallSearchIconActive: boolean;
serviceCompletionSearchIconActive: boolean;
  // Dropdown Lists
  feedback_rating_list = ['Excellent', 'Good', 'Average', 'Poor'];
  customer_list: any = [];
  branch_list: any = [];

  // User & Permission
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};

  // Form & Model
  serviceFeedbackForm!: FormGroup;
  model: any = {
    status: 'Open',
    feedback_num: '',
    feedback_date: new Date().toISOString().slice(0, 10),
    service_call_num: '',
    service_call: null,
    service_completion_num: '',
    service_completion: null,
    customer_code: '',
    customer: null,
    customer_name: '',
    branch_location: '',
    contact_person: '',
    mobile_num: '',
    email_id: '',
    overall_satisfaction: '',
    engineer_behaviour: '',
    technical_knowledge: '',
    timeliness: '',
    remarks: '',
    internal_remarks: '',
    attachments_list: []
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
    this.serviceFeedbackForm = this.fb.group({
      feedback_date: [''],
      service_call_num: [''],
      service_completion_num: ['']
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
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_feedback', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_feedback', this.model);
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
      feedback_date: this.current_date.toISOString().slice(0, 10),
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      service_call_num: '',
      service_call: null,
      service_completion_num: '',
      service_completion: null,
      customer_code: '',
      customer: null,
      customer_name: '',
      branch_location: '',
      contact_person: '',
      mobile_num: '',
      email_id: '',
      overall_satisfaction: '',
      engineer_behaviour: '',
      technical_knowledge: '',
      timeliness: '',
      remarks: '',
      internal_remarks: '',
      attachments_list: []
    };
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
    this.apiService.post('documentnumbering/getNextItem', { code_type: 'SFB', menu_id: this.menuId })
      .subscribe(data => {
        if (data.data != '') {
          this.model.feedback_num = data.data;
        } else {
          this.model.feedback_num = '';
          this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
        }
      });
  }

getItemData(item_id: any) {
  this.apiService.get('service-feedback/' + item_id)
    .subscribe(data => {
      const responseData = data.data;
      
      this.model = {
        id: responseData.id,
        status: responseData.status || 'Open',
        feedback_num: responseData.feedback_num || '',
        feedback_date: responseData.feedback_date || this.current_date.toISOString().slice(0, 10),
        owner_id: responseData.owner_id || this.login_user?.id,
        owner: responseData.owner || this.login_user || { last_name: '', first_name: '' },
        
        // Service Call references
        service_call_id: responseData.service_call_id || '',
        service_call: responseData.service_call || null,
        service_call_num: responseData.service_call_num || '',
        
        // Service Completion references
        service_completion_id: responseData.service_completion_id || '',
        service_completion: responseData.service_completion || null,
        service_completion_num: responseData.service_completion_num || '',
        
        // Customer fields
        customer_id: responseData.customer_id || '',
        customer: responseData.customer || null,
        customer_code: responseData.customer_code || '',
        customer_name: responseData.customer_name || '',
        branch_location: responseData.branch_location || '',
        contact_person: responseData.contact_person || '',
        mobile_num: responseData.mobile_num || '',
        email_id: responseData.email_id || '',
        
        // Feedback fields
        overall_satisfaction: responseData.overall_satisfaction || '',
        engineer_behaviour: responseData.engineer_behaviour || '',
        technical_knowledge: responseData.technical_knowledge || '',
        timeliness: responseData.timeliness || '',
        remarks: responseData.remarks || '',
        internal_remarks: responseData.internal_remarks || '',
        attachments_list: responseData.attachments_list || []
      };
      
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
    if (itemId == "" || itemId == undefined) {
      this.saveItem(this.model);
    } else {
      this.updateItem(this.model);
    }
  }

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('service-feedback/add', model)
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
          this.toastr.error('Error saving service feedback', 'Error');
        }
      );
  }

  updateItem(model: any) {
    this.loadingService.show();
    const itemId = model.id;

    this.apiService.post('service-feedback/update/' + itemId, model)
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
          console.error('Error updating service feedback:', error);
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
      case 'service_completion':
        this.openServiceCompletionModal(modalOptions);
        break;
      case 'customer':
        this.openCustomerModal(modalOptions);
        break;
    }
  }

private openServiceCallModal(modalOptions: NgbModalOptions) {
  const modalRef = this.mService.open(FindServiceCallComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  
  // Pass customer_id if a customer is already selected to filter service calls
  if (this.model.customer_id) {
    modalRef.componentInstance.customer_id = this.model.customer_id;
  }
  
  modalRef.componentInstance.selectedServiceCall.subscribe((item: any) => {
    this.loadServiceCallDetails(item);
    modalRef.close();
  });
}


private openServiceCompletionModal(modalOptions: NgbModalOptions) {
  const modalRef = this.mService.open(FindServiceCompletionComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  
  // Pass customer_id if a customer is already selected to filter completions
  if (this.model.customer_id) {
    modalRef.componentInstance.customer_id = this.model.customer_id;
  }
  
  modalRef.componentInstance.selectedServiceCompletion.subscribe((item: any) => {
    this.loadServiceCompletionDetails(item);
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

  // Service call references
  this.model.service_call = serviceCall;
  this.model.service_call_id = serviceCall.id;
  this.model.service_call_num = serviceCall.service_call_num;
  
  // Customer details from service call
  if (serviceCall.customer) {
    this.model.customer = serviceCall.customer;
    this.model.customer_id = serviceCall.customer.id;
    this.model.customer_code = serviceCall.customer.code || '';
    this.model.customer_name = serviceCall.customer.name || '';
  }
  
  // Contact details
  this.model.contact_person = serviceCall.contact_person || '';
  this.model.mobile_num = serviceCall.mobile_num || '';
  this.model.email_id = serviceCall.email_id || '';
  this.model.branch_location = serviceCall.branch_location || '';
  
  // Reset service completion when service call changes
  this.model.service_completion = null;
  this.model.service_completion_id = '';
  this.model.service_completion_num = '';
  
  this.toastr.success('Service Call loaded successfully', 'Success');
}

toggleServiceCompletionSearchIcon(active: boolean) {
  this.serviceCompletionSearchIconActive = active;
}

onServiceCompletionKeyDown(event: KeyboardEvent) {
  const inputElement = event.target as HTMLInputElement;
  if ((event.key === 'Tab' || event.key === 'Enter') && inputElement.value.trim() === '') {
    event.preventDefault();
    this.openAddModal('service_completion');
  }
}

loadServiceCompletionDetails(serviceCompletion: any) {
  console.log("serviceCompletion", serviceCompletion);
  
  if (!serviceCompletion) return;

  // Service completion references
  this.model.service_completion = serviceCompletion;
  this.model.service_completion_id = serviceCompletion.id;
  this.model.service_completion_num = serviceCompletion.completion_num;
  
  // Load service call details from completion (SERVICE CALL IS READONLY FROM COMPLETION)
  if (serviceCompletion.service_call) {
    this.model.service_call = serviceCompletion.service_call;
    this.model.service_call_id = serviceCompletion.service_call.id;
    this.model.service_call_num = serviceCompletion.service_call.service_call_num;
    
    // Load customer details from service call
    if (serviceCompletion.service_call.customer) {
      this.model.customer = serviceCompletion.service_call.customer;
      this.model.customer_id = serviceCompletion.service_call.customer.id;
      this.model.customer_code = serviceCompletion.service_call.customer.code || '';
      this.model.customer_name = serviceCompletion.service_call.customer.name || '';
    }
    
    // Load contact details
    this.model.contact_person = serviceCompletion.service_call.contact_person || '';
    this.model.mobile_num = serviceCompletion.service_call.mobile_num || '';
    this.model.email_id = serviceCompletion.service_call.email_id || '';
    this.model.branch_location = serviceCompletion.service_call.branch_location || '';
  }
  
  this.toastr.success('Service Completion loaded successfully', 'Success');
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
  
  // RESET service call and service completion when customer changes
  this.model.service_call = null;
  this.model.service_call_id = '';
  this.model.service_call_num = '';
  this.model.service_completion = null;
  this.model.service_completion_id = '';
  this.model.service_completion_num = '';
  
  this.toastr.info('Customer changed. Please select a Service Completion.', 'Info');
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
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'service-feedback');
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
    this.model.attachments_list = updatedAttachments;
  }

  // ========== SECTION 13: Context Menu Handlers ==========
  onOptionSelected(data: any): void {
    const option = data.option;
    
    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "service-feedback", this.model.id, (updatedList) => { this.getItemData(this.model.id); });
        break;
      case 'close':
        this.modalService.closeEntry(this, "service-feedback", this.model.id, (updatedList) => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("service_feedback", this.model.id, "service");
        break;
    }
  }

  // ========== SECTION 14: Navigation Methods ==========
  back() {
    this.tabService.back('service/service-feedback', this.tabId);
  }

  send() { 
    this.ngForm.onSubmit(undefined); 
  }

  // ========== SECTION 15: Icon Button Methods ==========
  findRecord() {
    this.title = "View Service Feedback";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-feedback');
  }

  addNewRecord() {
    this.title = "Add Service Feedback";
    this.iconButtonService.addNewRecord('service-feedback', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Service Feedback";
    this.iconButtonService.previousRecord(this.model.id, 'service-feedback');
  }

  nextRecord() {
    this.title = "View Service Feedback";
    this.iconButtonService.nextRecord(this.model.id, 'service-feedback');
  }

  firstRecord() {
    this.title = "View Service Feedback";
    this.iconButtonService.firstRecord('service-feedback', this.model.id);
  }

  async lastRecord() {
    this.title = "View Service Feedback";
    await this.iconButtonService.lastRecord(this.model.id, 'service-feedback');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-feedback');
  }

  async duplicateRecord() {
    this.title = "Add Service Feedback";
    await this.iconButtonService.duplicateRecord('service-feedback', this.model);
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_feedback');
  }
}