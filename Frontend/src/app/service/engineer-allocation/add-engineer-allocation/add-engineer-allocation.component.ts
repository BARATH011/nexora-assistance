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
import { FindServiceCallComponent } from '../../service-call/find-service-call/find-service-call.component';

@Component({
  selector: 'app-add-engineer-allocation',
  templateUrl: './add-engineer-allocation.component.html',
  styleUrls: ['./add-engineer-allocation.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddEngineerAllocationComponent {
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
  serviceCallSearchIconActive: boolean;

  // File & Attachments
  fileUrl = DattaConfig.fileUrl;
  types = "engineer_allocation";
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;

  // Dropdown Lists
  call_type_list = ['Breakdown', 'Preventive'];
  priority_list = ['Low', 'Medium', 'High', 'Critical'];
  call_status_list = ['Open', 'Assigned', 'In Progress', 'Completed', 'Cancelled'];
  contract_type_list = ['AMC', 'MMC', 'On-Call'];
  customer_list: any = [];
  engineer_list: any = [];
  branch_list: any = [];
  team_list: any = [];

  // User & Permission
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};

  // Form & Model
  allocationForm!: FormGroup;
 model: any = {
  status: 'Open',
  service_call_num: '',
  allocation_num: '',
  service_call_date: new Date().toISOString().slice(0, 10),
  allocation_date: new Date().toISOString().slice(0, 10),
  owner_id: null,
  owner: { last_name: '', first_name: '' },
  
  // HEADER Customer fields
  customer_id: '',
  customer: null,
  customer_name: '',
  customer_code: '',
  
  // HEADER Service Call fields
  call_type: 'Breakdown',
  priority: 'Medium',
  branch_location: '',
  call_status: 'Open',
  contact_person: '',
  contract_num: '',
  mobile_num: '',
  contract_type: 'AMC',
  email_id: '',
  
  // ENGINEER SELECTION & ALLOCATION TAB
  engineer_allocation: {
    assigned_engineer_id: '',
    assigned_engineer: null,
    support_team: '',
    team_size: 0,
    service_instruction: '',
    reassign_engineer_id: '',
    reassign_engineer: null,
    reassign_reason: ''
  },
  
  // SCHEDULE & AVAILABILITY TAB
  schedule_availability: {
    planned_visit_date: '',
    planned_visit_time: '',
    expected_work_duration: ''
  },
  
  // REMARKS & ATTACHMENTS TAB
  remarks_attachments: {
    internal_remarks: '',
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
    this.allocationForm = this.fb.group({
      service_call_date: [''],
      allocation_date: [''],
      planned_visit_date: ['']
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
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('engineer_allocation', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('engineer_allocation', this.model);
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
    allocation_num: '',
    service_call_date: this.current_date.toISOString().slice(0, 10),
    allocation_date: this.current_date.toISOString().slice(0, 10),
    owner_id: this.login_user?.id,
    owner: this.login_user || { last_name: '', first_name: '' },
    
    // HEADER Customer fields
    customer_id: '',
    customer: null,
    customer_name: '',
    customer_code: '',
    
    // HEADER Service Call fields
    call_type: 'Breakdown',
    priority: 'Medium',
    branch_location: '',
    call_status: 'Open',
    contact_person: '',
    contract_num: '',
    mobile_num: '',
    contract_type: 'AMC',
    email_id: '',
    
    // ENGINEER SELECTION & ALLOCATION TAB
    engineer_allocation: {
      assigned_engineer_id: '',
      assigned_engineer: null,
      support_team: '',
      team_size: 0,
      service_instruction: '',
      reassign_engineer_id: '',
      reassign_engineer: null,
      reassign_reason: ''
    },
    
    // SCHEDULE & AVAILABILITY TAB
    schedule_availability: {
      planned_visit_date: '',
      planned_visit_time: '',
      expected_work_duration: ''
    },
    
    // REMARKS & ATTACHMENTS TAB
    remarks_attachments: {
      internal_remarks: '',
      attachments_list: []
    }
  };
}

  // ========== SECTION 8: Data Fetching Methods ==========
  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(data => {
        var dataList = data.data;
        this.branch_list = dataList?.userbranch_list;
        this.engineer_list = dataList?.engineer_list;
        this.team_list = dataList?.team_list;
      });
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: 'SAL', menu_id: this.menuId })
      .subscribe(data => {
        if (data.data != '') {
          this.model.allocation_num = data.data;
        } else {
          this.model.allocation_num = '';
          this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
        }
      });
  }

getItemData(item_id: any) {
  this.apiService.get('engineer-allocation/' + item_id)
    .subscribe(data => {
      const responseData = data.data;
      
      this.model = {
        status: responseData.status || 'Open',
        cancel_reason: responseData.cancel_reason || '',
        service_call_num: responseData.service_call_num || '',
        allocation_num: responseData.allocation_num || '',
        service_call_date: responseData.service_call_date || this.current_date.toISOString().slice(0, 10),
        allocation_date: responseData.allocation_date || this.current_date.toISOString().slice(0, 10),
        owner_id: responseData.owner_id || this.login_user?.id,
        owner: responseData.owner || this.login_user || { last_name: '', first_name: '' },
        
        // HEADER Customer fields
        customer_id: responseData.customer_id || '',
        customer: responseData.customer || null,
        customer_name: responseData.customer_name || '',
        customer_code: responseData.customer_code || '',
        
        // HEADER Service Call fields
        call_type: responseData.call_type || 'Breakdown',
        priority: responseData.priority || 'Medium',
        branch_location: responseData.branch_location || '',
        call_status: responseData.call_status || 'Open',
        contact_person: responseData.contact_person || '',
        contract_num: responseData.contract_num || '',
        mobile_num: responseData.mobile_num || '',
        contract_type: responseData.contract_type || 'AMC',
        email_id: responseData.email_id || '',
        
        // ENGINEER SELECTION & ALLOCATION TAB
        engineer_allocation: responseData.engineer_allocation || {
          assigned_engineer_id: responseData.assigned_engineer_id || '',
          assigned_engineer: responseData.assigned_engineer || null,
          support_team: responseData.support_team || '',
          team_size: responseData.team_size || 0,
          service_instruction: responseData.service_instruction || '',
          reassign_engineer_id: responseData.reassign_engineer_id || '',
          reassign_engineer: responseData.reassign_engineer || null,
          reassign_reason: responseData.reassign_reason || ''
        },
        
        // SCHEDULE & AVAILABILITY TAB
        schedule_availability: responseData.schedule_availability || {
          planned_visit_date: responseData.planned_visit_date || '',
          planned_visit_time: responseData.planned_visit_time || '',
          expected_work_duration: responseData.expected_work_duration || ''
        },
        
        // REMARKS & ATTACHMENTS TAB
        remarks_attachments: responseData.remarks_attachments || {
          internal_remarks: responseData.internal_remarks || '',
          attachments_list: responseData.attachments_list || []
        }
      };
      
      // Remove old fields if they exist
      delete this.model.assigned_engineer_id;
      delete this.model.assigned_engineer;
      delete this.model.support_team;
      delete this.model.team_size;
      delete this.model.service_instruction;
      delete this.model.reassign_engineer_id;
      delete this.model.reassign_engineer;
      delete this.model.reassign_reason;
      delete this.model.planned_visit_date;
      delete this.model.planned_visit_time;
      delete this.model.expected_work_duration;
      delete this.model.internal_remarks;
      delete this.model.attachments_list;
      
      this.initializeContextMenus();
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

    const itemId = this.model.id;
    if (itemId == "" || itemId == undefined) {
      this.saveItem(this.model);
    } else {
      this.updateItem(this.model);
    }
  }

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('engineer-allocation/add', model)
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
          this.toastr.error('Error saving engineer allocation', 'Error');
        }
      );
  }

  updateItem(model: any) {
    this.loadingService.show();
    const itemId = model.id;

    this.apiService.post('engineer-allocation/update/' + itemId, model)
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
          console.error('Error updating engineer allocation:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  // ========== SECTION 10: Modal & Selection Methods ==========

  toggleServiceCallSearchIcon(active: boolean) {
  this.serviceCallSearchIconActive = active;
}

onServiceCallKeyDown(event: KeyboardEvent) {
  const inputElement = event.target as HTMLInputElement;
  if ((event.key === 'Tab' || event.key === 'Enter') && inputElement.value.trim() === '') {
    event.preventDefault();
    this.openAddModal('servicecall');
  }
}

  openAddModal(type: string): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };

    switch (type) {
      case 'customer':
        this.openCustomerModal(modalOptions);
        break;
      case 'engineer':
        this.openEngineerModal(modalOptions);
        break;
      case 'reassign_engineer':
        this.openReassignEngineerModal(modalOptions);
        break;
         case 'servicecall':
      this.openServiceCallModal(modalOptions);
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

  private openEngineerModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.employee_type = 'Engineer';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadEngineerDetails(item);
      modalRef.close();
    });
  }

  private openReassignEngineerModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.employee_type = 'Engineer';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadReassignEngineerDetails(item);
      modalRef.close();
    });
  }

  private openServiceCallModal(modalOptions: NgbModalOptions) {
  const modalRef = this.mService.open(FindServiceCallComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  
 
  if (this.model.customer_id) {
    modalRef.componentInstance.customer_id = this.model.customer_id;
  }
  
  modalRef.componentInstance.selectedServiceCall.subscribe((serviceCall: any) => {
    this.loadServiceCallDetails(serviceCall);
    modalRef.close();
  });
}

  // ========== SECTION 11: Data Loading Methods ==========
loadCustomerDetails(customer: any) {
  // Customer fields
  this.model.customer = customer;
  this.model.customer_id = customer.id;
  this.model.customer_code = customer.code;
  this.model.customer_name = customer.name;
  
  // Contact details
  this.model.contact_person = customer.contact_person || '';
  this.model.mobile_num = customer.phone || '';
  this.model.email_id = customer.email || '';
  this.model.branch_location = customer.branch || '';
  this.model.contract_num = customer.contract_num || '';
  this.model.contract_type = customer.contract_type || '';
  
  // RESET service call related fields when customer changes
  this.model.service_call_num = '';
  this.model.service_call_date = '';
  this.model.call_type = 'Breakdown';
  this.model.priority = 'Medium';
  this.model.call_status = 'Open';
  
  this.toastr.info('Customer changed. Please select a service call.', 'Info');
}

loadEngineerDetails(employee: any) {
  this.model.engineer_allocation.assigned_engineer = employee;
  this.model.engineer_allocation.assigned_engineer_id = employee.id;
}

loadReassignEngineerDetails(employee: any) {
  this.model.engineer_allocation.reassign_engineer = employee;
  this.model.engineer_allocation.reassign_engineer_id = employee.id;
}

loadServiceCallDetails(serviceCall: any) {
  console.log("serviceCall", serviceCall);
  
  if (!serviceCall) return;

  // Map service call fields to the model
  this.model.service_call_num = serviceCall.service_call_num || '';
  this.model.service_call_date = serviceCall.service_call_date || '';
  this.model.call_type = serviceCall.call_type || 'Breakdown';
  this.model.priority = serviceCall.priority || 'Medium';
  this.model.call_status = serviceCall.call_status || 'Open';
  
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
  
  // Contract details
  this.model.contract_num = serviceCall.contract_num || '';
  this.model.contract_type = serviceCall.contract_type || 'AMC';
  
  this.toastr.success('Service Call loaded successfully', 'Success');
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
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'engineer-allocation');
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

  // ========== SECTION 13: Calculation Methods ==========
onTeamSelection() {
  const selectedTeam = this.team_list.find(team => team.name === this.model.engineer_allocation.support_team);
  if (selectedTeam) {
    this.model.engineer_allocation.team_size = selectedTeam.size || 0;
  }
}
  // ========== SECTION 14: Context Menu Handlers ==========
  onOptionSelected(data: any): void {
    const option = data.option;
    
    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "engineer-allocation", this.model.id, () => { this.getItemData(this.model.id); });
        break;
      case 'close':
        this.modalService.closeEntry(this, "engineer-allocation", this.model.id, (updatedList) => {});
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("engineer_allocation", this.model.id, "service");
        break;
    }
  }

  // ========== SECTION 15: Navigation Methods ==========
  back() {
    this.tabService.back('service/engineer-allocation', this.tabId);
  }

  send() { 
    this.ngForm.onSubmit(undefined); 
  }

  // ========== SECTION 16: Icon Button Methods ==========
  findRecord() {
    this.title = "View Engineer Allocation";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'engineer-allocation');
  }

  addNewRecord() {
    this.title = "Add Engineer Allocation";
    this.iconButtonService.addNewRecord('engineer-allocation', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Engineer Allocation";
    this.iconButtonService.previousRecord(this.model.id, 'engineer-allocation');
  }

  nextRecord() {
    this.title = "View Engineer Allocation";
    this.iconButtonService.nextRecord(this.model.id, 'engineer-allocation');
  }

  firstRecord() {
    this.title = "View Engineer Allocation";
    this.iconButtonService.firstRecord('engineer-allocation', this.model.id);
  }

  async lastRecord() {
    this.title = "View Engineer Allocation";
    await this.iconButtonService.lastRecord(this.model.id, 'engineer-allocation');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'engineer-allocation');
  }

  async duplicateRecord() {
    this.title = "Add Engineer Allocation";
    await this.iconButtonService.duplicateRecord('engineer-allocation', this.model);
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'engineer_allocation');
  }
}