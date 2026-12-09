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
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindCustomerComplaintComponent } from '../../customer-complaint/find-customer-complaint/find-customer-complaint.component';
import { FindServiceContractComponent } from '../../service-contract/find-service-contract/find-service-contract.component';
// import { FindcustomercomplaintComponent } from 'src/app/service/customer-complaint/findcustomercomplaint/findcustomercomplaint.component';

@Component({
  selector: 'app-add-corrective-action',
  templateUrl: './add-corrective-action.component.html',
  styleUrls: ['./add-corrective-action.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe],
})
export class AddCorrectiveActionComponent {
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
  types = 'corrective_action';
  fileExt: string = 'JPG, GIF, PNG, PDF, DOC, DOCX, XLS, XLSX';
  maxFiles: number = 5;
  maxSize: number = 10;
  complaintSearchIconActive: boolean;
  contractSearchIconActive: boolean;
  assignedToSearchIconActive: boolean;
  // Dropdown Lists
  resolution_status_list = ['Resolved', 'Partially Resolved', 'Rejected'];
  customer_acceptance_list = ['Accepted', 'Rejected'];
  department_list = [
    'Service',
    'Technical',
    'Quality',
    'Customer Support',
    'Management',
  ];
  customer_list: any = [];
  branch_list: any = [];

  // User & Permission
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};

  // Form & Model
  correctiveActionForm!: FormGroup;
  model: any = {
    status: 'Open',
    action_num: '',
    action_date: new Date().toISOString().slice(0, 10),
    owner_id: null,
    owner: { last_name: '', first_name: '' },

    // HEADER - Complaint reference
    complaint_id: '',
    complaint: null,
    complaint_num: '',
    complaint_date: '',

    // HEADER - Customer fields
    customer_id: '',
    customer: null,
    customer_code: '',
    customer_name: '',
    branch_location: '',
    contact_person: '',
    mobile_num: '',
    email_id: '',

    // HEADER - Contract reference
    contract_id: '',
    contract: null,
    contract_reference: '',

    // ASSIGNMENT TAB
    assignment_details: {
      assigned_department: '',
      assigned_to_id: '',
      assigned_to: null,
      action_taken_remarks: '',
      followup_date: '',
    },

    // RESOLUTION DETAILS TAB
    resolution_details: {
      resolution_summary: '',
      resolution_date: '',
      resolution_status: '',
      customer_acceptance: '',
    },

    // ATTACHMENT TAB
    attachments: {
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
    this.correctiveActionForm = this.fb.group({
      action_date: [''],
      complaint_date: [''],
      followup_date: [''],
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
      'corrective_action',
      this.model,
    );
    this.contextMainMenuOptions =
      this.contextMenuService.getContextMenuOptions1(
        'corrective_action',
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
      action_num: '',
      action_date: this.current_date.toISOString().slice(0, 10),
      owner_id: this.login_user?.id,
      owner: this.login_user || { last_name: '', first_name: '' },

      // HEADER - Complaint reference
      complaint_id: '',
      complaint: null,
      complaint_num: '',
      complaint_date: '',

      // HEADER - Customer fields
      customer_id: '',
      customer: null,
      customer_code: '',
      customer_name: '',
      branch_location: '',
      contact_person: '',
      mobile_num: '',
      email_id: '',

      // HEADER - Contract reference
      contract_id: '',
      contract: null,
      contract_reference: '',

      // ASSIGNMENT TAB
      assignment_details: {
        assigned_department: '',
        assigned_to_id: '',
        assigned_to: null,
        action_taken_remarks: '',
        followup_date: '',
      },

      // RESOLUTION DETAILS TAB
      resolution_details: {
        resolution_summary: '',
        resolution_date: '',
        resolution_status: '',
        customer_acceptance: '',
      },

      // ATTACHMENT TAB
      attachments: {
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
        code_type: 'CA',
        menu_id: this.menuId,
      })
      .subscribe((data) => {
        if (data.data != '') {
          this.model.action_num = data.data;
        } else {
          this.model.action_num = '';
          this.alertService.showAlert(
            'Warning!',
            'Please set the Document number format.',
            'warning',
          );
        }
      });
  }

 getItemData(item_id: any) {
  this.apiService.get('corrective-action/' + item_id)
    .subscribe(data => {
      const responseData = data.data;
      
      this.model = {
        status: responseData.status || 'Open',
        cancel_reason: responseData.cancel_reason || '',
        action_num: responseData.action_num || '',
        action_date: responseData.action_date || this.current_date.toISOString().slice(0, 10),
        owner_id: responseData.owner_id || this.login_user?.id,
        owner: responseData.owner || this.login_user || { last_name: '', first_name: '' },
        
        // HEADER - Complaint reference
        complaint_id: responseData.complaint_id || '',
        complaint: responseData.complaint || null,
        complaint_num: responseData.complaint_num || '',
        complaint_date: responseData.complaint_date || '',
        
        // HEADER - Customer fields
        customer_id: responseData.customer_id || '',
        customer: responseData.customer || null,
        customer_code: responseData.customer_code || '',
        customer_name: responseData.customer_name || '',
        branch_location: responseData.branch_location || '',
        contact_person: responseData.contact_person || '',
        mobile_num: responseData.mobile_num || '',
        email_id: responseData.email_id || '',
        
        // HEADER - Contract reference
        contract_id: responseData.contract_id || '',
        contract: responseData.contract || null,
        contract_reference: responseData.contract_reference || '',
        
        // ASSIGNMENT TAB
        assignment_details: responseData.assignment_details || {
          assigned_department: responseData.assigned_department || '',
          assigned_to_id: responseData.assigned_to_id || '',
          assigned_to: responseData.assigned_to || null,
          action_taken_remarks: responseData.action_taken_remarks || '',
          followup_date: responseData.followup_date || ''
        },
        
        // RESOLUTION DETAILS TAB
        resolution_details: responseData.resolution_details || {
          resolution_summary: responseData.resolution_summary || '',
          resolution_date: responseData.resolution_date || '',
          resolution_status: responseData.resolution_status || '',
          customer_acceptance: responseData.customer_acceptance || ''
        },
        
        // ATTACHMENT TAB
        attachments: responseData.attachments || {
          internal_remarks: responseData.internal_remarks || '',
          attachments_list: responseData.attachments_list || []
        }
      };
      
      // Remove old fields if they exist at root level
      delete this.model.assigned_department;
      delete this.model.assigned_to_id;
      delete this.model.assigned_to;
      delete this.model.action_taken_remarks;
      delete this.model.followup_date;
      delete this.model.resolution_summary;
      delete this.model.resolution_date;
      delete this.model.resolution_status;
      delete this.model.customer_acceptance;
      delete this.model.internal_remarks;
      delete this.model.attachments_list;
      
      this.initializeContextMenus();
    });
}
  // ========== SECTION 9: CRUD Operations ==========
  saveFormsubmit(f: NgForm) {
    if (!this.model.complaint_id) {
      this.alertService.showAlert(
        'Warning!',
        `Complaint is required.`,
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
    this.apiService.post('corrective-action/add', model).subscribe(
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
        this.toastr.error('Error saving corrective action', 'Error');
      },
    );
  }

  updateItem(model: any) {
    this.loadingService.show();
    const itemId = model.id;

    this.apiService
      .post('corrective-action/update/' + itemId, model)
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
          console.error('Error updating corrective action:', error);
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
      case 'complaint':
        this.openComplaintModal(modalOptions);
        break;
      case 'customer':
        this.openCustomerModal(modalOptions);
        break;
      case 'assigned_to':
        this.openAssignedToModal(modalOptions);
        break;
      case 'contract':
        this.openContractModal(modalOptions);
        break;
    }
  }

 private openComplaintModal(modalOptions: NgbModalOptions) {
  const modalRef = this.mService.open(FindCustomerComplaintComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  
  // Pass customer_id if a customer is already selected to filter complaints
  if (this.model.customer_id) {
    modalRef.componentInstance.customer_id = this.model.customer_id;
  }
  
  modalRef.componentInstance.selectedCustomerComplaint.subscribe((item: any) => {
    this.loadComplaintDetails(item);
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

 private openAssignedToModal(modalOptions: NgbModalOptions) {
  const modalRef = this.mService.open(FindempComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  modalRef.componentInstance.employee_type = 'Employee';
  modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    this.loadAssignedToDetails(item);
    modalRef.close();
  });
}
 private openContractModal(modalOptions: NgbModalOptions) {
  const modalRef = this.mService.open(FindServiceContractComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;
  
  if (this.model.customer_id) {
    modalRef.componentInstance.customer_id = this.model.customer_id;
  }
  
  modalRef.componentInstance.selectedServiceContract.subscribe((item: any) => {
    this.loadContractDetails(item);
    modalRef.close();
  });
}

  // ========== SECTION 11: Data Loading Methods ==========
 toggleComplaintSearchIcon(active: boolean) {
  this.complaintSearchIconActive = active;
}

onComplaintKeyDown(event: KeyboardEvent) {
  const inputElement = event.target as HTMLInputElement;
  if ((event.key === 'Tab' || event.key === 'Enter') && inputElement.value.trim() === '') {
    event.preventDefault();
    this.openAddModal('complaint');
  }
}

loadComplaintDetails(complaint: any) {
  console.log("complaint", complaint);
  
  if (!complaint) return;

  // Header complaint reference
  this.model.complaint = complaint;
  this.model.complaint_id = complaint.id;
  this.model.complaint_num = complaint.complaint_num;
  this.model.complaint_date = complaint.complaint_date;
  
  // Load customer details from complaint
  if (complaint.customer) {
    this.model.customer = complaint.customer;
    this.model.customer_id = complaint.customer.id;
    this.model.customer_code = complaint.customer.code || '';
    this.model.customer_name = complaint.customer.name || '';
    this.model.contact_person = complaint.customer.contact_person || '';
    this.model.mobile_num = complaint.customer.mobile || complaint.customer.phone || '';
    this.model.email_id = complaint.customer.email || '';
    this.model.branch_location = complaint.customer.branch || '';
  }
  
  // Load contract reference from complaint if available
  if (complaint.contract) {
    this.model.contract = complaint.contract;
    this.model.contract_id = complaint.contract.id;
    this.model.contract_reference = complaint.contract_reference || complaint.contract.contract_code || complaint.contract.contract_num;
  }
  
  this.toastr.success('Complaint loaded successfully', 'Success');
}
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
  this.model.complaint = null;
  this.model.complaint_id = '';
  this.model.complaint_num = '';
  this.model.complaint_date = '';
  
  this.model.contract = null;
  this.model.contract_id = '';
  this.model.contract_reference = '';
  
  this.model.assignment_details.assigned_to = null;
  this.model.assignment_details.assigned_to_id = '';
  
  this.toastr.info('Customer changed. Please select a Complaint.', 'Info');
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

  this.model.assignment_details.assigned_to = employee;
  this.model.assignment_details.assigned_to_id = employee.id;
}
toggleContractSearchIcon(active: boolean) {
  this.contractSearchIconActive = active;
}

onContractKeyDown(event: KeyboardEvent) {
  const inputElement = event.target as HTMLInputElement;
  if ((event.key === 'Tab' || event.key === 'Enter') && inputElement.value.trim() === '') {
    event.preventDefault();
    this.openAddModal('contract');
  }
}

loadContractDetails(contract: any) {
  console.log("contract", contract);
  
  if (!contract) return;

  this.model.contract = contract;
  this.model.contract_id = contract.id;
  this.model.contract_reference = contract.contract_code || contract.contract_num;

  if (!this.model.customer_id && contract.customer) {
    this.loadCustomerDetails(contract.customer);
  }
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
      'corrective-action',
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
    this.model.attachments.attachments_list = updatedAttachments;
  }

  // ========== SECTION 13: Context Menu Handlers ==========
  onOptionSelected(data: any): void {
    const option = data.option;

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(
          this,
          'corrective-action',
          this.model.id,
          () => { this.getItemData(this.model.id); },
        );
        break;
      case 'close':
        this.modalService.closeEntry(
          this,
          'corrective-action',
          this.model.id,
          (updatedList) => {},
        );
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap(
          'corrective_action',
          this.model.id,
          'service',
        );
        break;
    }
  }

  // ========== SECTION 14: Navigation Methods ==========
  back() {
    this.tabService.back('service/corrective-action', this.tabId);
  }

  send() {
    this.ngForm.onSubmit(undefined);
  }

  // ========== SECTION 15: Icon Button Methods ==========
  findRecord() {
    this.title = 'View Corrective Action';
    this.isReadOnly = false;
    this.iconButtonService.findRecord(
      this.findNo,
      this.iconButtonService.model,
      'corrective-action',
    );
  }

  addNewRecord() {
    this.title = 'Add Corrective Action';
    this.iconButtonService.addNewRecord(
      'corrective-action',
      this,
      this.model.id,
    );
  }

  previousRecord() {
    this.title = 'View Corrective Action';
    this.iconButtonService.previousRecord(this.model.id, 'corrective-action');
  }

  nextRecord() {
    this.title = 'View Corrective Action';
    this.iconButtonService.nextRecord(this.model.id, 'corrective-action');
  }

  firstRecord() {
    this.title = 'View Corrective Action';
    this.iconButtonService.firstRecord('corrective-action', this.model.id);
  }

  async lastRecord() {
    this.title = 'View Corrective Action';
    await this.iconButtonService.lastRecord(this.model.id, 'corrective-action');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'corrective-action');
  }

  async duplicateRecord() {
    this.title = 'Add Corrective Action';
    await this.iconButtonService.duplicateRecord(
      'corrective-action',
      this.model,
    );
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'corrective_action');
  }
}
