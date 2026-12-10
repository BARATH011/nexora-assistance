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
import { FindPmsComponent } from '../../pms/find-pms/find-pms.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { CopyToService, CopyToOption } from 'src/app/_services/copy-to.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddPmsComponent } from '../../pms/add-pms/add-pms.component';


@Component({
  selector: 'app-add-amc',
  templateUrl: './add-amc.component.html',
  styleUrls: ['./add-amc.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddAmcComponent {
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

  // ========== SECTION 3: Component State Variables ==========
  // Context Menu
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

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

  EDITABLE = ['Open'];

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
  copiedFromDocument = false;
  searchIconActive: boolean;
  current_date = new Date();
  id: any;
  btnName: any;
  // is_disabled: boolean = false;

  // File & Attachments
  fileUrl = DattaConfig.fileUrl;
  types = "amc";
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;

  // Dropdown Lists
  // contract_type_list = ['AMC', 'MMC', 'On-Call'];
  contract_type_list: any = [];

  billing_frequency_list = ['Monthly', 'Quarterly', 'Half-Yearly', 'One-Time'];
  yes_no_list = ['Yes', 'No'];
  customer_list: any = [];
  branch_list: any = [];

    tax_rates_list: any[] = [
    { id: '0', name: 'No Tax', rate: 0 },
    { id: '5', name: 'GST 5%', rate: 5 },
    { id: '9', name: 'GST 9%', rate: 9 },
    { id: '12', name: 'GST 12%', rate: 12 },
    { id: '18', name: 'GST 18%', rate: 18 },
    { id: '28', name: 'GST 28%', rate: 28 }
  ];
  selectedTaxRate = 0;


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
    amc_no: '',
    document_date: new Date().toISOString().slice(0, 10),
    posting_date: new Date().toISOString().slice(0, 10),
    start_date: '',
    end_date: '',
    contract_type: '',
    service_type: '',
    visits_allowed: 0,
    no_of_installments: 0,
    installment_details: [],
    owner_id: null,
    owner: { last_name: '', first_name: '' },

    // HEADER Customer (same as your install completion)
    customer_id: '',
    customer: null,
    customer_name: '',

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

    // CUSTOMER DETAILS TAB - Object (same as your installation_checklist)
    customer_details: {
      branch_location: '',
      contact_person: '',
      mobile_number: '',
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
    private userAccessService: UserAccessService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.login_user = this.userService.getEmpDetails();
  }

  // ========== SECTION 5: Angular Lifecycle Hooks ==========
  ngOnInit() {
      if (!this.modalRef) {
    this.tabService.changeFormMenuType(this);   // only for real tabs, not the view modal
  }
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
    // this.is_disabled = this.model.status !== "Open";
    this.createEmptyItem
    this.buildCopyToOptions();
    this.consumeCopyToSeed();

  }

  // Installation Completion -> Copy To -> AMC
  private consumeCopyToSeed(): void {
    const seed = this.copyToService.consume('installcompletion_to_amc');
    if (!seed) return;

    this.apiService.get('installation-completion/' + seed.sourceId).subscribe({
      next: (data: any) => {
        if (data?.data) this.loadInstallationCompletionDetails(data.data);
      },
      error: () => this.toastr.error('Failed to load Installation Completion details', 'Error')
    });
  }

  // ==================== COPY TO ====================
  get copyToOptions(): CopyToOption[] {
    const options: CopyToOption[] = [];
    if (this.userAccessService.canAddTo('PMS')) {
      options.push({ label: 'PMS', icon: 'feather icon-calendar', action: 'pms' });
    }
    return options;
  }

  copyToOptionList: CopyToOption[] = [];

  private buildCopyToOptions(): void {
    const options: CopyToOption[] = [];
    if (this.userAccessService.canAddTo('PMS')) {
      options.push({ label: 'PMS', icon: 'feather icon-calendar', action: 'pms' });
    }
    this.copyToOptionList = options;
  }

  onCopyTo(action: string): void {
    if (action === 'pms') this.copyToPMS();
  }

  copyToPMS(): void {
    if (!this.model.id) {
      this.toastr.warning('Save the AMC before copying.', 'Not Saved');
      return;
    }
    if (!this.model.customer_id) {
      this.toastr.warning('Please select a Customer before copying.', 'No Customer');
      return;
    }

    this.alertService.showConfirm(
      'Copy to PMS',
      `Copy AMC #${this.model.amc_no} to a new PMS?`
    ).then((result) => {
      if (!result.isConfirmed) return;

      this.copyToService.set({
        flowKey: 'amc_to_pms',
        sourceId: this.model.id,
        sourceDocNo: this.model.amc_no
      });

      const menuId = this.userAccessService.getMenuIdByTitle('PMS');
      this.tabService.changeMenuType('Add PMS', AddPmsComponent, 'service/pms/add', 0, menuId);
      setTimeout(() => {
        this.tabService.closeTab(this.tabId);
      }, 300);
    });
  }

  setupViewMode(itemId: any) {
  this.editMode = true;
  this.viewMode = true;
  this.title = 'View AMC';
  this.getItemData(itemId);
}

  ngOnChanges(changes: SimpleChanges) {
     if (changes['itemId'] && this.itemId && !this.modalRef) {
      this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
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
        // this.is_disabled = this.model.status !== "Open";
        this.initializeContextMenus();
      }
    });
  }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_amc', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_amc', this.model);
  }

  // ========== SECTION 7: Setup Methods ==========
  setupAddMode() {
    // this.is_disabled = false;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    this.resetModel();
    this.selectedTaxRate = 0;
    this.contextMenuOptions = [];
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

// keep the old name working in the template, but derive it
get is_disabled(): boolean {
  return !this.canEdit;
}
  // ==================== RESET MODEL ====================
  private resetModel() {
    this.model = {
      status: 'Open',
      amc_no: '',
      document_date: this.current_date.toISOString().slice(0, 10),
    posting_date: new Date().toISOString().slice(0, 10),
      start_date: '',
      end_date: '',
      contract_type: '',
      service_type: '',
      visits_allowed: 0,
      no_of_installments: 0,
      installment_details: [],
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },

      // HEADER fields
      customer_id: '',
      customer: null,
      customer_name: '',
      branch_location: '',
      contact_person: '',
      mobile_number: '',
      email_id: '',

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


      // CUSTOMER DETAILS TAB
      customer_details: {
        branch_location: '',
        contact_person: '',
        mobile_number: '',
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
  uom_group_list: any = [];

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(data => {
        var dataList = data.data;
        this.branch_list = dataList?.userbranch_list;
        this.uom_group_list = dataList?.uom_group_list;
      });
  }

  // service_amc_items.uom is an int FK to uom_groups: resolve a text
  // code/name (e.g. from the item master or a copied document) to the
  // matching uom_groups id, instead of storing the text itself.
  private getUomId(codeOrName: any): any {
    if (!codeOrName) return '';
    if (!isNaN(Number(codeOrName))) return codeOrName;
    const match = this.uom_group_list?.find(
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
          this.model.amc_no = data.data;
        } else {
          this.model.amc_no = '';
          this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
        }
      });
  }

  getItemData(item_id: any) {
    this.apiService.get('service-amc/' + item_id)
      .subscribe(data => {
        // this.model = data.data;
         const r = data.data || {};
    const d = this.defaultNested();   // see below

    this.model = {
      ...this.model, 
               // keeps header defaults
      ...r,
      customer_details:    { ...d.customer_details,    ...(r.customer_details    || {}) },
      service_coverage:    { ...d.service_coverage,    ...(r.service_coverage    || {}) },
      spare_billing:       { ...d.spare_billing,       ...(r.spare_billing       || {}) },
      commercial_payment:  { ...d.commercial_payment,  ...(r.commercial_payment  || {}) },
      sla_penalty:         { ...d.sla_penalty,         ...(r.sla_penalty         || {}) },
      internal_controls:   { ...d.internal_controls,   ...(r.internal_controls   || {}) },
      remarks_attachments: { ...d.remarks_attachments, ...(r.remarks_attachments || {}),
                             attachments_list: r.remarks_attachments?.attachments_list || r.attachments_list || [] },
      equipment_info:      r.equipment_info || [],
    };
     this.selectedTaxRate = parseFloat(this.model.tax_percentage) || 0;
     const rate = this.tax_rates_list.find(r => r.id == this.model.tax_rate_id);
this.selectedTaxRate = rate ? Number(rate.rate) : Number(this.model.tax_rate_id) || 0;
this.calculateTotalAmount();
              const baseDate = this.model.document_date;
    this.model.visits_allowed =
  r.visits_allowed ?? r.service_coverage?.visits_allowed ?? 0;
    this.model.no_of_installments = r.no_of_installments || 0;
    this.model.installment_details = (r.installment_details || []).map((row: any) => ({
      ...row,
      payment_status: row.payment_status || this.computeInstallmentStatus(row)
    }));
      this.model.equipment_info = (this.model.equipment_info || []).map((item: any) => {
        const motorEnd = item.motor_warranty_period_end_date
          || (item.motor_warranty ? this.calculateWarrantyEndDate(item.motor_warranty, baseDate) : '');
        const otherEnd = item.other_parts_warranty_period_end_date
          || (item.other_parts_warranty ? this.calculateWarrantyEndDate(item.other_parts_warranty, baseDate) : '');
        return { ...item, motor_warranty_period_end_date: motorEnd, other_parts_warranty_period_end_date: otherEnd };
      });


        this.addInput();

        this.initializeContextMenus();
      });
  }

  private defaultNested() {
  return {
    customer_details:    { branch_location: '', contact_person: '', mobile_number: '', email_id: '' },
    service_coverage:    { no_of_preventive_visits: 0, breakdown_visits_allowed: 0, no_of_visits: 0,
                           response_time_hours: '', resolution_time_hours: '' },
    spare_billing:       { spares_included: 'No', spares_discount_percentage: 0, consumables_included: 'No',
                           labour_charges_included: 'No', travel_charges_included: 'No' },
    commercial_payment:  { contract_value: 0, gst_percentage: 0, total_contract_amount: 0, billing_frequency: 'Monthly', payment_terms: '' },
    sla_penalty:         { sla_applicable: 'No', penalty_applicable: 'No', penalty_percentage_or_amount: '', service_exclusions: '' },
    internal_controls:   { assigned_service_manager_id: '', assigned_service_manager: null,
                           assigned_service_technician_id: '', assigned_service_technician: null },
    remarks_attachments: { internal_remarks: '', customer_remarks: '', attachments_list: [] },
  };
}

  // ========== SECTION 9: CRUD Operations ==========
  saveFormsubmit(f: NgForm) {
    if (this.viewMode) return;
    if (!this.model.customer_id) {
      this.alertService.showAlert("Warning!", `Customer is required.`, "warning");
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
    this.apiService.post('service-amc/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.syncPms(data.data?.id || this.model.id);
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

    this.apiService.post('service-amc/update/' + itemId, model)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.syncPms(data.data?.id || this.model.id);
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

  // ==================== AUTO PMS CREATION ====================
  /**
   * Every time an AMC is saved, silently create (first save) or update (later
   * saves) a matching PMS record, so the user only has to open the PMS and
   * fill in the Visit Date tab.
   */
  private syncPms(amcId: any): void {
    if (!this.model.customer_id) return;
    const allowedVisits = Number(this.model.visits_allowed || this.model.service_coverage?.no_of_preventive_visits || 0);
    if (!allowedVisits) {
      this.toastr.warning('PMS was not auto-created: no "Visits Allowed" set on this AMC.', 'PMS skipped');
      return;
    }

    if (this.model.pms_id) {
      const payload = this.buildPmsPayloadFromAmc(amcId, allowedVisits, this.model.pms_no);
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
    const pmsMenuId = this.userAccessService.getMenuIdByTitle('PMS');
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: pmsMenuId }).subscribe({
      next: (numData: any) => {
        const pmsNo = numData?.data || '';
        if (!pmsNo) {
          this.toastr.warning('PMS was not auto-created: please set the PMS Document number format.', 'PMS skipped');
          return;
        }

        const payload = this.buildPmsPayloadFromAmc(amcId, allowedVisits, pmsNo);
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
              // of this AMC (plain properties on the model), so later saves update
              // this same PMS instead of creating a duplicate.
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

  private buildVisitRowsForPms(startDate: string, visitsAllowed: number): any[] {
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

  private buildPmsPayloadFromAmc(amcId: any, allowedVisits: number, pmsNo: string): any {
    const startDate = this.model.start_date || this.model.document_date || '';
    const endDate = this.model.end_date || startDate;

    const equipment_info = (this.model.equipment_info || [])
      .filter((item: any) => item.item_id)
      .map((item: any, index: number) => ({
        s_no: (index + 1).toString(),
        item_id: item.item_id,
        item_no: item.item_no || '',
        item_code: item.item_code || '',
        item_name: item.item_name || item.description || '',
        description: item.description || '',
        uom: this.getUomId(item.uom || item.uom_code) || '',
        qty: item.qty || 0,
        remarks: item.remarks || '',
        motor_warranty_period_start_date: item.motor_warranty_period_start_date || 'N/A',
        motor_warranty_period_end_date: item.motor_warranty_period_end_date || 'N/A',
        other_parts_warranty_period_start_date: item.other_parts_warranty_period_start_date || 'N/A',
        other_parts_warranty_period_end_date: item.other_parts_warranty_period_end_date || 'N/A',
        base_type: 'AMC',
        base_id: amcId,
        base_line_id: item.id || ''
      }));

    return {
      id: this.model.pms_id || undefined,
      status: 'Open',
      pms_no: pmsNo,
      document_date: this.model.document_date || '',
      posting_date: this.model.document_date || '',
      invoice_no: this.model.invoice_no || '',
      invoice_date: this.model.invoice_date || '',
      customer_id: this.model.customer_id,
      customer_name: this.model.customer_name,
      contact_person: this.model.contact_person || '',
      mobile_num: this.model.mobile_num || this.model.mobile_number || '',
      email_id: this.model.email_id || '',
      installation_address: this.model.installation_address || this.model.branch_location || '',
      branch_location: this.model.branch_location || this.model.installation_address || '',
      document_id: amcId,
      document_name: 'amc',
      contract_type: this.model.contract_type || '',
      service_type: this.model.service_type || '',
      visits_allowed: allowedVisits,
      start_date: startDate,
      end_date: endDate,
      equipment_info,
      visit_details: this.buildVisitRowsForPms(startDate, allowedVisits)
    };
  }


  // ========== SECTION 10: Modal & Selection Methods ==========
  openAddModal(type: string, index: any = ''): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;
     if (!this.canEdit) return; 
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
      case 'pms_source':
        this.openPmsSourceModal(modalRef, modalOptions);
        break;
      case 'items':
        this.openItemsModal(modalOptions, index);
        break;
         case 'engineer':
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

   private openVisitEngineerModal(index: number, modalOptions: NgbModalOptions) {
    const modalRef = this.mService.open(FindempComponent, { ...modalOptions, size: 'xl' });
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = 'Engineer';
    modalRef.componentInstance.selectedWarehouse.subscribe((emp: any) => {
      if (emp && this.model.visit_details[index]) {
        this.model.visit_details[index].engineer_id = emp.id;
        this.model.visit_details[index].engineer_name = emp.name;
        this.model.visit_details = [...this.model.visit_details];
      }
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

    this.addInput();
     this.applyHeaderWarrantyToNewItems();
  }

  private applyHeaderWarrantyToNewItems(): void {
  const baseDate = this.model.document_date;
  this.model.equipment_info.forEach((item: any) => {
    if (!item.item_no || item.item_no === '') return;
    if (this.model.motor_warranty && !item.motor_warranty) {
      item.motor_warranty = this.model.motor_warranty;
      item.motor_warranty_period_start_date = baseDate;
      item.motor_warranty_period_end_date = this.calculateWarrantyEndDate(this.model.motor_warranty, baseDate);
    }
    if (this.model.other_parts_warranty && !item.other_parts_warranty) {
      item.other_parts_warranty = this.model.other_parts_warranty;
      item.other_parts_warranty_period_start_date = baseDate;
      item.other_parts_warranty_period_end_date = this.calculateWarrantyEndDate(this.model.other_parts_warranty, baseDate);
    }
    if (this.model.consumable_warranty && !item.consumable_warranty) {
      item.consumable_warranty = this.model.consumable_warranty;
    }
  });
  this.updateContractPeriodFromWarranty();
}

  private populateItemData(targetItem: any, sourceItem: any) {
    targetItem.item_no = sourceItem.item_no || sourceItem.code || sourceItem.item_code || '';
    targetItem.item_code = sourceItem.item_code || sourceItem.code || sourceItem.item_no || '';
    targetItem.item_name = sourceItem.item_name || sourceItem.name || sourceItem.description || '';
    targetItem.item_id = sourceItem.item_id || sourceItem.id || '';
    targetItem.description = sourceItem.description || sourceItem.name || '';
    targetItem.uom = this.getUomId(sourceItem.uom_group_id || sourceItem.uom_code || sourceItem.uom) || '';
    targetItem.uom_name = sourceItem.uom_name || '';
    targetItem.motor_warranty_period_end_date = sourceItem.motor_warranty_period_end_date || 'N/A';
    targetItem.other_parts_warranty = sourceItem.other_parts_warranty || null;
    targetItem.other_parts_warranty_period_end_date = sourceItem.other_parts_warranty_period_end_date || 'N/A';
    targetItem.motor_warranty_period_start_date = sourceItem.motor_warranty_period_start_date || 'N/A';
    targetItem.other_parts_warranty_period_start_date = sourceItem.other_parts_warranty_period_start_date || 'N/A';
    targetItem.motor_warranty = sourceItem.motor_warranty || '';
    targetItem.other_parts_warranty = sourceItem.other_parts_warranty || '';
    targetItem.consumable_warranty = sourceItem.consumable_warranty || '';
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
      motor_warranty: '',
      motor_warranty_period_start_date: '',
      motor_warranty_period_end_date: '',
      other_parts_warranty: '',
      other_parts_warranty_period_start_date: '',
      other_parts_warranty_period_end_date: '',
      consumable_warranty: ''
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
    this.other_parts_warranty_period_list.find(p => p.id === id) ||
    this.consumable_warranty_period_list.find(p => p.id === id);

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

private updateContractPeriodFromWarranty(): void {
  if (!this.model.equipment_info || this.model.equipment_info.length === 0) return;

  this.model.start_date = this.model.document_date || this.model.start_date;

  let maxEndDate: Date | null = null;
  this.model.equipment_info.forEach((item: any) => {
    if (!item.item_no || item.item_no === '') return;
    [item.motor_warranty_period_end_date, item.other_parts_warranty_period_end_date].forEach((d: string) => {
      if (d && d !== 'N/A') {
        const parsed = new Date(d);
        if (!isNaN(parsed.getTime()) && (!maxEndDate || parsed > maxEndDate)) {
          maxEndDate = parsed;
        }
      }
    });
  });

  if (maxEndDate) {
    this.model.end_date = this.formatDate(maxEndDate);
  }

  this.checkWarrantyStatusForItems();
}

/** Per-row warranty dropdown (used in the equipment table). */
onWarrantyChange(selectedId: string, index: number, type: string): void {
  const item = this.model.equipment_info[index];
  const isNA = parseInt(selectedId) === 1;
  const baseDate = this.model.document_date;
   
  if (type === 'consumable') {
    item.consumable_warranty = selectedId;
    return;
  }

  const list = type === 'motor' ? this.motor_warranty_period_list : this.other_parts_warranty_period_list;
  const selectedPeriod = list.find(p => p.id === parseInt(selectedId));
  if (!selectedPeriod) return;

  const formattedDate = this.calculateWarrantyEndDate(selectedId, baseDate);
  const startDate = isNA ? 'N/A' : baseDate;
  if (type === 'motor') {
    item.motor_warranty = selectedId;
    item.motor_warranty_period_start_date = startDate;
    item.motor_warranty_period_end_date = formattedDate;
  } else if (type === 'other_parts') {
    item.other_parts_warranty = selectedId;
    item.other_parts_warranty_period_start_date = startDate;
    item.other_parts_warranty_period_end_date = formattedDate;
  }

  this.model.equipment_info = [...this.model.equipment_info];
  this.updateContractPeriodFromWarranty();
}

/** Header-level warranty dropdown — applies to every populated row. */
onWarrantyHeaderChange(selectedId: string, type: string): void {
  const baseDate = this.model.document_date;
    const isNA = parseInt(selectedId) === 1;
  const formattedDate = type !== 'consumable' ? this.calculateWarrantyEndDate(selectedId, baseDate) : '';
   const startDate = isNA ? 'N/A' : baseDate;
  this.model.equipment_info.forEach((item: any) => {
    if (!item.item_no || item.item_no === '') return;
    if (type === 'motor') {
      item.motor_warranty = selectedId;
      item.motor_warranty_period_start_date = startDate;
      item.motor_warranty_period_end_date = formattedDate;
    } else if (type === 'other_parts') {
      item.other_parts_warranty = selectedId;
      item.other_parts_warranty_period_start_date = startDate;
      item.other_parts_warranty_period_end_date = formattedDate;
    } else if (type === 'consumable') {
      item.consumable_warranty = selectedId;
    }
  });

  this.model.equipment_info = [...this.model.equipment_info];
  this.updateContractPeriodFromWarranty();
}

/** Bound to the header dropdowns' (ngModelChange). Confirms, then applies. */
onHeaderWarrantyChange(type: string): void {
  if (!this.canEdit) return;
  const selectedId = type === 'motor' ? this.model.motor_warranty
    : type === 'other_parts' ? this.model.other_parts_warranty
    : this.model.consumable_warranty;

  if (!selectedId) return;

  this.alertService.showConfirm(
    'Apply Warranty to All Items?',
    'Do you want to apply the selected header warranty to all existing line items?'
  ).then((result) => {
    if (result.isConfirmed) {
      this.onWarrantyHeaderChange(selectedId, type);
      this.toastr.success('Warranty applied to all line items');
    }
  });
}

/** Recalculates item + contract dates when Document Date changes. */
onDocumentDateChange(): void {
  if (!this.canEdit) return;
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
  this.regenerateInstallmentDates();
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

  private openPmsSourceModal(modalRef: any, modalOptions: NgbModalOptions) {
    // A PMS already turned into an AMC isn't a valid source for another one —
    // fetch which PMS ids are already used before opening the picker so it
    // can exclude them.
    this.apiService.get('service-amc/getUsedSourcePmsIds').subscribe({
      next: (res: any) => this.doOpenPmsSourceModal(modalOptions, res?.data || []),
      error: () => this.doOpenPmsSourceModal(modalOptions, [])
    });
  }

  private doOpenPmsSourceModal(modalOptions: NgbModalOptions, excludeIds: any[]): void {
    const modalRef = this.mService.open(FindPmsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;

    if (this.model.customer_id) {
      modalRef.componentInstance.customer_id = this.model.customer_id;
    }

    modalRef.componentInstance.status = 'Closed';
    modalRef.componentInstance.selection_type = 'Single';
    modalRef.componentInstance.exclude_ids = excludeIds;

    modalRef.componentInstance.selectedPMS.subscribe((pms: any) => {
      const source = Array.isArray(pms) ? pms[0] : pms;
      if (source) {
        this.loadPmsDetails(source);
      }
      modalRef.close();
    });
  }



  // ========== SECTION 11: Data Loading Methods ==========
  loadCustomerDetails(customer: any) {
    // Header fields
    this.model.customer = customer;
    this.model.customer_id = customer.id;
    this.model.customer_name = customer.name;

    // Auto-fill header fields (these are the ones user sees)
    this.model.branch_location = customer.branch || '';
    this.model.contact_person = customer.contact_person || '';
    this.model.mobile_number = customer.phone || '';
    this.model.email_id = customer.email || '';

    // Auto-fill customer_details tab
    this.model.customer_details.branch_location = customer.branch || '';
    this.model.customer_details.contact_person = customer.contact_person || '';
    this.model.customer_details.mobile_number = customer.phone || '';
    this.model.customer_details.email_id = customer.email || '';
  }

  /** AMC "Copy From" -> PMS: pull header fields and equipment rows from the source PMS. */
  loadPmsDetails(pms: any): void {
    if (!pms) return;
    console.log('Loading PMS:', pms);

    this.copiedFromDocument = true;
    // Kept separate from this.model.pms_id, which is a *different* thing:
    // the PMS this AMC itself auto-creates/owns on save (see syncPms). If we
    // reused pms_id here for "the source PMS copied from", syncPms would
    // overwrite that unrelated source PMS instead of creating a new one.
    this.model.source_pms_id = pms.id;
    this.model.source_pms_no = pms.pms_no || '';
    this.model.invoice_no = pms.invoice_no || '';
    this.model.invoice_date = (pms.invoice_date || '').toString().slice(0, 10);

    if (pms.customer) {
      this.model.customer = pms.customer;
      this.model.customer_id = pms.customer.id;
      this.model.customer_name = pms.customer.name || '';
    } else if (pms.customer_id) {
      this.model.customer_id = pms.customer_id;
      this.model.customer_name = pms.customer_name || '';
    }

    const defaultContact = pms.customer?.contactPersons?.find(
      (p: any) => p.is_default === 1,
    ) || pms.customer?.contactPersons?.[0];

    if (pms.contact_person || defaultContact) {
      this.model.contact_person = pms.contact_person || defaultContact?.contact_person || '';
    }
    if (pms.mobile_num || pms.customer?.mobile || defaultContact?.mobile) {
      this.model.mobile_number = pms.mobile_num || pms.customer?.mobile || defaultContact?.mobile;
    }
    if (pms.email_id || pms.customer?.email || defaultContact?.email) {
      this.model.email_id = pms.email_id || pms.customer?.email || defaultContact?.email;
    }

    this.model.branch_location = pms.branch_location || pms.installation_address || this.model.branch_location;
    this.model.contract_type = pms.contract_type || this.model.contract_type;
    this.model.service_type = pms.service_type || this.model.service_type;
    this.model.start_date = pms.start_date || this.model.start_date;
    this.model.end_date = pms.end_date || this.model.end_date;
    this.model.visits_allowed = pms.visits_allowed || this.model.visits_allowed;

    if (pms.equipment_info?.length > 0) {
      this.loadPmsItems(pms.equipment_info, pms.id);
    }

    this.toastr.success('PMS loaded successfully', 'Success');
  }

  private loadPmsItems(items: any[], pmsId: any): void {
    this.model.equipment_info = [];

    (items || []).filter((i: any) => i.item_no).forEach((item: any, index: number) => {
      const equipmentItem = {
        id: '',
        s_no: (index + 1).toString(),
        item_id: item.item_id || '',
        item_no: item.item_no || '',
        item_code: item.item_code || '',
        item_name: item.item_name || item.description || '',
        description: item.description || '',
        uom: this.getUomId(item.uom ?? item.uom_id ?? item.uom_code) || '',
        uom_name: item.uom_name ?? item.uom_code ?? '',
        so_qty: item.qty ?? item.so_qty ?? item.invoice_qty ?? '',
        qty: item.qty ?? item.so_qty ?? item.invoice_qty ?? '',
        installed_qty: item.qty ?? item.so_qty ?? item.invoice_qty ?? '',
        remarks: item.remarks || '',
        is_deleted: false,
        motor_warranty_period_start_date: item.motor_warranty_period_start_date || 'N/A',
        motor_warranty_period_end_date: item.motor_warranty_period_end_date || 'N/A',
        motor_warranty_type: item.motor_warranty_type || '',
        other_parts_warranty_period_start_date: item.other_parts_warranty_period_start_date || 'N/A',
        other_parts_warranty_period_end_date: item.other_parts_warranty_period_end_date || 'N/A',
        other_parts_warranty_type: item.other_parts_warranty_type || '',
        warranty_days_remaining: 0,
        is_in_warranty: false,
        item_cost: item.item_cost || 0,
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
        base_type: 'PMS',
        base_id: pmsId,
        base_line_id: item.id,
      };

      this.model.equipment_info.push(equipmentItem);
    });

    this.checkWarrantyStatusForItems();
    this.addInput();
  }

  loadInstallationCompletionDetails(completion: any) {
    console.log("Loading installation completion:", completion);

    if (!completion) return;


    this.model.installation_completion_id = completion.id;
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

  private loadCompletionItems(items: any[]) {

    this.model.equipment_info = [];

    items.forEach((item: any, index: number) => {
      console.log('Processing item with warranty:', item);

      // const motorWarrantyStart = item.motor_warranty_period_start_date || '';
      // const motorWarrantyEnd = item.motor_warranty_period_end_date || '';
      // const otherPartsWarrantyStart = item.other_parts_warranty_period_start_date || '';
      // const otherPartsWarrantyEnd = item.other_parts_warranty_period_end_date || '';

      const motorWarrantyStart = '';
      const motorWarrantyEnd = '';
      const otherPartsWarrantyStart = '';
      const otherPartsWarrantyEnd = '';
      const equipmentItem = {
        id: '',
        s_no: (index + 1).toString(),
        item_id: item.item_id || item.item?.item_id || item.id || '',
        item_no: item.item_no || item.item?.item_no || '',
        item_code: item.item_code || item.item?.item_code || '',
        item_name: item.item_name || item.name || item.description || '',
        description: item.description || item.item?.description || '',
        uom: this.getUomId(item.uom_code || item.item?.uom_code) || '',
        uom_name:item.uom_name || '',
        so_qty: item.so_qty || '',
        qty: item.invoice_qty || '',
        installed_qty: item.installed_qty || '',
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


  onContractPeriodChange() {
    if (!this.model.equipment_info || this.model.equipment_info.length === 0) {
      return;
    }

    this.model.equipment_info.forEach((item: any) => {
      // skip the trailing blank row that hasn't been assigned an item yet
      if (item.item_no && item.item_no !== '') {
        item.motor_warranty_period_start_date = this.model.start_date || 'N/A';
        item.motor_warranty_period_end_date = this.model.end_date || 'N/A';
        item.other_parts_warranty_period_start_date = this.model.start_date || 'N/A';
        item.other_parts_warranty_period_end_date = this.model.end_date || 'N/A';
      }
    });

    // trigger change detection for the *ngFor since these are nested object mutations
    this.model.equipment_info = [...this.model.equipment_info];

    // optional: keep warranty_type flags (in/out of warranty) in sync too
    this.checkWarrantyStatusForItems();
  }

  checkWarrantyStatusForItems() {
    if (!this.model.equipment_info || this.model.equipment_info.length === 0) {
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // An AMC held 'Pending' by an overdue, unpaid installment shows every
    // item as out of warranty, regardless of the warranty end date — paying
    // up (which flips the AMC back to 'Open') is what restores it, not time.
    const heldPending = this.model.status === 'Pending';

    this.model.equipment_info.forEach((item: any) => {
      if (!item.item_no || item.item_no === '') {
        return;
      }

      if (heldPending) {
        item.motor_warranty_type = '2';
        item.other_parts_warranty_type = '2';
        return;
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
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'service-amc');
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
get taxAmount(): number {
  const v = Number(this.model?.contract_value) || 0;
  const p = Number(this.model?.tax_rate_id) || 0;
  return (v * p) / 100;
}

// calculateTotalAmount(): void {
//   const contractValue = Number(this.model?.commercial_payment?.contract_value) || 0;
//   const gstPercentage = Number(this.model?.commercial_payment?.gst_percentage) || 0;
//   const gstAmount = (contractValue * gstPercentage) / 100;
//   this.model.commercial_payment.total_contract_amount = +(contractValue + gstAmount).toFixed(2);
// }
// get selectedTaxRate(): number {
//   const rate = this.tax_rates_list?.find((r: any) => r.id == this.model.tax_rate_id);
//   return rate ? Number(rate.rate) : 0;
// }
onTaxRateChange(event: any): void {
  const selectedId = event.target.value;
  const matched = this.tax_rates_list.find(t => t.id == selectedId);
  this.model.tax_rate_id = selectedId;
  this.selectedTaxRate = matched ? matched.rate : 0;
  this.model.tax_rate_id = this.selectedTaxRate;
  this.calculateTotalAmount();
}

calculateTotalAmount(): void {
  const contractValue = Number(this.model?.contract_value) || 0;
  const gstPercentage = this.selectedTaxRate || Number(this.model?.tax_rate_id) || 0;

  this.model.tax_rate_id = gstPercentage;

  const gstAmount = +((contractValue * gstPercentage) / 100).toFixed(2);
  this.model.tax_amount = gstAmount;
  this.model.total_contract_amount = +(contractValue + gstAmount).toFixed(2);
  this.splitAmount(this.model.installment_details?.length || 0);
}

  // ========== SECTION 13b: Installment History ==========
  /** Builds installment_details rows for "No of Installments", keeping any rows a user already edited. */
  onNoOfInstallmentsChange(): void {
    if (!this.canEdit) return;
    const count = Math.max(0, Math.floor(Number(this.model.no_of_installments) || 0));
    this.model.no_of_installments = count;

    if (!count) {
      this.model.installment_details = [];
      return;
    }

    const existing = this.model.installment_details || [];
    const baseDate = this.model.document_date || this.formatDate(new Date());
    const dates = this.buildInstallmentDates(count, baseDate);

    // The date is always re-derived from the Document Date + current count —
    // never kept from a prior row, or it can go stale (e.g. still reflect an
    // earlier count) and two rows can end up landing on the same date. Only
    // the payment-side fields (and the row's own id, so saving updates it
    // instead of inserting a duplicate) carry over from an existing row.
    const rows = [];
    for (let i = 0; i < count; i++) {
      const prior = existing[i];
      rows.push({
        id: prior?.id,
        installment_date: dates[i],
        payment_date: prior?.payment_date || '',
        amount_to_be_paid: 0,
        amount_paid: prior?.amount_paid || 0,
        payment_status: prior?.payment_status || 'Pending',
        incoming_payment_id: prior?.incoming_payment_id || null,
        incoming_payment_no: prior?.incoming_payment_no || ''
      });
    }
    this.model.installment_details = rows;
    this.splitAmount(count);
  }

  /** Spaces installments evenly across a year from the Document Date — e.g. 4 installments land 3, 6, 9, 12 months out. */
  private buildInstallmentDates(count: number, baseDateStr: string): string[] {
    const base = new Date(baseDateStr);
    const dates: string[] = [];
    for (let i = 1; i <= count; i++) {
      const totalMonths = (12 * i) / count;
      const d = new Date(base);
      d.setUTCMonth(d.getUTCMonth() + Math.round(totalMonths));
      dates.push(this.formatDate(d));
    }
    return dates;
  }

  /** Re-spaces existing installment dates from the Document Date whenever it changes (amounts/paid status untouched). */
  private regenerateInstallmentDates(): void {
    const rows = this.model.installment_details;
    if (!rows?.length) return;
    const baseDate = this.model.document_date || this.formatDate(new Date());
    const dates = this.buildInstallmentDates(rows.length, baseDate);
    rows.forEach((row: any, i: number) => { row.installment_date = dates[i]; });
    this.model.installment_details = [...rows];
  }

  /** Splits the Total (contract value + tax) evenly across the installment rows; last row absorbs the rounding remainder. */
  private splitAmount(count: number): void {
    if (!count || !this.model.installment_details?.length) return;
    const total = Number(this.model.total_contract_amount) || 0;
    const base = Math.floor((total / count) * 100) / 100;
    let allocated = 0;

    this.model.installment_details.forEach((row: any, idx: number) => {
      if (idx === count - 1) {
        row.amount_to_be_paid = +(total - allocated).toFixed(2);
      } else {
        row.amount_to_be_paid = base;
        allocated = +(allocated + base).toFixed(2);
      }
      row.payment_status = this.computeInstallmentStatus(row);
    });
    this.model.installment_details = [...this.model.installment_details];
  }

  deleteInstallment(index: number): void {
    if (!this.canEdit) return;
    this.model.installment_details.splice(index, 1);
    this.model.no_of_installments = this.model.installment_details.length;
    this.model.installment_details = [...this.model.installment_details];
  }

  /** Pending (nothing paid) / Partial (part-paid) / Paid (fully paid) — derived from the two amount columns. */
  private computeInstallmentStatus(row: any): string {
    const due = Number(row.amount_to_be_paid) || 0;
    const paid = Number(row.amount_paid) || 0;
    if (paid <= 0) return 'Pending';
    if (paid >= due && due > 0) return 'Paid';
    return 'Partial';
  }

  /**
   * When a row's "Amount To Be Paid" is hand-edited, keep the schedule
   * consistent: cap the running total at the AMC Total (clamping this row
   * if it would be exceeded) and spread whatever remains evenly across the
   * rows that come after it.
   */
  onAmountToBePaidChange(index: number): void {
    if (!this.canEdit) return;
    const rows = this.model.installment_details;
    if (!rows?.length) return;

    const total = Number(this.model.total_contract_amount) || 0;

    let sumThroughEdited = 0;
    for (let i = 0; i <= index; i++) {
      sumThroughEdited += Number(rows[i].amount_to_be_paid) || 0;
    }

    if (sumThroughEdited > total) {
      const sumBeforeEdited = sumThroughEdited - (Number(rows[index].amount_to_be_paid) || 0);
      rows[index].amount_to_be_paid = Math.max(0, +(total - sumBeforeEdited).toFixed(2));
      this.toastr.warning('Amount To Be Paid cannot make the installment total exceed the AMC Total.', 'Adjusted');
      sumThroughEdited = total;
    }

    const remainingRowCount = rows.length - (index + 1);
    if (remainingRowCount > 0) {
      const remainingAmount = +(total - sumThroughEdited).toFixed(2);
      const base = Math.floor((remainingAmount / remainingRowCount) * 100) / 100;
      let allocated = 0;
      for (let i = index + 1; i < rows.length; i++) {
        if (i === rows.length - 1) {
          rows[i].amount_to_be_paid = +(remainingAmount - allocated).toFixed(2);
        } else {
          rows[i].amount_to_be_paid = base;
          allocated = +(allocated + base).toFixed(2);
        }
        rows[i].payment_status = this.computeInstallmentStatus(rows[i]);
      }
    }

    rows[index].payment_status = this.computeInstallmentStatus(rows[index]);
    this.model.installment_details = [...rows];
  }

  /** Opens the Incoming Payment this installment was settled against (once the full payment-linking flow records one). */
  viewIncomingPayment(incoming_payment_id: any): void {
    if (!incoming_payment_id) return;
    this.modalService.viewDocument('Incoming Payment', incoming_payment_id);
  }

  get installmentTotalToBePaid(): number {
    return (this.model.installment_details || [])
      .reduce((sum: number, r: any) => sum + (Number(r.amount_to_be_paid) || 0), 0);
  }

  get installmentTotalPaid(): number {
    return (this.model.installment_details || [])
      .reduce((sum: number, r: any) => sum + (Number(r.amount_paid) || 0), 0);
  }
   private recalculateTotals(): void {
    const amount = parseFloat(this.model.amount) || 0;
    const taxPct = parseFloat(this.selectedTaxRate as any) || 0;
    const taxAmount = parseFloat(((amount * taxPct) / 100).toFixed(2));
    const roundOff = parseFloat(this.model.round_off) || 0;

    this.model.tax_percentage = taxPct;
    this.model.tax_amount = taxAmount;
    this.model.total = parseFloat((amount + taxAmount + roundOff).toFixed(2));

    // Whenever the total changes, regenerate the schedule so it can never
    // silently drift out of sync with the invoice total. Any manual edits
    // made to individual installment amounts are intentionally overwritten
    // here — that's the trade-off for guaranteeing the totals always match.
   
  }
viewDocument(journal_id: any) {
  this.modalService.viewDocument('Journal Entry', journal_id);
}

  // ========== SECTION 14: Context Menu Handlers ==========
  onOptionSelected(data: any): void {
    const option = data.option;

    switch (option.action) {
      case 'cancel':
        // Cancelling an AMC reverses its journal entry (same journal_id,
        // debit/credit swapped) server-side, so a reason is required.
        this.modalService.cancelEntryWithReason(this, "service-amc", this.model.id, () => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "service-amc", this.model.id, (updatedList) => { });
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("service_amc", this.model.id, "service");
        break;
    }
  }

  viewLogs(): void {
    this.modalService.viewDocumentLog('service-amc', this.model.id);
  }

  // ========== SECTION 15: Navigation Methods ==========
 back() {
  if (this.modalRef) { this.modalRef.close(); return; }
  this.tabService.back('service/service-amc', this.tabId);
}

  send() {
    this.ngForm.onSubmit(undefined);
  }

  // ========== SECTION 16: Icon Button Methods ==========
  findRecord() {
    this.title = "View Service Contract";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-amc');
  }

  addNewRecord() {
    this.title = "Add Service Contract";
    this.iconButtonService.addNewRecord('service-amc', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.previousRecord(this.model.id, 'service-amc');
  }

  nextRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.nextRecord(this.model.id, 'service-amc');
  }

  firstRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.firstRecord('service-amc', this.model.id);
  }

  async lastRecord() {
    this.title = "View Service Contract";
    await this.iconButtonService.lastRecord(this.model.id, 'service-amc');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-amc');
  }

  async duplicateRecord() {
    this.title = "Add Service Contract";
    await this.iconButtonService.duplicateRecord('service-amc', this.model);
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_contract');
  }
}