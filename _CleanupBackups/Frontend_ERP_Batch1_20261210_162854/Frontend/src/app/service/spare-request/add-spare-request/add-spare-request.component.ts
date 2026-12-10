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
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindServiceExecutionComponent } from '../../service-execution/find-service-execution/find-service-execution.component';
import { FindServiceCallComponent } from '../../service-call/find-service-call/find-service-call.component';
// import { FindServiceCallComponent } from 'src/app/service/find-service-call/find-service-call.component';
// import { FindJobCardComponent } from 'src/app/service/find-job-card/find-job-card.component';
// import { FindSpareComponent } from 'src/app/inventory/find-spare/find-spare.component';

@Component({
  selector: 'app-add-spare-request',
  templateUrl: './add-spare-request.component.html',
  styleUrls: ['./add-spare-request.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddSpareRequestComponent {
  // ========== SECTION 1: ViewChild & Template Variables ==========
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef;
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
  types = "spare_request";
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;

  // Dropdown Lists
  request_type_list = ['Replacement', 'Repair', 'Upgrade'];
  request_priority_list = ['Normal', 'Urgent', 'Critical'];
  status_list = ['Draft', 'Submitted', 'Approved', 'Issued', 'Rejected'];
  yes_no_list = ['Yes', 'No'];
  equipment_type_list: any = [];
  equipment_model_list: any = [];
  unit_list: any = [];
serviceCallSearchIconActive: boolean;
jobCardSearchIconActive: boolean;
  // User & Permission
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};

  // Form & Model
  spareRequestForm!: FormGroup;
 model: any = {
  status: 'Draft',
  spare_request_no: '',
  spare_request_date: new Date().toISOString().slice(0, 10),
  owner_id: null,
  owner: { last_name: '', first_name: '' },
  
  // HEADER - Service Call & Job Card references
  service_call_no: '',
  service_call: null,
  job_card_no: '',
  job_card: null,
  
  // HEADER - Customer fields (auto-filled from service call)
  customer_id: '',
  customer: null,
  customer_name: '',
  branch_location: '',
  contact_person: '',
  mobile_number: '',
  email_id: '',
  
  // HEADER - Request details
  request_type: 'Replacement',
  request_priority: 'Normal',
  
  // PROBLEM & CALL DESCRIPTION TAB
  problem_details: {
    equipment_type: '',
    equipment_model: '',
    warranty_details: '',
    problem_description: ''
  },
  
  // SPARE REQUIREMENT TAB - Array of objects
  spare_requirements: [{
    sl_no: 1,
    spare_id: null,
    spare: null,
    spare_code: '',
    spare_name: '',
    quantity: 0,
    unit_price: 0,
    amount: 0,
    is_billable: 'Yes',
    unit: '',
    is_deleted: false
  }],
  
  // REMARKS & ATTACHMENTS TAB
  remarks_attachments: {
    internal_remarks: '',
    attachments_list: []
  }
};

  // Spare Requirements Table
  spareRequirementColumns = [
    { header: 'SL No', field: 'sl_no', type: 'text' },
    { header: 'Spare Code', field: 'spare_code', type: 'text' },
    { header: 'Spare Name', field: 'spare_name', type: 'text' },
    { header: 'Qty', field: 'quantity', type: 'number' },
    { header: 'Unit Price', field: 'unit_price', type: 'number' },
    { header: 'Amount', field: 'amount', type: 'number' },
    { header: 'Billable', field: 'is_billable', type: 'select' }
  ];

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
    this.spareRequestForm = this.fb.group({
      spare_request_date: [''],
      service_call_no: [''],
      job_card_no: ['']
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
        this.is_disabled = this.model.status !== "Draft";
        this.initializeContextMenus();
      }
    });
  }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('spare_request', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('spare_request', this.model);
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
    this.addNewSpareRow();
  }

  setupEditMode(itemId) {
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);
  }

private resetModel() {
  this.model = {
    status: 'Draft',
    spare_request_no: '',
    spare_request_date: this.current_date.toISOString().slice(0, 10),
    owner_id: this.login_user?.id,
    owner: this.login_user || { last_name: '', first_name: '' },
    
    // HEADER - Service Call & Job Card references
    service_call_no: '',
    service_call: null,
    job_card_no: '',
    job_card: null,
    
    // HEADER - Customer fields
    customer_id: '',
    customer: null,
    customer_name: '',
    branch_location: '',
    contact_person: '',
    mobile_number: '',
    email_id: '',
    
    // HEADER - Request details
    request_type: 'Replacement',
    request_priority: 'Normal',
    
    // PROBLEM & CALL DESCRIPTION TAB
    problem_details: {
      equipment_type: '',
      equipment_model: '',
      warranty_details: '',
      problem_description: ''
    },
    
 
    spare_requirements: [],
    
    // REMARKS & ATTACHMENTS TAB
    remarks_attachments: {
      internal_remarks: '',
      attachments_list: []
    }
  };
  
  // Add first empty row
  this.addNewSpareRow();
}
  // ========== SECTION 8: Data Fetching Methods ==========
  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(data => {
        var dataList = data.data;
        this.equipment_type_list = dataList?.equipment_type_list || [];
        this.equipment_model_list = dataList?.equipment_model_list || [];
        this.unit_list = dataList?.unit_list || [];
      });
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: 'SR', menu_id: this.menuId })
      .subscribe(data => {
        if (data.data != '') {
          this.model.spare_request_no = data.data;
        } else {
          this.model.spare_request_no = '';
          this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
        }
      });
  }

getItemData(item_id: any) {
  this.apiService.get('spare-request/' + item_id)
    .subscribe(data => {
      const responseData = data.data;
      
      this.model = {
        status: responseData.status || 'Draft',
        cancel_reason: responseData.cancel_reason || '',
        spare_request_no: responseData.spare_request_no || '',
        spare_request_date: responseData.spare_request_date || this.current_date.toISOString().slice(0, 10),
        owner_id: responseData.owner_id || this.login_user?.id,
        owner: responseData.owner || this.login_user || { last_name: '', first_name: '' },
        
        // HEADER - Service Call & Job Card references
        service_call_no: responseData.service_call_no || '',
        service_call: responseData.service_call || null,
        job_card_no: responseData.job_card_no || '',
        job_card: responseData.job_card || null,
        
        // HEADER - Customer fields
        customer_id: responseData.customer_id || '',
        customer: responseData.customer || null,
        customer_name: responseData.customer_name || '',
        branch_location: responseData.branch_location || '',
        contact_person: responseData.contact_person || '',
        mobile_number: responseData.mobile_number || '',
        email_id: responseData.email_id || '',
        
        // HEADER - Request details
        request_type: responseData.request_type || 'Replacement',
        request_priority: responseData.request_priority || 'Normal',
        
        // PROBLEM & CALL DESCRIPTION TAB
        problem_details: responseData.problem_details || {
          equipment_type: responseData.equipment_type || '',
          equipment_model: responseData.equipment_model || '',
          warranty_details: responseData.warranty_details || '',
          problem_description: responseData.problem_description || ''
        },
        
        // SPARE REQUIREMENT TAB
          spare_requirements: responseData.spare_requirements || [],
        
        // REMARKS & ATTACHMENTS TAB
        remarks_attachments: responseData.remarks_attachments || {
          internal_remarks: responseData.internal_remarks || '',
          attachments_list: responseData.attachments_list || []
        }
      };
      
      // Remove old fields
      delete this.model.equipment_type;
      delete this.model.equipment_model;
      delete this.model.warranty_details;
      delete this.model.problem_description;
      delete this.model.internal_remarks;
      delete this.model.attachments_list;
      
      if (!this.model.spare_requirements || this.model.spare_requirements.length === 0) {
        this.addNewSpareRow();
      } else {
 
        this.addNewSpareRow();
      }
      this.initializeContextMenus();
    });
}
  // ========== SECTION 9: CRUD Operations ==========
  saveFormsubmit(f: NgForm) {
    if (!this.model.service_call_no) {
      this.alertService.showAlert("Warning!", `Service Call Number is required.`, "warning");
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
    this.apiService.post('spare-request/add', model)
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
          this.toastr.error('Error saving spare request', 'Error');
        }
      );
  }

  updateItem(model: any) {
    this.loadingService.show();
    const itemId = model.id;

    this.apiService.post('spare-request/update/' + itemId, model)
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
          console.error('Error updating spare request:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  // ========== SECTION 10: Modal & Selection Methods ==========
  openAddModal(type: string, index?: number): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };

    switch (type) {
       case 'customer':
      this.openCustomerModal(modalOptions);
      break;
    case 'service_call':
      this.openServiceCallModal(modalOptions);
      break;
    case 'job_card':
      this.openJobCardModal(modalOptions);
      break;
    case 'spare':
      this.openSpareModal(modalOptions, index);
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


private openSpareModal(modalOptions: NgbModalOptions, index: number) {
  const modalRef = this.mService.open(FinditemComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  modalRef.componentInstance.item_listed = 3;
  modalRef.componentInstance.method = "multipleSelect"; 
  modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
    this.loadSpareDetails(selectedItems, index);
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
  this.model.service_call_no = serviceCall.service_call_num;
  
  // Header customer fields
  this.model.customer_id = serviceCall.customer_id;
  this.model.customer = serviceCall.customer;
  this.model.customer_name = serviceCall.customer_name;
  this.model.contact_person = serviceCall.contact_person || '';
  this.model.mobile_number = serviceCall.mobile_num || '';
  this.model.email_id = serviceCall.email_id || '';
  this.model.branch_location = serviceCall.branch_location || '';
  
  // Problem Details Tab
  this.model.problem_details.equipment_type = serviceCall.equipment_type || '';
  this.model.problem_details.equipment_model = serviceCall.equipment_model || '';
  this.model.problem_details.problem_description = serviceCall.problem_description || '';
  
  // Reset job card when service call changes
  this.model.job_card = null;
  this.model.job_card_no = '';
  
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


  this.model.job_card = jobCard;
  this.model.job_card_no = jobCard.job_card_num;
  
  
  if (jobCard.service_call) {
    this.model.service_call = jobCard.service_call;
    this.model.service_call_no = jobCard.service_call.service_call_num;
    

    if (jobCard.service_call.customer) {
      this.model.customer = jobCard.service_call.customer;
      this.model.customer_id = jobCard.service_call.customer.id;
      this.model.customer_name = jobCard.service_call.customer.name;
    }
    
    // Load contact details
    this.model.contact_person = jobCard.service_call.contact_person || '';
    this.model.mobile_number = jobCard.service_call.mobile_num || '';
    this.model.email_id = jobCard.service_call.email_id || '';
    this.model.branch_location = jobCard.service_call.branch_location || '';
    
    // Load problem details
    this.model.problem_details.equipment_type = jobCard.service_call.equipment_type || '';
    this.model.problem_details.equipment_model = jobCard.service_call.equipment_model || '';
    this.model.problem_details.problem_description = jobCard.service_call.problem_description || '';
  }
  
  this.toastr.success('Job Card loaded successfully', 'Success');
}

loadSpareDetails(selectedItems: any[], index: number) {
  console.log("selected items", selectedItems);
  
  if (!selectedItems || selectedItems.length === 0) return;

  // Handle the first selected item for the current row
  if (index >= 0 && index < this.model.spare_requirements.length) {
    const spare = selectedItems[0]; // Get the first selected item
    const spareReq = this.model.spare_requirements[index];
    
    spareReq.spare = spare;
    spareReq.spare_id = spare.id;
    spareReq.spare_code = spare.item_no || spare.code; 
    spareReq.spare_name = spare.name;
    spareReq.unit_price = spare.unit_price || 0;
    spareReq.unit = spare.uom_name || '';
    this.calculateAmount(index);
  }

  // Handle any additional selected items (if multiple selection)
  if (selectedItems.length > 1) {
    for (let i = 1; i < selectedItems.length; i++) {
      const spare = selectedItems[i];
      
      // Add new row for each additional item
      const newRow = {
        sl_no: this.model.spare_requirements.length + 1,
        spare_id: spare.id,
        spare: spare,
        spare_code: spare.item_no || spare.code,
        spare_name: spare.name,
        quantity: 0,
        unit_price: spare.unit_price || 0,
        amount: 0,
        is_billable: 'Yes',
        unit: spare.uom_name || ''
      };
      
      this.model.spare_requirements.push(newRow);
      const newIndex = this.model.spare_requirements.length - 1;
      this.calculateAmount(newIndex);
    }
  }

  // Add empty row at the bottom
  this.addNewSpareRow();
}
loadCustomerDetails(customer: any) {
  // Header fields
  this.model.customer = customer;
  this.model.customer_id = customer.id;
  this.model.customer_name = customer.name;
  
  // Header contact fields
  this.model.contact_person = customer.contact_person || '';
  this.model.mobile_number = customer.phone || '';
  this.model.email_id = customer.email || '';
  this.model.branch_location = customer.branch || '';
  
  // RESET job card and service call when customer changes
  this.model.job_card = null;
  this.model.job_card_no = '';
  this.model.service_call = null;
  this.model.service_call_no = '';
  
  // Reset problem details
  this.model.problem_details.equipment_type = '';
  this.model.problem_details.equipment_model = '';
  this.model.problem_details.warranty_details = '';
  this.model.problem_details.problem_description = '';
  
  this.toastr.info('Customer changed. Please select a Job Card.', 'Info');
}
  // ========== SECTION 12: UI & Event Handlers ==========
  onKeyDown(event: KeyboardEvent, modelType: string, index?: number) {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'spare-request');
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

  // ========== SECTION 13: Spare Requirements Methods ==========
addNewSpareRow() {

  const lastRow = this.model.spare_requirements[this.model.spare_requirements.length - 1];
  const hasEmptyRow = lastRow && !lastRow.spare_id;

  if (!hasEmptyRow) {
    const newRow = {
      sl_no: this.model.spare_requirements.length + 1,
      spare_id: null,
      spare: null,
      spare_code: '',
      spare_name: '',
      quantity: 0,
      unit_price: 0,
      amount: 0,
      is_billable: 'Yes',
      unit: ''
    };
    this.model.spare_requirements.push(newRow);
  }
}


  // removeSpareRow(index: number) {
  //   if (this.model.spare_requirements.length > 1) {
  //     this.model.spare_requirements.splice(index, 1);
  //     this.updateSerialNumbers();
  //   }
  // }
deleteSpareRow(index: number): void {
  
  const isLastRow = index === this.model.spare_requirements.length - 1;
  const isEmptyRow = !this.model.spare_requirements[index].spare_id;
  
  if (isLastRow && isEmptyRow) {

    return;
  }
  
  this.model.spare_requirements.splice(index, 1);
  this.updateSerialNumbers();

  this.addNewSpareRow();
}
  updateSerialNumbers() {
    this.model.spare_requirements.forEach((item: any, index: number) => {
      item.sl_no = index + 1;
    });
  }

  calculateAmount(index: number) {
    if (index >= 0 && index < this.model.spare_requirements.length) {
      const spareReq = this.model.spare_requirements[index];
      spareReq.amount = (spareReq.quantity || 0) * (spareReq.unit_price || 0);
    }
  }

  calculateTotalAmount(): number {
    return this.model.spare_requirements.reduce((total: number, item: any) => {
      return total + (item.amount || 0);
    }, 0);
  }

  // ========== SECTION 14: Context Menu Handlers ==========
  onOptionSelected(data: any): void {
    const option = data.option;
    
    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "spare-request", this.model.id, () => { this.getItemData(this.model.id); });
        break;
      case 'close':
        this.modalService.closeEntry(this, "spare-request", this.model.id, (updatedList) => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("spare_request", this.model.id, "service");
        break;
    }
  }

  // ========== SECTION 15: Navigation Methods ==========
  back() {
    this.tabService.back('service/spare-request', this.tabId);
  }

  send() { 
    this.ngForm.onSubmit(undefined); 
  }

  // ========== SECTION 16: Icon Button Methods ==========
  findRecord() {
    this.title = "View Spare Request";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'spare-request');
  }

  addNewRecord() {
    this.title = "Add Spare Request";
    this.iconButtonService.addNewRecord('spare-request', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Spare Request";
    this.iconButtonService.previousRecord(this.model.id, 'spare-request');
  }

  nextRecord() {
    this.title = "View Spare Request";
    this.iconButtonService.nextRecord(this.model.id, 'spare-request');
  }

  firstRecord() {
    this.title = "View Spare Request";
    this.iconButtonService.firstRecord('spare-request', this.model.id);
  }

  async lastRecord() {
    this.title = "View Spare Request";
    await this.iconButtonService.lastRecord(this.model.id, 'spare-request');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'spare-request');
  }

  async duplicateRecord() {
    this.title = "Add Spare Request";
    await this.iconButtonService.duplicateRecord('spare-request', this.model);
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'spare_request');
  }
}