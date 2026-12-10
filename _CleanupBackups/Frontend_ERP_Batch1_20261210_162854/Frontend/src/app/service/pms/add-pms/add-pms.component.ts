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
import { FindInstallCompletionComponent } from '../../install-completion/find-install-completion/find-install-completion.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { FindServiceInvoiceComponent } from '../../service-invoice/find-service-invoice/find-service-invoice.component';
// adjust the relative path to wherever you place the new component
import { AddServiceCallComponent } from '../../service-call/add-service-call/add-service-call.component';
import { CopyToService } from 'src/app/_services/copy-to.service';
@Component({
  selector: 'app-add-pms',
  templateUrl: './add-pms.component.html',
  styleUrls: ['./add-pms.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddPmsComponent {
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
  @Input() modalRef?: any;
  @Input() viewMode = false;
  EDITABLE = ['Open'];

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

  motor_warranty_period_list: any = [
    { id: 1, name: 'N/A' }, { id: 2, name: '6 Months' }, { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' }, { id: 5, name: '3 Year' }, { id: 6, name: '4 Year' }, { id: 7, name: '5 Year' }
  ];
  other_parts_warranty_period_list: any = [
    { id: 1, name: 'N/A' }, { id: 2, name: '6 Months' }, { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' }, { id: 5, name: '3 Year' }, { id: 6, name: '4 Year' }, { id: 7, name: '5 Year' }
  ];
  consumable_warranty_period_list: any = [
    { id: 1, name: 'N/A' }, { id: 2, name: '6 Months' }, { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' }, { id: 5, name: '3 Year' }, { id: 6, name: '4 Year' }, { id: 7, name: '5 Year' }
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
  // is_disabled: boolean = false;

  service_engineer_history: any[] = [];

  // File & Attachments
  fileUrl = DattaConfig.fileUrl;
  types = "pms";
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;

  uom_list: any = [];
  visitsToDelete: any[] = [];

  // Dropdown Lists
  // contract_type_list = ['AMC', 'MMC', 'On-Call'];
  contract_type_list: any = [];

  billing_frequency_list = ['Monthly', 'Quarterly', 'Half-Yearly', 'One-Time'];
  yes_no_list = ['Yes', 'No'];
  customer_list: any = [];
  branch_list: any = [];


  // User & Permission
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};

  // Form & Model
  serviceContractForm!: FormGroup;
  // ==================== MODEL  ====================
  model: any = {
    status: 'Open',
    pms_no: '',
    document_date: new Date().toISOString().slice(0, 10),
    posting_date: new Date().toISOString().slice(0, 10),
    start_date: '',
    end_date: '',
    contract_type: '',
    service_type: '',
    owner_id: null,
    owner: { last_name: '', first_name: '' },

    // HEADER Customer (same as your install completion)
    customer_id: '',
    customer: null,
    customer_name: '',
    no_of_preventive_visits: 0,
    breakdown_visits_allowed: 0,

    equipment_info: [{
      id: '',
      s_no: '1',
      item_no: '',
      item_id: '',
      item_code: '',
      item_name: '',
      description: '',
      uom: '',
      qty: '',
      remarks: '',
      is_deleted: false
    }],
    visit_details: [],

    // CUSTOMER DETAILS TAB - Object (same as your installation_checklist)
    customer_details: {
      branch_location: '',
      contact_person: '',
      mobile_num: '',
      email_id: ''
    },

    // SERVICE COVERAGE TAB - Object
    service_coverage: {
      no_of_preventive_visits: 0,
      breakdown_visits_allowed: 0,
      response_time_hours: '',
      resolution_time_hours: ''
    },

    // SPARE & BILLING TAB - Object
    spare_billing: {
      spares_included: 'No',
      spares_discount_percentage: 0,
      consumables_included: 'No',
      labour_charges_included: 'No',
      travel_charges_included: 'No'
    },

    // COMMERCIAL PAYMENT TAB - Object
    commercial_payment: {
      contract_value: 0,
      gst_percentage: 0,
      total_contract_amount: 0,
      billing_frequency: 'Monthly',
      payment_terms: ''
    },

    // SLA PENALTY TAB - Object
    sla_penalty: {
      sla_applicable: 'No',
      penalty_applicable: 'No',
      penalty_percentage_or_amount: '',
      service_exclusions: ''
    },

    // INTERNAL CONTROLS TAB - Object
    internal_controls: {
      assigned_service_manager_id: '',
      assigned_service_manager: null,
      assigned_service_technician_id: '',
      assigned_service_technician: null
    },

    // REMARKS ATTACHMENTS TAB - Object
    remarks_attachments: {
      internal_remarks: '',
      customer_remarks: '',
      attachments_list: []
    }
  };

  copiedFromDocument = false;
  readonly MAX_INVOICE_DATE = '2026-05-31';
  private readonly CONTRACT_MONTHS = 12;
  private readonly DEFAULT_MOTOR_WARRANTY_MONTHS = 12;
  private readonly DEFAULT_OTHER_PARTS_WARRANTY_MONTHS = 6;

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
    private copyToService: CopyToService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.login_user = this.userService.getEmpDetails();
  }

  // ========== SECTION 5: Angular Lifecycle Hooks ==========
  ngOnInit() {
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    // this.contract_type_list = this.getDefaultBranch();
    this.getDropdownData();
    this.getContractType();
    this.serviceContractForm = this.fb.group({
      document_date: [''],
      start_date: [''],
      end_date: ['']
    });
    if (this.modalRef && this.itemId) {
      this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
    }
    this.createEmptyItem
    this.consumeCopyToSeed();

  }

  // Installation Completion -> Copy To -> PMS, and AMC -> Copy To -> PMS
  private consumeCopyToSeed(): void {
    const completionSeed = this.copyToService.consume('installcompletion_to_pms');
    if (completionSeed) {
      this.apiService.get('installation-completion/' + completionSeed.sourceId).subscribe({
        next: (data: any) => {
          if (data?.data) this.loadInstallationCompletionDetails(data.data);
        },
        error: () => this.toastr.error('Failed to load Installation Completion details', 'Error')
      });
      return;
    }

    const amcSeed = this.copyToService.consume('amc_to_pms');
    if (amcSeed) {
      this.apiService.get('service-amc/' + amcSeed.sourceId).subscribe({
        next: (data: any) => {
          if (data?.data) this.loadAmcDetails(data.data);
        },
        error: () => this.toastr.error('Failed to load AMC details', 'Error')
      });
    }
  }

  /** AMC -> Copy To -> PMS: pull common header fields and equipment rows from the source AMC. */
  loadAmcDetails(amc: any): void {
    this.copiedFromDocument = true;
    this.model.invoice_no = amc.invoice_no || '';
    this.model.invoice_date = (amc.invoice_date || '').toString().slice(0, 10);
    if (!amc) return;

    this.model.document_id = amc.id;
    this.model.document_name = 'amc';

    if (amc.customer) {
      this.model.customer = amc.customer;
      this.model.customer_id = amc.customer.id;
      this.model.customer_name = amc.customer.name || '';
    } else if (amc.customer_id) {
      this.model.customer_id = amc.customer_id;
      this.model.customer_name = amc.customer_name || '';
    }

    const defaultContact = amc.customer?.contactPersons?.find(
      (p: any) => p.is_default === 1,
    ) || amc.customer?.contactPersons?.[0];

    if (amc.contact_person || defaultContact) {
      this.model.contact_person = amc.contact_person || defaultContact?.contact_person || '';
    }
    if (amc.mobile_num || amc.customer?.mobile || defaultContact?.mobile) {
      this.model.mobile_num = amc.mobile_num || amc.customer?.mobile || defaultContact?.mobile;
    }
    if (amc.email_id || amc.customer?.email || defaultContact?.email) {
      this.model.email_id = amc.email_id || amc.customer?.email || defaultContact?.email;
    }

    this.model.branch_location = amc.branch_location || this.model.branch_location;
    this.model.contract_type = amc.contract_type || this.model.contract_type;
    this.model.service_type = amc.service_type || this.model.service_type;
    this.model.start_date = amc.start_date || this.model.start_date;
    this.model.end_date = amc.end_date || this.model.end_date;

    if (amc.equipment_info?.length > 0) {
      this.copyItemsFromPms(amc);
    }

    this.toastr.success('AMC loaded successfully', 'Success');
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] && this.itemId && !this.modalRef) {
      this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
    }
  }
  setupViewMode(itemId: any) {
    this.editMode = true;
    this.viewMode = true;
    this.title = 'View PMS';
    this.getItemData(itemId);
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  get invoiceLocked(): boolean {
    return !this.canEdit || this.copiedFromDocument;
  }

  /** Visits Allowed is editable only when manually creating a new PMS (not copied from/to another document, not update/view). */
  get visitsAllowedLocked(): boolean {
    return !!this.model.id || this.viewMode || this.copiedFromDocument;
  }

  private addMonths(dateStr: string, months: number): string {
    const d = new Date(dateStr);
    const day = d.getUTCDate();
    d.setUTCMonth(d.getUTCMonth() + months);
    if (d.getUTCDate() !== day) d.setUTCDate(0);
    return d.toISOString().slice(0, 10);
  }

  /** Manual items only: warranty runs from the Invoice Date. */
  private applyInvoiceWarranty(item: any) {
    if (this.copiedFromDocument || !item.item_no) return;
    if (!this.model.invoice_date) {
      item.motor_warranty_period_start_date = '';
      item.motor_warranty_period_end_date = '';
      item.other_parts_warranty_period_start_date = '';
      item.other_parts_warranty_period_end_date = '';
      return;
    }
    const d = this.model.invoice_date;
    // Motor warranty only applies to items in sub group 3 1/131/136.
    if (item.sub_group_3_id === 1 || item.sub_group_3_id === 131 || item.sub_group_3_id === 136) {
      item.motor_warranty_period_start_date = d;
      item.motor_warranty_period_end_date = this.addMonths(d, this.DEFAULT_MOTOR_WARRANTY_MONTHS);
    } else {
      item.motor_warranty_period_start_date = null;
      item.motor_warranty_period_end_date = null;
    }
    item.other_parts_warranty_period_start_date = d;
    item.other_parts_warranty_period_end_date = this.addMonths(d, this.DEFAULT_OTHER_PARTS_WARRANTY_MONTHS);
  }
  private invoiceDateTooLate(date: any): boolean {
    const d = (date || '').toString().slice(0, 10);
    if (d && d > this.MAX_INVOICE_DATE) {
      this.toastr.error(
        'The invoice date on the selected document is after 31-May-2026, so it cannot be copied.',
        'Invalid Invoice Date',
      );
      return true;
    }
    return false;
  }

  /** Contract period = Invoice Date -> Invoice Date + 1 year. Returns false if no invoice date. */
  private applyContractPeriodFromInvoice(): boolean {
    if (!this.model.invoice_date) return false;
    this.model.start_date = this.model.invoice_date;
    this.model.end_date = this.addMonths(this.model.invoice_date, this.CONTRACT_MONTHS);
    return true;
  }
  onInvoiceDateChange() {
    if (this.copiedFromDocument) return;
    if (this.model.invoice_date && this.model.invoice_date > this.MAX_INVOICE_DATE) {
      this.toastr.warning('Invoice Date cannot be after 31-May-2026.', 'Invalid Date');
      this.model.invoice_date = '';
    }
    (this.model.equipment_info || []).forEach((i: any) => this.applyInvoiceWarranty(i));
    this.model.equipment_info = [...this.model.equipment_info];
    this.updateContractPeriodFromWarranty();
    this.applyContractPeriodFromInvoice();   // works even when no items are added yet
    this.populateVisitRows();
  }

  private refreshCopiedFlag() {
    this.copiedFromDocument = !!(this.model.document_id ||
      (this.model.equipment_info || []).some((i: any) => i.base_id));
  }

  getServiceEngineerHistory(pmsId: any) {
    if (!pmsId) {
      this.service_engineer_history = [];
      return;
    }
    this.apiService.get('service-pms/getByPmsId/' + pmsId)
      .subscribe(data => {
        this.service_engineer_history = data.data || [];
      });
  }

  // ========== SECTION 6: Initialization Methods ==========
  private initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data && !this.viewMode) {
        // this.model = data;
        this.model = this.mergeModel(data);
        this.refreshCopiedFlag();
        // this.is_disabled = this.model.status !== "Open";
        this.initializeContextMenus();
      }
    });
  }

  private mergeModel(r: any) {
    const d = {
      customer_details: { branch_location: '', contact_person: '', mobile_num: '', email_id: '' },
      service_coverage: { no_of_preventive_visits: 0, breakdown_visits_allowed: 0, response_time_hours: '', resolution_time_hours: '' },
      spare_billing: { spares_included: 'No', spares_discount_percentage: 0, consumables_included: 'No', labour_charges_included: 'No', travel_charges_included: 'No' },
      commercial_payment: { contract_value: 0, gst_percentage: 0, total_contract_amount: 0, billing_frequency: 'Monthly', payment_terms: '' },
      sla_penalty: { sla_applicable: 'No', penalty_applicable: 'No', penalty_percentage_or_amount: '', service_exclusions: '' },
      internal_controls: { assigned_service_manager_id: '', assigned_service_manager: null, assigned_service_technician_id: '', assigned_service_technician: null },
      remarks_attachments: { internal_remarks: '', customer_remarks: '', attachments_list: [] },
    };
    r = r || {};
    return {
      ...this.model, ...r,
      customer_details: { ...d.customer_details, ...(r.customer_details || {}) },
      service_coverage: { ...d.service_coverage, ...(r.service_coverage || {}) },
      spare_billing: { ...d.spare_billing, ...(r.spare_billing || {}) },
      commercial_payment: { ...d.commercial_payment, ...(r.commercial_payment || {}) },
      sla_penalty: { ...d.sla_penalty, ...(r.sla_penalty || {}) },
      internal_controls: { ...d.internal_controls, ...(r.internal_controls || {}) },
      remarks_attachments: {
        ...d.remarks_attachments, ...(r.remarks_attachments || {}),
        attachments_list: r.remarks_attachments?.attachments_list || r.attachments_list || [],
      },
      equipment_info: r.equipment_info || [],
      visit_details: r.visit_details || [],
    };
  }
  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_pms', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_pms', this.model);
  }

  // ========== SECTION 7: Setup Methods ==========
  setupAddMode() {
    // this.is_disabled = false;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    this.resetModel();
    this.copiedFromDocument = false;
    this.contextMenuOptions = [];
    this.service_engineer_history = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);
  }

  get canEdit(): boolean {
    return !this.viewMode && this.EDITABLE.includes(this.model.status);
  }
  get is_disabled(): boolean {
    return !this.canEdit;
  }
  // ==================== RESET MODEL ====================
  private resetModel() {
    this.model = {
      status: 'Open',
      pms_no: '',
      document_date: this.current_date.toISOString().slice(0, 10),
      posting_date: new Date().toISOString().slice(0, 10),
      start_date: '',
      end_date: '',
      contract_type: '',
      service_type: '',
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      motor_warranty: '',
      other_parts_warranty: '',
      consumable_warranty: '',
      // HEADER fields
      customer_id: '',
      customer: null,
      customer_name: '',
      branch_location: '',
      contact_person: '',
      mobile_num: '',
      email_id: '',
      no_of_preventive_visits: 0,
      breakdown_visits_allowed: 0,
      invoice_no: '',
      invoice_date: '',

      equipment_info: [{
        id: '',
        s_no: '1',
        item_no: '',
        item_id: '',
        item_code: '',
        item_name: '',
        description: '',
        uom: '',
        qty: '',
        remarks: '',
        is_deleted: false
      }],
      visit_details: [],


      // CUSTOMER DETAILS TAB
      customer_details: {
        branch_location: '',
        contact_person: '',
        mobile_num: '',
        email_id: ''
      },

      // SERVICE COVERAGE TAB
      service_coverage: {
        no_of_preventive_visits: 0,
        breakdown_visits_allowed: 0,
        response_time_hours: '',
        resolution_time_hours: ''
      },

      // SPARE & BILLING TAB
      spare_billing: {
        spares_included: 'No',
        spares_discount_percentage: 0,
        consumables_included: 'No',
        labour_charges_included: 'No',
        travel_charges_included: 'No'
      },

      // COMMERCIAL PAYMENT TAB
      commercial_payment: {
        contract_value: 0,
        gst_percentage: 0,
        total_contract_amount: 0,
        billing_frequency: 'Monthly',
        payment_terms: ''
      },

      // SLA PENALTY TAB
      sla_penalty: {
        sla_applicable: 'No',
        penalty_applicable: 'No',
        penalty_percentage_or_amount: '',
        service_exclusions: ''
      },

      // INTERNAL CONTROLS TAB
      internal_controls: {
        assigned_service_manager_id: '',
        assigned_service_manager: null,
        assigned_service_technician_id: '',
        assigned_service_technician: null
      },

      // REMARKS ATTACHMENTS TAB
      remarks_attachments: {
        internal_remarks: '',
        customer_remarks: '',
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
        this.uom_list = dataList?.uom_group_list;
      });
  }

  private getUomName(uomIdOrCode: any): string {
    if (!uomIdOrCode) return '';
    const match = this.uom_list.find(
      (u: any) => u.id === uomIdOrCode || u.code === uomIdOrCode || u.uom_code === uomIdOrCode
    );
    return match?.name || match?.uom_name || '';
  }

  // service_pms_items.uom is an int FK to uom_groups: resolve a text code/name
  // (e.g. from an Installation Completion item, which has no numeric id) to
  // the matching uom_groups id, instead of storing the text itself.
  private getUomId(codeOrName: any): any {
    if (!codeOrName) return '';
    if (!isNaN(Number(codeOrName))) return codeOrName;
    const match = this.uom_list.find(
      (u: any) => u.code === codeOrName || u.uom_code === codeOrName || u.name === codeOrName || u.uom_name === codeOrName
    );
    return match?.id || '';
  }

  getContractType() {
    this.apiService.get('service-type/getDropdownData')
      .subscribe(data => {
        var dataList = data.data;
        this.contract_type_list = dataList?.service_type_list;
      });
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { menu_id: this.menuId })
      .subscribe(data => {
        if (data.data != '') {
          console.log('data', data.data)
          this.model.pms_no = data.data;
        } else {
          this.model.pms_no = '';
          this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
        }
      });
  }

  getItemData(item_id: any) {
    this.apiService.get('service-pms/' + item_id)
      .subscribe(data => {
        this.model = this.mergeModel(data.data);
        this.refreshCopiedFlag();
        this.visitsToDelete = [];
        this.model.equipment_info = (this.model.equipment_info || []).map((item: any) => {
          const baseDate = item.start_date;
          const motorEnd = item.motor_warranty_period_end_date
            || (item.motor_warranty && baseDate ? this.calculateWarrantyEndDate(item.motor_warranty, baseDate) : '');
          const otherEnd = item.other_parts_warranty_period_end_date
            || (item.other_parts_warranty && baseDate ? this.calculateWarrantyEndDate(item.other_parts_warranty, baseDate) : '');
          return { ...item, motor_warranty_period_end_date: motorEnd, other_parts_warranty_period_end_date: otherEnd };
        });
        this.model.visit_details = (this.model.visit_details || []).map((v: any) => ({
          ...v,
          planned_date: v.planned_date ? v.planned_date.slice(0, 10) : '',
          actual_date: v.actual_date ? v.actual_date.slice(0, 10) : '',
          is_locked: !!(v.id && v.actual_date)
        }));
        if (this.canEdit) {
          this.populateVisitRows();
        }

        this.addInput();
        this.getServiceEngineerHistory(this.model.id);
        this.initializeContextMenus();
      });
  }

  // ========== SECTION 9: CRUD Operations ==========
  saveFormsubmit(f: NgForm) {
    if (this.viewMode) return;
    if (!this.model.customer_id) {
      this.alertService.showAlert("Warning!", `Customer is required.`, "warning");
      return;
    }
    if (!this.copiedFromDocument &&
      this.model.equipment_info?.some((i: any) => i.item_no) &&
      !this.model.invoice_date) {
      this.alertService.showAlert('Warning!', 'Invoice Date is required to calculate warranty.', 'warning');
      return;
    }
    if (!this.copiedFromDocument && this.model.invoice_date && this.model.invoice_date > this.MAX_INVOICE_DATE) {
      this.alertService.showAlert('Warning!', 'Invoice Date cannot be after 31-May-2026.', 'warning');
      return;
    }
    const payload = this.buildPayload();
    const itemId = this.model.id;
    if (itemId == "" || itemId == undefined) {
      this.saveItem(payload);
    } else {
      this.updateItem(payload);
    }
  }

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('service-pms/add', model)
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
          this.toastr.error('Error saving service contract', 'Error');
        }
      );
  }

  updateItem(model: any) {
    this.loadingService.show();
    const itemId = model.id;

    this.apiService.post('service-pms/update/' + itemId, model)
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
          console.error('Error updating service contract:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  // ========== SECTION 10: Modal & Selection Methods ==========
  openAddModal(type: string, index: any = ''): void {
    if (!this.canEdit) return;
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;
    switch (type) {
      case 'customer':
        this.openCustomerModal(modalOptions);
        break;
      case 'service_manager':
        this.openServiceManagerModal(modalOptions);
        break;
      case 'service_technician':
        this.openServiceTechnicianModal(modalOptions);
        break;
      case 'install_cmpl':
        this.openCompletionModal(modalRef, modalOptions);
        break;
      case 'service_invoice':                              // NEW
        this.openServiceInvoiceModal(modalOptions);         // NEW
        break;
      case 'items':
        this.openItemsModal(modalOptions, index);
        break;
      case 'visit_engineer':
        this.openVisitEngineerModal(index, modalOptions);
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

  private openServiceManagerModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadServiceManagerDetails(item);
      modalRef.close();
    });
  }

  private openServiceTechnicianModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadServiceTechnicianDetails(item);
      modalRef.close();
    });
  }

  private openItemsModal(modalOptions: NgbModalOptions, index: any) {
    const modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 3;
    modalRef.componentInstance.method = 'multipleSelect';
    modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
      this.handleSelectedItems(selectedItems, index);
      modalRef.close();
    });
  }

  private handleSelectedItems(selectedItems: any[], index: any) {
    if (!selectedItems || selectedItems.length === 0) return;

    let targetIndex = index;
    if (index === '' || index === undefined) {
      const emptyRowIndex = this.model.equipment_info.findIndex(
        (item) => !item.item_no || item.item_no === '',
      );
      targetIndex = emptyRowIndex !== -1 ? emptyRowIndex : this.model.equipment_info.length;
    }

    selectedItems.forEach((item, i) => {
      const itemIndex = targetIndex + i;
      if (itemIndex >= this.model.equipment_info.length) {
        const nextSNo = this.model.equipment_info.length + 1;
        this.model.equipment_info.push(this.createEmptyItem(nextSNo.toString()));
      }
      this.populateItemData(this.model.equipment_info[itemIndex], item);
    });
    if (!this.copiedFromDocument) this.updateContractPeriodFromWarranty();
    this.addInput();
  }

  private populateItemData(targetItem: any, sourceItem: any) {
    targetItem.item_no = sourceItem.item_no || sourceItem.code || sourceItem.item_code || '';
    targetItem.item_code = sourceItem.item_code || sourceItem.code || sourceItem.item_no || '';
    targetItem.item_name = sourceItem.item_name || sourceItem.name || sourceItem.description || '';
    targetItem.item_id = sourceItem.item_id || sourceItem.id || '';
    targetItem.sub_group_3_id = sourceItem.sub_group_3_id ?? null;
    targetItem.description = sourceItem.description || sourceItem.name || '';
    targetItem.start_date = sourceItem.start_date || '';
    // service_pms_items.uom is an int FK to uom_groups: use the item master's
    // uom_group_id, never its text uom_name/uom_code (those silently became
    // NULL on save via safeParseInt).
    targetItem.uom = sourceItem.uom_group_id || sourceItem.uom_id || sourceItem.uom || '';
    targetItem.uom_name = sourceItem.uom_name || this.getUomName(targetItem.uom) || '';
    targetItem.motor_warranty_period_end_date = sourceItem.motor_warranty_period_end_date || 'N/A';
    targetItem.other_parts_warranty = sourceItem.other_parts_warranty || null;
    targetItem.other_parts_warranty_period_end_date = sourceItem.other_parts_warranty_period_end_date || 'N/A';
    targetItem.motor_warranty_period_start_date = sourceItem.motor_warranty_period_start_date || 'N/A';
    targetItem.other_parts_warranty_period_start_date = sourceItem.other_parts_warranty_period_start_date || 'N/A';
    if (!this.copiedFromDocument) this.applyInvoiceWarranty(targetItem);
  }

  private createEmptyItem(sNo: string) {
    return {
      id: '',
      s_no: sNo,
      item_no: '',
      item_code: '',
      item_name: '',
      description: '',
      uom: '',
      qty: '',
      remarks: '',
      is_deleted: false,
      start_date: '',
      sub_group_3_id: null,
      motor_warranty: '',
      motor_warranty_period_start_date: '',
      motor_warranty_period_end_date: '',
      other_parts_warranty: '',
      other_parts_warranty_period_start_date: '',
      other_parts_warranty_period_end_date: ''
    };
  }

  // Motor warranty only applies to items in sub group 3 "Com Treadmill"
  // (sub_group_3_id === 1). Items loaded from a source document (Installation
  // Completion / Sales Order / Sales Invoice / AMC) rarely carry this field,
  // so fetch it from the item master for any line missing it, then re-run
  // the warranty check so the gate in checkWarrantyStatusForItems applies.
  private ensureSubGroup3Ids(): void {
    const items = (this.model.equipment_info || []).filter(
      (i: any) => i.item_id && (i.sub_group_3_id === undefined || i.sub_group_3_id === null) && i.item_no,
    );
    if (items.length === 0) return;

    Promise.all(
      items.map((item: any) =>
        this.apiService.get(`items/${item.item_id}`).toPromise()
          .then((res: any) => { item.sub_group_3_id = res?.data?.sub_group_3_id ?? 0; })
          .catch(() => { item.sub_group_3_id = 0; }),
      ),
    ).then(() => {
      this.checkWarrantyStatusForItems();
      this.model.equipment_info = [...this.model.equipment_info];
    });
  }

  addInput() {
    if (!this.canEdit) { this.model.equipment_info = [...this.model.equipment_info]; return; }
    const allItemsHaveIds = this.model.equipment_info.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      const nextSNo = this.model.equipment_info.length + 1;
      this.model.equipment_info.push(this.createEmptyItem(nextSNo.toString()));
    }
    this.model.equipment_info = [...this.model.equipment_info];
  }

  deleteItem(item: any, index: number): void {
    if (!this.canEdit) return;
    this.model.equipment_info.splice(index, 1);
    this.model.equipment_info = [...this.model.equipment_info];
  }

  trackById(index: number, item: any): any {
    return index;
  }

  private openServiceInvoiceModal(modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindServiceInvoiceComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;

    if (this.model.customer_id) {
      modalRef.componentInstance.customer_id = this.model.customer_id;
    }

    modalRef.componentInstance.selection_type = 'Single';

    modalRef.componentInstance.selectedServiceInvoice.subscribe((invoice: any) => {
      this.loadServiceInvoiceDetails(invoice);
      modalRef.close();
    });
  }

  /**
   * A Service Invoice has a header only - no items of its own. Its `pms_no`
   * points back to the AMC/PMS contract it was raised against, so "copying"
   * a service invoice means: pull the customer/contact fields from the
   * invoice itself, then resolve the linked AMC by pms_no and copy *its*
   * equipment_info into this contract.
   */
  loadServiceInvoiceDetails(invoice: any): void {
    console.log('Loading service invoice:', invoice);
    if (!invoice) return;

    this.copiedFromDocument = true;
    this.model.invoice_no = invoice.invoice_no || '';
    this.model.invoice_date = (invoice.invoice_date || '').toString().slice(0, 10);

    this.model.document_id = invoice.id;
    this.model.document_name = 'service_invoice';
    this.model.service_invoice_no = invoice.service_invoice_no || '';
    this.model.start_date = invoice.service_start_date || '';
    this.model.end_date = invoice.service_end_date || '';
    this.model.visits_allowed = invoice.visits_allowed || '';
    this.model.branch_location = invoice.branch_location || '';



    if (invoice.customer) {
      this.model.customer = invoice.customer;
      this.model.customer_id = invoice.customer.id;
      this.model.customer_name = invoice.customer.name || invoice.customer_name || '';
    } else if (invoice.customer_id) {
      this.model.customer_id = invoice.customer_id;
      this.model.customer_name = invoice.customer_name || '';
    }

    const defaultContact = invoice.customer?.contactPersons?.find(
      (p: any) => p.is_default === 1,
    ) || invoice.customer?.contactPersons?.[0];

    if (invoice.contact_person || defaultContact) {
      this.model.contact_person = invoice.contact_person || defaultContact?.contact_person || '';
    }
    if (invoice.mobile_num || invoice.customer?.mobile || defaultContact?.mobile) {
      this.model.mobile_num = invoice.mobile_num || invoice.customer?.mobile || defaultContact?.mobile;
    }
    if (invoice.email_id || invoice.customer?.email || defaultContact?.email) {
      this.model.email_id = invoice.email_id || invoice.customer?.email || defaultContact?.email;
    }
    if (invoice.equipment_info && invoice.equipment_info.length > 0) {
      this.loadAMCItems(invoice.equipment_info);
    }

    // if (invoice.pms_no) {
    //   this.apiService.get('service-pms/getByPmsNo/' + invoice.pms_no)
    //     .subscribe(
    //       data => {
    //         const sourcePms = data.data;
    //         if (sourcePms) {
    //           this.copyItemsFromPms(sourcePms);
    //           this.toastr.success('Service Invoice loaded successfully', 'Success');
    //         } else {
    //           this.toastr.warning(`No AMC contract found for PMS No ${invoice.pms_no}.`, 'Warning');
    //         }
    //       },
    //       error => {
    //         console.error('Error fetching source AMC for service invoice:', error);
    //         this.toastr.error('Failed to load line items from the linked AMC', 'Error');
    //       }
    //     );
    // } else {
    //   this.toastr.warning('This service invoice has no linked AMC / PMS No to copy items from.', 'Warning');
    // }
  }

  /** Copies equipment_info rows from a source AMC/PMS record into the current model. */
  private copyItemsFromPms(sourcePms: any): void {
    const sourceItems = (sourcePms.equipment_info || []).filter((item: any) => item.item_no);

    this.model.equipment_info = sourceItems.map((item: any, index: number) => ({
      ...this.createEmptyItem((index + 1).toString()),
      item_id: item.item_id || '',
      item_no: item.item_no || '',
      item_code: item.item_code || '',
      item_name: item.item_name || '',
      description: item.description || '',
      uom: item.uom || '',
      uom_name: item.uom_name || '',
      qty: item.qty || '',
      remarks: item.remarks || '',
      start_date: item.start_date || '',
      motor_warranty: item.motor_warranty || '',
      motor_warranty_period_start_date: item.motor_warranty_period_start_date || 'N/A',
      motor_warranty_period_end_date: item.motor_warranty_period_end_date || 'N/A',
      other_parts_warranty: item.other_parts_warranty || '',
      other_parts_warranty_period_start_date: item.other_parts_warranty_period_start_date || 'N/A',
      other_parts_warranty_period_end_date: item.other_parts_warranty_period_end_date || 'N/A',
      base_type: 'AMC',
      base_id: sourcePms.id,
      base_line_id: item.id
    }));

    this.checkWarrantyStatusForItems();
    this.updateContractPeriodFromWarranty();
    this.addInput();
  }

  private openCompletionModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindInstallCompletionComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;


    if (this.model.customer_id) {
      modalRef.componentInstance.customer_id = this.model.customer_id;
    }


    modalRef.componentInstance.status = 'Closed';


    modalRef.componentInstance.selection_type = 'multipleSelect';

    modalRef.componentInstance.selectedInstallCompletion.subscribe((completion: any) => {
      if (Array.isArray(completion)) {

        if (completion.length > 0) {
          this.loadInstallationCompletionDetails(completion[0]);
        }
      } else {

        this.loadInstallationCompletionDetails(completion);
      }
      modalRef.close();
    });
  }



  // ========== SECTION 11: Data Loading Methods ==========
  /** Default customer address: default shipping address, else first shipping, else default/first billing address. */
  private getDefaultCustomerAddress(c: any): string {
    const shipping: any[] = c?.shipping_addresses || [];
    const billing: any[] = c?.billing_addresses || [];

    const ship = shipping.find((a: any) => a.is_default === 1) || shipping[0];
    if (ship?.address) return ship.address;

    const bill = billing.find((a: any) => a.is_default === 1) || billing[0];
    return bill?.address || c?.address || '';
  }

  loadCustomerDetails(customer: any) {
    // Header fields
    this.model.customer = customer;
    this.model.customer_id = customer.id;
    this.model.customer_name = customer.name;
    this.model.branch_location = this.getDefaultCustomerAddress(customer) || customer.branch_location || customer.branch || '';

    // Auto-fill contact info from the customer's default contact person, else the first one
    this.model.contact_person = '';
    this.model.mobile_num = '';
    this.model.email_id = '';

    const defaultContact = customer.contactPersons?.find((p: any) => p.is_default === 1)
      || customer.contactPersons?.[0];
    if (defaultContact) {
      this.model.contact_person = defaultContact.name
        || `${defaultContact.first_name || ''} ${defaultContact.last_name || ''}`.trim();
      this.model.mobile_num = defaultContact.mobile || defaultContact.tel || customer.mobile || customer.telephone || '';
      this.model.email_id = defaultContact.email || customer.email || '';
    } else {
      this.model.contact_person = customer.contact_person || customer.name || '';
      this.model.mobile_num = customer.mobile || customer.telephone || '';
      this.model.email_id = customer.email || '';
    }

    // Keep customer_details tab in sync
    this.model.customer_details.branch_location = this.model.branch_location;
    this.model.customer_details.contact_person = this.model.contact_person;
    this.model.customer_details.mobile_num = this.model.mobile_num;
    this.model.customer_details.email_id = this.model.email_id;
  }

  loadInstallationCompletionDetails(completion: any) {
    console.log("Loading installation completion:", completion);
    this.copiedFromDocument = true;
    this.model.invoice_no = completion.invoice_no || '';
    this.model.invoice_date = (completion.invoice_date || '').toString().slice(0, 10);
    if (!completion) return;


    this.model.document_id = completion.id;
    this.model.document_name = 'installation_completion';
    this.model.install_completion_number = completion.completion_num || '';
    this.model.completion_date = completion.completion_date || '';
    this.model.pre_installation_status = completion.pre_installation_status || '';
    this.model.invoice_no = completion.invoice_no || '';
    this.model.completion_num = completion.completion_num || '';
    // this.model.install_completion_number = completion.install_completion_number || '';

    if (completion.installation_assignment_num) {
      this.model.installation_assignment_num = completion.installation_assignment_num;
    }


    if (completion.customer) {
      this.model.customer = completion.customer;
      this.model.customer_id = completion.customer.id;
      this.model.customer_name = completion.customer.name || '';
    }
    console.log('Completion Customr', completion.customer)


    if (completion.contact_person) {
      this.model.contact_person = completion.contact_person;
    }
    // if (completion.mobile_num || completion.contact_person?.contact_number) {
    //   this.model.mobile_num = completion.mobile_num || completion.contact_person?.mobile;
    // }
    // if (completion.email_id) {
    //   this.model.email_id = completion.contact_person?.email_id || completion.email_id;
    // }
    const defaultContact = completion.customer?.contactPersons?.find(
      (p: any) => p.is_default === 1,
    ) || completion.customer?.contactPersons?.[0];

    if (completion.mobile_num || completion.contact_number || completion.customer?.mobile || defaultContact?.mobile) {
      this.model.mobile_num =
        completion.mobile_num ||
        completion.contact_number ||
        completion.customer?.mobile ||
        defaultContact?.mobile;
    }

    if (completion.email_id || completion.customer?.email || defaultContact?.email) {
      this.model.email_id =
        completion.email_id ||
        completion.customer?.email ||
        defaultContact?.email;
    }

    if (completion.installation_address) {
      this.model.installation_address = completion.installation_address;
      this.model.branch_location = completion.installation_address;
    }

    if (completion.no_of_visit_allowed) {
      this.model.visits_allowed = completion.no_of_visit_allowed;
      this.populateVisitRows();
    }

    // Sales employee
    if (completion.sales_employee) {
      this.model.sales_employee_id = completion.sales_employee.id;
      this.model.sales_employee_name = completion.sales_employee.name || '';
    }

    // Installation dates
    if (completion.installation_start_date) {
      this.model.installation_start_date = completion.installation_start_date;
    }
    if (completion.installation_end_date) {
      this.model.installation_end_date = completion.installation_end_date;
    }
    console.log('completion items', completion.items)
    // If completion has items, you might want to load them
    if (completion.items && completion.items.length > 0) {
      this.loadCompletionItems(completion.items);
    }

    this.toastr.success('Installation completion loaded successfully', 'Success');
  }

  onItemStartDateChange(index: number): void {
    const item = this.model.equipment_info[index];
    const baseDate = item.start_date;

    if (item.motor_warranty) {
      item.motor_warranty_period_start_date = baseDate;
      item.motor_warranty_period_end_date = this.calculateWarrantyEndDate(item.motor_warranty, baseDate);
    }
    if (item.other_parts_warranty) {
      item.other_parts_warranty_period_start_date = baseDate;
      item.other_parts_warranty_period_end_date = this.calculateWarrantyEndDate(item.other_parts_warranty, baseDate);
    }

    this.model.equipment_info = [...this.model.equipment_info];
    this.updateContractPeriodFromWarranty();
  }

  private loadAMCItems(items: any[]) {

    this.model.equipment_info = [];

    items.forEach((item: any, index: number) => {
      console.log('Processing item with warranty:', item);

      const motorWarrantyStart = item.motor_warranty_period_start_date || '';
      const motorWarrantyEnd = item.motor_warranty_period_end_date || '';
      const otherPartsWarrantyStart = item.other_parts_warranty_period_start_date || '';
      const otherPartsWarrantyEnd = item.other_parts_warranty_period_end_date || '';

      const equipmentItem = {
        id: '',
        s_no: (index + 1).toString(),
        item_id: item.item_id || item.item?.item_id || item.id || '',
        sub_group_3_id: item.sub_group_3_id ?? item.item?.sub_group_3_id ?? null,
        item_no: item.item_no || item.item?.item_no || '',
        item_code: item.item_code || item.item?.item_code || '',
        item_name: item.item_name || item.name || item.description || '',
        description: item.description || item.item?.description || '',
        uom: this.getUomId(item.uom_code || item.uom || item.item?.uom_code) || '',
        uom_name: item.uom_name || this.getUomName(item.uom_code || item.uom || item.item?.uom_code) || '',
        so_qty: item.so_qty || item.qty || '',
        qty: item.invoice_qty || item.qty || '',
        installed_qty: item.installed_qty || item.qty || '',
        remarks: item.remarks || '',
        is_deleted: false,
        motor_warranty_period_start_date: motorWarrantyStart || 'N/A',
        motor_warranty_period_end_date: motorWarrantyEnd || 'N/A',
        motor_warranty_type: item.motor_warranty_type || '',
        other_parts_warranty_period_start_date: otherPartsWarrantyStart || 'N/A',
        other_parts_warranty_period_end_date: otherPartsWarrantyEnd || 'N/A',
        other_parts_warranty_type: item.other_parts_warranty_type || '',
        warranty_days_remaining: 0,
        is_in_warranty: false,
        item_cost: item.warehouse_stocks?.item_cost || item.item_cost || 0,
        motor_spare_item_id: '',
        motor_spare_item_no: '',
        motor_spare_item_name: '',
        motor_spare_qty: 0,
        motor_spare_cost: 0,
        other_parts_spare_item_id: '',
        other_parts_spare_item_no: '',
        other_parts_spare_item_name: '',
        other_parts_spare_qty: 0,
        other_parts_spare_cost: 0,
        motor_spare_unit_cost: 0,
        other_parts_spare_unit_cost: 0,
        base_type: 'Service Invoice Header & AMC Line',
        base_id: item.amc_id,
        base_line_id: item.id,

      };

      this.model.equipment_info.push(equipmentItem);
      console.log('Equipment item with warranty:', equipmentItem);
    });


    this.checkWarrantyStatusForItems();
    this.updateContractPeriodFromWarranty();


    this.addInput();
  }

  private loadCompletionItems(items: any[]) {

    this.model.equipment_info = [];
    const eligibleItems = items || [];
    if (eligibleItems.length === 0) {
      this.addInput();
      return;
    }
    eligibleItems.forEach((item: any, index: number) => {
      console.log('Processing item with warranty:', item);

      const motorWarrantyStart = item.motor_warranty_period_start_date || '';
      const motorWarrantyEnd = item.motor_warranty_period_end_date || '';
      const otherPartsWarrantyStart = item.other_parts_warranty_period_start_date || '';
      const otherPartsWarrantyEnd = item.other_parts_warranty_period_end_date || '';

      const equipmentItem = {
        id: '',
        s_no: (index + 1).toString(),
        item_id: item.item_id || item.item?.item_id || item.id || '',
        sub_group_3_id: item.sub_group_3_id ?? item.item?.sub_group_3_id ?? null,
        item_no: item.item_no || item.item?.item_no || '',
        item_code: item.item_code || item.item?.item_code || '',
        item_name: item.item_name || item.name || item.description || '',
        description: item.description || item.item?.description || '',
        uom: item.uom_code || item.uom_name || item.item?.uom_code || '',
        uom_name: item.uom_name || '',
        so_qty: item.so_qty || item.qty || '',
        qty: item.invoice_qty || item.qty || '',
        installed_qty: item.installed_qty || item.qty || '',
        remarks: item.remarks || '',
        is_deleted: false,
        motor_warranty_period_start_date: motorWarrantyStart || 'N/A',
        motor_warranty_period_end_date: motorWarrantyEnd || 'N/A',
        motor_warranty_type: item.motor_warranty_type || '',
        other_parts_warranty_period_start_date: otherPartsWarrantyStart || 'N/A',
        other_parts_warranty_period_end_date: otherPartsWarrantyEnd || 'N/A',
        other_parts_warranty_type: item.other_parts_warranty_type || '',
        warranty_days_remaining: 0,
        is_in_warranty: false,
        item_cost: item.warehouse_stocks?.item_cost || item.item_cost || 0,
        motor_spare_item_id: '',
        motor_spare_item_no: '',
        motor_spare_item_name: '',
        motor_spare_qty: 0,
        motor_spare_cost: 0,
        other_parts_spare_item_id: '',
        other_parts_spare_item_no: '',
        other_parts_spare_item_name: '',
        other_parts_spare_qty: 0,
        other_parts_spare_cost: 0,
        motor_spare_unit_cost: 0,
        other_parts_spare_unit_cost: 0,
        base_type: 'Installation Completion',
        base_id: item.installation_completion_id,
        base_line_id: item.id,

      };

      this.model.equipment_info.push(equipmentItem);
      console.log('Equipment item with warranty:', equipmentItem);
    });


    this.checkWarrantyStatusForItems();
    this.updateContractPeriodFromWarranty();


    this.addInput();
  }

  // addInput() {
  //   const allItemsHaveIds = this.model.equipment_info.every(item => item.item_no != '');
  //   if (allItemsHaveIds) {
  //     const nextSNo = this.model.equipment_info.length + 1;
  //     this.model.equipment_info.push(this.createEmptyItem(nextSNo.toString()));
  //   }
  //   this.model.equipment_info = [...this.model.equipment_info];
  // }

  //  private createEmptyItem(sNo: string) {
  //   return {
  //     id: '',
  //     s_no: sNo,
  //     item_no: '',
  //     item_code: '',
  //     description: '',
  //     item_name: '',
  //     uom: '',
  //     so_qty: '',
  //     invoice_qty: '',
  //     remarks: '',
  //     is_deleted: false,
  //     motor_spare_item_id: '',
  //     motor_spare_item_no: '',
  //     motor_spare_item_name: '',
  //     other_parts_spare_item_id: '',
  //     other_parts_spare_item_no: '',
  //     other_parts_spare_item_name: '',
  //   };
  // }


  get visitCount(): number {
    return (this.model.visit_details || []).filter((v: any) => v.actual_date).length;
  }

  get canAddVisit(): boolean {
    if (!this.canEdit) return false;
    const rows = this.model.visit_details || [];
    return rows.length === 0 || !!rows[rows.length - 1].planned_date;
  }

  addVisitRow(): void {
    if (!this.canAddVisit) return;
    this.model.visit_details = [
      ...(this.model.visit_details || []),
      { id: '', planned_date: '', actual_date: '', engineer_id: '', engineer_name: '', remarks: '', status: '' }
    ];
  }

  isVisitLocked(v: any): boolean {
    return !!v?.is_locked;
  }


  private openVisitEngineerModal(index: number, modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindempComponent, { ...modalOptions, size: 'xl' });
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = 'Engineer';
    modalRef.componentInstance.selectedWarehouse.subscribe((emp: any) => {
      if (emp && this.model.visit_details[index] && !this.isVisitLocked(this.model.visit_details[index])) {
        this.model.visit_details[index].engineer_id = emp.id;
        this.model.visit_details[index].engineer_name = emp.name;
        this.model.visit_details = [...this.model.visit_details];
      }
      modalRef.close();
    });
  }

  deleteVisit(visit: any, index: number): void {
    if (!this.canEdit || this.isVisitLocked(visit)) return;
    if (visit.id) this.visitsToDelete.push(visit.id);
    this.model.visit_details.splice(index, 1);
    this.model.visit_details = [...this.model.visit_details];
  }

  getVisitStatus(v: any): string {
    if (!v?.planned_date || !v?.actual_date) return '';
    if (v.actual_date === v.planned_date) return 'On Time';
    return v.actual_date < v.planned_date ? 'Prior' : 'Delay';
  }

  onVisitDateChange(v: any): void {
    v.status = this.getVisitStatus(v);
  }

  private buildPayload() {
    const visits = (this.model.visit_details || [])
      .filter((v: any) => v.planned_date)
      .map(({ is_locked, ...v }: any) => ({ ...v, status: this.getVisitStatus(v) }))
    return {
      ...this.model,
      visit_details: visits,
      // no_of_visits tracks visits actually completed, not merely scheduled/planned.
      no_of_visits: visits.filter((v: any) => v.actual_date).length,
      visits_to_delete: this.visitsToDelete
    };
  }


  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private calculateWarrantyEndDate(warrantyId: string | number, baseDate?: string): string {
    if (!warrantyId) return '';
    const id = typeof warrantyId === 'string' ? parseInt(warrantyId) : warrantyId;
    if (id === 1) return 'N/A';

    const selectedPeriod =
      this.motor_warranty_period_list.find(p => p.id === id) ||
      this.other_parts_warranty_period_list.find(p => p.id === id);

    if (!selectedPeriod) return '';

    const periodValue = parseInt(selectedPeriod.name);
    const periodType = selectedPeriod.name.includes('Year') ? 'years' : 'months';
    const startDate = baseDate ? new Date(baseDate) : new Date();
    const endDate = new Date(startDate);

    if (periodType === 'years') {
      endDate.setFullYear(endDate.getFullYear() + periodValue);
    } else {
      endDate.setMonth(endDate.getMonth() + periodValue);
    }
    return this.formatDate(endDate);
  }

  /** Derives model.start_date from document_date and model.end_date from the
   *  highest (motor / other-parts) warranty end date across all equipment rows. */
  private updateContractPeriodFromWarranty(): void {
    if (!this.model.equipment_info || this.model.equipment_info.length === 0) return;

    let minStartDate: Date | null = null;
    let maxEndDate: Date | null = null;

    this.model.equipment_info.forEach((item: any) => {
      if (!item.item_no || item.item_no === '') return;

      [item.motor_warranty_period_start_date, item.other_parts_warranty_period_start_date].forEach((s: string) => {
        if (s && s !== 'N/A') {
          const sparsed = new Date(s);
          if (!isNaN(sparsed.getTime()) && (!minStartDate || sparsed < minStartDate)) {
            minStartDate = sparsed;
          }
        }
      });
      [item.motor_warranty_period_end_date, item.other_parts_warranty_period_end_date].forEach((d: string) => {
        if (d && d !== 'N/A') {
          const parsed = new Date(d);
          if (!isNaN(parsed.getTime()) && (!maxEndDate || parsed > maxEndDate)) {
            maxEndDate = parsed;
          }
        }
      });
    });

    // if (minStartDate) {
    //   this.model.start_date = this.formatDate(minStartDate);
    // }
    if (!this.applyContractPeriodFromInvoice()) {
      // no invoice date: fall back to the warranty-derived range
      if (minStartDate) this.model.start_date = this.formatDate(minStartDate);
      if (maxEndDate) this.model.end_date = this.formatDate(maxEndDate);
    }
    // if (maxEndDate) {
    //   this.model.end_date = this.formatDate(maxEndDate);
    // }
    this.populateVisitRows();

    this.checkWarrantyStatusForItems();
    this.ensureSubGroup3Ids();
  }

  /** Per-row warranty dropdown handler — this is the only trigger. */
  onWarrantyChange(selectedId: string, index: number, type: string): void {
    const item = this.model.equipment_info[index];
    const baseDate = item.start_date;

    const list = type === 'motor' ? this.motor_warranty_period_list : this.other_parts_warranty_period_list;
    const selectedPeriod = list.find(p => p.id === parseInt(selectedId));
    if (!selectedPeriod) return;

    const formattedDate = this.calculateWarrantyEndDate(selectedId, baseDate);

    if (type === 'motor') {
      item.motor_warranty = selectedId;
      item.motor_warranty_period_start_date = baseDate;
      item.motor_warranty_period_end_date = formattedDate;
    } else if (type === 'other_parts') {
      item.other_parts_warranty = selectedId;
      item.other_parts_warranty_period_start_date = baseDate;
      item.other_parts_warranty_period_end_date = formattedDate;
    }

    this.model.equipment_info = [...this.model.equipment_info];
    this.updateContractPeriodFromWarranty();
  }

  /** Recalculates item + contract dates when Document Date changes. */
  onDocumentDateChange(): void {
    const baseDate = this.model.document_date;
    this.model.equipment_info.forEach((item: any) => {
      if (!item.item_no || item.item_no === '') return;
      if (item.motor_warranty) {
        item.motor_warranty_period_start_date = baseDate;
        item.motor_warranty_period_end_date = this.calculateWarrantyEndDate(item.motor_warranty, baseDate);
      }
      if (item.other_parts_warranty) {
        item.other_parts_warranty_period_start_date = baseDate;
        item.other_parts_warranty_period_end_date = this.calculateWarrantyEndDate(item.other_parts_warranty, baseDate);
      }
    });
    this.model.equipment_info = [...this.model.equipment_info];
    this.updateContractPeriodFromWarranty();
  }

  checkWarrantyStatusForItems() {
    if (!this.model.equipment_info || this.model.equipment_info.length === 0) {
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // A PMS held 'Pending' by its linked AMC's overdue, unpaid installment
    // shows every item as out of warranty, regardless of the warranty end
    // date — paying up (which flips both back to 'Open') is what restores
    // it, not time. (A PMS held 'Pending' by its own visit-due cycle is a
    // separate, date-based reason and isn't gated here.)
    const heldPendingByAmc = this.model.status === 'Pending' && this.model.document_name === 'amc';

    this.model.equipment_info.forEach((item: any) => {
      if (!item.item_no || item.item_no === '') {
        return;
      }

      if (heldPendingByAmc) {
        item.motor_warranty_type = '2';
        item.other_parts_warranty_type = '2';
        return;
      }

      // Motor warranty only applies to items in sub group 3 1/131/136.
      if (item.sub_group_3_id !== 1 && item.sub_group_3_id !== 131 && item.sub_group_3_id !== 136) {
        item.motor_warranty_period_start_date = null;
        item.motor_warranty_period_end_date = null;
      }

      if (item.motor_warranty_period_end_date) {
        const motorEndDate = new Date(item.motor_warranty_period_end_date);
        motorEndDate.setHours(0, 0, 0, 0);
        item.motor_warranty_type = today <= motorEndDate ? '1' : '2';
      } else {
        item.motor_warranty_type = '2';
      }


      if (item.other_parts_warranty_period_end_date) {
        const partsEndDate = new Date(item.other_parts_warranty_period_end_date);
        partsEndDate.setHours(0, 0, 0, 0);
        item.other_parts_warranty_type = today <= partsEndDate ? '1' : '2';
      } else {
        item.other_parts_warranty_type = '2';
      }
    });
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



  // ==================== LOAD SERVICE MANAGER ====================
  loadServiceManagerDetails(employee: any) {
    this.model.internal_controls.assigned_service_manager = employee;
    this.model.internal_controls.assigned_service_manager_id = employee.id;
  }

  // ==================== LOAD SERVICE TECHNICIAN ====================
  loadServiceTechnicianDetails(employee: any) {
    this.model.internal_controls.assigned_service_technician = employee;
    this.model.internal_controls.assigned_service_technician_id = employee.id;
  }


  // ========== SECTION 12: UI & Event Handlers ==========
  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType);
    }
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'service-pms');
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
  calculateTotalAmount() {
    const contractValue = parseFloat(this.model.commercial_payment.contract_value) || 0;
    const gstPercentage = parseFloat(this.model.commercial_payment.gst_percentage) || 0;
    const gstAmount = (contractValue * gstPercentage) / 100;
    this.model.commercial_payment.total_contract_amount = contractValue + gstAmount;
  }


  // ========== SECTION 14: Context Menu Handlers ==========
  onOptionSelected(data: any): void {
    const option = data.option;

    switch (option.action) {
      case 'cancel':
        this.modalService.cancelEntryWithReason(this, "service-pms", this.model.id, (updatedList) => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "service-pms", this.model.id, (updatedList) => { });
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("service_pms", this.model.id, "service");
        break;
    }
  }

  viewLogs(): void {
    this.modalService.viewDocumentLog('service-pms', this.model.id);
  }

  // ========== SECTION 15: Navigation Methods ==========
  back() {
    if (this.modalRef) { this.modalRef.close(); return; }
    this.tabService.back('service-pms', this.tabId);
  }

  send() {
    this.ngForm.onSubmit(undefined);
  }

  viewDocument(item: any) {
    console.log('id', item);
    const modalOptions: NgbModalOptions = {
      size: 'xl', backdrop: 'static', keyboard: false, windowClass: 'pms-modal',
    };
    const modalRef = this.mService.open(AddServiceCallComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.viewMode = true;
    modalRef.componentInstance.itemId = item;
    modalRef.componentInstance.title = 'View Service Call';
    modalRef.componentInstance.menuId = this.menuId;
  }

  // ========== SECTION 16: Icon Button Methods ==========
  findRecord() {
    this.title = "View Service Contract";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-pms');
  }

  addNewRecord() {
    this.title = "Add Service Contract";
    this.iconButtonService.addNewRecord('service-pms', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.previousRecord(this.model.id, 'service-pms');
  }

  nextRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.nextRecord(this.model.id, 'service-pms');
  }

  firstRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.firstRecord('service-pms', this.model.id);
  }

  async lastRecord() {
    this.title = "View Service Contract";
    await this.iconButtonService.lastRecord(this.model.id, 'service-pms');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-pms');
  }

  async duplicateRecord() {
    this.title = "Add Service Contract";
    await this.iconButtonService.duplicateRecord('service-pms', this.model);
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_contract');
  }
  private calculateVisitDate(baseDate: string, visitNo: number, total: number): string {
    if (!baseDate || !total) return '';
    const [y, m, d] = baseDate.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return '';

    const totalMonths = (12 * visitNo) / total;       // e.g. 3, 6, 9, 12 (can be fractional, e.g. 5 visits → 2.4)
    const wholeMonths = Math.floor(totalMonths);
    const extraDays = Math.round((totalMonths - wholeMonths) * 30);

    // add whole months, clamping the day (31 Jan + 1 month → 28/29 Feb, not 3 Mar)
    const target = new Date(y, m - 1 + wholeMonths, 1);
    const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(d, lastDay));

    if (extraDays) target.setDate(target.getDate() + extraDays);
    return this.formatDate(target);
  }
  private createEmptyVisit() {
    return { id: '', planned_date: '', actual_date: '', engineer_id: '', engineer_name: '', remarks: '', status: '' };
  }
  populateVisitRows(): void {
    const count = parseInt(this.model.visits_allowed, 10);
    if (!count || count < 1) return;

    const baseDate = this.model.start_date || this.model.document_date;
    const rows = [...(this.model.visit_details || [])];

    // add missing rows
    while (rows.length < count) rows.push(this.createEmptyVisit());

    // remove surplus rows that are new (no id) and not completed
    while (rows.length > count) {
      const last = rows[rows.length - 1];
      if (last.id || last.actual_date) break;
      rows.pop();
    }

    // (re)calculate planned dates for new, unlocked rows
    rows.forEach((row, i) => {
      if (row.id || row.actual_date || row.is_locked) return;
      row.planned_date = this.calculateVisitDate(baseDate, i + 1, count);
      row.status = this.getVisitStatus(row);
    });

    this.model.visit_details = rows;
  }
}