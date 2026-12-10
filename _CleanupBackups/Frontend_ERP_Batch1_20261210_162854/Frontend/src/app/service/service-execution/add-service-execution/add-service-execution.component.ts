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
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindEngineerAllocationComponent } from '../../engineer-allocation/find-engineer-allocation/find-engineer-allocation.component';

@Component({
  selector: 'app-add-service-execution',
  templateUrl: './add-service-execution.component.html',
  styleUrls: ['./add-service-execution.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddServiceExecutionComponent {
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
  types = "service_execution";
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;

  // Dropdown Lists
  call_type_list = ['Breakdown', 'Preventive'];
  priority_list = ['Low', 'Medium', 'High', 'Critical'];
  job_status_list = ['Open', 'In Progress', 'Completed', 'Cancelled', 'On Hold'];
  contract_type_list = ['AMC', 'MMC', 'On-Call'];
  contract_status_list = ['Active', 'Expired', 'Cancelled'];
  warranty_status_list = ['Under Warranty', 'Out of Warranty', 'Extended Warranty'];
  equipment_status_list = ['Working', 'Temporary Fix', 'Not Working'];
  yes_no_list = ['Yes', 'No'];
  customer_confirmation_list = ['Accepted', 'Not Accepted'];
  feedback_list = ['Excellent', 'Good', 'Average', 'Poor'];
  customer_list: any = [];
  engineer_list: any = [];
  equipment_type_list: any = [];
  model_list: any = [];
  serial_list: any = [];
  spare_list: any = [];
  branch_list: any = [];
  allocationSearchIconActive: boolean;
  // Spare Used Table
  spareUsedItems: any[] = [];
  selectedSpareItem: any = null;

  // User & Permission
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};

  // Form & Model
  serviceExecutionForm!: FormGroup;
// ==================== CORRECT MODEL STRUCTURE ====================
model: any = {
  status: 'Open',
  service_call_num: '',
  job_card_num: '',
  allocation_num: '',
  job_card_date: new Date().toISOString().slice(0, 10),
  owner_id: null,
  owner: { last_name: '', first_name: '' },
  
  // HEADER Customer fields
  customer_id: '',
  customer: null,
  customer_code: '',
  customer_name: '',
  
  // HEADER Service Call fields
  call_type: 'Breakdown',
  priority: 'Medium',
  branch_location: '',
  job_status: 'Open',
  contact_person: '',
  contract_num: '',
  mobile_num: '',
  contract_type: 'AMC',
  contract_status: 'Active',
  email_id: '',
  
  // EQUIPMENT DETAILS TAB
  equipment_details: {
    equipment_type: '',
    equipment_model: '',
    serial_num: '',
    warranty_status: 'Out of Warranty'
  },
  
  // ENGINEER & VISIT INFORMATION TAB
  engineer_visits: {
    // Visit 1
    visit1: {
      engineer_id: '',
      engineer: null,
      travel_start_time: '',
      arrival_time: '',
      work_start_time: '',
      work_end_time: '',
      total_hours: '',
      problem_observed: '',
      root_cause: '',
      action_taken: '',
      equipment_status: 'Working',
      preventive_recommendation: '',
      next_visit_required: 'No',
      next_visit_date: ''
    },
    // Visit 2
    visit2: {
      engineer_id: '',
      engineer: null,
      travel_start_time: '',
      arrival_time: '',
      work_start_time: '',
      work_end_time: '',
      total_hours: '',
      problem_observed: '',
      root_cause: '',
      action_taken: ''
    }
  },
  
  // SPARE USED TAB - Array of objects
  spare_used: [{
    sl_no: 1,
    spare_id: null,
    spare_code: '',
    spare_name: '',
    qty: 1,
    unit_price: 0,
    amount: 0,
    billable: 'Yes',
    is_deleted: false
  }],
  
  // ADDITIONAL CHARGES & EXPENSE TAB
  additional_charges: {
    labour_charges_applicable: 'No',
    labour_charges: 0,
    travel_expenses: 0,
    other_charges: 0,
    total_service_cost: 0
  },
  
  // CUSTOMER CONFIRMATION TAB
  customer_confirmation: {
    confirmation: '',
    feedback: '',
    attachments_list: []
  }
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
    this.serviceExecutionForm = this.fb.group({
      job_card_date: [''],
      visit1_next_visit_date: ['']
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
        if (this.model.spare_used_list) {
          this.spareUsedItems = this.model.spare_used_list;
        }
      }
    });
  }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_execution', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_execution', this.model);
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
    service_call_num: '',
    job_card_num: '',
    allocation_num: '',
    job_card_date: this.current_date.toISOString().slice(0, 10),
    owner_id: this.login_user?.id,
    owner: this.login_user || { last_name: '', first_name: '' },
    
    // HEADER Customer fields
    customer_id: '',
    customer: null,
    customer_code: '',
    customer_name: '',
    
    // HEADER Service Call fields
    call_type: 'Breakdown',
    priority: 'Medium',
    branch_location: '',
    job_status: 'Open',
    contact_person: '',
    contract_num: '',
    mobile_num: '',
    contract_type: 'AMC',
    contract_status: 'Active',
    email_id: '',
    
    // EQUIPMENT DETAILS TAB
    equipment_details: {
      equipment_type: '',
      equipment_model: '',
      serial_num: '',
      warranty_status: 'Out of Warranty'
    },
    
    // ENGINEER & VISIT INFORMATION TAB
    engineer_visits: {
      visit1: {
        engineer_id: '',
        engineer: null,
        travel_start_time: '',
        arrival_time: '',
        work_start_time: '',
        work_end_time: '',
        total_hours: '',
        problem_observed: '',
        root_cause: '',
        action_taken: '',
        equipment_status: 'Working',
        preventive_recommendation: '',
        next_visit_required: 'No',
        next_visit_date: ''
      },
      visit2: {
        engineer_id: '',
        engineer: null,
        travel_start_time: '',
        arrival_time: '',
        work_start_time: '',
        work_end_time: '',
        total_hours: '',
        problem_observed: '',
        root_cause: '',
        action_taken: ''
      }
    },
    
    // SPARE USED TAB
    spare_used: [{
      sl_no: 1,
      spare_id: null,
      spare_code: '',
      spare_name: '',
      qty: 1,
      unit_price: 0,
      amount: 0,
      billable: 'Yes',
      is_deleted: false
    }],
    
    // ADDITIONAL CHARGES & EXPENSE TAB
    additional_charges: {
      labour_charges_applicable: 'No',
      labour_charges: 0,
      travel_expenses: 0,
      other_charges: 0,
      total_service_cost: 0
    },
    
    // CUSTOMER CONFIRMATION TAB
    customer_confirmation: {
      confirmation: '',
      feedback: '',
      attachments_list: []
    }
  };
  
  this.spareUsedItems = this.model.spare_used;
}
// Method to handle keydown for spare search
onSpareKeyDown(event: KeyboardEvent, index: number) {
  const inputElement = event.target as HTMLInputElement;
  if (event.key === 'Tab' && inputElement.value.trim() === '') {
    event.preventDefault();
    // this.openAddSpareModal(index);
  }
}

// Method to handle input changes for spare items
onSpareInputChange(event: any, index: number, field: string) {
  const value = event.target.value;
  
  if (!this.spareUsedItems[index]) {
    this.spareUsedItems[index] = {
      sl_no: index + 1,
      spare_id: null,
      spare_code: '',
      spare_name: '',
      qty: 1,
      unit_price: 0,
      amount: 0,
      billable: 'Yes',
      is_deleted: false
    };
  }
  
  if (field === 'qty' || field === 'unit_price') {
    this.spareUsedItems[index][field] = parseFloat(value) || 0;
  } else {
    this.spareUsedItems[index][field] = value;
  }
  
  if (field === 'qty' || field === 'unit_price') {
    this.spareUsedItems[index].amount = (this.spareUsedItems[index].qty || 0) * (this.spareUsedItems[index].unit_price || 0);
  }
  
  this.model.spare_used = this.spareUsedItems;
  this.calculateTotalCost();
}

loadSpareDetails(spare: any) {
  const newItem = {
    sl_no: this.spareUsedItems.length + 1,
    spare_code: spare.code,
    spare_name: spare.name,
    spare_id: spare.id,
    qty: 1,
    unit_price: spare.unit_price || 0,
    amount: 0,
    billable: 'Yes',
    is_deleted: false
  };
  
  // Find if there's an empty row to replace
  const emptyIndex = this.spareUsedItems.findIndex(item => !item.spare_id);
  if (emptyIndex !== -1) {
    this.spareUsedItems[emptyIndex] = newItem;
  } else {
    this.spareUsedItems.push(newItem);
  }
  
  // Ensure there's always an empty row
  this.addSpareRow();
  this.model.spare_used = this.spareUsedItems;
}

// Method to mark spare item for deletion
markSpareForDeletion(index: number) {
  if (this.spareUsedItems[index]) {
    this.spareUsedItems[index].is_deleted = true;
  }
}

// Method to restore spare item
restoreSpareItem(index: number) {
  if (this.spareUsedItems[index]) {
    this.spareUsedItems[index].is_deleted = false;
  }
}





addSpareRow() {
  const hasEmpty = this.spareUsedItems.some(item => !item.spare_id);
  if (!hasEmpty) {
    const newItem = {
      sl_no: this.spareUsedItems.length + 1,
      spare_id: null,
      spare_code: '',
      spare_name: '',
      qty: 1,
      unit_price: 0,
      amount: 0,
      billable: 'Yes',
      is_deleted: false
    };
    this.spareUsedItems.push(newItem);
    this.model.spare_used = this.spareUsedItems;
  }
}


  // ========== SECTION 8: Data Fetching Methods ==========
  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(data => {
        var dataList = data.data;
        this.branch_list = dataList?.userbranch_list;
        this.engineer_list = dataList?.engineer_list;
        this.equipment_type_list = dataList?.equipment_type_list || [];
        this.model_list = dataList?.model_list || [];
        this.serial_list = dataList?.serial_list || [];
        this.spare_list = dataList?.spare_list || [];
      });
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: 'JC', menu_id: this.menuId })
      .subscribe(data => {
        if (data.data != '') {
          this.model.job_card_num = data.data;
        } else {
          this.model.job_card_num = '';
          this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
        }
      });
  }

getItemData(item_id: any) {
  this.apiService.get('service-execution/' + item_id)
    .subscribe(data => {
      const responseData = data.data;
      
      this.model = {
        status: responseData.status || 'Open',
        service_call_num: responseData.service_call_num || '',
        job_card_num: responseData.job_card_num || '',
        allocation_num: responseData.allocation_num || '',
        job_card_date: responseData.job_card_date || this.current_date.toISOString().slice(0, 10),
        owner_id: responseData.owner_id || this.login_user?.id,
        owner: responseData.owner || this.login_user || { last_name: '', first_name: '' },
        
        // HEADER Customer fields
        customer_id: responseData.customer_id || '',
        customer: responseData.customer || null,
        customer_code: responseData.customer_code || '',
        customer_name: responseData.customer_name || '',
        
        // HEADER Service Call fields
        call_type: responseData.call_type || 'Breakdown',
        priority: responseData.priority || 'Medium',
        branch_location: responseData.branch_location || '',
        job_status: responseData.job_status || 'Open',
        contact_person: responseData.contact_person || '',
        contract_num: responseData.contract_num || '',
        mobile_num: responseData.mobile_num || '',
        contract_type: responseData.contract_type || 'AMC',
        contract_status: responseData.contract_status || 'Active',
        email_id: responseData.email_id || '',
        
        // EQUIPMENT DETAILS TAB
        equipment_details: responseData.equipment_details || {
          equipment_type: responseData.equipment_type || '',
          equipment_model: responseData.equipment_model || '',
          serial_num: responseData.serial_num || '',
          warranty_status: responseData.warranty_status || 'Out of Warranty'
        },
        
        // ENGINEER & VISIT INFORMATION TAB
        engineer_visits: responseData.engineer_visits || {
          visit1: {
            engineer_id: responseData.visit1_engineer_id || '',
            engineer: responseData.visit1_engineer || null,
            travel_start_time: responseData.visit1_travel_start_time || '',
            arrival_time: responseData.visit1_arrival_time || '',
            work_start_time: responseData.visit1_work_start_time || '',
            work_end_time: responseData.visit1_work_end_time || '',
            total_hours: responseData.visit1_total_hours || '',
            problem_observed: responseData.visit1_problem_observed || '',
            root_cause: responseData.visit1_root_cause || '',
            action_taken: responseData.visit1_action_taken || '',
            equipment_status: responseData.visit1_equipment_status || 'Working',
            preventive_recommendation: responseData.visit1_preventive_recommendation || '',
            next_visit_required: responseData.visit1_next_visit_required || 'No',
            next_visit_date: responseData.visit1_next_visit_date || ''
          },
          visit2: {
            engineer_id: responseData.visit2_engineer_id || '',
            engineer: responseData.visit2_engineer || null,
            travel_start_time: responseData.visit2_travel_start_time || '',
            arrival_time: responseData.visit2_arrival_time || '',
            work_start_time: responseData.visit2_work_start_time || '',
            work_end_time: responseData.visit2_work_end_time || '',
            total_hours: responseData.visit2_total_hours || '',
            problem_observed: responseData.visit2_problem_observed || '',
            root_cause: responseData.visit2_root_cause || '',
            action_taken: responseData.visit2_action_taken || ''
          }
        },
        
        // SPARE USED TAB
        spare_used: responseData.spare_used || responseData.spare_used_list || [{
          sl_no: 1,
          spare_id: null,
          spare_code: '',
          spare_name: '',
          qty: 1,
          unit_price: 0,
          amount: 0,
          billable: 'Yes',
          is_deleted: false
        }],
        
        // ADDITIONAL CHARGES & EXPENSE TAB
        additional_charges: responseData.additional_charges || {
          labour_charges_applicable: responseData.labour_charges_applicable || 'No',
          labour_charges: responseData.labour_charges || 0,
          travel_expenses: responseData.travel_expenses || 0,
          other_charges: responseData.other_charges || 0,
          total_service_cost: responseData.total_service_cost || 0
        },
        
        // CUSTOMER CONFIRMATION TAB
        customer_confirmation: responseData.customer_confirmation || {
          confirmation: responseData.customer_confirmation || '',
          feedback: responseData.customer_feedback || '',
          attachments_list: responseData.attachments_list || []
        }
      };
      
      // Remove old fields
      delete this.model.equipment_type;
      delete this.model.equipment_model;
      delete this.model.serial_num;
      delete this.model.warranty_status;
      delete this.model.visit1_engineer_id;
      delete this.model.visit1_engineer;
      delete this.model.visit1_travel_start_time;
      delete this.model.visit1_arrival_time;
      delete this.model.visit1_work_start_time;
      delete this.model.visit1_work_end_time;
      delete this.model.visit1_total_hours;
      delete this.model.visit1_problem_observed;
      delete this.model.visit1_root_cause;
      delete this.model.visit1_action_taken;
      delete this.model.visit1_equipment_status;
      delete this.model.visit1_preventive_recommendation;
      delete this.model.visit1_next_visit_required;
      delete this.model.visit1_next_visit_date;
      delete this.model.visit2_engineer_id;
      delete this.model.visit2_engineer;
      delete this.model.visit2_travel_start_time;
      delete this.model.visit2_arrival_time;
      delete this.model.visit2_work_start_time;
      delete this.model.visit2_work_end_time;
      delete this.model.visit2_total_hours;
      delete this.model.visit2_problem_observed;
      delete this.model.visit2_root_cause;
      delete this.model.visit2_action_taken;
      delete this.model.labour_charges_applicable;
      delete this.model.labour_charges;
      delete this.model.travel_expenses;
      delete this.model.other_charges;
      delete this.model.total_service_cost;
      delete this.model.customer_confirmation;
      delete this.model.customer_feedback;
      delete this.model.attachments_list;
      delete this.model.spare_used_list;
      
      this.spareUsedItems = this.model.spare_used;
      this.initializeContextMenus();
      this.calculateTotalCost();
    });
}

  // ========== SECTION 9: CRUD Operations ==========
 saveFormsubmit(f: NgForm) {
  if (!this.model.customer_id) {
    this.alertService.showAlert("Warning!", `Customer is required.`, "warning");
    return;
  }

  if (!this.model.service_call_num) {
    this.alertService.showAlert("Warning!", `Service Call Number is required.`, "warning");
    return;
  }

  // Update spare used list before saving
  this.model.spare_used = this.spareUsedItems;

  const itemId = this.model.id;
  if (itemId == "" || itemId == undefined) {
    this.saveItem(this.model);
  } else {
    this.updateItem(this.model);
  }
}

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('service-execution/add', model)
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
          this.toastr.error('Error saving service execution', 'Error');
        }
      );
  }

  updateItem(model: any) {
    this.loadingService.show();
    const itemId = model.id;

    this.apiService.post('service-execution/update/' + itemId, model)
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
          console.error('Error updating service execution:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  // ========== SECTION 10: Modal & Selection Methods ==========

  toggleAllocationSearchIcon(active: boolean) {
  this.allocationSearchIconActive = active;
}

onAllocationKeyDown(event: KeyboardEvent) {
  const inputElement = event.target as HTMLInputElement;
  if ((event.key === 'Tab' || event.key === 'Enter') && inputElement.value.trim() === '') {
    event.preventDefault();
    this.openAddModal('allocation');
  }
}


  openAddModal(type: string, context?: string): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };

    switch (type) {
      case 'customer':
        this.openCustomerModal(modalOptions);
        break;
      case 'engineer':
        this.openEngineerModal(modalOptions, context);
        break;
      case 'spare':
        this.openSpareModal(modalOptions);
        break;
         case 'allocation':  
      this.openAllocationModal(modalOptions);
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

  private openEngineerModal(modalOptions: NgbModalOptions, context: string) {
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.employee_type = 'Engineer';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadEngineerDetails(item, context);
      modalRef.close();
    });
  }

  private openSpareModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_type = 'Spare';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadSpareDetails(item);
      modalRef.close();
    });
  }

  
private openAllocationModal(modalOptions: NgbModalOptions) {
  const modalRef = this.mService.open(FindEngineerAllocationComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  
  // Pass customer_id if a customer is already selected to filter allocations
  if (this.model.customer_id) {
    modalRef.componentInstance.customer_id = this.model.customer_id;
  }
  
  modalRef.componentInstance.selectedEngineerAllocation.subscribe((allocation: any) => {
    this.loadAllocationDetails(allocation);
    modalRef.close();
  });
}

  // ========== SECTION 11: Data Loading Methods ==========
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
  this.model.contract_num = customer.contract_num || '';
  this.model.contract_type = customer.contract_type || '';
  this.model.contract_status = customer.contract_status || '';
  
  // RESET allocation related fields when customer changes
  this.model.allocation_num = '';
  this.model.service_call_num = '';
  this.model.service_call_date = '';
  this.model.call_type = '';
  this.model.priority = '';
  this.model.call_status = '';
  
  // Reset engineer allocation details
  this.model.engineer_visits.visit1.engineer_id = '';
  this.model.engineer_visits.visit1.engineer = null;
  this.model.engineer_visits.visit1.service_instruction = '';
  
  this.toastr.info('Customer changed. Please select an engineer allocation.', 'Info');
}
loadEngineerDetails(employee: any, context: string) {
  if (context === 'visit1') {
    this.model.engineer_visits.visit1.engineer = employee;
    this.model.engineer_visits.visit1.engineer_id = employee.id;
  } else if (context === 'visit2') {
    this.model.engineer_visits.visit2.engineer = employee;
    this.model.engineer_visits.visit2.engineer_id = employee.id;
  }
}

loadAllocationDetails(allocation: any) {
  console.log("allocation", allocation);
  
  if (!allocation) return;

  // Map allocation fields to the model
  this.model.allocation_num = allocation.allocation_num || '';
  
  // Service call details from allocation
  this.model.service_call_num = allocation.service_call_num || '';
  this.model.service_call_date = allocation.service_call_date || '';
  this.model.call_type = allocation.call_type || 'Breakdown';
  this.model.priority = allocation.priority || 'Medium';
  this.model.call_status = allocation.call_status || 'Open';
  
  // Customer details from allocation
  if (allocation.customer) {
    this.model.customer = allocation.customer;
    this.model.customer_id = allocation.customer.id;
    this.model.customer_code = allocation.customer.code || '';
    this.model.customer_name = allocation.customer.name || '';
  }
  
  // Contact details
  this.model.contact_person = allocation.contact_person || '';
  this.model.mobile_num = allocation.mobile_num || '';
  this.model.email_id = allocation.email_id || '';
  this.model.branch_location = allocation.branch_location || '';
  
  // Contract details
  this.model.contract_num = allocation.contract_num || '';
  this.model.contract_type = allocation.contract_type || 'AMC';
  
  // Engineer allocation details
  if (allocation.engineer_allocation) {
    this.model.engineer_visits.visit1.engineer_id = allocation.engineer_allocation.assigned_engineer_id || '';
    this.model.engineer_visits.visit1.engineer = allocation.engineer_allocation.assigned_engineer || null;
    this.model.engineer_visits.visit1.service_instruction = allocation.engineer_allocation.service_instruction || '';
  }
  
  this.toastr.success('Engineer Allocation loaded successfully', 'Success');
}


  // ========== SECTION 12: UI & Event Handlers ==========
  onKeyDown(event: KeyboardEvent, modelType: string, context?: string) {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, context);
    }
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'service-execution');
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
  this.model.customer_confirmation.attachments_list = updatedAttachments;
}

  // ========== SECTION 13: Calculation Methods ==========
calculateVisit1Hours() {
  const visit = this.model.engineer_visits.visit1;
  if (visit.work_start_time && visit.work_end_time) {
    const start = new Date(`2000-01-01T${visit.work_start_time}`);
    const end = new Date(`2000-01-01T${visit.work_end_time}`);
    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    visit.total_hours = diffHours.toFixed(2);
  }
}

calculateVisit2Hours() {
  const visit = this.model.engineer_visits.visit2;
  if (visit.work_start_time && visit.work_end_time) {
    const start = new Date(`2000-01-01T${visit.work_start_time}`);
    const end = new Date(`2000-01-01T${visit.work_end_time}`);
    const diffMs = end.getTime() - start.getTime();
    const diffHours = diffMs / (1000 * 60 * 60);
    visit.total_hours = diffHours.toFixed(2);
  }
}

  calculateSpareAmount() {
    if (this.selectedSpareItem) {
      this.selectedSpareItem.amount = (this.selectedSpareItem.qty || 0) * (this.selectedSpareItem.unit_price || 0);
    }
  }

  addSpareItem() {
    if (this.selectedSpareItem && this.selectedSpareItem.spare_code) {
      this.spareUsedItems.push({...this.selectedSpareItem});
      this.selectedSpareItem = null;
      this.calculateTotalCost();
    }
  }

  removeSpareItem(index: number) {
    this.spareUsedItems.splice(index, 1);
    // Update SL numbers
    this.spareUsedItems.forEach((item, idx) => {
      item.sl_no = idx + 1;
    });
    this.calculateTotalCost();
  }

 calculateTotalCost() {
  let totalSpareCost = 0;
  this.spareUsedItems.forEach(item => {
    totalSpareCost += (item.amount || 0);
  });

  const charges = this.model.additional_charges;
  const labourCharges = charges.labour_charges_applicable === 'Yes' ? (charges.labour_charges || 0) : 0;
  
  charges.total_service_cost = totalSpareCost + labourCharges + (charges.travel_expenses || 0) + (charges.other_charges || 0);
}

onLabourChargesChange() {
  const charges = this.model.additional_charges;
  if (charges.labour_charges_applicable === 'No') {
    charges.labour_charges = 0;
  }
  this.calculateTotalCost();
}

updateSelectedSpareItem(field: string, value: any) {
  if (!this.selectedSpareItem) {
    this.selectedSpareItem = {
      sl_no: this.spareUsedItems.length + 1,
      spare_code: '',
      spare_name: '',
      spare_id: null,
      qty: 1,
      unit_price: 0,
      amount: 0,
      billable: 'Yes'
    };
  }
  
  this.selectedSpareItem[field] = value;
  
  // Recalculate amount if qty or unit_price changes
  if (field === 'qty' || field === 'unit_price') {
    this.selectedSpareItem.amount = (this.selectedSpareItem.qty || 0) * (this.selectedSpareItem.unit_price || 0);
  }
}

  // ========== SECTION 14: Context Menu Handlers ==========
  onOptionSelected(data: any): void {
    const option = data.option;
    
    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "service-execution", this.model.id, (updatedList) => { this.getItemData(this.model.id); });
        break;
      case 'close':
        this.modalService.closeEntry(this, "service-execution", this.model.id, (updatedList) => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("service_execution", this.model.id, "service");
        break;
    }
  }

  // ========== SECTION 15: Navigation Methods ==========
  back() {
    this.tabService.back('service/service-execution', this.tabId);
  }

  send() { 
    this.ngForm.onSubmit(undefined); 
  }

  // ========== SECTION 16: Icon Button Methods ==========
  findRecord() {
    this.title = "View Service Execution";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-execution');
  }

  addNewRecord() {
    this.title = "Add Service Execution";
    this.iconButtonService.addNewRecord('service-execution', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Service Execution";
    this.iconButtonService.previousRecord(this.model.id, 'service-execution');
  }

  nextRecord() {
    this.title = "View Service Execution";
    this.iconButtonService.nextRecord(this.model.id, 'service-execution');
  }

  firstRecord() {
    this.title = "View Service Execution";
    this.iconButtonService.firstRecord('service-execution', this.model.id);
  }

  async lastRecord() {
    this.title = "View Service Execution";
    await this.iconButtonService.lastRecord(this.model.id, 'service-execution');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-execution');
  }

  async duplicateRecord() {
    this.title = "Add Service Execution";
    await this.iconButtonService.duplicateRecord('service-execution', this.model);
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_execution');
  }
}