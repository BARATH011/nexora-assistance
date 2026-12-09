// add-service-call.component.ts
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
  ChangeDetectorRef,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgForm, FormBuilder, FormGroup } from '@angular/forms';
import { Subscription } from 'rxjs';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { DecimalPipe } from '@angular/common';

// Services
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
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
import { FindInstallCompletionComponent } from '../../install-completion/find-install-completion/find-install-completion.component';
import { SpareItemsModalComponent } from '../spare-items-modal/spare-items-modal.component';
// Pipes
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';

import { FindPmsComponent } from '../../pms/find-pms/find-pms.component';
// Config
import { DattaConfig } from 'src/app/app-config';
import { FindServiceContractComponent } from '../../service-contract/find-service-contract/find-service-contract.component';
import { CopyToService, CopyToOption } from 'src/app/_services/copy-to.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AddserviceinvoiceComponent } from '../../service-invoice/add-service-invoice/add-service-invoice.component';
import { AddSpareDeliveryComponent } from '../../spare-delivery/add-spare-delivery/add-spare-delivery.component';

@Component({
  selector: 'app-add-service-call',
  templateUrl: './add-service-call.component.html',
  styleUrls: ['./add-service-call.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe],
})
export class AddServiceCallComponent {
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
  EDITABLE = ['Open', 'Pending'];

  // ==================== COMPONENT CONFIGURATION ====================
  buttonConfig = { name: 'Back', onclickevent: () => this.back() };

  warranty_type_list: any = [
    { id: 1, name: 'In Warranty' },
    { id: 2, name: 'Out Warranty' }
    // { id: 3, name: '1 Year' },
    // { id: 4, name: '2 Year' },
    // { id: 5, name: '3 Year' },
    // { id: 6, name: '4 Year' },
    // { id: 7, name: '5 Year' }
  ];
  spare_request_list: any = [
    { id: 1, name: 'Yes' },
    { id: 2, name: 'No' }
  ];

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

  // ==================== MODEL & STATE ====================
  model: any = {
    status: 'Open',
    service_call_num: '',
    service_call_date: new Date().toISOString().slice(0, 10),
    owner_id: null,
    owner: { last_name: '', first_name: '' },

    // HEADER Customer fields (fixed)
    customer_id: '',
    customer: null,
    customer_name: '',
    branch_location: '',
    contact_person: '',
    mobile_num: '',
    email_id: '',

    // Service Call Information (right column)
    call_type: 'Breakdown',
    priority: '',
    call_status: 'Open',
    pms_no: '',
    contract_type: '',
    contract_status: '',

    // Team Information (bottom section)

    assigned_engineer_id: '',
    assigned_engineer_name: '',
    team_size: 0,
    support_team: '',


    // EQUIPMENT INFORMATION TAB - Array of objects (like items)
    equipment_info: [{
      id: '',
      s_no: '1',
      item_no: '',
      item_id: '',
      item_code: '',
      description: '',
      item_name: '',
      uom: '',
      so_qty: '',
      invoice_qty: '',
      remarks: '',
      is_deleted: false
    }],

    // CSR DAYS TAB - Array of multi-day visit rows
    csr_days: [],

    // ATTACHMENTS TAB
    attachments: {
      attachments_list: []
    }
  };

  // ==================== COMPONENT STATE VARIABLES ====================
  inputValue: string = '';
  isReadOnly: boolean = true;
  print_flg: boolean;
  loading = false;
  returnUrl: string | undefined;
  errors: Array<string> = [];
  fileExt: string = 'JPG, GIF, PNG, PDF';
  maxFiles: number = 5;
  maxSize: number = 5;
  editMode: boolean = false;
  searchIconActive: boolean;
  current_date = new Date();
  contractSearchIconActive: boolean;
  id: any;
  btnName: any;
  // is_disabled: boolean = false;
  itemsToDelete: any[] = [];
  csrDaysToDelete: any[] = [];
  private subscription: Subscription;
  copiedFromDocument = false;

  // ==================== LISTS & DROPDOWN DATA ====================
  customer_list: any = [];
  branch_list: any = [];
  item_list: any = [];
  uom_list: any = [];
  contact_person_list: any = [];
  engineer_list: any = [];
  support_team_list: any = [];

  // Dropdown options
  callTypes = ['Breakdown', 'Preventive'];
  priorities = ['Low', 'Medium', 'High', 'Urgent'];
  callStatuses = ['Open', 'Assigned', 'In-progress', 'On Hold', 'Closed'];
  contractTypes = ['Standard', 'Premium', 'Custom'];
  contractStatuses = ['Active', 'Inactive', 'Expired', 'Pending'];

  // ==================== USER & CONFIG DATA ====================
  fileUrl = DattaConfig.fileUrl;
  types = 'service_call';
  login_user: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;
  private readonly DEFAULT_MOTOR_WARRANTY_MONTHS = 12;
  private readonly DEFAULT_OTHER_PARTS_WARRANTY_MONTHS = 12;
  readonly MAX_INVOICE_DATE = '2026-05-31';

  // ==================== FORM ====================
  serviceCallForm!: FormGroup;

  // ==================== CONSTRUCTOR & DEPENDENCY INJECTION ====================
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
    private cdr: ChangeDetectorRef,
    private copyToService: CopyToService,
    private userAccessService: UserAccessService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.login_user = this.userService.getEmpDetails();
  }

  // ==================== LIFECYCLE HOOKS ====================
  ngOnInit() {
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.initializeForm();
    if (this.modalRef && this.itemId) {
      this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
    }
    this.buildCopyToOptions();
    this.consumeCopyToSeed();
  }

  // ==================== COPY TO (consumed when opened from another document) ====================
  private consumeCopyToSeed(): void {
    const seed = this.copyToService.consume('installcompletion_to_servicecall');
    if (!seed) return;

    this.apiService.get('installation-completion/' + seed.sourceId).subscribe({
      next: (data: any) => {
        if (data?.data) this.loadInstallationCompletionDetails(data.data);
      },
      error: () => this.toastr.error('Failed to load Installation Completion details', 'Error')
    });
  }

  get copyToOptions(): CopyToOption[] {
    const options: CopyToOption[] = [];
    // Service Invoice only makes sense when this call actually requires one,
    // and only offered if the user has Add access on the Service Invoice screen
    if (this.model.service_invoice === '1' && this.userAccessService.canAddTo('Service Invoice')) {
      options.push({ label: 'Service Invoice', icon: 'feather icon-file-text', action: 'service_invoice' });
    }
    if (this.userAccessService.canAddTo('Spare Delivery')) {
      options.push({ label: 'Spare Delivery', icon: 'feather icon-truck', action: 'spare_delivery' });
    }
    return options;
  }

  copyToOptionList: CopyToOption[] = [];

  private buildCopyToOptions(): void {
    const options: CopyToOption[] = [];
    if (this.model.service_invoice === '1' && this.userAccessService.canAddTo('Service Invoice')) {
      options.push({ label: 'Service Invoice', icon: 'feather icon-file-text', action: 'service_invoice' });
    }
    if (this.userAccessService.canAddTo('Spare Delivery')) {
      options.push({ label: 'Spare Delivery', icon: 'feather icon-truck', action: 'spare_delivery' });
    }
    this.copyToOptionList = options;
  }

  onCopyTo(action: string): void {
    switch (action) {
      case 'service_invoice': this.copyToServiceInvoice(); break;
      case 'spare_delivery': this.copyToSpareDelivery(); break;
    }
  }

  private confirmAndCopyTo(flowKey: string, targetLabel: string, title: string, compref: any, redirectUrl: string): void {
    if (!this.model.id) {
      this.toastr.warning('Save the Service Call before copying.', 'Not Saved');
      return;
    }
    if (!this.model.customer_id) {
      this.toastr.warning('Please select a Customer before copying.', 'No Customer');
      return;
    }

    this.alertService.showConfirm(
      `Copy to ${targetLabel}`,
      `Copy Service Call #${this.model.service_call_num} to a new ${targetLabel}?`
    ).then((result) => {
      if (!result.isConfirmed) return;

      this.copyToService.set({
        flowKey,
        sourceId: this.model.id,
        sourceDocNo: this.model.service_call_num
      });

      const menuId = this.userAccessService.getMenuIdByTitle(targetLabel);
      this.tabService.changeMenuType(title, compref, redirectUrl, 0, menuId);
      setTimeout(() => {
        this.tabService.closeTab(this.tabId);
      }, 300);
    });
  }

  copyToServiceInvoice(): void {
    this.confirmAndCopyTo('servicecall_to_serviceinvoice', 'Service Invoice', 'Add Service Invoice', AddserviceinvoiceComponent, 'service/service-invoice/add');
  }

  copyToSpareDelivery(): void {
    this.confirmAndCopyTo('servicecall_to_sparedelivery', 'Spare Delivery', 'Add Spare Delivery', AddSpareDeliveryComponent, 'service/spare-delivery/add');
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] && this.itemId && !this.modalRef) {
      this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
    }
  }

  setupViewMode(itemId: number) {
    this.editMode = true;
    this.viewMode = true;
    this.title = 'View CSR';
    this.getItemData(itemId);
  }

  ngOnDestroy() {
    if (this.subscription) this.subscription.unsubscribe();
  }

  get canEdit(): boolean {
    return !this.viewMode && this.EDITABLE.includes(this.model.status);
  }
  get is_disabled(): boolean {
    return !this.canEdit;
  }

  // ==================== INITIALIZATION METHODS ====================
  private initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data && !this.viewMode) {     // ignore First/Next/Prev from the tab behind the modal
        this.model = data;
        this.initializeContextMenus();
      }
    });
  }

  get invoiceLocked(): boolean {
    return !this.canEdit || this.copiedFromDocument;
  }

  private addMonths(dateStr: string, months: number): string {
    const d = new Date(dateStr);               // yyyy-MM-dd is parsed as UTC
    const day = d.getUTCDate();
    d.setUTCMonth(d.getUTCMonth() + months);
    if (d.getUTCDate() !== day) d.setUTCDate(0); // e.g. 31 Jan + 1 month -> end of Feb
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
    const motorMonths = Number(item.motor_warranty_months) || this.DEFAULT_MOTOR_WARRANTY_MONTHS;
    const otherMonths = Number(item.other_parts_warranty_months) || this.DEFAULT_OTHER_PARTS_WARRANTY_MONTHS;

    // Motor warranty only applies to items in sub group 3 1/131/136.
    if (item.sub_group_3_id === 1 || item.sub_group_3_id === 131 || item.sub_group_3_id === 136) {
      item.motor_warranty_period_start_date = this.model.invoice_date;
      item.motor_warranty_period_end_date = this.addMonths(this.model.invoice_date, motorMonths);
    } else {
      item.motor_warranty_period_start_date = null;
      item.motor_warranty_period_end_date = null;
    }
    item.other_parts_warranty_period_start_date = this.model.invoice_date;
    item.other_parts_warranty_period_end_date = this.addMonths(this.model.invoice_date, otherMonths);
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

  onInvoiceDateChange() {
    if (this.copiedFromDocument) return;
    if (this.model.invoice_date && this.model.invoice_date > this.MAX_INVOICE_DATE) {
      this.toastr.warning('Invoice Date cannot be after 31-May-2026.', 'Invalid Date');
      this.model.invoice_date = '';
    }
    (this.model.equipment_info || []).forEach((i: any) => this.applyInvoiceWarranty(i));
    this.checkWarrantyStatusForItems();
    this.ensureSubGroup3Ids();
    this.model.equipment_info = [...this.model.equipment_info];
  }

  private initializeForm() {
    this.serviceCallForm = this.fb.group({
      service_call_date: [''],
      branch_id: [''],
    });
  }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1(
      'service_call',
      this.model,
    );
    this.contextMainMenuOptions =
      this.contextMenuService.getContextMenuOptions1(
        'service_call',
        this.model,
      );
  }

  // ==================== MODE SETUP METHODS ====================
  setupAddMode() {
    // this.is_disabled = false;
    this.btnName = 'Save';
    this.getNextItem();
    this.editMode = true;

    this.model = {
      status: 'Open',
      service_call_num: '',
      service_call_date: this.current_date.toISOString().slice(0, 10),
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },

      // HEADER Customer fields
      customer_id: '',
      customer: null,
      customer_name: '',
      branch_location: '',
      contact_person: '',
      mobile_num: '',
      email_id: '',

      // Service Call Information
      call_type: 'Breakdown',
      priority: '',
      call_status: 'Open',
      pms_no: '',
      contract_type: '',
      contract_status: '',


      assigned_engineer_id: '',
      assigned_engineer_name: '',
      team_size: 0,
      support_team: '',


      // Equipment Information Tab - Array
      equipment_info: [{
        id: '',
        s_no: '1',
        item_no: '',
        item_id: '',
        item_code: '',
        description: '',
        uom: '',
        so_qty: '',
        invoice_qty: '',
        remarks: '',
        is_deleted: false
      }],

      // CSR Days Tab
      csr_days: [],

      // Attachments Tab
      attachments: {
        attachments_list: []
      }
    };

    this.csrDaysToDelete = [];
    this.initCsrDayRows();

    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }


  setupEditMode(itemId: number) {
    this.editMode = true;
    this.btnName = 'Update';
    this.getItemData(itemId);
  }

  // ==================== DATA FETCHING METHODS ====================
  private getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe((data) => {
      const dataList = data.data;
      this.uom_list = dataList?.uom_list;
      this.item_list = dataList?.item_list;
      this.branch_list = dataList?.userbranch_list;
      this.engineer_list = dataList?.engineer_list;
      this.support_team_list = dataList?.support_team_list;
    });
  }

  private getItemData(itemId: number) {
    this.apiService.get('service-call/' + itemId).subscribe((data) => {
      const responseData = data.data;

      // Map the response to match our model structure
      this.model = {
        id: responseData.id,
        status: responseData.status || 'Open',
        service_call_num: responseData.service_call_num || '',
        service_call_date: responseData.service_call_date || this.current_date.toISOString().slice(0, 10),
        owner_id: responseData.owner_id || this.login_user.id,
        owner: responseData.owner || this.login_user || { last_name: '', first_name: '' },
        service_invoice: responseData.service_invoice || '',

        // HEADER Customer fields
        customer_id: responseData.customer_id || '',
        customer: responseData.customer || null,
        customer_name: responseData.customer_name || '',
        branch_location: responseData.branch_location || '',
        contact_person: responseData.contact_person || '',
        mobile_num: responseData.mobile_num || '',
        email_id: responseData.email_id || '',
        pms_no: responseData.pms_no || '',
        invoice_no: responseData.invoice_no || '',
        // Service Call Information
        call_type: responseData.call_type || 'Breakdown',
        priority: responseData.priority || '',
        call_status: responseData.call_status || 'Open',
        spare_delivery_status: responseData.spare_delivery_status || '',
        contract_type: responseData.contract_type || '',
        contract_name: responseData.contract_name || '',
        contract_status: responseData.contract_status || '',
        journal_id: responseData.journal_id || null,
        journal_no: responseData.journal_no || '',
        invoice_date: responseData.invoice_date || '',

        assigned_engineer_id: responseData.assigned_engineer_id || '',
        assigned_engineer_name: responseData.assigned_engineer_name || '',
        team_size: responseData.team_size || 0,
        support_team: responseData.support_team || '',
        remarks: responseData.remarks || '',
        cancel_reason: responseData.cancel_reason || '',


        // Equipment Information Tab
        equipment_info: responseData.equipment_info || responseData.items || [{
          id: '',
          s_no: '1',
          item_no: '',
          item_id: '',
          item_code: '',
          description: '',
          item_name: '',
          uom: '',
          so_qty: '',
          invoice_qty: '',
          remarks: '',
          is_deleted: false
        }],

        // CSR Days Tab
        csr_days: responseData.csr_days || [],

        // Attachments Tab
        attachments: responseData.attachments || {
          attachments_list: responseData.attachments_list || []
        }
      };

      // Remove old fields if they exist
      delete this.model.assigned_engineer_id;
      delete this.model.assigned_engineer_name;
      delete this.model.team_size;
      delete this.model.support_team;
      delete this.model.items;
      delete this.model.attachments_list;
      this.copiedFromDocument = !!(responseData.pms_no ||
        (this.model.equipment_info || []).some((i: any) => i.base_id));
      // Back-compat: older rows may carry only one of the two legacy flags.
      (this.model.equipment_info || []).forEach((item: any) => {
        if (item.spare_request === undefined) {
          item.spare_request = (item.motor_Spare_request == 1 || item.motor_Spare_request == '1' ||
            item.other_parts_Spare_request == 1 || item.other_parts_Spare_request == '1') ? 1 : 0;
        }
      });
      this.addInput();
      this.csrDaysToDelete = [];
      this.initCsrDayRows();
      this.initializeContextMenus();
      this.buildCopyToOptions();
    });
  }

  private getNextItem() {
    this.apiService
      .post('documentnumbering/getNextItem', {
        code_type: this.model.branch_id,
        menu_id: this.menuId,
      })
      .subscribe((data) => {
        if (data.data != '') {
          this.model.service_call_num = data.data;
        } else {
          this.model.service_call_num = '';
          this.alertService.showAlert(
            'Warning!',
            'Please set the Document number format.',
            'warning',
          );
        }
      });
  }

  // ==================== FORM & ITEM MANAGEMENT METHODS ====================


  onInputChange(event: any, index: number, field: string) {
    const inputValue = event?.target?.value || '';
    this.model.items[index][field] = inputValue;
  }

  get activeItems() {
    const active = this.model.items?.filter((i) => !i.is_deleted) || [];
    const hasEmptyRow = active.some(
      (item) => !item.model || item.model === '',
    );

    if (!hasEmptyRow) {
      const nextSNo = active.length + 1;
      active.push({
        id: '',
        s_no: nextSNo.toString(),
        model: '',
        item_id: '',
        item_code: '',
        description: '',
        uom: '',
        so_qty: '',
        invoice_qty: '',
        remarks: '',
        is_deleted: false,
      });
    }

    return active;
  }

  // ==================== CUSTOMER HANDLING METHODS ====================
  /** Default customer address: default shipping address, else first shipping, else default/first billing address. */
  private getDefaultCustomerAddress(c: any): string {
    const shipping: any[] = c?.shipping_addresses || [];
    const billing: any[] = c?.billing_addresses || [];

    const ship = shipping.find((a: any) => a.is_default === 1) || shipping[0];
    if (ship?.address) return ship.address;

    const bill = billing.find((a: any) => a.is_default === 1) || billing[0];
    return bill?.address || c?.address || '';
  }

  private setDefaultContactPerson(): void {
    if (this.model.customer && this.model.customer.contactPersons) {
      const defaultContact = this.model.customer.contactPersons.find(
        (person: any) => person.is_default === 1,
      );
      if (defaultContact) {
        this.model.contact_person = defaultContact.name;
        this.model.mobile_num = defaultContact.phone;
        this.model.email_id = defaultContact.email;
      }
    }
  }

  loadCustomerDetails(customer: any) {
    // Reset all customer-related fields first
    this.model.customer = customer;
    this.model.customer_id = customer.id;
    this.model.customer_name = customer.name;
    this.model.branch_location = this.getDefaultCustomerAddress(customer) || customer.branch_location || customer.branch || '';

    // Reset contact info
    this.model.contact_person = '';
    this.model.mobile_num = '';
    this.model.email_id = '';


    // Set contact info from default contact if available, else fall back to the first contact,
    // and finally to the business partner's own mobile/telephone/email if it has no contacts at all.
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

    // Reset contract-related fields when customer changes
    this.model.pms_no = '';
    this.model.contract_date = '';
    this.model.contract_type = '';
    this.model.contract_status = '';
    this.model.start_date = '';
    this.model.end_date = '';
    this.model.service_type = '';

    // Optionally show a message
    this.toastr.info('Customer changed. Please select a contract if needed.', 'Info');
  }

  loadContractDetails(contract: any) {
    console.log("contract", contract);

    if (!contract) return;

    // Map contract fields to the model
    this.model.pms_no = contract.contract_no || contract.pms_no || '';
    this.model.contract_date = contract.contract_date || '';
    this.model.contract_type = contract.contract_type || '';
    this.model.contract_name = contract.contract_name || '';
    this.model.contract_status = contract.status || '';
    this.model.branch_location = contract.branch_location || '';
    this.model.invoice_no = contract.invoice_no || '';
    this.model.pms_no = contract.completion_num || '';
    this.model.contract_id = contract.id || '';
    // Contract period dates
    this.model.start_date = contract.start_date || '';
    this.model.end_date = contract.end_date || '';

    // Service type
    this.model.service_type = contract.service_type || '';


    // if (!this.model.customer_id && contract.customer) {
    //   this.model.customer = contract.customer;
    //   this.model.customer_id = contract.customer.id;
    //   this.model.customer_name = contract.customer.name || '';
    // }


    this.model.customer = contract.customer;
    this.model.customer_id = contract.customer.id;
    this.model.customer_name = contract.customer.name || '';



    if (contract.customer_details) {
      this.model.branch_location = contract.customer_details.branch_location || this.model.branch_location;
      this.model.contact_person = contract.customer_details.contact_person || this.model.contact_person;
      this.model.mobile_num = contract.customer_details.mobile_number || this.model.mobile_num;
      this.model.email_id = contract.customer_details.email_id || this.model.email_id;
    }
    if (contract.equipment_info && contract.equipment_info.length > 0) {
      this.loadCompletionItems(contract.equipment_info);
    }

    this.toastr.success('Contract loaded successfully', 'Success');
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

  // ==================== MODAL METHODS ====================
  openAddModal(type: string, index: any = '', field: string = ''): void {
    if (!this.canEdit) return;
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;

    switch (type) {
      case 'customer':
        this.openCustomerModal(modalRef, modalOptions);
        break;
      case 'items':
        this.openItemsModal(modalRef, modalOptions, index, field);
        break;
      case 'engineer':
        this.openEngineerModal(modalRef, modalOptions);
        break;
      case 'contract':
        this.openContractModal(modalRef, modalOptions);
        break;
      case 'install_cmpl':
        this.openCompletionModal(modalRef, modalOptions);
        break;
      case 'Spare_items':
        this.openSpareItemsForLine(index);
        break;
      case 'PMS':
        this.openPmsModal(modalRef, modalOptions);
        break;
      case 'csr_day_engineer':
        this.openCsrDayEngineerModal(index, modalOptions);
        break;
    }
  }

  // ==================== CSR DAYS TAB ====================
  private createEmptyCsrDay() {
    return {
      id: '',
      planned_date: '',
      actual_visit_date: '',
      engineer_id: null,
      engineer_name: '',
      remarks: '',
      is_deleted: false
    };
  }

  initCsrDayRows(): void {
    if (!this.model.csr_days || !this.model.csr_days.length) {
      this.model.csr_days = [this.createEmptyCsrDay()];
    } else {
      this.addCsrDayRow();
    }
  }

  addCsrDayRow(): void {
    if (!this.canEdit) return;
    const rows = this.model.csr_days || [];
    const last = rows[rows.length - 1];
    const lastFilled = last && (last.planned_date || last.actual_visit_date);
    if (!rows.length || lastFilled) {
      rows.push(this.createEmptyCsrDay());
    }
    this.model.csr_days = [...rows];
  }

  deleteCsrDay(row: any, index: number): void {
    if (!this.canEdit) return;
    if (row.id) {
      this.csrDaysToDelete.push(row.id);
    }
    this.model.csr_days.splice(index, 1);
    this.model.csr_days = [...this.model.csr_days];
    if (!this.model.csr_days.length) {
      this.initCsrDayRows();
    }
  }

  private openCsrDayEngineerModal(index: number, modalOptions: NgbModalOptions): void {
    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = 'Engineer';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      const row = this.model.csr_days[index];
      row.engineer_id = item.id;
      row.engineer_name = item.name;
      this.addCsrDayRow();
      modalRef.close();
    });
  }

  private openContractModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindServiceContractComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;


    if (this.model.customer_id) {
      modalRef.componentInstance.customer_id = this.model.customer_id;
    }

    modalRef.componentInstance.selectedServiceContract.subscribe((contract: any) => {
      this.loadContractDetails(contract);
      modalRef.close();
    });
  }

  private openCustomerModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Customer';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.loadCustomerDetails(item);
      modalRef.close();
    });
  }
  private openItemsModal(
    modalRef: any,
    modalOptions: NgbModalOptions,
    index: any,
    field: string = ''
  ) {
    modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 3;
    modalRef.componentInstance.method = 'multipleSelect';
    modalRef.componentInstance.selectedWarehouse.subscribe(
      (selectedItems: any[]) => {

        if (field === 'motor_spare') {
          const sel = selectedItems[0];
          this.model.equipment_info[index].motor_spare_item_id = sel.item_id || sel.id || '';
          this.model.equipment_info[index].motor_spare_item_no = sel.item_no || sel.code || '';
          this.model.equipment_info[index].motor_spare_item_name = sel.item_name || sel.name || sel.description || '';
        } else if (field === 'other_parts_spare') {
          const sel = selectedItems[0];
          this.model.equipment_info[index].other_parts_spare_item_id = sel.item_id || sel.id || '';
          this.model.equipment_info[index].other_parts_spare_item_no = sel.item_no || sel.code || '';
          this.model.equipment_info[index].other_parts_spare_item_name = sel.item_name || sel.name || sel.description || '';
        } else {
          this.handleSelectedItems(selectedItems, index); // main equipment item, unchanged
        }
        modalRef.close();
      },
    );
  }

  private openSpareItemsModal(
    modalRef: any,
    modalOptions: NgbModalOptions,
    index: any,
    field: string = ''
  ) {
    modalRef = this.mService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 3;
    modalRef.componentInstance.method = 'multipleSelect';
    modalRef.componentInstance.type = 'GetAllSpareItemDetails';
    modalRef.componentInstance.selectedWarehouse.subscribe(
      (selectedItems: any[]) => {
        const sel = selectedItems[0];
        const unitCost = sel.warehouse_stocks?.item_cost || sel.item_cost || 0;

        if (field === 'motor_spare') {
          this.model.equipment_info[index].motor_spare_item_id = sel.item_id || sel.id || '';
          this.model.equipment_info[index].motor_spare_item_no = sel.item_no || sel.code || '';
          this.model.equipment_info[index].motor_spare_item_name = sel.item_name || sel.name || sel.description || '';
          this.model.equipment_info[index].motor_spare_unit_cost = unitCost;
          this.onMotorSpareQtyChange(this.model.equipment_info[index]);
        } else if (field === 'other_parts_spare') {
          this.model.equipment_info[index].other_parts_spare_item_id = sel.item_id || sel.id || '';
          this.model.equipment_info[index].other_parts_spare_item_no = sel.item_no || sel.code || '';
          this.model.equipment_info[index].other_parts_spare_item_name = sel.item_name || sel.name || sel.description || '';
          this.model.equipment_info[index].other_parts_spare_unit_cost = unitCost;
          this.onOtherPartsSpareQtyChange(this.model.equipment_info[index]);
        } else {
          this.handleSelectedItems(selectedItems, index); // main equipment item, unchanged
        }
        modalRef.close();
      },
    );
  }

  viewDocument(journal_id: any) { this.modalService.viewDocument('Journal Entry', journal_id); }


  private openPmsModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindPmsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;

    // Pass customer_id so the modal can filter PMS records for this customer
    if (this.model.customer_id) {
      modalRef.componentInstance.customer_id = this.model.customer_id;
    }

    // Only show Open PMS records by default
    modalRef.componentInstance.status = 'Open';

    // Modal emits either a single object or an array
    modalRef.componentInstance.selectedPMS.subscribe((pms: any) => {
      if (Array.isArray(pms)) {
        if (pms.length > 0) {
          this.loadPMSDetails(pms[0]);
        }
      } else {
        this.loadPMSDetails(pms);
      }
      modalRef.close();
    });
  }

  loadPMSDetails(pms: any) {
    console.log('Loading PMS:', pms);
    if (!pms) return;

    // Copied from a document: lock invoice/warranty logic the same way Installation Completion does.
    this.copiedFromDocument = true;

    // Map PMS fields onto the service-call model
    this.model.pms_id = pms.id || '';
    this.model.pms_date = pms.pms_date || pms.document_date || '';
    this.model.contract_id = pms.id || '';
    this.model.contract_status = pms.status || '';
    this.model.contract_type = pms.contract_type || pms.service_type || this.model.contract_type;
    this.model.start_date = pms.start_date || '';
    this.model.end_date = pms.end_date || '';
    this.model.invoice_no = pms.invoice_no || '';
    this.model.invoice_date = (pms.invoice_date || '').toString().slice(0, 10);
    this.model.pms_no = pms.pms_no || '';

    // Customer / location info
    if (pms.customer) {
      this.model.customer = pms.customer;
      this.model.customer_id = pms.customer.id;
      this.model.customer_name = pms.customer.name || '';
    } else if (pms.customer_id) {
      this.model.customer_id = pms.customer_id;
      this.model.customer_name = pms.customer_name || '';
    }

    const customerDetails = pms.customer_details || {};
    const defaultContact = pms.customer?.contactPersons?.find(
      (p: any) => p.is_default === 1,
    ) || pms.customer?.contactPersons?.[0];

    this.model.branch_location = pms.branch_location || customerDetails.branch_location || this.model.branch_location;
    this.model.contact_person = pms.contact_person || customerDetails.contact_person
      || defaultContact?.name || this.model.contact_person;
    this.model.mobile_num = pms.mobile_num || customerDetails.mobile_num
      || defaultContact?.mobile || this.model.mobile_num;
    this.model.email_id = pms.email_id || customerDetails.email_id
      || defaultContact?.email || this.model.email_id;

    // Assigned engineer: prefer the PMS's assigned service technician, else service manager.
    const assignedEmployee = pms.internal_controls?.assigned_service_technician
      || pms.internal_controls?.assigned_service_manager;
    if (assignedEmployee) {
      this.model.assigned_engineer_id = assignedEmployee.id;
      this.model.assigned_engineer_name = assignedEmployee.name || '';
    } else if (pms.assigned_service_technician_id) {
      this.model.assigned_engineer_id = pms.assigned_service_technician_id;
      this.model.assigned_engineer_name = pms.assigned_service_technician_name || '';
    }

    // Load PMS line items into equipment_info
    // (Your controller returns them under `items_info`.)
    if (pms.items_info && pms.items_info.length > 0) {
      this.loadCompletionItems(pms.items_info);
    } else if (pms.equipment_info && pms.equipment_info.length > 0) {
      // Fallback if backend aliases it
      this.loadCompletionItems(pms.equipment_info);
    }

    this.toastr.success('PMS loaded successfully', 'Success');
  }

  private openCompletionModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindInstallCompletionComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = 'InstallCompletion'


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

  openSpareItemsForLine(index: number) {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
    const modalRef = this.mService.open(SpareItemsModalComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.lineItem = this.model.equipment_info[index];
    modalRef.componentInstance.lineIndex = index;
    modalRef.componentInstance.serviceCallId = this.model.id;
    modalRef.componentInstance.spareItemsSaved.subscribe((result: any) => {
      const item = this.model.equipment_info[result.index];
      item.spare_rows = result.spare_rows;
      item.motor_spare_cost = result.motor_total;
      item.other_parts_spare_cost = result.other_total;
      this.model.equipment_info = [...this.model.equipment_info];
    });
  }

  trackById(index: number, item: any): any {
    return index;
  }

  loadInstallationCompletionDetails(completion: any) {
    console.log("Loading installation completion:", completion);

    if (!completion) return;


    this.model.installation_completion_id = completion.id;
    this.model.pms_no = completion.completion_num || '';
    this.model.completion_date = completion.completion_date || '';
    this.model.pre_installation_status = completion.pre_installation_status || '';
    this.model.invoice_no = completion.invoice_no || '';
    this.model.completion_id = completion.id || '';
    // this.model.pms_no = completion.pms_no || '';
    // Invoice date restriction only applies to manually entered dates, not copied documents.
    this.copiedFromDocument = true;
    this.model.invoice_date = (completion.invoice_date || '').toString().slice(0, 10);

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

  checkWarrantyStatusForItems() {
    if (!this.model.equipment_info || this.model.equipment_info.length === 0) {
      return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    this.model.equipment_info.forEach((item: any) => {
      if (!item.item_no || item.item_no === '') {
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

  // Motor warranty only applies to items in sub group 3 "Com Treadmill"
  // (sub_group_3_id === 1). Items copied from a source document (PMS /
  // Installation Completion / Sales Order / Sales Invoice / AMC) rarely
  // carry this field, so fetch it from the item master for any line missing
  // it, then re-run the warranty check so the gate above applies.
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

  onMotorSpareQtyChange(item: any) {
    // if (this.isMotorSpareCostReadonly(item)) {
    //   item.motor_spare_cost = 0;
    //   return;
    // }
    const qty = Number(item.motor_spare_qty) || 0;
    const unitCost = Number(item.motor_spare_unit_cost) || 0;   // ✅ spare's own cost
    item.motor_spare_cost = qty * unitCost;
  }

  onOtherPartsSpareQtyChange(item: any) {
    // if (this.isOtherPartsSpareCostReadonly(item)) {
    //   item.other_parts_spare_cost = 0;
    //   return;
    // }
    const qty = Number(item.other_parts_spare_qty) || 0;
    const unitCost = Number(item.other_parts_spare_unit_cost) || 0;   // ✅ spare's own cost
    item.other_parts_spare_cost = qty * unitCost;
  }

  // private loadCompletionItems(items: any[]) {
  //   // Clear existing equipment info (remove the empty default row)
  //   this.model.equipment_info = [];

  //   items.forEach((item: any, index: number) => {
  //     console.log('item',item);
  //     // Populate item data
  //     this.model.equipment_info.push({
  //       id: item.id || '',
  //       s_no: (index + 1).toString(),
  //       item_id: item.item_id || item.item?.item_id || '',
  //       item_no: item.item_no || item.item?.item_no || '',
  //       item_code: item.item_code || item.item?.item_code || '',
  //       item_name: item.item_name || item.name || item.description || '', // FIX: Set item_name
  //       description: item.description || item.item?.description || '',
  //       uom: item.uom_code || item.uom_name || item.item?.uom_code || '',
  //       so_qty: item.so_qty || '',
  //       invoice_qty: item.invoice_qty || '',
  //       installed_qty: item.installed_qty || '',
  //       remarks: item.remarks || '',
  //       is_deleted: false
  //     });
  //     console.log('equipment_info', this.model.equipment_info);

  //   });
  //    this.checkWarrantyStatusForItems();
  //   // Add empty row at the end
  //   this.addInput();
  // }
  private loadCompletionItems(items: any[]) {

    this.model.equipment_info = [];

    items.forEach((item: any, index: number) => {
      console.log('Processing item with warranty:', item);

      const motorWarrantyStart = item.motor_warranty_period_start_date || '';
      const motorWarrantyEnd = item.motor_warranty_period_end_date || '';
      const otherPartsWarrantyStart = item.other_parts_warranty_period_start_date || '';
      const otherPartsWarrantyEnd = item.other_parts_warranty_period_end_date || '';

      const equipmentItem = {
        id: item.id || '',
        s_no: (index + 1).toString(),
        item_id: item.item_id || item.item?.item_id || item.id || '',
        sub_group_3_id: item.sub_group_3_id ?? item.item?.sub_group_3_id ?? null,
        item_no: item.item_no || item.item?.item_no || '',
        item_code: item.item_code || item.item?.item_code || '',
        item_name: item.item_name || item.name || item.description || '',
        description: item.description || item.item?.description || '',
        uom: item.uom_code || item.uom_name || item.item?.uom_code || '',
        so_qty: item.so_qty || '',
        invoice_qty: item.invoice_qty || item.qty || '',
        installed_qty: item.installed_qty || '',
        remarks: item.remarks || '',
        is_deleted: false,
        motor_warranty_period_start_date: motorWarrantyStart,
        motor_warranty_period_end_date: motorWarrantyEnd,
        motor_warranty_type: item.motor_warranty_type || '',
        other_parts_warranty_period_start_date: otherPartsWarrantyStart,
        other_parts_warranty_period_end_date: otherPartsWarrantyEnd,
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
        base_type: 'PMS',
        base_id: this.model.pms_id || '',
        base_line_id: item.id || '',
      };

      this.model.equipment_info.push(equipmentItem);
      console.log('Equipment item with warranty:', equipmentItem);
    });


    this.checkWarrantyStatusForItems();
    this.ensureSubGroup3Ids();


    this.addInput();
  }

  private openEngineerModal(modalRef: any, modalOptions: NgbModalOptions) {
    modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = "Engineer";
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {



      this.model.assigned_engineer_id = item.id;
      this.model.assigned_engineer_name = item.name;
      console.log("this.model", this.model.assigned_engineer_id, this.model.assigned_engineer_name);

      this.cdr.detectChanges();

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

    this.ensureSubGroup3Ids();
    this.addInput();
  }


  addInput() {
    if (!this.canEdit) return;
    const allItemsHaveIds = this.model.equipment_info.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      const nextSNo = this.model.equipment_info.length + 1;
      this.model.equipment_info.push(this.createEmptyItem(nextSNo.toString()));
    }
    this.model.equipment_info = [...this.model.equipment_info];
  }




  private createEmptyItem(sNo: string) {
    return {
      id: '',
      s_no: sNo,
      item_no: '',
      item_code: '',
      description: '',
      item_name: '',
      sub_group_3_id: null,
      uom: '',
      so_qty: '',
      invoice_qty: '',
      remarks: '',
      is_deleted: false,
      motor_spare_item_id: '',
      motor_spare_item_no: '',
      motor_spare_item_name: '',
      other_parts_spare_item_id: '',
      other_parts_spare_item_no: '',
      other_parts_spare_item_name: '',
    };
  }



  private populateItemData(targetItem: any, sourceItem: any) {
    console.log('Populating item data from source:', sourceItem);


    targetItem.item_no = sourceItem.item_no ||
      sourceItem.code ||
      sourceItem.item_code ||
      sourceItem.model ||
      '';


    targetItem.item_code = sourceItem.item_code ||
      sourceItem.code ||
      sourceItem.item_no ||
      '';


    targetItem.item_name = sourceItem.item_name ||
      sourceItem.name ||
      sourceItem.description ||
      '';


    targetItem.model = sourceItem.model ||
      sourceItem.name ||
      sourceItem.description ||
      '';

    targetItem.item_id = sourceItem.item_id || sourceItem.item_id;
    targetItem.sub_group_3_id = sourceItem.sub_group_3_id ?? null;
    targetItem.description = sourceItem.description || sourceItem.name || '';
    targetItem.uom = sourceItem.uom ||
      sourceItem.uom_code ||
      sourceItem.uom_name ||
      '';
    // Set warranty data if available
    if (sourceItem.warranty_start_date) {
      targetItem.warranty_start_date = sourceItem.warranty_start_date;
    }
    if (sourceItem.warranty_end_date) {
      targetItem.warranty_end_date = sourceItem.warranty_end_date;
    }

    if (sourceItem.so_qty !== undefined) targetItem.so_qty = sourceItem.so_qty;
    if (sourceItem.invoice_qty !== undefined) targetItem.invoice_qty = sourceItem.invoice_qty;
    // this.checkSingleItemWarranty(targetItem);
    if (!this.copiedFromDocument) this.applyInvoiceWarranty(targetItem);
    this.checkSingleItemWarranty(targetItem);

    console.log('Populated item:', {
      item_no: targetItem.item_no,
      item_code: targetItem.item_code,
      item_name: targetItem.item_name,
      description: targetItem.description,
      warranty_type: targetItem.warranty_type,
      warranty_end_date: targetItem.warranty_end_date
    });
  }


  private checkSingleItemWarranty(item: any) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Motor warranty only applies to items in sub group 3 "Com Treadmill"
    // (sub_group_3_id 1, 131, or 136) — anything else never has a motor warranty.
    if (item.sub_group_3_id !== 1 && item.sub_group_3_id !== 131 && item.sub_group_3_id !== 136) {
      item.motor_warranty_period_start_date = null;
      item.motor_warranty_period_end_date = null;
    }

    if (!item.motor_warranty_period_end_date && !item.other_parts_warranty_period_end_date) {
      item.motor_warranty_type = '2';
      item.other_parts_warranty_type = '2';
      return;
    }

    const motor_endDate = new Date(item.motor_warranty_period_end_date);
    const other_parts_endDate = new Date(item.motor_warranty_period_end_date);

    motor_endDate.setHours(0, 0, 0, 0);
    other_parts_endDate.setHours(0, 0, 0, 0);

    const motor_type = today <= motor_endDate ? '1' : '2';
    const other_parts_type = today <= other_parts_endDate ? '1' : '2';


    item.motor_warranty_type = motor_type;
    item.other_parts_warranty_type = other_parts_type;
  }



  // ==================== FORM SUBMISSION METHODS ====================
  saveFormsubmit(f: NgForm) {
    if (this.viewMode) return;
    if (!this.validateForm()) return;

    const itemId = this.model.id;
    itemId ? this.updateItem(this.model) : this.saveItem(this.model);
  }

  private validateForm(): boolean {
    if (!this.model.customer_id) {
      this.alertService.showAlert(
        'Warning!',
        'Customer is required.',
        'warning',
      );
      return false;
    }
    if (!this.copiedFromDocument && this.model.invoice_date && this.model.invoice_date > this.MAX_INVOICE_DATE) {
      this.alertService.showAlert('Warning!', 'Invoice Date cannot be after 31-May-2026.', 'warning');
      return false;
    }
    if (this.model.call_status === 'Closed') {
      if (!this.model.remarks || !this.model.remarks.trim()) {
        this.alertService.showAlert(
          'Warning!',
          'Remarks are required to close the service call.',
          'warning',
        );
        return false;
      }

      const attachments = (this.model.attachments?.attachments_list || [])
        .filter((a: any) => !a.is_deleted);
      if (attachments.length === 0) {
        this.alertService.showAlert(
          'Warning!',
          'Please attach at least one file to close the service call.',
          'warning',
        );
        return false;
      }
    }
    if (!this.copiedFromDocument && this.model.equipment_info?.some((i: any) => i.item_no) && !this.model.invoice_date) {
      this.alertService.showAlert('Warning!', 'Invoice Date is required to calculate warranty.', 'warning');
      return false;
    }

    return true;
  }

  private saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('service-call/add', model).subscribe({
      next: (data) => this.handleSaveResponse(data),
      error: () => this.handleSaveError(),
    });
  }

  private updateItem(model: any) {
    this.loadingService.show();
    const updateData = { ...model, items_to_delete: this.itemsToDelete, csr_days_to_delete: this.csrDaysToDelete };

    this.apiService
      .post('service-call/update/' + model.id, updateData)
      .subscribe({
        next: (data) => this.handleUpdateResponse(data),
        error: (error) => this.handleUpdateError(error),
      });
  }

  private handleSaveResponse(data: any) {
    if (data.status === 'success') {
      this.toastr.success(data.message, 'Success');
      this.back();
    } else {
      this.toastr.error(data.message, 'Error');
    }
    this.loadingService.hide();
  }

  private handleSaveError() {
    this.loadingService.hide();
    this.toastr.error('Error saving service call', 'Error');
  }

  private handleUpdateResponse(data: any) {
    if (data.status === 'success') {
      // this.model.items = this.model.items.filter(
      //   (item) => !item.is_deleted || !this.itemsToDelete.includes(item.id),
      // );
      this.itemsToDelete = [];
      this.csrDaysToDelete = [];
      this.toastr.success(data.message, 'Success');
      this.back();
    } else {
      this.toastr.error(data.message, 'Error');
    }
    this.loadingService.hide();
  }

  private handleUpdateError(error: any) {
    console.error('Error updating service call:', error);
    this.loadingService.hide();
  }

  // ==================== ITEM MANAGEMENT METHODS ====================
  deleteItem(item: any, index: number): void {
    if (!this.canEdit) return;
    this.model.equipment_info.splice(index, 1);
    this.model.equipment_info = [...this.model.equipment_info];
  }
  // ==================== UTILITY METHODS ====================
  formatNumber(value: any): string {
    return value !== null && value !== undefined
      ? parseFloat(value).toFixed(3)
      : '';
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments = {
      ...(this.model.attachments || {}),
      attachments_list: updatedAttachments,
    };
  }

  // ==================== CONTEXT MENU METHODS ====================
  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    if (this.viewMode) return;
    if (this.contextMenuOptions) {
      this.contextMenu.show(event, item, this.contextMenuOptions);
    }
  }

  isSpareCostReadonly(item: any): boolean {
    if (item.Spare_request != 1 && item.Spare_request != '1') {
      return true; // no spare requested at all
    }
    const motorInWarranty = item.motor_warranty_type == '1';
    const otherInWarranty = item.other_parts_warranty_type == '1';
    return motorInWarranty && otherInWarranty;
  }

  onWarrantyTypeChange(item: any) {
    // if (this.isMotorSpareCostReadonly(item)) {
    //   item.motor_spare_cost = 0;
    // }
    // if (this.isOtherPartsSpareCostReadonly(item)) {
    //   item.other_parts_spare_cost = 0;
    // }
  }

  // Single Spare Request toggle per item: the modal itself now asks whether each
  // spare row is Motor or Other Parts, so the item row no longer needs two
  // separate Yes/No fields. Both legacy flags are kept in sync so the existing
  // backend columns (motor_Spare_request / other_parts_Spare_request) and the
  // warranty-based cost helpers below keep working unchanged.
  onSpareRequestChange(item: any) {
    item.motor_Spare_request = item.spare_request;
    item.other_parts_Spare_request = item.spare_request;

    if (item.spare_request != 1 && item.spare_request != '1') {
      // No -> clear spare fields entirely
      item.motor_spare_item_no = '';
      item.motor_spare_qty = 0;
      item.motor_spare_cost = 0;
      item.motor_spare_unit_cost = 0;
      item.other_parts_spare_item_no = '';
      item.other_parts_spare_qty = 0;
      item.other_parts_spare_cost = 0;
      item.other_parts_spare_unit_cost = 0;
      item.spare_rows = [];
    }
  }

  hasAnySpareRequest(): boolean {
    return this.model.equipment_info?.some(
      (item: any) => item.spare_request == 1 || item.spare_request == '1'
    ) ?? false;
  }

  isMotorSpareCostReadonly(item: any): boolean {
    return item.motor_warranty_type == '1';
  }

  isOtherPartsSpareCostReadonly(item: any): boolean {
    return item.other_parts_warranty_type == '1';
  }


  get_Warranty_Type(status: any): string {
    const uom = this.warranty_type_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }
  get_spare_req_type(status: any): string {
    const uom = this.spare_request_list?.find(item => item.id == status);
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
        this.modalService.cancelEntryWithReason(
          this,
          'service-call',
          this.model.id,
          () => { this.getItemData(this.model.id); },
        );
        break;
      case 'close':
        this.modalService.closeEntry(
          this,
          'service-call',
          this.model.id,
          () => { },
        );
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap(
          'service_call',
          this.model.id,
          'service',
        );
        break;
    }
  }

  viewLogs(): void {
    this.modalService.viewDocumentLog('service-call', this.model.id);
  }

  // ==================== KEYBOARD & EVENT HANDLERS ====================
  onEnterKeyPressed(event: Event) {
    if (this.viewMode) return;
    this.iconButtonService.onEnterKeyPressed(
      event,
      this.findNo,
      'service-call',
    );
    const nextSNo = this.model.items.length + 1;
    this.model.items.push(this.createEmptyItem(nextSNo.toString()));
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
    this.title = 'View CSR';
    this.isReadOnly = false;
    this.iconButtonService.findRecord(
      this.findNo,
      this.iconButtonService.model,
      'service-call',
    );
  }

  addNewRecord() {
    this.title = 'Add CSR';
    this.iconButtonService.addNewRecord('service-call', this, this.model.id);
  }

  previousRecord() {
    this.title = 'View CSR';
    this.iconButtonService.previousRecord(this.model.id, 'service-call');
  }

  nextRecord() {
    this.title = 'View CSR';
    this.iconButtonService.nextRecord(this.model.id, 'service-call');
  }

  firstRecord() {
    this.title = 'View CSR';
    this.iconButtonService.firstRecord('service-call', this.model.id);
  }

  async lastRecord() {
    this.title = 'View CSR';
    await this.iconButtonService.lastRecord(this.model.id, 'service-call');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-call');
  }

  async duplicateRecord() {
    this.title = 'Add CSR';
    await this.iconButtonService.duplicateRecord('service-call', this.model);
  }

  excelRecord() {
    // Implementation for excel export
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_call');
  }

  // ==================== NAVIGATION METHODS ====================
  back() {
    if (this.modalRef) { this.modalRef.close(); return; }
    this.tabService.back('service/service-call', this.tabId);
  }
}