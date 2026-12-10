import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgForm, FormBuilder, FormGroup } from '@angular/forms';
import { from, Subscription } from 'rxjs';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { DecimalPipe } from '@angular/common';

// Services
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { LoadingService } from 'src/app/_services/loading.service';

// Components
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
// import { FindInstallAssignmentComponent } from '../find-install-assignment/find-install-assignment.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';


// Pipes
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

// Config
import { DattaConfig } from 'src/app/app-config';
import { FindInstallAssignComponent } from '../../install-assign/find-install-assign/find-install-assign.component';
import { FindInstallReqComponent } from '../../install-req/find-install-req/find-install-req.component';
import { SelectSourceItemsComponent } from 'src/app/theme/shared/components/select-source-items/select-source-items/select-source-items.component';
import { CopyToService, CopyToOption } from 'src/app/_services/copy-to.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddServiceCallComponent } from '../../service-call/add-service-call/add-service-call.component';
import { AddPmsComponent } from '../../pms/add-pms/add-pms.component';
import { AddAmcComponent } from '../../amc/add-amc/add-amc.component';


@Component({
  selector: 'app-add-install-completion',
  templateUrl: './add-install-completion.component.html',
  styleUrls: ['./add-install-completion.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddInstallCompletionComponent {
  // ==================== VIEW CHILDREN ====================
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  // ==================== INPUT PROPERTIES ====================
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
   @Input() modalRef?: any;
  @Input() viewMode = false;
  EDITABLE = ['Open','Pending'];

  // ==================== COMPONENT CONFIGURATION ====================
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

  motor_warranty_period_list: any = [
    { id: 1, name: 'N/A' },
    { id: 2, name: '6 Months' },
    { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' },
    { id: 5, name: '3 Year' },
    { id: 6, name: '4 Year' },
    { id: 7, name: '5 Year' }
  ];
  other_parts_warranty_period_list: any = [
    { id: 1, name: 'N/A' },
    { id: 2, name: '6 Months' },
    { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' },
    { id: 5, name: '3 Year' },
    { id: 6, name: '4 Year' },
    { id: 7, name: '5 Year' }
  ];
  consumable_warranty_period_list: any = [
    { id: 1, name: 'N/A' },
    { id: 2, name: '6 Months' },
    { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' },
    { id: 5, name: '3 Year' },
    { id: 6, name: '4 Year' },
    { id: 7, name: '5 Year' }
  ];

  engineersToDelete: any[] = [];
  assignedEngineers: any[] = [];
  employee_list: any[] = [];
  engineerSearchResults: any[][] = [];
  activeEngineerDropdownIndex: number = -1;
  activeEngineerHighlightIndex: number = -1;
  team_leadToDelete: any[] = [];
  pending_issues_to_delete: any[] = [];
  assignedTeam_Lead: any[] = [];
  team_lead_list: any[] = [];
  team_leadSearchResults: any[][] = [];
  activeteam_leadDropdownIndex: number = -1;
  activeteam_leadHighlightIndex: number = -1;
  dropdownPosition = { top: 0, left: 0, width: 0 };

  showAttachmentError: boolean = false;

  // ==================== MODEL & STATE ====================
  model: any = {
    status: 'Open',
    branch: '',
    owner_id: null,
    owner: { last_name: '', first_name: '' },
    completion_date: '',
    customer_id: '',
    installation_assignment_num: '',
    customer_name: '',
    contact_person: '',
    email_id: '',
    installation_address: '',
    completion_num: '',
    installation_start_date: '',
    installation_end_date: '',
    pre_installation_status: '',
    sales_employee_id: '',
    sales_employee_name: '',

    // Installation Details Tab - Object with key-value pairs
    installation_details: {
      engineer_name: '',
      team_lead: '',
      customer_confirmation: null,
      customer_acknowledgement: null
    },

    // Items Tab - Array
    items: [{
      id: '', item_id: '', item_no: '', model: '', item_code: '', description: '',
      uom_code: '', so_qty: '', invoice_qty: '', installed_qty: 0, remarks: ''
    }],

    // Installation Check List Tab - Object with key-value pairs
    installation_checklist: {
      equipment_installed_as_per_layout: null,
      stabilizer_connection: null,
      physical_damage: null,
      // equipment_levelled_secured: null,
      // electrical_connections_completed: null,
      // calibration_testing_done: null,
      trial_run_successful: null,
      issue_exists: null,
      issues: []
    },

    // Safety & Quality Check Tab - Object with key-value pairs
    safety_quality_checklist: {
      safety_guards_fixed: null,
      physical_damage: null,
      noise_vibration_within_limit: null,
      area_cleaned: null
    },

    // User Training & Handover Tab - Object with key-value pairs
    user_training_handover: {
      user_training_provided: null,
      training_duration: null,
      user_manual_handed_over: null,
      warranty_card_explained: null
    },

    // Pending Issues Tab - Object with key-value pairs
    pending_issues: {
      issue_exists: null,
    },

    // Attachments
    attachments_list: []
  };
  // ==================== COMPONENT STATE VARIABLES ====================
  inputValue: string = '';
  isReadOnly: boolean = true;
  print_flg: boolean;
  loading = false;
  returnUrl: string | undefined;
  errors: Array<string> = [];
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;
  editMode: boolean = false;
  searchIconActive: boolean;
  current_date = new Date();
  id: any;
  btnName: any;
  // is_disabled: boolean = false;
  itemsToDelete: any[] = [];
  // pending_issues_to_delete: any[] = [];
  private subscription: Subscription;

  // ==================== LISTS & DROPDOWN DATA ====================
  customer_list: any = [];
  branch_list: any = [];
  item_list: any = [];
  uom_group_list: any = [];
  contact_person_list: any = [];
  engineer_list: any = [];
  sales_employee_list: any = [];
  pre_installation_status_list = [
    { id: 'Pending', name: 'Pending' },
    { id: 'In Progress', name: 'In Progress' },
    { id: 'Completed', name: 'Completed' },
    { id: 'On Hold', name: 'On Hold' }
  ];

  // ==================== USER & CONFIG DATA ====================
  fileUrl = DattaConfig.fileUrl;
  types = "installation_completion";
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  // ==================== FORM ====================
  installCompletionForm!: FormGroup;

  // ==================== CONSTRUCTOR & DEPENDENCY INJECTION ====================
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    private iconButtonService: IconButtonService,
    private loadingService: LoadingService,
    private tabService: TabService,
    private userService: UsersService,
    private fb: FormBuilder,
    private copyToService: CopyToService,
    private userAccessService: UserAccessService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.login_user = this.userService.getEmpDetails();
  }

  // ==================== COPY TO ====================
  get copyToOptions(): CopyToOption[] {
    const options: CopyToOption[] = [];
    if (this.userAccessService.canAddTo('CSR')) {
      options.push({ label: 'CSR', icon: 'feather icon-phone-call', action: 'csr' });
    }
    if (this.userAccessService.canAddTo('PMS')) {
      options.push({ label: 'PMS', icon: 'feather icon-calendar', action: 'pms' });
    }
    if (this.userAccessService.canAddTo('AMC')) {
      options.push({ label: 'AMC', icon: 'feather icon-file-text', action: 'amc' });
    }
    return options;
  }

  copyToOptionList: CopyToOption[] = [];

  private buildCopyToOptions(): void {
    const options: CopyToOption[] = [];
    if (this.userAccessService.canAddTo('CSR')) {
      options.push({ label: 'CSR', icon: 'feather icon-phone-call', action: 'csr' });
    }
    if (this.userAccessService.canAddTo('PMS')) {
      options.push({ label: 'PMS', icon: 'feather icon-calendar', action: 'pms' });
    }
    if (this.userAccessService.canAddTo('AMC')) {
      options.push({ label: 'AMC', icon: 'feather icon-file-text', action: 'amc' });
    }
    this.copyToOptionList = options;
  }

  onCopyTo(action: string): void {
    switch (action) {
      case 'csr': this.copyToServiceCall(); break;
      case 'pms': this.copyToPMS(); break;
      case 'amc': this.copyToAMC(); break;
    }
  }

  private confirmAndCopyTo(flowKey: string, targetLabel: string, title: string, compref: any, redirectUrl: string): void {
    if (!this.model.id) {
      this.toastr.warning('Save the Installation Completion before copying.', 'Not Saved');
      return;
    }
    if (!this.model.customer_id) {
      this.toastr.warning('Please select a Customer before copying.', 'No Customer');
      return;
    }

    this.alertService.showConfirm(
      `Copy to ${targetLabel}`,
      `Copy Installation Completion #${this.model.completion_num} to a new ${targetLabel}?`
    ).then((result) => {
      if (!result.isConfirmed) return;

      this.copyToService.set({
        flowKey,
        sourceId: this.model.id,
        sourceDocNo: this.model.completion_num
      });

      const menuId = this.userAccessService.getMenuIdByTitle(targetLabel);
      this.tabService.changeMenuType(title, compref, redirectUrl, 0, menuId);
      setTimeout(() => {
        this.tabService.closeTab(this.tabId);
      }, 300);
    });
  }

  copyToServiceCall(): void {
    this.confirmAndCopyTo('installcompletion_to_servicecall', 'CSR', 'Add Service Call', AddServiceCallComponent, 'service/service-call/add');
  }

  copyToPMS(): void {
    this.confirmAndCopyTo('installcompletion_to_pms', 'PMS', 'Add PMS', AddPmsComponent, 'service/pms/add');
  }

  copyToAMC(): void {
    this.confirmAndCopyTo('installcompletion_to_amc', 'AMC', 'Add AMC', AddAmcComponent, 'service/amc/add');
  }

  // ==================== LIFECYCLE HOOKS ====================
  ngOnInit() {
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
    this.initializeForm();
     if (this.modalRef && this.itemId) {
    this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
  }
    this.buildCopyToOptions();
    // Copy To from Installation Request: pre-fill a new completion (status Open)
    const copyRequestId = sessionStorage.getItem('copy_to_install_completion');
    if (copyRequestId && !this.itemId && !this.modalRef) {
      sessionStorage.removeItem('copy_to_install_completion');
      this.loadCopiedInstallReq(Number(copyRequestId));
    }
  }

  private loadCopiedInstallReq(requestId: number) {
    this.apiService.get('install-req/' + requestId).subscribe(data => {
      const request = data.data;
      if (!request) return;
      this.handleSelectedInstallReq(request);
      this.model.status = 'Open';
      // The request carries only customer_id/name; load the partner so the customer code shows
      if (this.model.customer_id) {
        this.apiService.get('businesspartner/' + this.model.customer_id).subscribe((res: any) => {
          if (res?.status === 'success' && res.data) {
            this.model.customer = res.data;
          }
        });
      }
    });
  }

  ngOnChanges(changes: SimpleChanges) {
     if (changes['itemId'] && this.itemId && !this.modalRef) {
    this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
  }
  }

  setupViewMode(itemId: number) {
  this.editMode = true;
  this.viewMode = true;
  this.title = 'View Installation Completion';
  this.getItemData(itemId);
}

  get canEdit(): boolean {
  return !this.viewMode && this.EDITABLE.includes(this.model.status);
}
get is_disabled(): boolean {
  return !this.canEdit;
}

  ngOnDestroy() {
    if (this.subscription) this.subscription.unsubscribe();
  }

  // ==================== INITIALIZATION METHODS ====================
  private initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
        if (data && !this.viewMode) {
        this.model = data;
        // this.is_disabled = this.model.status !== "Open";
        this.initializeContextMenus();
      }
    });
  }

  private initializeForm() {
    this.installCompletionForm = this.fb.group({
      completion_date: [''],
      branch: ['']
    });
  }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('installation_completion', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('installation_completion', this.model);
  }

  // ==================== MODE SETUP METHODS ====================
  setupAddMode() {
    // this.is_disabled = false;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;

    this.model = {
      status: 'Open',
      branch: this.default_branch_id,
      owner_id: this.login_user?.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      completion_date: this.current_date.toISOString().slice(0, 10),

      // Basic Information
      customer_id: '',
      installation_assignment_num: '',
      customer_name: '',
      contact_person: '',
      email_id: '',
      installation_address: '',
      completion_num: '',
      installation_start_date: '',
      installation_end_date: '',
      pre_installation_status: '',
      sales_employee_id: '',
      sales_employee_name: '',

      // Installation Details Tab
      installation_details: {
        engineer_name: '',
        customer_confirmation: null,
        customer_acknowledgement: null
      },

      // Items Tab - Array
      items: [{
        id: '', item_id: '', item_no: '', model: '', item_code: '', description: '',
        uom_code: '', so_qty: '', invoice_qty: '', installed_qty: 0, remarks: ''
      }],

      // Installation Check List Tab
      installation_checklist: {
        equipment_installed_as_per_layout: null,
        stabilizer_connection: null,
        physical_damage: null,
        // equipment_levelled_secured: null,
        // electrical_connections_completed: null,
        // calibration_testing_done: null,
        trial_run_successful: null,
        issue_exists: null,
        issues: []
      },

      // Safety & Quality Check Tab
      safety_quality_checklist: {
        safety_guards_fixed: null,
        physical_damage: null,
        noise_vibration_within_limit: null,
        area_cleaned: null
      },

      // User Training & Handover Tab
      user_training_handover: {
        user_training_provided: null,
        training_duration: null,
        user_manual_handed_over: null,
        warranty_card_explained: null
      },

      // Pending Issues Tab
      pending_issues: {
        issue_exists: null,
        // issues: []
      },
      assigned_engineers: [],
      assigned_team_lead: [],
      // Attachments
      attachments_list: []
    };

    this.assignedEngineers = [];
    this.engineerSearchResults = [];
    this.engineersToDelete = [];
    this.assignedTeam_Lead = [];
    this.team_leadSearchResults = [];
    this.team_leadToDelete = [];
    this.pending_issues_to_delete = [];

    // Add the first empty engineer row (this will show on init)
    this.addEngineerRow();
    this.initIssueRows();

    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }
  setupEditMode(itemId: number) {
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);
    // this.loadAssignedEngineersFromModel();
    // this.loadAssignedTeamLeadFromModel();
  }

  // ==================== RADIO BUTTON CHANGE HANDLERS ====================
  onEquipmentInstalledChange(event: any) {
    const value = event.target.value;
    this.model.installation_checklist.equipment_installed_as_per_layout = this.convertToBoolean(value);
  }

  onEquipmentLevelledChange(event: any) {
    const value = event.target.value;
    this.model.installation_checklist.equipment_levelled_secured = this.convertToBoolean(value);
  }

  onElectricalConnectionsChange(event: any) {
    const value = event.target.value;
    this.model.installation_checklist.electrical_connections_completed = this.convertToBoolean(value);
  }

  onCalibrationTestingChange(event: any) {
    const value = event.target.value;
    this.model.installation_checklist.calibration_testing_done = this.convertToBoolean(value);
  }

  onTrialRunChange(event: any) {
    const value = event.target.value;
    this.model.installation_checklist.trial_run_successful = this.convertToBoolean(value);
  }

  onIssueChange(event: any) {
    const value = event.target.value;
    this.model.installation_checklist.issue_exists = this.convertToBoolean(value);
  }

  // Safety & Quality
  onSafetyGuardsChange(event: any) {
    const value = event.target.value;
    this.model.safety_quality_checklist.safety_guards_fixed = this.convertToBoolean(value);
  }

  onPhysicalDamageChange(event: any) {
    const value = event.target.value;
    this.model.installation_checklist.physical_damage = this.convertToBoolean(value);
  }

  onStabilizerConnectionChange(event: any) {
    const value = event.target.value;
    this.model.installation_checklist.stabilizer_connection = this.convertToBoolean(value);
  }

  onNoiseVibrationChange(event: any) {
    const value = event.target.value;
    this.model.safety_quality_checklist.noise_vibration_within_limit = this.convertToBoolean(value);
  }

  onAreaCleanedChange(event: any) {
    const value = event.target.value;
    this.model.safety_quality_checklist.area_cleaned = this.convertToBoolean(value);
  }

  // User Training
  onUserTrainingChange(event: any) {
    const value = event.target.value;
    this.model.user_training_handover.user_training_provided = this.convertToBoolean(value);
  }

  onUserManualChange(event: any) {
    const value = event.target.value;
    this.model.user_training_handover.user_manual_handed_over = this.convertToBoolean(value);
  }

  onWarrantyCardChange(event: any) {
    const value = event.target.value;
    this.model.user_training_handover.warranty_card_explained = this.convertToBoolean(value);
  }


  onIssueExistsChange(event: any) {
    const value = event.target.value;
    this.model.pending_issues.issue_exists = this.convertToBoolean(value);
  }

  onCustomerConfirmationChange(event: any) {
    const value = event.target.value;
    this.model.installation_details.customer_confirmation = this.convertToBoolean(value);
  }

  onCustomerAcknowledgementChange(event: any) {
    const value = event.target.value;
    this.model.installation_details.customer_acknowledgement = this.convertToBoolean(value);
  }
  // ==================== UTILITY METHODS ====================
  convertToBoolean(value: string): number {
    if (value === 'Yes') return 1;
    if (value === 'No') return 0;
    return null;
  }

  // ==================== DATA FETCHING METHODS ====================
  private getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe(data => {
      const dataList = data.data;
      this.uom_group_list = dataList?.uom_group_list;
      this.item_list = dataList?.item_list;
      this.branch_list = dataList?.company_list;
      this.engineer_list = dataList?.engineer_list;
      this.sales_employee_list = dataList?.sales_employee_list;
    });
    this.loadEngineerList();
    this.loadTeamLeadList();
  }

  // ==================== ASSIGNED ENGINEERS ====================
  private loadEngineerList(): void {
    this.apiService.get('employees/Engineers').subscribe({
      next: (data: any) => {
        if (data.status === 'success') {
          this.employee_list = data.data || [];
        }
      },
      error: (error) => {
        console.error('Error loading engineers:', error);
      }
    });
  }
  private loadTeamLeadList(): void {

    this.apiService.get('employees/HOD').subscribe({
      next: (data: any) => {
        if (data.status === 'success') {
          this.team_lead_list = data.data || [];
        }
      },
      error: (error) => {
        console.error('Error loading team leads:', error);
      }
    });
  }

  onTeamLeadSearch(event: any, index: number): void {
    const query = event.target.value?.trim().toLowerCase();

    if (!query || query.length < 1) {
      this.team_leadSearchResults[index] = [];
      this.activeteam_leadDropdownIndex = -1;
      return;
    }

    const results = this.team_lead_list?.filter((emp: any) => {
      const empCode = (emp.code || emp.emp_no || '').toString().toLowerCase();
      const empName = (emp.name || '').toString().toLowerCase();
      return empCode.includes(query) || empName.includes(query);
    }) || [];

    const selectedIds = this.assignedTeam_Lead.filter(t => t.id).map(t => t.id);

    this.team_leadSearchResults[index] = results
      .filter((emp: any) => !selectedIds.includes(emp.id))
      .slice(0, 50);

    if (this.team_leadSearchResults[index].length > 0) {
      this.activeteam_leadDropdownIndex = index;
      this.activeteam_leadHighlightIndex = -1;
      this.updateDropdownPosition(event.target as HTMLInputElement);
    } else {
      this.activeteam_leadDropdownIndex = -1;
    }
  }

  selectTeamLeadFromSearch(selectedEmp: any, index: number): void {
    this.team_leadSearchResults[index] = [];
    this.activeteam_leadDropdownIndex = -1;

    const teamLeadData = {
      id: null,
      emp_id: selectedEmp.id,
      emp_name: selectedEmp.name,
      manager_id: selectedEmp.manager_id,
      emp_no: selectedEmp.emp_no || selectedEmp.code,
      is_new: false
    };

    if (index < this.assignedTeam_Lead.length) {
      this.assignedTeam_Lead[index] = teamLeadData;
    } else {
      this.assignedTeam_Lead.push(teamLeadData);
    }

    this.addTeamLeadRow();
    this.model.assigned_team_lead = this.assignedTeam_Lead.filter(t => t.emp_id);
  }


  removeTeamLead(index: number): void {
    const teamLead = this.assignedTeam_Lead[index];

    if (teamLead.id) {
      this.apiService.get('install-complete/deleteTeamLead/' + teamLead.id).subscribe({
        next: (data: any) => {
          if (data.status === 'success') {
            this.alertService.showAlert('Deleted!', 'Team Lead has been deleted.', 'success');
            this.assignedTeam_Lead.splice(index, 1);
            this.assignedTeam_Lead = [...this.assignedTeam_Lead];
            this.model.assigned_team_lead = this.assignedTeam_Lead.filter(t => t.emp_id);
          } else {
            this.alertService.showAlert('Warning!', data.message || 'Failed to delete team lead.', 'error');
          }
        },
        error: (error) => {
          console.error('Error deleting team lead:', error);
          this.assignedTeam_Lead.splice(index, 1);
          this.assignedTeam_Lead = [...this.assignedTeam_Lead];
          this.model.assigned_team_lead = this.assignedTeam_Lead.filter(t => t.emp_id);
        }
      });
    } else {
      this.assignedTeam_Lead.splice(index, 1);
      this.assignedTeam_Lead = [...this.assignedTeam_Lead];
      this.model.assigned_team_lead = this.assignedTeam_Lead.filter(t => t.emp_id);
    }
  }

  hideTeamLeadDropdown(index: number): void {
    setTimeout(() => {
      if (this.activeteam_leadDropdownIndex === index) {
        this.team_leadSearchResults[index] = [];
        this.activeteam_leadDropdownIndex = -1;
        this.activeteam_leadHighlightIndex = -1;
      }
    }, 200);
  }

  private loadAssignedTeamLeadFromModel(): void {
    if (this.model.assigned_team_lead && this.model.assigned_team_lead.length > 0) {
      this.assignedTeam_Lead = this.model.assigned_team_lead.map((t: any) => ({
        ...t,
        is_new: false
      }));
    } else {
      this.assignedTeam_Lead = [];
    }
    this.addTeamLeadRow();
  }
  addTeamLeadRow(): void {
    const hasEmptyRow = this.assignedTeam_Lead.some(t => !t.emp_id);
    if (!hasEmptyRow) {
      this.assignedTeam_Lead.push({
        id: null,
        emp_id: null,
        emp_no: '',
        emp_name: '',
        manager_id: null,
        is_new: true
      });
    }
  }

  addEngineerRow(): void {
     if (this.viewMode) return;
    const hasEmptyEmpRow = this.assignedEngineers.some(e => !e.emp_id);
    if (!hasEmptyEmpRow) {
      this.assignedEngineers.push({
        id: null,
        emp_id: null,
        emp_no: '',
        emp_name: '',
        team_lead: '',
        manager_id: null,
        is_new: true
      });
    }
  }

  updateDropdownPosition(inputEl: HTMLInputElement): void {
    const rect = inputEl.getBoundingClientRect();
    this.dropdownPosition = {
      top: rect.bottom + window.scrollY,
      left: rect.left + window.scrollX,
      width: rect.width
    };
  }

  onEngineerSearch(event: any, index: number): void {
    const query = event.target.value?.trim().toLowerCase();

    if (!query || query.length < 1) {
      this.engineerSearchResults[index] = [];
      this.activeEngineerDropdownIndex = -1;
      return;
    }

    const results = this.employee_list?.filter((emp: any) => {
      const empCode = (emp.code || emp.emp_no || '').toString().toLowerCase();
      const empName = (emp.name || '').toString().toLowerCase();
      return empCode.includes(query) || empName.includes(query);
    }) || [];

    const selectedIds = this.assignedEngineers.filter(e => e.id).map(e => e.id);

    this.engineerSearchResults[index] = results
      .filter((emp: any) => !selectedIds.includes(emp.id))
      .slice(0, 50);

    if (this.engineerSearchResults[index].length > 0) {
      this.activeEngineerDropdownIndex = index;
      this.activeEngineerHighlightIndex = -1;
      this.updateDropdownPosition(event.target as HTMLInputElement);
    } else {
      this.activeEngineerDropdownIndex = -1;
    }
  }

  selectEngineerFromSearch(selectedEmp: any, index: number): void {
    this.engineerSearchResults[index] = [];
    this.activeEngineerDropdownIndex = -1;

    let teamLead = '';
    if (selectedEmp.hod_id) {
      const hod = this.employee_list.find((e: any) => e.id === selectedEmp.hod_id);
      teamLead = hod ? hod.name : '';
    } else if (selectedEmp.team_lead) {
      teamLead = selectedEmp.team_lead;
    } else if (selectedEmp.manager_id) {
      const manager = this.employee_list.find((e: any) => e.id === selectedEmp.manager_id);
      teamLead = manager ? manager.name : '';
    }

    const engineerData = {
      id: null,
      emp_id: selectedEmp.id,
      emp_name: selectedEmp.name,
      team_lead: teamLead,
      manager_id: selectedEmp.manager_id,
      emp_no: selectedEmp.emp_no || selectedEmp.code,
      is_new: false
    };

    if (index < this.assignedEngineers.length) {
      this.assignedEngineers[index] = engineerData;
    } else {
      this.assignedEngineers.push(engineerData);
    }

    this.addEngineerRow();
    this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
  }

  removeEngineer(index: number): void {
    const engineer = this.assignedEngineers[index];

    if (engineer.id) {
      this.apiService.get('install-complete/deleteEngg/' + engineer.id).subscribe({
        next: (data: any) => {
          if (data.status === 'success') {
            this.alertService.showAlert('Deleted!', 'Engineer has been deleted.', 'success');
            this.assignedEngineers.splice(index, 1);
            this.assignedEngineers = [...this.assignedEngineers];
            this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
          } else {
            this.alertService.showAlert('Warning!', data.message || 'Failed to delete engineer.', 'error');
          }
        },
        error: (error) => {
          console.error('Error deleting engineer:', error);
          this.assignedEngineers.splice(index, 1);
          this.assignedEngineers = [...this.assignedEngineers];
          this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
        }
      });
    } else {
      this.assignedEngineers.splice(index, 1);
      this.assignedEngineers = [...this.assignedEngineers];
      this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
    }
    this.removeTeamLead(index);
  }

  hideEngineerDropdown(index: number): void {
    setTimeout(() => {
      if (this.activeEngineerDropdownIndex === index) {
        this.engineerSearchResults[index] = [];
        this.activeEngineerDropdownIndex = -1;
        this.activeEngineerHighlightIndex = -1;
      }
    }, 200);
  }

  private loadAssignedEngineersFromModel(): void {
    if (this.model.assigned_engineers && this.model.assigned_engineers.length > 0) {
      this.assignedEngineers = this.model.assigned_engineers.map((eng: any) => ({
        ...eng,
        is_new: false
      }));
    } else {
      this.assignedEngineers = [];
    }
    this.addEngineerRow();
  }

  private fetchAdditionalData() {
    this.warehouseService.getSalesempList().subscribe();
  }

  private getItemData(itemId: number) {
    this.apiService.get('installation-completion/' + itemId).subscribe(data => {
      const responseData = data.data;

      // Map the response to match our model structure
      this.model = {
        ...responseData,
        // Ensure installation_details exists
        attachments_list: responseData.attachments_list || [],
        // installation_details: responseData.installation_details || {
        //   engineer_name: responseData.engineer_name || '',
        //   customer_confirmation: responseData.customer_confirmation !== undefined ? responseData.customer_confirmation == true ? 1 :responseData.customer_confirmation == false ? 0 : null: null,
        //   customer_acknowledgement: responseData.customer_acknowledgement !== undefined ? responseData.customer_acknowledgement : null
        // },
        installation_details: this.normalizeChecklist(
          responseData.installation_details || {
            engineer_name: responseData.engineer_name || '',
            customer_confirmation: null,
            customer_acknowledgement: null
          },
          ['customer_confirmation', 'customer_acknowledgement']
        ),
        // Ensure installation_checklist exists
        installation_checklist: responseData.installation_checklist || {
          equipment_installed_as_per_layout: null,
          stabilizer_connection: null,
          physical_damage: null,
          // equipment_levelled_secured: null,
          // electrical_connections_completed: null,
          // calibration_testing_done: null,
          trial_run_successful: null,
          issue_exists: null,
          issues: []
        },
        // Ensure safety_quality_checklist exists
        safety_quality_checklist: responseData.safety_quality_checklist || {
          safety_guards_fixed: null,
          physical_damage: null,
          noise_vibration_within_limit: null,
          area_cleaned: null
        },
        // Ensure user_training_handover exists
        user_training_handover: responseData.user_training_handover || {
          user_training_provided: null,
          training_duration: null,
          user_manual_handed_over: null,
          warranty_card_explained: null
        },
        // Ensure pending_issues exists
        pending_issues: responseData.pending_issues || {
          issue_exists: null,
          // issues: []
        }
      };

      // Remove old fields if they exist at root level
      delete this.model.engineer_name;
      delete this.model.customer_confirmation;
      delete this.model.customer_acknowledgement;

      this.addInput('');
      this.initIssueRows();
      this.initializeContextMenus();
      this.loadAssignedEngineersFromModel();
      this.loadAssignedTeamLeadFromModel();
    });
  }

  private getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', {
      code_type: '',
      menu_id: this.menuId
    }).subscribe(data => {
      if (data.data != '') {
        this.model.completion_num = data.data;
      } else {
        this.model.completion_num = '';
        this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
      }
    });
  }

  // ==================== FORM & ITEM MANAGEMENT METHODS ====================
  addInput(item: any) {
    if (!this.canEdit) return; 
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push(this.createEmptyItem());
    }
  }

  onInputChange(event: any, index: number, field: string) {
    const inputValue = event?.target?.value || '';
    this.model.items[index][field] = inputValue;
  }

  get activeItems() {
    const active = this.model.items?.filter(i => !i.is_deleted) || [];
    const hasEmptyRow = active.some(item => !item.item_id || item.item_id === '');

    if (!hasEmptyRow) {
      active.push({
        id: '', item_id: '', item_no: '', model: '', item_code: '', description: '',
        uom_code: '', so_qty: '', invoice_qty: '', installed_qty: '', remarks: '', is_deleted: false
      });
    }

    return active;
  }

  private createEmptyIssueRow() {
    return {
      id: '',
      item_id: '',
      item_no: '',
      item_name: '',
      issue_details: '',
      issue_qty: null
    };
  }

  /** the matching item's qty from the Items tab (Installed Qty, falling back to Invoice Qty) — the
   *  ceiling an issue row's Issue Qty is not allowed to exceed */
  private getItemQtyForIssue(itemId: any): number | null {
    if (!itemId) return null;
    const item = (this.model.items || []).find((i: any) => String(i.item_id) === String(itemId));
    if (!item) return null;
    const qty = item.installed_qty || item.invoice_qty || 0;
    return Number(qty);
  }

  onIssueQtyChange(event: any, index: number): void {
    const row = this.model.installation_checklist.issues[index];
    const raw = event?.target?.value;
    const qty = raw === '' || raw === null || raw === undefined ? null : Number(raw);
    const maxQty = this.getItemQtyForIssue(row.item_id);

    if (qty !== null && maxQty !== null && qty > maxQty) {
      this.toastr.warning(`Issue Qty cannot be greater than the item's qty (${maxQty}).`, 'Warning');
      row.issue_qty = maxQty;
      event.target.value = maxQty;
      return;
    }
    row.issue_qty = qty;
  }

  private addIssueRowIfNeeded(): void {
    const rows = this.model.installation_checklist.issues;
    const last = rows[rows.length - 1];
    const lastFilled = last && last.item_no;
    if (!rows.length || lastFilled) {
      rows.push(this.createEmptyIssueRow());
    }
  }
  initIssueRows(): void {
    if (!this.model.installation_checklist.issues || !this.model.installation_checklist.issues.length) {
      this.model.installation_checklist.issues = [this.createEmptyIssueRow()];
    } else {
      this.addIssueRowIfNeeded();
    }
  }

  get allowedIssueItems(): { id: any; item_no: string; item_name: string }[] {
    return (this.model.items || [])
      .filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted)
      .map((i: any) => ({ id: i.item_id, item_no: i.item_no, item_name: i.item_name }));
  }

  getAvailableIssueItems(currentRow?: any): { id: any; item_no: string; item_name: string }[] {
    const usedIds = (this.model.installation_checklist.issues || [])
      .filter((r: any) => r !== currentRow && r.item_id)
      .map((r: any) => String(r.item_id));

    return (this.model.items || [])
      .filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted)
      .filter((i: any) => !usedIds.includes(String(i.item_id)))
      .map((i: any) => ({ id: i.item_id, item_no: i.item_no, item_name: i.item_name }));
  }

  onPendingIssueItemSelect(row: any, selectedId: any): void {
    const match = this.getAvailableIssueItems(row).find(a => String(a.id) === String(selectedId));
    if (!match) return;

    row.item_id = match.id;
    row.item_no = match.item_no;
    row.item_name = match.item_name;

    this.addIssueRowIfNeeded();
  }

  // openPendingIssueItemModal(index: any): void {
  //   const allowed = this.allowedIssueItems;

  //   if (!allowed.length) {
  //     this.toastr.warning('Add items in the Items tab before logging an issue.', 'Warning');
  //     return;
  //   }

  //   const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
  //   const modalRef = this.mService.open(FinditemComponent, modalOptions);
  //   modalRef.componentInstance.modalRef = modalRef;
  //   modalRef.componentInstance.item_listed = 3;
  //   modalRef.componentInstance.method = 'multipleSelect';
  //   modalRef.componentInstance.type = 'GetItemDetails';

  //   // If FinditemComponent supports a restriction input, this narrows the list itself.
  //   // Adjust the input name to whatever FinditemComponent actually exposes.
  //   modalRef.componentInstance.restricted_item_ids = allowed.map(a => a.id);
  //   modalRef.componentInstance.item_list = allowed; // fallback: some pickers accept a direct list instead of a server call

  //   modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
  //     const sel = selectedItems?.[0];
  //     if (!sel) {
  //       modalRef.close();
  //       return;
  //     }

  //     const selId = sel.item_id || sel.id;
  //     const match = allowed.find(a => String(a.id) === String(selId));

  //     if (!match) {
  //       // Safety net: reject anything not on the completion's Items tab,
  //       // regardless of what the picker itself returned.
  //       this.toastr.warning('That item is not on this completion\'s Items tab.', 'Warning');
  //       modalRef.close();
  //       return;
  //     }

  //     const row = this.model.pending_issues.issues[index];
  //     row.item_id = match.id;
  //     row.item_no = match.item_no;
  //     row.item_name = match.item_name;

  //     this.addIssueRowIfNeeded();
  //     modalRef.close();
  //   });
  // }

  openPendingIssueItemModal(index: number): void {
    const row = this.model.installation_checklist.issues[index];
    const allowed = this.getAvailableIssueItems(row); // items from Items tab, minus ones already used on other rows

    if (!allowed.length) {
      this.toastr.warning('Add items in the Items tab before logging an issue, or all items are already used.', 'Warning');
      return;
    }

    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(SelectSourceItemsComponent, modalOptions);

    modalRef.componentInstance.title = 'Select Item';
    modalRef.componentInstance.availableLabel = 'Available';
    modalRef.componentInstance.usedLabel = 'Already Used';
    modalRef.componentInstance.displayMode = 'simple';
    // SelectSourceItemsComponent disables rows where available_for_credit_qty <= 0;
    // these items are always selectable, so force a positive value.
    modalRef.componentInstance.items = allowed.map(a => ({
      ...a,
      available_for_credit_qty: 1
    }));

    const sub = modalRef.componentInstance.itemsSelected.subscribe((selectedItems: any[]) => {
      const sel = selectedItems?.[0]; // only need the first pick for this row
      if (sel) {
        const currentRow = this.model.installation_checklist.issues[index];
        currentRow.item_id = sel.id;
        currentRow.item_no = sel.item_no;
        currentRow.item_name = sel.item_name;
        this.addIssueRowIfNeeded();
      }
    });

    modalRef.result.finally(() => sub.unsubscribe());
  }

  // removeIssueRow(index: number): void {
  //   const rows = this.model.pending_issues.issues;
  //   rows.splice(index, 1);
  //   if (!rows.length) {
  //     rows.push(this.createEmptyIssueRow());
  //   }
  // }

  onIssueDetailChange(event: any, index: number): void {
    this.model.installation_checklist.issues[index].issue_details = event?.target?.value || '';
  }


  private createEmptyItem() {
    return {
      id: '', item_id: '', item_no: '', model: '', item_code: '', description: '',
      uom_code: '', so_qty: '', invoice_qty: '', installed_qty: '', remarks: ''
    };
  }

  // ==================== CUSTOMER & INSTALLATION ASSIGNMENT HANDLING ====================
  private setDefaultContactPerson(): void {
    if (this.model.customer && this.model.customer.contactPersons) {
      const defaultContact = this.model.customer.contactPersons.find((person: any) => person.is_default === 1);
      if (defaultContact) {
        this.model.contact_person_id = defaultContact.id;
        this.model.contact_person = defaultContact.name;
        this.model.contact_number = defaultContact.phone;
        this.model.email_id = defaultContact.email;
      }
    }
  }

  loadCustomerDetails(customer: any) {
    this.model.customer = customer;
    this.model.customer_id = customer.id;
    this.model.customer_name = customer.name;
    this.model.installation_address = customer.address || '';
    this.setDefaultContactPerson();
  }

  loadInstallationAssignmentDetails(assignment: any) {
    this.model.installation_assignment = assignment;
    this.model.installation_assignment_id = assignment.id;
    this.model.installation_assignment_num = assignment.assignment_num;
    this.model.customer_id = assignment.customer_id;
    this.model.customer_name = assignment.customer_name;
    this.model.contact_person = assignment.contact_person_name;
    this.model.contact_number = assignment.contact_number;
    this.model.email_id = assignment.email_id;
    this.model.installation_address = assignment.installation_address;
    this.model.branch = assignment.branch_id;

    if (assignment.items && assignment.items.length > 0) {
      this.model.items = assignment.items.map((item: any) => ({
        id: item.id || '',
        item_id: item.item_id,
        item_no: item.item_no || '',
        model: item.model || '',
        item_code: item.item_code || '',
        description: item.item_name || '',
        item_name: item.item_name || '',
        uom_code: item.uom_code || '',
        so_qty: item.so_qty || 0,
        invoice_qty: item.invoice_qty || 0,
        installed_qty: 0,
        motor_warranty: item.motor_warranty || null,
        motor_warranty_period_end_date: item.motor_warranty_period_end_date || 'N/A',
        other_parts_warranty: item.other_parts_warranty || null,
        other_parts_warranty_period_end_date: item.other_parts_warranty_period_end_date || 'N/A',
        motor_warranty_period_start_date: item.motor_warranty_period_start_date || 'N/A',
        other_parts_warranty_period_start_date: item.other_parts_warranty_period_start_date || 'N/A',
        remarks: item.remarks || ''
      }));
    }
  }


  loadSalesEmployeeDetails(employee: any) {
    this.model.sales_employee = employee;
    this.model.sales_employee_id = employee.id;
    this.model.sales_employee_name = employee.name;
  }


  // private handleSelectedInstallReq(item: any) {
  //   if (!item) return;

  //   console.log('Selected installation request:', item);

  //   // If it's an array (multiple selection), handle first item
  //   const request = Array.isArray(item) ? item[0] : item;

  //   // Populate basic info from the request
  //   this.model.install_req = request;
  //   this.model.installation_request_id = request.id;
  //   this.model.installation_request_num = request.request_no;


  //   // Load customer details
  //   if (request.customer) {
  //     this.model.customer_id = request.customer.id;
  //     this.model.customer_name = request.customer.name;
  //   }

  //   // Load contact details
  //   if (request.contact_person) {
  //     this.model.contact_person = request.contact_person;
  //   }
  //   if (request.contact_number) {
  //     this.model.contact_number = request.contact_number;
  //   }
  //   if (request.email_id) {
  //     this.model.email_id = request.email_id;
  //   }

  //   this.model.installation_address = request.installation_address;
  //   this.model.branch = request.branch_id;
  //   this.model.priority = request.priority;
  //   this.model.required_installation_date = request.required_installation_date;
  //   this.model.installation_start_date = request.required_installation_date;
  //   this.model.remarks = `Based on Installation Request ${request.request_no}.\n${request.remarks || ''}`;


  //   // Load sales order info
  //   if (request.sales_order) {
  //     this.model.sales_order_id = request.sales_order.id;
  //     this.model.sales_order_no = request.sales_order.order_no;
  //   }

  //   // Load sales employee
  //   if (request.sales_employee) {
  //     this.model.sales_employee_id = request.sales_employee.id;
  //     this.model.sales_employee_name = request.sales_employee.name;
  //   }

  //    if (request.assigned_engineers && request.assigned_engineers.length > 0) {
  //   this.assignedEngineers = request.assigned_engineers.map((eng: any) => ({
  //     id: null,               // treat as new rows on this completion record
  //     emp_id: eng.emp_id,
  //     emp_name: eng.emp_name,
  //     emp_no: eng.emp_no,
  //     team_lead: eng.team_lead,
  //     manager_id: eng.manager_id,
  //     is_new: true
  //   }));
  //   this.addEngineerRow();
  //   this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
  // }

  //   // Load items from the installation request
  //   if (request.items && request.items.length > 0) {
  //     this.model.items = request.items.map((reqItem: any) => ({
  //       id: reqItem.id || '',
  //       item_id: reqItem.item_id,
  //       item_no: reqItem.item_no || reqItem.item?.item_no || '',
  //       item_code: reqItem.item_code || reqItem.item?.item_code || '',
  //       description: reqItem.description || reqItem.item?.description || '',
  //       uom_code: reqItem.uom_code || reqItem.item?.uom_code || '',
  //       so_qty: reqItem.so_qty || 0,
  //       invoice_qty: reqItem.invoice_qty || 0,
  //       item_name: reqItem.item_name || '',
  //       motor_warranty: reqItem.motor_warranty || null,
  //       motor_warranty_period_end_date: reqItem.motor_warranty_period_end_date || 'N/A',
  //       other_parts_warranty: reqItem.other_parts_warranty || null,
  //       other_parts_warranty_period_end_date: reqItem.other_parts_warranty_period_end_date || 'N/A',
  //       motor_warranty_period_start_date: reqItem.motor_warranty_period_start_date || 'N/A',
  //       other_parts_warranty_period_start_date: reqItem.other_parts_warranty_period_start_date || 'N/A',

  //       installed_qty: 0,
  //       remarks: reqItem.remarks || '',
  //       base_type: 'Installation Request',
  //       base_id: request.id,
  //       base_line_id: reqItem.id
  //     }));

  //     // Add an empty row at the end
  //     this.addInput('');
  //   }
  // }
  private handleSelectedInstallReq(item: any) {
    if (!item) return;

    console.log('Selected installation request(s):', item);

    // Normalize to an array regardless of what the modal emits
    const requests: any[] = Array.isArray(item) ? item : [item];
    if (requests.length === 0) return;

    const combinedItems: any[] = [];
    const requestNos: string[] = [];
    const requestRemarks: string[] = [];
    const combinedEngineers: any[] = [];
    const seenEngIds = new Set<any>();

    requests.forEach((request: any, idx: number) => {
      if (!request) return;

      requestNos.push(request.request_no);
      requestRemarks.push(request.remarks || '');

      // Header fields: populate once, from the FIRST request only
      if (idx === 0) {
        this.model.install_req = request;
        this.model.installation_request_id = request.id;

        if (request.customer) {
          this.model.customer_id = request.customer.id;
          this.model.customer_name = request.customer.name;
        }
        // if (request.contact_person) this.model.contact_person = request.contact_person;
        const defaultContact = request.contact_person
          || request.customer?.contactPersons?.find((p: any) => p.is_default === 1)
          || request.customer?.contactPersons?.[0];

        if (defaultContact) {
          this.model.contact_person = `${defaultContact.first_name || ''} ${defaultContact.last_name || ''}`.trim();
          this.model.contact_number = defaultContact.mobile;
          this.model.email_id = defaultContact.email;
          this.model.contact_person_id = defaultContact.id || null;
        }
        if (request.contact_number) this.model.contact_number = request.contact_number;
        if (request.email_id) this.model.email_id = request.email_id;

        this.model.installation_address = request.installation_address;
        this.model.branch = request.branch_id;
        this.model.priority = request.priority;
        this.model.required_installation_date = request.required_installation_date;
        this.model.installation_start_date = request.required_installation_date;
        this.model.contact_person_id = request.contact_person?.id || null;

        if (request.sales_order) {
          this.model.sales_order_id = request.sales_order.id;
          this.model.sales_order_no = request.sales_order.order_no;
        }
        if (request.sales_employee) {
          this.model.sales_employee = request.sales_employee;
          this.model.sales_employee.id = request.sales_employee.id;
          this.model.sales_employee_id = request.sales_employee.id;
          this.model.sales_employee_name = `${request.sales_employee.first_name || ''} ${request.sales_employee.last_name || ''}`.trim();
          this.model.sales_employee.name = `${request.sales_employee.first_name || ''} ${request.sales_employee.last_name || ''}`.trim();
        }
      }

      // Engineers: merge across all selected requests, de-duped by emp_id
      if (request.assigned_engineers && request.assigned_engineers.length > 0) {
        request.assigned_engineers.forEach((eng: any) => {
          if (eng.emp_id && !seenEngIds.has(eng.emp_id)) {
            seenEngIds.add(eng.emp_id);
            combinedEngineers.push({
              id: null,
              emp_id: eng.emp_id,
              emp_name: eng.emp_name,
              emp_no: eng.emp_no,
              team_lead: eng.team_lead,
              manager_id: eng.manager_id,
              is_new: true
            });
          }
        });
      }

      // Items: append from EVERY selected request
      if (request.items && request.items.length > 0) {
        request.items.forEach((reqItem: any) => {
          combinedItems.push({
            id: reqItem.id || '',
            item_id: reqItem.item_id,
            item_no: reqItem.item_no || reqItem.item?.item_no || '',
            item_code: reqItem.item_code || reqItem.item?.item_code || '',
            description: reqItem.description || reqItem.item?.description || '',
            uom_code: reqItem.uom_code || reqItem.item?.uom_code || '',
            so_qty: reqItem.so_qty || 0,
            invoice_qty: reqItem.invoice_qty || 0,
            item_name: reqItem.item_name || '',
            motor_warranty: reqItem.motor_warranty || null,
            motor_warranty_period_end_date: reqItem.motor_warranty_period_end_date || 'N/A',
            other_parts_warranty: reqItem.other_parts_warranty || null,
            other_parts_warranty_period_end_date: reqItem.other_parts_warranty_period_end_date || 'N/A',
            motor_warranty_period_start_date: reqItem.motor_warranty_period_start_date || 'N/A',
            other_parts_warranty_period_start_date: reqItem.other_parts_warranty_period_start_date || 'N/A',
            installed_qty: reqItem.invoice_qty || 0,
            remarks: reqItem.remarks || '',
            base_type: 'Installation Request',
            base_id: request.id,
            base_line_id: reqItem.id
          });
        });
      }
    });

    // Combined header no. + remarks across all selected requests
    this.model.installation_request_num = requestNos.join(', ');
    this.model.remarks = `Based on Installation Request ${requestNos.join(', ')}.\n${requestRemarks.join('\n')}`;

    // Assign accumulated items/engineers ONCE, after the loop
    if (combinedItems.length > 0) {
      this.model.items = combinedItems;
      this.addInput(''); // empty row at the end
    }

    if (combinedEngineers.length > 0) {
      this.assignedEngineers = combinedEngineers;
      this.addEngineerRow();
      this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
    }
  }
  // ==================== MODAL METHODS ====================
  openAddModal(type: string, index: any = ''): void {
     if (!this.canEdit) return; 
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;

    switch (type) {
      case "customer":
        this.openCustomerModal(modalRef, modalOptions);
        break;
      case 'install_assign':
        this.openInstallAssignModal(modalRef, modalOptions);
        break;
      case "items":
        this.openItemsModal(modalRef, modalOptions, index);
        break;
      case "sales_employee":
        this.openSalesEmployeeModal(modalRef, modalOptions);
        break;
      case "install_req":
        this.openInstall_ReqModal(modalRef, modalOptions);
        break;
      case "engineer":
        this.openEngineerModal(index);
        break;
      case "team_lead":
        this.openTeam_LeadModal(index);
        break;
      case 'pending_issue_item':
        this.openPendingIssueItemModal(index);
        break;
    }
  }

  viewCustomerDetails(): void {
    if (!this.model.customer_id) {
      this.alertService.showAlert('Warning', 'No customer selected to view.', 'warning');
      return;
    }

    const modalRef = this.mService.open(ViewpartnerComponent, {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
    });

    modalRef.componentInstance.title = 'View Business Partner';
    modalRef.componentInstance.itemId = this.model.customer_id;
  }

  private openCustomerModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = "Customer";
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadCustomerDetails(item);
      modalRef.close();
    });
  }


  private openInstallAssignModal(modalRef: any, modalOptions: NgbModalOptions) {
    // Import FindInstallAssignComponent at the top of your file
    modalRef = this.mService.open(FindInstallAssignComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.customer_id = this.model.customer_id; // Optional: filter by customer
    modalRef.componentInstance.method = 'InstallAssign';
    modalRef.componentInstance.selection_type = 'Single'; // Usually single selection for assignment
    modalRef.componentInstance.status = 'Open'; // Only show open assignments by default

    // Subscribe to selected installation assignment
    modalRef.componentInstance.selectedInstallAssign.subscribe((item: any) => {
      this.handleSelectedInstallAssign(item);
      modalRef.close();
    });
  }


  private handleSelectedInstallAssign(item: any) {
    if (!item) return;

    console.log('Selected installation assignment:', item);

    this.model.install_assign = item;
    this.model.installation_assignment_id = item.id;
    this.model.installation_request_num = item.request_num;

    // Load customer details from assignment
    if (item.customer) {
      this.model.customer_id = item.customer.id;
      this.model.customer_name = item.customer.name;
    }

    // Load contact details
    if (item.contact_person) {
      this.model.contact_person_name = item.contact_person.name;
      this.model.contact_number = item.contact_person.mobile;
      this.model.email_id = item.contact_person.email;
    }

    this.model.installation_address = item.installation_address;
    this.model.branch = item.branch_id;
    this.model.priority = item.priority;
    this.model.planned_installation_date = item.planned_start_date;

    // Load sales employee
    if (item.sales_employee) {
      this.model.sales_employee_id = item.sales_employee.id;
      this.model.sales_employee_name = item.sales_employee.name;
    }

    // Load items from assignment
    if (item.items && item.items.length > 0) {
      this.model.items = item.items.map((assignItem: any) => ({
        id: assignItem.id || '',
        item_id: assignItem.item_id,
        item_no: assignItem.item_no || assignItem.item?.item_no || '',
        item_code: assignItem.item_code || assignItem.item?.item_code || '',
        description: assignItem.description || assignItem.item?.description || '',
        item_name: assignItem.item_name || assignItem.item?.item_name || '',
        uom_code: assignItem.uom_code || assignItem.item?.uom_code || '',
        so_qty: assignItem.so_qty || 0,
        invoice_qty: assignItem.invoice_qty || 0,
        motor_warranty: item.motor_warranty || null,
        motor_warranty_period_end_date: item.motor_warranty_period_end_date || 'N/A',
        other_parts_warranty: item.other_parts_warranty || null,
        other_parts_warranty_period_end_date: item.other_parts_warranty_period_end_date || 'N/A',
        motor_warranty_period_start_date: item.motor_warranty_period_start_date || 'N/A',
        other_parts_warranty_period_start_date: item.other_parts_warranty_period_start_date || 'N/A',
        installed_qty: 0,
        remarks: assignItem.remarks || ''
      }));

      this.addInput('');
    }
  }

  private openItemsModal(modalRef: any, modalOptions: NgbModalOptions, index: any) {
    modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 3;
    modalRef.componentInstance.method = "multipleSelect";
    modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
      this.handleSelectedItems(selectedItems, index);
      modalRef.close();
    });
  }

  private openSalesEmployeeModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadSalesEmployeeDetails(item);
      modalRef.close();
    });
  }

  // private openEngineerModal(index: any): void {
  //   const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
  //   const modalRef = this.mService.open(FindempComponent, modalOptions);
  //   modalRef.componentInstance.modalRef = modalRef;
  //   modalRef.componentInstance.method = "Engineer";
  //   modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
  //     if (item) {
  //       // Find the HOD
  //       let hodName = '';
  //       if (item.hod_id) {
  //         const hod = this.employee_list.find((e: any) => e.id === item.hod_id);
  //         hodName = hod ? hod.name : '';
  //       } else if (item.team_lead) {
  //         hodName = item.team_lead;
  //       }

  //       const engineerData = {
  //         id: null,
  //         emp_id: item.id,
  //         emp_name: item.name,
  //         // hod_name: hodName || item.hod_name || '',
  //         team_lead: item.team_lead || '',
  //         manager_id: item.manager_id,
  //         emp_no: item.emp_no || item.code,
  //         is_new: false
  //       };

  //       if (index === '' || index === undefined || index >= this.assignedEngineers.length) {
  //         this.assignedEngineers.push(engineerData);
  //       } else {
  //         this.assignedEngineers[index] = engineerData;
  //       }

  //       this.addEngineerRow();
  //       this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
  //     }
  //     modalRef.close();
  //   });
  // }
  private openEngineerModal(index: any): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = "Engineer";
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item) {
        const targetIndex = (index === '' || index === undefined || index >= this.assignedEngineers.length)
          ? this.assignedEngineers.length - 1
          : index;

        const engineerFields = {
          emp_id: item.id,
          emp_name: item.name,
          manager_id: item.manager_id,
          emp_no: item.emp_no || item.code,
          is_new: !this.assignedEngineers[targetIndex]?.id
        };

        if (targetIndex >= 0 && this.assignedEngineers[targetIndex]) {
          this.assignedEngineers[targetIndex] = {
            ...this.assignedEngineers[targetIndex],
            ...engineerFields
          };
        } else {
          this.assignedEngineers.push({
            id: null,
            team_lead_id: null,
            team_lead: '',
            ...engineerFields
          });
        }

        this.addEngineerRow();
        this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id || e.team_lead_id);
      }
      modalRef.close();
    });
  }
  //  private openTeam_LeadModal(index: any): void {
  //   const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
  //   const modalRef = this.mService.open(FindempComponent, modalOptions);
  //   modalRef.componentInstance.modalRef = modalRef;
  //   modalRef.componentInstance.method = "Team_lead";
  //   modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
  //     if (item) {
  //       // Find the HOD
  //       let hodName = '';
  //       if (item.hod_id) {
  //         const hod = this.employee_list.find((e: any) => e.id === item.hod_id);
  //         hodName = hod ? hod.name : '';
  //       } else if (item.team_lead) {
  //         hodName = item.team_lead;
  //       }

  //       const engineerData =         this.assignedEngineers[targetIndex] = {
  //         ...this.assignedEngineers[targetIndex],
  //         team_lead_id: item.id,
  //         team_lead: item.name
  //       };


  //       if (index === '' || index === undefined || index >= this.assignedEngineers.length) {
  //         this.assignedEngineers.push(engineerData);
  //       } else {
  //         this.assignedEngineers[index] = engineerData;
  //       }

  //       this.addEngineerRow();
  //       this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id);
  //     }
  //     modalRef.close();
  //   });
  // }

  private openTeam_LeadModal(index: any): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = "Team_lead";
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item) {
        const targetIndex = (index === '' || index === undefined || index >= this.assignedEngineers.length)
          ? this.assignedEngineers.length - 1  // fall back to the last (empty) row
          : index;

        if (targetIndex >= 0 && this.assignedEngineers[targetIndex]) {
          this.assignedEngineers[targetIndex] = {
            ...this.assignedEngineers[targetIndex],
            team_lead_id: item.id,
            team_lead: item.name
          };
        } else {
          // no engineer row exists yet — create one with just the team lead set
          this.assignedEngineers.push({
            id: null,
            emp_id: null,
            emp_name: '',
            team_lead_id: item.id,
            team_lead: item.name,
            manager_id: null,
            emp_no: '',
            is_new: true
          });
        }

        this.addEngineerRow();
        this.model.assigned_engineers = this.assignedEngineers.filter(e => e.emp_id || e.team_lead_id);
      }
      modalRef.close();
    });
  }

  private openInstall_ReqModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindInstallReqComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    // modalRef.componentInstance.model = "InstallReq"
    if (this.model.customer_id) {
      modalRef.componentInstance.customer_id = this.model.customer_id;
    }
    modalRef.componentInstance.selectedInstallReq.subscribe((item: any) => {
      this.handleSelectedInstallReq(item);
      modalRef.close();
    });
  }

  private handleSelectedItems(selectedItems: any[], index: any) {
    if (!selectedItems || selectedItems.length === 0) return;

    let targetIndex = index;
    if (index === '' || index === undefined) {
      const emptyRowIndex = this.model.items.findIndex(item => !item.item_id || item.item_id === '');
      targetIndex = emptyRowIndex !== -1 ? emptyRowIndex : this.model.items.length;
    }

    selectedItems.forEach((item, i) => {
      const itemIndex = targetIndex + i;

      if (itemIndex >= this.model.items.length) {
        this.model.items.push(this.createEmptyItem());
      }

      this.populateItemData(this.model.items[itemIndex], item);
    });

    this.addInput('');
  }

  private populateItemData(targetItem: any, sourceItem: any) {
    targetItem.item_id = sourceItem.id;
    targetItem.item_no = sourceItem.item_no || sourceItem.code;
    targetItem.model = sourceItem.model || '';
    targetItem.item_code = sourceItem.item_code || sourceItem.code;
    targetItem.description = sourceItem.name;
    targetItem.item_name = sourceItem.item_name || sourceItem.item?.item_name || '';
    targetItem.motor_warranty_period_end_date = sourceItem.motor_warranty_period_end_date || 'N/A';
    targetItem.other_parts_warranty = sourceItem.other_parts_warranty || null;
    targetItem.other_parts_warranty_period_end_date = sourceItem.other_parts_warranty_period_end_date || 'N/A';
    targetItem.motor_warranty_period_start_date = sourceItem.motor_warranty_period_start_date || 'N/A';
    targetItem.other_parts_warranty_period_start_date = sourceItem.other_parts_warranty_period_start_date || 'N/A';
    targetItem.uom_code = sourceItem.uom_name || sourceItem.uom_code;
    if (sourceItem.so_qty !== undefined) targetItem.so_qty = sourceItem.so_qty;
    if (sourceItem.invoice_qty !== undefined) targetItem.invoice_qty = sourceItem.invoice_qty;
    targetItem.installed_qty = targetItem.installed_qty || 0;
  }

  // ==================== FORM SUBMISSION METHODS ====================
  saveFormsubmit(f: NgForm) {
    if (this.viewMode) return;
    if (!this.validateForm()) return;

    const itemId = this.model.id;
    itemId ? this.updateItem(this.model) : this.saveItem(this.model);
  }

  trackByIndex(index: number, item: any): number {
    return index;
  }

  private validateForm(): boolean {
    const hasItems = this.model.items.some((item: any) => item.item_id && item.item_id !== '');
    if (!hasItems) {
      this.alertService.showAlert("Warning!", "At least one item is required.", "warning");
      return false;
    }

    if (!this.model.customer_id) {
      this.alertService.showAlert("Warning!", "Customer is required.", "warning");
      return false;
    }

    if (!this.model.installation_request_num) {
      this.alertService.showAlert("Warning!", "Installation Request Number is required.", "warning");
      return false;
    }

    if (!this.model.completion_num) {
      this.alertService.showAlert("Warning!", "Completion Number is required.", "warning");
      return false;
    }

    if (!this.model.completion_date) {
      this.alertService.showAlert("Warning!", "Completion Date is required.", "warning");
      return false;
    }

    if (!this.model.installation_start_date) {
      this.alertService.showAlert("Warning!", "Installation Start Date is required.", "warning");
      return false;
    }

    if (!this.model.installation_end_date) {
      this.alertService.showAlert("Warning!", "Installation End Date is required.", "warning");
      return false;
    }

    if (this.model.installation_details.customer_confirmation === 1 || this.model.installation_details.customer_confirmation === "1") {
      const hasAttachments = this.model.attachments_list && this.model.attachments_list.length > 0;
      this.showAttachmentError = !hasAttachments;
      return hasAttachments;
    }

    const invalidIssueQtyRow = (this.model.installation_checklist.issues || []).find((row: any) => {
      if (!row.item_id || row.issue_qty === null || row.issue_qty === undefined || row.issue_qty === '') return false;
      const maxQty = this.getItemQtyForIssue(row.item_id);
      return maxQty !== null && Number(row.issue_qty) > maxQty;
    });
    if (invalidIssueQtyRow) {
      this.alertService.showAlert("Warning!", `Issue Qty for ${invalidIssueQtyRow.item_name} cannot be greater than its item qty.`, "warning");
      return false;
    }

    return true;
  }

  private saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('installation-completion/add', model).subscribe({
      next: (data) => this.handleSaveResponse(data),
      error: () => this.handleSaveError()
    });
  }

  private updateItem(model: any) {
    this.loadingService.show();
    const updateData = { ...model, items_to_delete: this.itemsToDelete, engineers_to_delete: this.engineersToDelete, team_lead_to_delete: this.team_leadToDelete, pending_issues_to_delete: this.pending_issues_to_delete };

    this.apiService.post('installation-completion/update/' + model.id, updateData).subscribe({
      next: (data) => this.handleUpdateResponse(data),
      error: (error) => this.handleUpdateError(error)
    });
  }

  private handleSaveResponse(data: any) {
    if (data.status === "success") {
      this.toastr.success(data.message, 'Success');
      this.model.pms_id = data.data?.pms_id || this.model.pms_id;
      this.syncPms(data.data?.id || this.model.id);
      this.back();
    } else {
      this.toastr.error(data.message, 'Error');
    }
    this.loadingService.hide();
  }

  private handleSaveError() {
    this.loadingService.hide();
    this.toastr.error('Error saving installation completion', 'Error');
  }

  private handleUpdateResponse(data: any) {
    if (data.status === "success") {
      this.model.items = this.model.items.filter(item => !item.is_deleted || !this.itemsToDelete.includes(item.id));
      this.itemsToDelete = [];
      this.toastr.success(data.message, 'Success');
      this.syncPms(data.data?.id || this.model.id);
      this.back();
    } else {
      this.toastr.error(data.message, 'Error');
    }
    this.loadingService.hide();
  }

  // ==================== AUTO PMS CREATION ====================
  /**
   * Every time an Installation Completion is saved, silently create (first save)
   * or update (later saves) a matching PMS record, so the user only has to open
   * the PMS and fill in the Visit Date tab.
   */
  private syncPms(completionId: any): void {
    if (!this.model.customer_id) return;
    const allowedVisits = Number(this.model.install_req?.allowed_visit || this.model.allowed_visit || 0);
    if (!allowedVisits) {
      this.toastr.warning('PMS was not auto-created: no "Allowed Visits" found on the Installation Request.', 'PMS skipped');
      return;
    }

    if (this.model.pms_id) {
      const payload = this.buildPmsPayloadFromCompletion(completionId, allowedVisits, this.model.pms_no);
      this.apiService.post('service-pms/update/' + this.model.pms_id, payload).subscribe({
        next: (res: any) => {
          if (res?.status === 'success') {
            this.toastr.success('Linked PMS updated automatically.', 'PMS Synced');
          }
        },
        error: () => this.toastr.error('Failed to auto-update the linked PMS.', 'Error')
      });
      return;
    }

    // New PMS: get its document number the same way the PMS screen itself does.
    const pmsMenuId = this.userAccessService.getMenuIdByTitle('Preventive Maintainance Service (PMS)');
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: 8258 }).subscribe({
      next: (numData: any) => {
        const pmsNo = numData?.data || '';
        if (!pmsNo) {
          this.toastr.warning('PMS was not auto-created: please set the PMS Document number format.', 'PMS skipped');
          return;
        }

        const payload = this.buildPmsPayloadFromCompletion(completionId, allowedVisits, pmsNo);
        this.apiService.post('service-pms/add', payload).subscribe({
          next: (res: any) => {
            if (res?.status === 'success') {
              this.model.pms_id = res.data?.id;
              this.model.pms_no = res.data?.pms_no || pmsNo;
              this.toastr.success(
                `PMS ${this.model.pms_no} created automatically. Only the Visit Date tab needs your attention.`,
                'PMS Created'
              );
              // this.model.pms_id/pms_no now ride along on the next regular save/update
              // of this completion (plain properties on the model), so later saves
              // update this same PMS instead of creating a duplicate.
            } else {
              this.toastr.warning(res?.message || 'Could not auto-create the PMS.', 'PMS skipped');
            }
          },
          error: () => this.toastr.error('Failed to auto-create the PMS.', 'Error')
        });
      },
      error: () => this.toastr.error('Failed to get a PMS document number.', 'Error')
    });
  }

  private computeContractPeriodFromItems(): { start_date: string; end_date: string } {
    const dates: string[] = [];
    let endDate = '';

    (this.model.items || []).forEach((item: any) => {
      [item.motor_warranty_period_end_date, item.other_parts_warranty_period_end_date].forEach((d: string) => {
        if (d && d !== 'N/A' && (!endDate || d > endDate)) endDate = d;
      });
      [item.motor_warranty_period_start_date, item.other_parts_warranty_period_start_date].forEach((d: string) => {
        if (d && d !== 'N/A') dates.push(d);
      });
    });

    const startDate = dates.length ? dates.sort()[0] : (this.model.completion_date || this.current_date.toISOString().slice(0, 10));
    return { start_date: startDate, end_date: endDate || startDate };
  }

  private buildVisitRows(startDate: string, visitsAllowed: number): any[] {
    if (!startDate || !visitsAllowed) return [];
    const rows: any[] = [];
    const base = new Date(startDate);
    for (let i = 1; i <= visitsAllowed; i++) {
      const totalMonths = (12 * i) / visitsAllowed;
      const d = new Date(base);
      d.setUTCMonth(d.getUTCMonth() + Math.round(totalMonths));
      rows.push({
        visit_no: i,
        planned_date: d.toISOString().slice(0, 10),
        actual_date: '',
        engineer_id: null,
        engineer_name: '',
        status: 'Planned'
      });
    }
    return rows;
  }

  // service_pms_items.uom is an int FK to uom_groups: resolve the item's text
  // uom_code to the matching uom_groups id instead of sending the text itself,
  // which the PMS backend silently turns into NULL.
  private getUomId(code: any): any {
    if (!code) return '';
    if (!isNaN(Number(code))) return code;
    const match = this.uom_group_list?.find(
      (u: any) => u.code === code || u.uom_code === code || u.name === code || u.uom_name === code
    );
    return match?.id || '';
  }

  private buildPmsPayloadFromCompletion(completionId: any, allowedVisits: number, pmsNo: string): any {
    const { start_date, end_date } = this.computeContractPeriodFromItems();
    const installReq = this.model.install_req || {};
    const invoiceNo = installReq.invoice_no || '';
    const invoiceDate = installReq.invoice_date
      || installReq.invoice?.invoice_date
      || installReq.sales_invoice?.invoice_date
      || '';

    const equipment_info = (this.model.items || [])
      .filter((item: any) => item.item_id)
      .map((item: any, index: number) => ({
        s_no: (index + 1).toString(),
        item_id: item.item_id,
        item_no: item.item_no || '',
        item_code: item.item_code || '',
        item_name: item.description || item.item_name || '',
        description: item.description || '',
        uom: this.getUomId(item.uom_code) || '',
        qty: item.installed_qty || item.invoice_qty || 0,
        remarks: item.remarks || '',
        motor_warranty_period_start_date: item.motor_warranty_period_start_date || 'N/A',
        motor_warranty_period_end_date: item.motor_warranty_period_end_date || 'N/A',
        other_parts_warranty_period_start_date: item.other_parts_warranty_period_start_date || 'N/A',
        other_parts_warranty_period_end_date: item.other_parts_warranty_period_end_date || 'N/A',
        base_type: 'Installation Completion',
        base_id: completionId,
        base_line_id: item.id || ''
      }));

    return {
      id: this.model.pms_id || undefined,
      status: 'Open',
      pms_no: pmsNo,
      document_date: this.model.completion_date || '',
      posting_date: this.model.completion_date || '',
      invoice_no: invoiceNo,
      invoice_date: invoiceDate,
      customer_id: this.model.customer_id,
      customer_name: this.model.customer_name,
      contact_person: this.model.contact_person || '',
      mobile_num: this.model.contact_number || '',
      email_id: this.model.email_id || '',
      installation_address: this.model.installation_address || '',
      branch_location: this.model.installation_address || '',
      document_id: completionId,
      document_name: 'installation_completion',
      install_completion_number: this.model.completion_num || '',
      completion_num: this.model.completion_num || '',
      installation_assignment_num: this.model.installation_assignment_num || '',
      visits_allowed: allowedVisits,
      start_date,
      end_date,
      equipment_info,
      visit_details: this.buildVisitRows(start_date, allowedVisits)
    };
  }

  private handleUpdateError(error: any) {
    console.error('Error updating installation completion:', error);
    this.loadingService.hide();
  }

  // ==================== ITEM MANAGEMENT METHODS ====================
  markEngineerForDeletion(engineer: any, index: number): void {
     if (!this.canEdit) return;
    if (engineer.id) {
      engineer.is_deleted = true;
      if (!this.engineersToDelete.includes(engineer.id)) {
        this.engineersToDelete.push(engineer.id);
      }
    } else {
      this.assignedEngineers.splice(index, 1);
    }

    this.assignedEngineers = [...this.assignedEngineers];
    this.model.assigned_engineers = this.assignedEngineers.filter(
      e => (e.emp_id || e.team_lead_id) && !e.is_deleted
    );
  }

  restoreEngineer(engineer: any): void {
    engineer.is_deleted = false;
    const index = this.engineersToDelete.indexOf(engineer.id);
    if (index > -1) this.engineersToDelete.splice(index, 1);

    this.assignedEngineers = [...this.assignedEngineers];
    this.model.assigned_engineers = this.assignedEngineers.filter(
      e => (e.emp_id || e.team_lead_id) && !e.is_deleted
    );
  }
  removeIssueRow(item: any, index: number): void {
    const rows = this.model.installation_checklist.issues;

    if (item.id && item.id !== '') {
      item.is_deleted = true;
      if (!this.pending_issues_to_delete.includes(item.id)) {
        this.pending_issues_to_delete.push(item.id);
      }
    } else {
      rows.splice(index, 1);
      if (!rows.length) {
        rows.push(this.createEmptyIssueRow());
      }
    }

    this.model.installation_checklist.issues = [...rows];
  }

  restoreIssueRow(item: any): void {
    item.is_deleted = false;
    const index = this.pending_issues_to_delete.indexOf(item.id);
    if (index > -1) this.pending_issues_to_delete.splice(index, 1);

    this.model.installation_checklist.issues = [...this.model.installation_checklist.issues];
  }
  markForDeletion(item: any, index: number): void {
    if (item.id && item.id !== '') {
      item.is_deleted = true;
      if (!this.itemsToDelete.includes(item.id)) {
        this.itemsToDelete.push(item.id);
      }
    } else {
      this.model.items.splice(index, 1);
    }
    this.model.items = [...this.model.items];
  }

  restoreItem(item: any): void {
    item.is_deleted = false;
    const index = this.itemsToDelete.indexOf(item.id);
    if (index > -1) this.itemsToDelete.splice(index, 1);
  }

  removeItem(index: number) {
     if (!this.canEdit) return;
    if (this.model.items.length > 1) {
      this.model.items.splice(index, 1);
    }
  }

  // ==================== UTILITY METHODS ====================
  formatNumber(value: any): string {
    return value !== null && value !== undefined ? parseFloat(value).toFixed(3) : '';
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
  }

  // ==================== CONTEXT MENU METHODS ====================
  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    if (this.viewMode) return; 
    if (this.contextMenuOptions) {
      this.contextMenu.show(event, item, this.contextMenuOptions);
    }
  }

  getMotor_Warranty(status: any): string {
    const uom = this.motor_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  getOther_Parts_Warranty(status: any): string {
    const uom = this.other_parts_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  getconsumable_Warranty(status: any): string {
    const uom = this.consumable_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
  }

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "installation-completion", this.model.id, () => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "installation-completion", this.model.id, () => { });
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("installation_completion", this.model.id, "service");
        break;
    }
  }

  viewLogs(): void {
    this.modalService.viewDocumentLog('installation-completion', this.model.id);
  }

  // ==================== KEYBOARD & EVENT HANDLERS ====================
  onEnterKeyPressed(event: Event) {
    if (this.viewMode) return;
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'installation-completion');
    this.model.items.push(this.createEmptyItem());
    this.isReadOnly = true;
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  // ==================== ICON BUTTON METHODS ====================
  findRecord() {
    this.title = "View Installation Completion";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'installation-completion');
  }

  addNewRecord() {
    this.title = "Add Installation Completion";
    this.iconButtonService.addNewRecord('installation-completion', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Installation Completion";
    this.iconButtonService.previousRecord(this.model.id, 'installation-completion');
  }

  nextRecord() {
    this.title = "View Installation Completion";
    this.iconButtonService.nextRecord(this.model.id, 'installation-completion');
  }

  firstRecord() {
    this.title = "View Installation Completion";
    this.iconButtonService.firstRecord('installation-completion', this.model.id);
  }

  async lastRecord() {
    this.title = "View Installation Completion";
    await this.iconButtonService.lastRecord(this.model.id, 'installation-completion');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'installation-completion');
  }

  async duplicateRecord() {
    this.title = "Add Installation Completion";
    await this.iconButtonService.duplicateRecord('installation-completion', this.model);
  }

  excelRecord() {
    // this.iconButtonService.excelRecordInstallCompletion(this.model, 'installation-completion');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'installation_completion');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
  if (this.modalRef) { this.modalRef.close(); return; }
  this.tabService.back('service-pms', this.tabId);
}

  private normalizeChecklist(obj: any, keys: string[]): any {
    if (!obj) return obj;
    const result = { ...obj };
    keys.forEach(key => {
      if (result[key] === true) {
        result[key] = 1;
      } else if (result[key] === false) {
        result[key] = 0;
      }
      // leave null/undefined as-is
    });
    return result;
  }
}