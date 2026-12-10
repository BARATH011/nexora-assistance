import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm, FormBuilder, FormGroup } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { TreeNode } from 'src/app/_interface/tree-node';
import { LocationComponent } from 'src/app/masters/location/location.component';
import { StatesComponent } from 'src/app/masters/states/states.component';
import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { AddpaytermsComponent } from 'src/app/masters/paymentterms/addpayterms/addpayterms.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { Subscription, forkJoin } from 'rxjs';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { UsersService } from 'src/app/_services/users.service';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { data } from 'jquery';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { CopyToService, CopyToOption } from 'src/app/_services/copy-to.service';
import { AddquoteComponent } from '../../quotation/addquote/addquote.component';

@Component({
  selector: 'sales-addenquiry',
  templateUrl: './addenquiry.component.html',
  styleUrl: './addenquiry.component.scss',
  providers: [DecimalPipe, NumberFormatPipe],
})
export class AddenquiryComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back(),
  };

  iconButtonConfig = [
    {
      name: 'Print',
      onclickevent: () => this.printRecord(),
    },
    {
      name: 'Excel',
      onclickevent: () => this.excelRecord(),
    },
    {
      name: 'PDF',
      onclickevent: () => this.viewReport(),
    },
    {
      name: 'Find',
      onclickevent: () => this.findRecord(),
    },
    {
      name: 'Add New',
      onclickevent: () => this.addNewRecord(),
    },
    {
      name: 'First Record',
      onclickevent: () => this.firstRecord(),
    },
    {
      name: 'Previous Record',
      onclickevent: () => this.previousRecord(),
    },
    {
      name: 'Next Record',
      onclickevent: () => this.nextRecord(),
    },
    {
      name: 'Last Record',
      onclickevent: () => this.lastRecord(),
    },
    {
      name: 'Duplicate',
      onclickevent: () => this.duplicateRecord(),
    },
    {
      name: 'Back',
      onclickevent: () => this.back(),
    },
  ];

  inputValue: string = '';

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('itemsScrollContainer') itemsScrollContainer!: ElementRef<HTMLDivElement>;
  private activeSearchInput: HTMLInputElement | null = null;
  private scrollHandler = () => this.updateDropdownPositionOnScroll();
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;
  private isApplyingFooterDiscount: boolean = false;
  private footerDiscountPercent: number = 0;
  private footerDiscountAmount: number = 0;
  private isLoadingRecord: boolean = false;
  fileUrl = DattaConfig.fileUrl;
  types = 'sales_enquiry';
  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    items: [
      {
        id: '',
        item_id: '',
        item_no: '',
        warehouse_id: 8,
        quantity: '',
        unit_price: '',
        cog_distr_rule: '',
        discount: '',
        distr_rule: '',
        tax_code: '',
        total: '',
        uom_code: '',
        remarks: '',
        cost_center_id: '',
      },
    ],
    type_of_call: '',
    source: '',
    referred_by: '',
    referral_contact: '',
    forward: '',
    executive_id: '',
    executive: null,
    tele_caller_id: '',
    tele_caller: null,
    tele_caller_status: '',
    tele_caller_remarks: '',
    executive_status: '',
    budget: '',
    next_followup_date: '',
    enquiry_detail: '',
    enquiry_brand: '',
    response: '',
    sales_exe_status: '',
    sr_visit: '',
    value: '',
    order_no: '',
    model_no: '',
    reason_for_cancel: '',
    cold_before_price: '',
    lost_compet_price: '',
    quote_value: '',
    order_lost_value: '',
    due_date: '',
    narration: '',
  };
  loading = false;
  returnUrl: string | undefined;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  state_list: any = [];
  errors: Array<string> = [];
  item_service_type_list: any = [
    { id: 'Item', name: 'Item' },
    { id: 'Service', name: 'Service' },
  ];
  tax_rates_list: any[] = [
    { id: '0', name: 'GST', rate: 0 },
    { id: '5', name: 'GST 5%', rate: 5 },
    { id: '9', name: 'GST 9%', rate: 9 },
    { id: '12', name: 'GST 12%', rate: 12 },
    { id: '18', name: 'GST 18%', rate: 18 },
    { id: '28', name: 'GST 28%', rate: 28 }
  ];
  selectedTaxRate: number = 0;
  private isApplyingSpecialDiscount: boolean = false;
  isStatusDisabled: boolean = true;
  fileExt: string = 'JPG, GIF, PNG, PDF';
  maxFiles: number = 5;
  maxSize: number = 5;
  editMode: boolean = false;
  accountData: any;
  sales_emp_list: any;
  location_list: any = [];
  items_list: any = [];
  cost_center_list: any = [];
  uom_group_list: any = [];
  tax_group_list: any = [];
  btnName: any;
  searchIconActive: boolean;
  enquiryProductList: any[] = [];
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  type_list: any = ['Sales', 'Service'];
  contact_person_list: any;
  cost_center_id = 3;
  grandTotal: any;
  item_list: any;
  warehouse_list: any;
  restrictWarehouse: boolean = false;
  restrictedWarehouseIds: number[] = [];
  allowedWarehouseIds: number[] = [];
  // Peedampalli: always the default warehouse and always selectable, on top
  // of whatever warehouse(s) the employee is otherwise restricted to.
  readonly peedampalliWarehouseId = 8;
  is_disabled: boolean = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};
  login_user: any;
  default_tax_code: string;
  enquiryForm!: FormGroup;
  currencies: any[] = [];
  cost_heads_list: any = [];
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
  itemsToDelete: any[] = [];

  tax_applicable: string;
  branchshowroom_list: any;
  source_list: any;
  teleCallerStatusOptions: string[] = [];
  executiveStatusOptions: string[] = [];
  srVisitOptions: string[] = ['Yes', 'No'];
  department_list: any = [];
  logged_in_department: any = null;
  logged_in_department_name: string = '';
  is_telecaller_fields_disabled: boolean = false;
  is_executive_fields_disabled: boolean = false;

  is_bpo_user: boolean = false;
  is_sales_user: boolean = false;
  company_list: any;
  itemSearchResults: any[][] = [];
  dropdownPosition = { top: 0, left: 0, width: 0 };
  activeDropdownIndex: number = -1;
  nilTaxCode: string;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: WarehousesComponent,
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
    private exchangeRateService: ExchangeRateService,
    private copyToService: CopyToService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit() {
    this.setLoggedInUserDepartment();
    this.initializeSubscription();
    this.loadWarehouseRestriction();
    this.loadAllowedWarehouses();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
    this.enquiryForm = this.fb.group({
      document_date: [''],
      currency_id: [''],
    });
  }
  onStatusChange(event: any): void {
    const selectedStatus = event.target.value;

    if (selectedStatus === 'Closed' || selectedStatus === 'Cancelled') {
      const isCancel = selectedStatus === 'Cancelled';
      this.alertService.showConfirm(
        isCancel ? 'Cancel Document' : 'Close Document',
        isCancel
          ? 'Are you sure you want to cancel this document? Once cancelled, it cannot be reopened.'
          : 'Are you sure you want to close this document? Once closed, it cannot be reopened.'
      ).then((result) => {
        if (!result.isConfirmed) {
          this.model.status = 'Open';
          const selectEl = event.target as HTMLSelectElement;
          if (selectEl) {
            selectEl.value = 'Open';
          }
        }
      });
    }
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      if (this.itemId != 0) this.setupEditMode(this.itemId);
    }
  }

  initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status !== 'Open';
        this.initializeContextMenus();
      }
    });
  }

  setupAddMode() {
    this.is_disabled = false;
    this.isStatusDisabled = false;
    this.btnName = 'Save';
    this.getNextItem();
    this.editMode = true;

    this.model = {
      status: 'Open',
      branch_id: this.default_branch_id,
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      sales_type: 'Trading',
      currency_type: 'BP Currency',
      forward: 'Yes',
      is_bid: '',
      source: '',
      tele_caller_id: '',
      tele_caller: null,
      tele_caller_status: '',
      enquiry_detail: '',
      enquiry_brand: '',
      sr_visit: '',
      response: '',
      executive_status: '',
      quote_value: '',
      due_date: '',
      narration: '',
      order_lost_value: '',
      order_no: '',
      discount_percent: 0,
      discount: 0,
      sub_total: 0,
      gross_amount: 0,
      tax: 0,
      freight: 0,
      round_off: 0,
      total: 0,
      items: [
        {
          id: '',
          item_id: '',
          item_no: '',
          warehouse_id: this.getPeedampalliWarehouseId(),
          quantity: 1,
          unit_price: 0,
          cog_distr_rule: '',
          discount: 0,
          discount_percent: 0,
          discount_amount: 0,
          distr_rule: '',
          tax_code: '',
          total: 0,
          uom_code: '',
          remarks: '',
          cost_center_id: '',
          sold_price: 0,
          mrp_unit_price: 0,
          total_after_discount: 0,
          sub_total: 0,
          tax_amount: 0,
        },
      ],
    };
    let enquiry_date = this.current_date.toISOString().slice(0, 10);
    this.model.enquiry_date = enquiry_date;
    this.model.valid_until = this.addOneMonth(this.current_date);
    this.model.posting_date = enquiry_date;
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];

    this.applyDepartmentBasedRestrictions();
    this.itemSearchResults = [];
  }

  private loadAllowedWarehouses(): void {
    this.apiService.get('salesorder/restriction/allowed-warehouses').subscribe({
      next: (res: any) => {
        if (res?.status === 'success' && res.data) {
          this.allowedWarehouseIds = (res.data.allowed_warehouse_ids || []).map((x: any) => Number(x));
        }
      },
      error: () => {
        this.allowedWarehouseIds = [];
      }
    });
  }

  getPeedampalliWarehouseId(): number {
    if (this.warehouse_list && this.warehouse_list.length > 0) {
      const wh = this.warehouse_list.find((w: any) =>
        Number(w.id) === this.peedampalliWarehouseId ||
        (w.name && w.name.toLowerCase().includes('peedampalli')) ||
        (w.code && w.code.toUpperCase() === 'WHS008')
      );
      if (wh && wh.id) return Number(wh.id);
    }
    return this.peedampalliWarehouseId;
  }

  isWarehouseAllowed(warehouseId: any, currentId?: any): boolean {
    const peedampalliId = this.getPeedampalliWarehouseId();
    if (Number(warehouseId) === Number(peedampalliId)) return true;
    if (!this.allowedWarehouseIds.length) return true;
    if (this.allowedWarehouseIds.includes(Number(warehouseId))) return true;
    return currentId !== undefined && currentId !== null && currentId !== '' && Number(warehouseId) === Number(currentId);
  }

  private applyAllowedDefaultWarehouse(items: any[]): void {
    const peedampalliId = this.getPeedampalliWarehouseId();
    for (const item of items || []) {
      if (!item || !item.item_id || item.id) continue;
      // If warehouse is not set yet, automatically default to Peedampalli
      if (!item.warehouse_id) {
        item.warehouse_id = peedampalliId;
        continue;
      }
      if (Number(item.warehouse_id) === Number(peedampalliId)) continue;
      // If employee selected an allowed warehouse, preserve their choice!
      // Only reset to Peedampalli if it's neither Peedampalli nor allowed
      if (this.allowedWarehouseIds.length && !this.allowedWarehouseIds.includes(Number(item.warehouse_id))) {
        item.warehouse_id = peedampalliId;
      }
    }
  }

  private loadWarehouseRestriction(): void {
    this.apiService.get('salesorder/restriction/warehouse').subscribe({
      next: (res: any) => {
        if (res?.status === 'success' && res.data) {
          this.restrictWarehouse = !!res.data.restrict_warehouse;
          this.restrictedWarehouseIds = (res.data.restricted_warehouse_ids || []).map((x: any) => Number(x));
        }
      },
      error: () => {
        this.restrictWarehouse = false;
        this.restrictedWarehouseIds = [];
      }
    });
  }

  isWarehouseRestricted(warehouseId: any): boolean {
    return this.restrictWarehouse && this.restrictedWarehouseIds.includes(Number(warehouseId));
  }

  private autoAssignTeleCallerForBPOUser() {
    const deptUpper = (this.logged_in_department_name || '').trim().toUpperCase();
    if (deptUpper === 'BPO') {
      if (!this.model.tele_caller_id || this.model.tele_caller_id === '' || this.model.tele_caller_id === null) {
        const empDetails = this.userService.getEmpDetails();
        if (empDetails && empDetails.id) {
          let firstName = empDetails.first_name || empDetails.firstName || empDetails.firstname || '';
          let lastName = empDetails.last_name || empDetails.lastName || empDetails.lastname || '';
          let fullName = '';
          if (empDetails.name) {
            fullName = empDetails.name;
          } else {
            fullName = `${firstName} ${lastName}`.trim();
          }
          if (!fullName) {
            fullName = empDetails.emp_no || empDetails.code || empDetails.email || `Employee ${empDetails.id}`;
          }
          this.model.tele_caller_id = empDetails.id;
          this.model.tele_caller = {
            id: empDetails.id,
            name: fullName,
          };
          this.model.tele_caller_status = 'New';
        }
      }
    }
  }

  setupEditMode(itemId) {
    this.editMode = true;
    this.isStatusDisabled = false;
    this.btnName = 'Update';
    this.getItemData(itemId);
  }

  fetchAdditionalData() {
    this.warehouseService.getLocationList().subscribe((dataList) => {
      this.location_list = dataList;
    });
    this.warehouseService.getStateList().subscribe((dataList) => {
      this.state_list = dataList;
    });
    this.warehouseService.getSalesempList().subscribe((dataList) => {
      this.sales_emp_list = dataList;
    });
    this.warehouseService.getPaymenttermList().subscribe((dataList) => {
      this.payment_terms_list = dataList;
    });
  }

  addInput(item: any) {
    // Check if there's already an empty row
    const hasEmptyRow = this.model.items.some(
      (existingItem: any) => !existingItem.item_id || existingItem.item_id === ''
    );

    // Only add if no empty row exists
    if (!hasEmptyRow) {
      this.model.items.push({
        id: '',
        item_id: '',
        item_no: '',
        warehouse_id: this.getPeedampalliWarehouseId(),
        quantity: 1,
        unit_price: 0,
        cog_distr_rule: '',
        discount: 0,
        discount_percent: 0,
        discount_amount: 0,
        distr_rule: '',
        tax_code: this.nilTaxCode || this.default_tax_code,
        total: 0,
        uom_code: '',
        remarks: '',
        cost_center_id: '',
        sold_price: 0,
        mrp_unit_price: 0,
        total_after_discount: 0,
        sub_total: 0,
        tax_amount: 0,
        is_deleted: false,
        _isEmptyRow: true
      });
    }
    this.updateGrandTotal();
  }

  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list?.find((uom) => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {
    let uom;
    if (item_id != '') {
      uom = this.item_list?.find((item) => item.id === item_id);
    }
    return uom ? uom.name : '';
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find((item) => item.id == code);
    return uom ? uom.rate_percentage : '';
  }

  onInputChange(event: any, index: number, field: string) {
    const activeItems = this.activeItems;
    if (index >= activeItems.length) return;

    const activeItem = activeItems[index];
    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    let val = event.target.value;
    this.model.items[originalIndex][field] = val;

    if (field === "sold_price") {
      this.calculateItemDiscounts(originalIndex);
      this.calculateLineTotals(originalIndex);
    } else if (field === "quantity") {
      this.calculateItemDiscounts(originalIndex);
      this.calculateLineTotals(originalIndex);
    } else if (field === "unit_price" || field === "mrp_unit_price") {
      this.calculateLineTotals(originalIndex);
    }

    this.updateGrandTotal();

    // After updating, make sure there's an empty row at the end
    this.ensureEmptyRowExists();
  }

  private ensureEmptyRowExists(): void {
    const activeItems = this.model.items.filter((i: any) => !i.is_deleted);
    const hasEmptyRow = activeItems.some((item: any) => !item.item_id || item.item_id === '');
    const hasRealItems = activeItems.some((item: any) => item.item_id && item.item_id !== '');

    if (hasRealItems && !hasEmptyRow) {
      this.addInput({});
    }
  }

  calculateItemDiscounts(index: number): void {
    const item = this.model.items[index];
    const quantity = parseFloat(item.quantity) || 0;
    const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;

    if (mrpPrice > 0 && soldPrice >= 0) {
      const discountAmount = (mrpPrice - soldPrice) * quantity;
      item.discount_amount = discountAmount > 0 ? discountAmount : 0;
      const totalMRP = mrpPrice * quantity;
      item.discount_percent = totalMRP > 0 ? (discountAmount / totalMRP) * 100 : 0;
      item.discount = item.discount_amount;
    } else {
      item.discount_amount = 0;
      item.discount_percent = 0;
      item.discount = 0;
    }
  }

  /**
 * Lets the user manually override the discount % for one specific line item
 * (e.g. footer/overall discount is 50%, but this item needs 55%).
 *
 * This only updates the single item, then calls updateGrandTotal() →
 * recalculateFooterTotals(), which purely SUMS every item's discount_amount
 * to derive the footer discount % — no redistribution to other rows.
 */
  onItemDiscountPercentChange(event: any, index: number): void {
    const activeItems = this.activeItems;
    if (index >= activeItems.length) return;

    const activeItem = activeItems[index];
    if (!activeItem) return;

    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    const item = this.model.items[originalIndex];
    if (!item || !item.item_id || item.item_id === '' || item.is_deleted) return;

    const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
    const quantity = parseFloat(item.quantity) || 0;

    if (mrpPrice <= 0 || quantity <= 0) {
      // Nothing to discount against — revert display
      event.target.value = this.decimalPipe.transform(item.discount_percent, '1.2-2');
      return;
    }

    let enteredPercent = parseFloat((event.target.value || '').toString().replace('%', ''));
    if (isNaN(enteredPercent)) enteredPercent = 0;
    if (enteredPercent < 0) enteredPercent = 0;
    if (enteredPercent > 100) {
      enteredPercent = 100;
      this.alertService.showAlert('Invalid Discount', 'Discount percent cannot exceed 100%', 'warning');
    }

    const itemMRPTotal = mrpPrice * quantity;
    const discountAmount = Math.round(((itemMRPTotal * enteredPercent) / 100) * 100) / 100;
    const soldPrice = Math.round(Math.max((itemMRPTotal - discountAmount) / quantity, 0) * 1000) / 1000;

    item.sold_price = soldPrice;
    item.discount_amount = discountAmount;
    item.discount_percent = enteredPercent;
    item.discount = discountAmount;
    item.total_after_discount = Math.round((quantity * soldPrice) * 100) / 100;
    item.sub_total = item.total_after_discount;
    item.total = item.total_after_discount;

    item.tax_amount = 0;
    item.tax_code = this.nilTaxCode || this.default_tax_code || '';
    item.tax_rate = '0';

    if (!(parseFloat(item.sold_price) > 0)) {
      this.showZeroQuotePriceAlert(item);
    }
    this.updateGrandTotal();
  }

  /**
   * Same idea as onItemDiscountPercentChange, but the user enters the
   * discount AMOUNT directly for this one line item instead of a %.
   * Only this item is updated; footer totals are re-summed afterward.
   */
  onItemDiscountAmountChange(event: any, index: number): void {
    const activeItems = this.activeItems;
    if (index >= activeItems.length) return;

    const activeItem = activeItems[index];
    if (!activeItem) return;

    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    const item = this.model.items[originalIndex];
    if (!item || !item.item_id || item.item_id === '' || item.is_deleted) return;

    const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
    const quantity = parseFloat(item.quantity) || 0;

    if (mrpPrice <= 0 || quantity <= 0) {
      // Nothing to discount against — revert display
      event.target.value = item.discount_amount;
      return;
    }

    const itemMRPTotal = mrpPrice * quantity;

    let enteredAmount = parseFloat(event.target.value);
    if (isNaN(enteredAmount)) enteredAmount = 0;
    if (enteredAmount < 0) enteredAmount = 0;
    if (enteredAmount > itemMRPTotal) {
      enteredAmount = itemMRPTotal;
      this.alertService.showAlert('Invalid Discount', 'Discount amount cannot exceed this item\'s MRP total', 'warning');
    }

    const discountAmount = Math.round(enteredAmount * 100) / 100;
    const discountPercent = itemMRPTotal > 0
      ? Math.round(((discountAmount / itemMRPTotal) * 100) * 100) / 100
      : 0;
    const soldPrice = Math.round(Math.max((itemMRPTotal - discountAmount) / quantity, 0) * 1000) / 1000;

    item.sold_price = soldPrice;
    item.discount_amount = discountAmount;
    item.discount_percent = discountPercent;
    item.discount = discountAmount;
    item.total_after_discount = Math.round((quantity * soldPrice) * 100) / 100;
    item.sub_total = item.total_after_discount;
    item.total = item.total_after_discount;

    item.tax_amount = 0;
    item.tax_code = this.nilTaxCode || this.default_tax_code || '';
    item.tax_rate = '0';

    if (!(parseFloat(item.sold_price) > 0)) {
      this.showZeroQuotePriceAlert(item);
    }
    this.updateGrandTotal();
  }

  calculateLineTotals(index: number): void {
    const item = this.model.items[index];
    const quantity = parseFloat(item.quantity) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;

    const subTotal = quantity * soldPrice;
    item.sub_total = subTotal;
    item.total_after_discount = subTotal;

    item.tax_code = this.nilTaxCode || this.default_tax_code || '';
    item.tax_rate = '0';
    item.tax_amount = 0;
    item.total = subTotal;

    this.updateGrandTotal();
  }

  checkPrice(item: any, index: number, field: string): boolean {
    this.calculateUnitPrice(item);
    return true;
  }

  calculateUnitPrice(item) {
    let quantity = parseFloat(item.quantity);
    let mrp_unit_price = parseFloat(item.mrp_unit_price);
    let total_after_discount = parseFloat(item.total_after_discount || 0);

    if (isNaN(quantity) || isNaN(mrp_unit_price) || quantity <= 0) {
      item.discount = 0;
      item.discount_percent = 0;
      return;
    }

    let unit_price_after_discount = total_after_discount / quantity;
    let discount_amount = mrp_unit_price - unit_price_after_discount;
    let discount_percent = (discount_amount / mrp_unit_price) * 100;

    item.discount = this.formatNumber(discount_amount);
    item.discount_percent = this.formatNumber(discount_percent);
  }

  preventNegative(event: KeyboardEvent): void {
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.unit_price) || 0;
    const discount = parseFloat(item.discount) || 0;
    const tax_rate = parseFloat(item.tax_rate) || 0;
    let sub_total_amount = parseFloat(item.total_after_discount) || 0;
    const tax_amount = (sub_total_amount * tax_rate) / 100;
    item.tax_amount = tax_amount;
    let total_amount = sub_total_amount + tax_amount;
    return total_amount;
  }

  // ===== CORE DISCOUNT SPLIT-UP METHODS =====

  /**
   * Recalculates all footer totals based on line items
   * The discount is already split proportionally across items
   */
  private recalculateFooterTotals(): void {
    // SUB_TOTAL = sum of MRP × Quantity (ONLY for items with MRP > 0)
    let subTotalMRP = this.model.items.reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    this.model.sub_total = this.formatNumber(subTotalMRP);

    // Total discount = sum of all line item discounts
    let totalDiscountAmount = this.model.items.reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum;
      return sum + (parseFloat(item.discount_amount) || 0);
    }, 0);

    // Calculate overall discount percentage based on total MRP
    const overallDiscountPercent = subTotalMRP > 0
      ? (totalDiscountAmount / subTotalMRP) * 100
      : 0;

    this.model.discount_percent = this.formatNumber(overallDiscountPercent);
    this.model.discount = this.formatNumber(totalDiscountAmount);

    // GROSS AMOUNT = sum of (sold_price × quantity)
    const grossAmount = this.model.items.reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum;
      const quantity = parseFloat(item.quantity) || 0;
      const soldPrice = parseFloat(item.sold_price) || 0;
      return sum + (quantity * soldPrice);
    }, 0);

    this.model.gross_amount = this.formatNumber(grossAmount);

    // Line items: zero tax (tax at footer level)
    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '' && !item.is_deleted) {
        const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
        if (mrpPrice === 0) {
          item.tax_amount = 0;
          item.tax_rate = '0';
          item.total = 0;
          item.sub_total = 0;
          item.total_after_discount = 0;
          item.sold_price = 0;
          item.discount_amount = 0;
          item.discount_percent = 0;
          item.discount = 0;
          return;
        }
        item.tax_amount = 0;
        item.tax_rate = '0';
        const quantity = parseFloat(item.quantity) || 0;
        const soldPrice = parseFloat(item.sold_price) || 0;
        item.total = quantity * soldPrice;
        item.sub_total = quantity * soldPrice;
        item.total_after_discount = quantity * soldPrice;
      }
    });

    const freight = parseFloat(this.model.freight) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;

    // Calculate tax based on selected rate
    // let footerTax = parseFloat(this.model.tax) || 0;
    // if (footerTax === 0 && this.selectedTaxRate > 0 && grossAmount > 0) {
    //   footerTax = (grossAmount * this.selectedTaxRate) / 100;
    //   this.model.tax = this.formatNumber(footerTax);
    // }

    let footerTax = parseFloat(this.model.tax) || 0;
    if (!this.isLoadingRecord && this.selectedTaxRate > 0) {
      footerTax = (grossAmount * this.selectedTaxRate) / 100;
      this.model.tax = this.formatNumber(footerTax);
    }

    const total = grossAmount + freight + footerTax + roundOff;
    this.model.total = this.formatNumber(total);
  }


  /**
   * Applies a uniform discount percentage across all items
   * The discount is proportionally split based on each item's MRP total
   */
  private applyUniformDiscountToItems(discountPercent: number): void {
    // Calculate total MRP across all items (ONLY for items with MRP > 0)
    const totalMRP = this.model.items.reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum; // Skip items with zero MRP
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    if (totalMRP === 0) {
      this.model.discount = this.formatNumber(0);
      this.model.discount_percent = this.formatNumber(0);
      return;
    }

    // Calculate total discount amount based on percentage
    const totalDiscountAmount = (totalMRP * discountPercent) / 100;

    // Track sum of distributed discounts for rounding adjustment
    let distributedTotal = 0;

    this.model.items.forEach((item: any, index: number) => {
      // Skip empty rows, deleted items, and items with zero MRP
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) {
        // Zero MRP items: reset everything
        item.sold_price = 0;
        item.discount_amount = 0;
        item.discount_percent = 0;
        item.discount = 0;
        item.total_after_discount = 0;
        item.sub_total = 0;
        item.total = 0;
        item.tax_amount = 0;
        return;
      }

      const quantity = parseFloat(item.quantity) || 0;
      const itemMRPTotal = quantity * mrpPrice;

      // Calculate proportional discount amount for this item
      // (Item MRP / Total MRP) × Total Discount Amount
      let itemDiscountAmount = (itemMRPTotal / totalMRP) * totalDiscountAmount;

      // Round to 2 decimal places
      itemDiscountAmount = Math.round(itemDiscountAmount * 100) / 100;

      // For the last item, adjust for rounding differences
      const isLastItem = index === this.model.items.length - 1 ||
        this.model.items.slice(index + 1).every((i: any) =>
          !i.item_id || i.item_id === '' || i.is_deleted ||
          parseFloat(i.mrp_unit_price) === 0
        );

      if (isLastItem) {
        // Adjust the last item's discount to make the total exactly match
        const remainingDiscount = totalDiscountAmount - distributedTotal;
        itemDiscountAmount = Math.round(remainingDiscount * 100) / 100;
      }

      distributedTotal += itemDiscountAmount;

      // Calculate discount percentage for this item
      const itemDiscountPercent = itemMRPTotal > 0
        ? (itemDiscountAmount / itemMRPTotal) * 100
        : 0;

      // Calculate sold price after discount
      const soldPrice = quantity > 0
        ? (itemMRPTotal - itemDiscountAmount) / quantity
        : 0;

      // Update item with calculated values
      item.discount_amount = itemDiscountAmount;
      item.discount_percent = Math.round(itemDiscountPercent * 100) / 100;
      item.discount = item.discount_amount;
      item.sold_price = Math.round(soldPrice * 1000) / 1000; // 3 decimal places
      item.total_after_discount = itemMRPTotal - itemDiscountAmount;
      item.sub_total = item.total_after_discount;
      item.total = item.total_after_discount;

      // Reset tax (tax applied at footer level)
      item.tax_amount = 0;
      item.tax_code = this.nilTaxCode || this.default_tax_code || '';
      item.tax_rate = '0';
    });

    // Update footer discount values
    this.model.discount = this.formatNumber(totalDiscountAmount);
    this.model.discount_percent = this.formatNumber(discountPercent);
  }



  /**
   * Handles discount changes from the footer
   * Supports both percentage and amount entry
   */
  changeDiscount(type: string): void {
    if (this.isApplyingFooterDiscount) return;

    this.isApplyingFooterDiscount = true;

    try {
      // Calculate total MRP amount (ONLY for items with MRP > 0)
      let totalMRP = this.model.items.reduce((sum: number, item: any) => {
        if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
        const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
        if (mrpPrice === 0) return sum;
        const quantity = parseFloat(item.quantity) || 0;
        return sum + (mrpPrice * quantity);
      }, 0);

      if (totalMRP === 0) {
        this.model.discount = this.formatNumber(0);
        this.model.discount_percent = this.formatNumber(0);
        return;
      }

      let discountPercent = parseFloat(this.model.discount_percent) || 0;
      let discountAmount = parseFloat(this.model.discount) || 0;

      if (type === "discount_percent") {
        // User entered percentage - calculate amount
        if (discountPercent < 0) discountPercent = 0;
        if (discountPercent > 100) {
          discountPercent = 100;
          this.model.discount_percent = 100;
          this.alertService.showAlert('Invalid Discount', 'Discount percent cannot exceed 100%', 'warning');
        }
        // Calculate amount from percentage
        discountAmount = (totalMRP * discountPercent) / 100;
        this.model.discount = this.formatNumber(discountAmount);
      } else if (type === "discount_amount") {
        // User entered amount - calculate percentage
        if (discountAmount < 0) discountAmount = 0;
        if (discountAmount > totalMRP) {
          discountAmount = totalMRP;
          this.model.discount = this.formatNumber(discountAmount);
          this.alertService.showAlert('Invalid Discount', 'Discount amount cannot exceed total MRP', 'warning');
        }
        // Calculate percentage from amount
        discountPercent = totalMRP > 0 ? (discountAmount / totalMRP) * 100 : 0;
        this.model.discount_percent = this.formatNumber(discountPercent);
      }

      // Apply the discount proportionally to all items
      this.applyUniformDiscountToItems(discountPercent);
      this.recalculateFooterTotals();

      if (this.hasZeroQuotePrice()) {
        this.alertService.showAlert(
          'Warning!',
          'This discount makes the quote price 0 for one or more items. Please reduce the discount.',
          'warning'
        );
      }

    } finally {
      this.isApplyingFooterDiscount = false;
    }
  }


  onDiscountPercentChange(): void {
    this.changeDiscount('discount_percent');
  }

  onDiscountAmountChange(): void {
    this.changeDiscount('discount_amount');
  }

  onTaxChange(event: any): void {
    const rawValue = (event.target as HTMLInputElement).value;
    this.model.tax = rawValue;

    // If tax rate is 0%, we allow manual editing
    if (this.selectedTaxRate === 0) {
      this.recalculateFooterTotals();
      return;
    }

    const grossAmount = parseFloat(this.model.gross_amount) || 0;
    if (this.selectedTaxRate > 0) {
      const recalculatedTax = (grossAmount * this.selectedTaxRate) / 100;
      this.model.tax = this.formatNumber(recalculatedTax);
    }

    this.recalculateFooterTotals();
  }

  onFooterTaxChange(event: any): void {
    const selectedRate = parseFloat(event.target.value) || 0;
    this.selectedTaxRate = selectedRate;

    const grossAmount = parseFloat(this.model.gross_amount) || 0;
    const taxAmount = (grossAmount * selectedRate) / 100;
    this.model.tax = this.formatNumber(taxAmount);

    this.recalculateFooterTotals();
  }

  updateGrandTotal(): void {
    if (this.isApplyingFooterDiscount) return;
    this.recalculateFooterTotals();
  }

  // ===== END OF DISCOUNT SPLIT-UP METHODS =====

  addOneMonth(date: Date): string {
    const d = new Date(date);
    d.setMonth(d.getMonth() + 1);
    if (d.getMonth() !== (date.getMonth() + 1) % 12) {
      d.setDate(0);
    }
    return d.toISOString().slice(0, 10);
  }


  onNextFollowupDateChange(): void {
    if (!this.model.next_followup_date) {
      return;
    }
    const followupDate = this.parseDateString(this.model.next_followup_date);
    this.model.valid_until = this.addMonths(followupDate, 2);
  }

  private parseDateString(dateStr: string): Date {
    // Parse as local date (avoids UTC shift issues that new Date('YYYY-MM-DD') can cause)
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  private addMonths(date: Date, months: number): string {
    const d = new Date(date);
    const targetMonth = d.getMonth() + months;
    d.setMonth(targetMonth);
    // Handle month-end overflow (e.g. Jan 31 + 1 month shouldn't become Mar 3)
    if (d.getMonth() !== ((targetMonth % 12) + 12) % 12) {
      d.setDate(0);
    }
    return d.toISOString().slice(0, 10);
  }

  send() {
    this.ngForm.onSubmit(undefined);
  }
  onFormSubmit(f: NgForm) {
    console.log('onFormSubmit CALLED. Form valid?', f.form.valid);

    if (this.model.status !== 'Cancelled') {
      if (!this.is_bpo_user) {
        const missingFields: string[] = [];

        if (!this.model.sr_visit || String(this.model.sr_visit).trim() === '') {
          missingFields.push('SR Visit / Field Visit');
        }
        if (!this.model.response || String(this.model.response).trim() === '') {
          missingFields.push('Customer Response');
        }
        if (
          this.model.quote_value === null ||
          this.model.quote_value === undefined ||
          String(this.model.quote_value).trim() === ''
        ) {
          missingFields.push('Budget Value');
        }
        if (!this.model.executive_status || String(this.model.executive_status).trim() === '') {
          missingFields.push('Executive Status');
        }
        if (!this.model.narration || String(this.model.narration).trim() === '') {
          missingFields.push('Executive Remarks');
        }
        if (
          !this.isExecutiveStatusClosed &&
          (!this.model.due_date || String(this.model.due_date).trim() === '')
        ) {
          missingFields.push('Executive Next Followup Date');
        }

        if (missingFields.length > 0) {
          this.alertService.showAlert(
            'Warning!',
            `Please fill all required executive fields: ${missingFields.join(', ')}.`,
            'warning'
          );
          return;
        }
      }

      if (!f.form.valid) {
        this.alertService.showAlert(
          'Warning!',
          'Please fill all the required fields.',
          'warning'
        );
        return;
      }
    }

    const invalidItems = this.model.status === 'Cancelled' ? [] : this.getItemsWithoutMRP();
    if (invalidItems.length > 0) {
      const itemNos = invalidItems
        .map((item: any) => item.item_no || 'N/A')
        .join(', ');

      this.alertService.showAlert(
        'Price Missing!',
        `The following item(s) do not have a price (MRP) set: ${itemNos}. Please update the price before saving.`,
        'warning'
      );
      return;
    }
    if (this.hasZeroQuotePrice()) {
      this.alertService.showAlert(
        'Warning!',
        'Quote price cannot be 0 for any item. Please update the price before saving.',
        'warning'
      );
      return;
    }
    this.saveFormsubmit(f);
  }

  private getItemsWithoutMRP(): any[] {
    const realItems = (this.model.items || []).filter(
      (item: any) => item.item_id && item.item_id !== '' && !item.is_deleted
    );

    console.log('=== MRP VALIDATION CHECK (all fields) ===');
    realItems.forEach((item: any) => {
      console.log(item.item_name || item.item_no, {
        mrp_unit_price: item.mrp_unit_price,
        mrp: item.mrp,
        mrp_price: item.mrp_price,
        unit_price: item.unit_price,
        standard_price: item.standard_price,
      });
    });

    return realItems.filter((item: any) => {
      // Check every plausible field name the modal might have used
      const candidates = [
        item.mrp_unit_price,
        item.mrp,
        item.mrp_price,
      ];

      const validValue = candidates.find((v) => {
        if (v === null || v === undefined || v === '') return false;
        const n = parseFloat(v);
        return !isNaN(n) && n > 0;
      });

      return validValue === undefined; // true = invalid/missing MRP
    });
  }

  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    let itemId = dataModel.id || this.itemId;

    const itemsData = this.model.items.filter(
      (existingItem) => existingItem.item_id && existingItem.item_id !== '',
    );

    if (itemId == '' || itemId == undefined || itemId == 0) {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  getNextItem() {
    this.apiService
      .post('documentnumbering/getNextItem', {
        code_type: this.model.branch_id,
        menu_id: this.menuId,
      })
      .subscribe((data) => {
        if (data.data != '') {
          this.model.enquiry_no = data.data;
        } else {
          this.model.enquiry_no = '';
          this.alertService.showAlert(
            'Warning!',
            'Please set the Document number format.',
            'warning',
          );
          return;
        }
      });
  }

  getItemData(item_id: any) {
    this.apiService.get('salesenquiry/' + item_id).subscribe((data) => {
      this.isLoadingRecord = true;
      this.model = data.data;

      if (this.model.executive_id && !this.model.executive?.name) {
        this.model.executive = {
          id: this.model.executive_id,
          name: this.model.ExecutiveName || this.model.executive?.name || ''
        };
      }
      if (this.model.tele_caller_id && !this.model.tele_caller?.name) {
        this.model.tele_caller = {
          id: this.model.tele_caller_id,
          name: this.model.TeleCallerName || this.model.tele_caller?.name || ''
        };
      }

      let freight_tax_amount = this.model.freight_charges?.reduce((sum, item) => {
        return sum + (parseFloat(item.tax_amount) || 0);
      }, 0) || 0;
      this.model.freight_tax_amount = freight_tax_amount;

      const savedTax = parseFloat(this.model.tax) || 0;
      const savedGross = parseFloat(this.model.gross_amount) || 0;
      this.selectedTaxRate = 0;
      if (savedTax > 0 && savedGross > 0) {
        const matchingRate = this.tax_rates_list.find(t => {
          if (t.rate === 0) return false;
          const expectedTax = (savedGross * t.rate) / 100;
          return Math.abs(expectedTax - savedTax) < 0.01;
        });
        if (matchingRate) {
          this.selectedTaxRate = matchingRate.rate;
        }
      }

      if (this.model.items && this.model.items.length > 0) {
        this.model.items.forEach((item: any) => {
          if (!item.mrp_unit_price || parseFloat(item.mrp_unit_price) === 0) {
            item.mrp_unit_price = item.unit_price || 0;
          }

          const quantity = parseFloat(item.quantity) || 1;
          const totalAfterDiscount = parseFloat(item.total_after_discount) || 0;

          const hasSoldPrice = item.sold_price !== undefined &&
            item.sold_price !== null &&
            item.sold_price !== '';

          if (hasSoldPrice) {
            item.sold_price = parseFloat(item.sold_price) || 0;
          } else if (totalAfterDiscount > 0 && quantity > 0) {
            item.sold_price = totalAfterDiscount / quantity;
          } else {
            item.sold_price = null;
          }

          const mrp = parseFloat(item.mrp_unit_price) || 0;
          const soldPrice = parseFloat(item.sold_price) || 0;

          if (mrp > 0 && soldPrice > 0) {
            const discountAmount = (mrp - soldPrice) * quantity;
            item.discount_amount = discountAmount > 0 ? discountAmount : 0;
            item.discount_percent = (mrp * quantity) > 0 ? (discountAmount / (mrp * quantity)) * 100 : 0;
            item.discount = item.discount_amount;
          } else {
            item.discount_amount = 0;
            item.discount_percent = 0;
            item.discount = 0;
          }

          item.tax_code = this.nilTaxCode || this.default_tax_code || '';
          item.tax_rate = '0';
          item.tax_amount = 0;
          item.total = totalAfterDiscount || 0;
          item.sub_total = totalAfterDiscount || 0;
        });
      }

      this.addInput('');
      this.recalculateFooterTotals();
      this.isLoadingRecord = false;
      this.initializeContextMenus();
      this.itemSearchResults = new Array(this.model.items.length).fill([]);
    });
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe((data) => {
      var dataList = data.data;
      this.sales_emp_list = dataList?.sales_emp_list;
      this.payment_terms_list = dataList?.payment_terms_list;
      this.uom_group_list = dataList?.uom_group_list;
      this.location_list = dataList?.location_list;
      this.cost_center_list = dataList?.cost_center_list;
      this.item_list = dataList?.item_list;
      this.tax_group_list = dataList?.output_taxgroup_list;
      this.warehouse_list = dataList?.warehouse_list;
      this.currency_list = dataList?.currency_list;
      this.userbranch_list = dataList?.userbranch_list;
      this.company_list = dataList?.company_list;
      this.cost_heads_list = dataList?.cost_heads_list;
      this.branchshowroom_list = dataList?.branchshowroom_list;
      this.department_list = dataList?.department_list || [];
      this.enquiryProductList = dataList?.enquiry_product_code_list || [];
      this.source_list = dataList?.source_list;

      const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
      if (nilTax) {
        this.nilTaxCode = nilTax.id;
      } else {
        this.nilTaxCode = this.default_tax_code || '';
      }

      this.teleCallerStatusOptions = [
        'Cold', 'Warm', 'HOT', 'CLOSED/BOOKED', 'ORDER LOST', 'NO RESPONSE', 'CANCELED'
      ];
      this.executiveStatusOptions = [
        'Cold', 'Warm', 'HOT', 'CLOSED/BOOKED', 'ORDER LOST', 'NO RESPONSE', 'CANCELED'
      ];
      this.srVisitOptions = ['Yes', 'No'];

      this.setLoggedInUserDepartment();
    });
  }

  shouldShowOrderLostValue(): boolean {
    return this.model.executive_status === 'ORDER LOST';
  }

  setLoggedInUserDepartment() {
    const empDetails = this.userService.getEmpDetails();
    if (empDetails) {
      if (empDetails.department_id && this.department_list?.length) {
        this.logged_in_department = this.department_list.find(
          (dept: any) => dept.id == empDetails.department_id,
        );
      }
      this.logged_in_department_name =
        this.logged_in_department?.name ||
        empDetails.department_name ||
        empDetails.department ||
        '';
      this.applyDepartmentBasedRestrictions();
      if (!this.itemId || this.itemId === 0) {
        this.autoAssignTeleCallerForBPOUser();
      }
    }
  }

  applyDepartmentBasedRestrictions() {
    const deptUpper = (this.logged_in_department_name || '').trim().toUpperCase();
    if (deptUpper === 'BPO') {
      this.is_executive_fields_disabled = true;
      this.is_telecaller_fields_disabled = false;
      this.is_bpo_user = true;
      this.is_sales_user = false;
    } else if (
      ['SALES', 'COMMERCIAL SALES', 'SHOWROOM SALES'].includes(deptUpper)
    ) {
      this.is_telecaller_fields_disabled = false;
      this.is_executive_fields_disabled = false;
      this.is_bpo_user = false;
      this.is_sales_user = true;
    } else {
      this.is_telecaller_fields_disabled = false;
      this.is_executive_fields_disabled = false;
      this.is_bpo_user = false;
      this.is_sales_user = false;
    }
  }

  get isTeleCallerStatusClosed(): boolean {
    return this.model.tele_caller_status === 'CLOSED/BOOKED';
  }

  get isExecutiveStatusClosed(): boolean {
    return this.model.executive_status === 'CLOSED/BOOKED';
  }

  getExchangeRate() {
    this.exchangeRateService
      .getConvertRate(this.model.currency_id, this.model.enquiry_date)
      .subscribe((exchange_rate) => {
        this.model.exchange_rate = exchange_rate;
      });
  }

  // saveItem(model: any) {
  //   this.apiService.post('salesenquiry/add', model).subscribe((data) => {
  //     if (data.status == 'success') {
  //       this.toastr.success(data.message, 'Success');
  //       this.back();
  //       this.masterService.setSenquiryDataList(data.data);
  //     } else {
  //       this.toastr.error(data.message, 'Error');
  //     }
  //   });
  // }

  private extractExecutiveAssignmentMessage(payload: any): string | null {
    let msg = '';

    if (typeof payload === 'string') {
      try { payload = JSON.parse(payload); } catch { msg = payload; }
    }

    if (payload && typeof payload === 'object') {
      msg = payload.message || payload.error?.message || '';
    }

    if (!msg) return null;

    const normalized = msg.toLowerCase();
    return (normalized.includes('sales executive') || normalized.includes('already handling'))
      ? msg
      : null;
  }

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('salesenquiry/add', model).subscribe({
      next: (data) => {
        if (data.status == 'success') {
          this.toastr.success(data.message, 'Success');
          this.back();
          this.masterService.setSenquiryDataList(data.data);
        } else {
          const execMsg = this.extractExecutiveAssignmentMessage(data);
          if (execMsg) {
            this.toastr.error(execMsg, 'Executive Assignment Error');
          } else {
            this.toastr.error(data.message, 'Error');
          }
        }
      },
      error: (error) => {
        console.error('Error saving sales enquiry:', error);
        const execMsg = this.extractExecutiveAssignmentMessage(error.error);
        if (execMsg) {
          this.toastr.error(execMsg, 'Executive Assignment Error');
        } else if (error.error && error.error.message) {
          this.toastr.error(error.error.message, 'Error');
        } else {
          this.toastr.error(
            (typeof error.error === 'string' ? error.error : error.error?.message) || 'Error saving sales enquiry',
            'Error'
          );
        }
      },
      complete: () => {
        this.loadingService.hide();
      }
    });
  }

  // updateItem(model: any) {
  //   this.loadingService.show();
  //   let itemId = model.id;

  //   const updateData = {
  //     ...model,
  //     items_to_delete: this.itemsToDelete,
  //   };

  //   this.apiService
  //     .post('salesenquiry/update/' + itemId, updateData)
  //     .subscribe({
  //       next: (data) => {
  //         if (data.status == 'success') {
  //           this.model.items = this.model.items.filter(
  //             (item) =>
  //               !item.is_deleted || !this.itemsToDelete.includes(item.id),
  //           );
  //           this.itemsToDelete = [];
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setSenquiryDataList(data.data);
  //           this.back();
  //         } else {
  //           this.toastr.error(data.message, 'Error');
  //         }
  //       },
  //       error: (error) => {
  //         console.error('Error updating sales enquiry:', error);
  //       },
  //       complete: () => {
  //         this.loadingService.hide();
  //       },
  //     });
  // }

  updateItem(model: any) {
    this.loadingService.show();
    let itemId = model.id || this.itemId;

    const updateData = {
      ...model,
      items_to_delete: this.itemsToDelete,
    };

    this.apiService.post('salesenquiry/update/' + itemId, updateData).subscribe({
      next: (data) => {
        if (data.status == 'success') {
          this.model.items = this.model.items.filter(
            (item) =>
              !item.is_deleted || !this.itemsToDelete.includes(item.id),
          );
          this.itemsToDelete = [];
          this.toastr.success(data.message, 'Success');
          this.masterService.setSenquiryDataList(data.data);
          this.back();
        } else {
          const execMsg = this.extractExecutiveAssignmentMessage(data);
          if (execMsg) {
            this.toastr.error(execMsg, 'Executive Assignment Error');
          } else {
            this.toastr.error(data.message, 'Error');
          }
        }
      },
      error: (error) => {
        console.error('Error updating sales enquiry:', error);
        const execMsg = this.extractExecutiveAssignmentMessage(error.error);
        if (execMsg) {
          this.toastr.error(execMsg, 'Executive Assignment Error');
        } else if (error.error && error.error.message) {
          this.toastr.error(error.error.message, 'Error');
        } else {
          this.toastr.error('Error updating sales enquiry', 'Error');
        }
      },
      complete: () => {
        this.loadingService.hide();
      }
    });
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  updateExistingItemsTaxCode(): void {
    if (!this.model.items || this.model.items.length === 0) {
      return;
    }

    let newTaxCode = '';
    if (
      this.model.tax_applicable === 'No' ||
      this.model.tax_applicable === false ||
      this.model.tax_applicable === 'no'
    ) {
      const nilTax = this.tax_group_list?.find((t) => {
        const rate = parseFloat(t.rate_percentage);
        return rate === 0;
      });
      newTaxCode = nilTax ? nilTax.id : '';
    } else {
      newTaxCode =
        this.default_tax_code || localStorage.getItem('default_tax_code') || '';
    }

    if (!newTaxCode) return;

    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '') {
        item.tax_code = newTaxCode;
        item.tax_rate = this.getTaxRate(newTaxCode);
      }
    });

    this.updateGrandTotal();
  }

  // isItemAlreadyAdded(itemId: number, currentIndex?: number): boolean {
  //   return this.model.items.some((existingItem: any, index: number) => {
  //     if (currentIndex !== undefined && index === currentIndex) {
  //       return false;
  //     }
  //     return existingItem.item_id && existingItem.item_id === itemId;
  //   });
  // }


  isItemAlreadyAdded(itemId: number, currentIndex?: number): boolean {
    // Check if this item is already in the items list (excluding deleted items)
    const existingItem = this.model.items.find((item: any, index: number) => {
      // Skip if it's the current row being edited
      if (currentIndex !== undefined && index === currentIndex) {
        return false;
      }
      // Skip deleted items
      if (item.is_deleted) {
        return false;
      }
      // Check if item_id matches and is not empty
      return item.item_id && item.item_id === itemId;
    });

    return !!existingItem;
  }

  showDuplicateItemAlert(itemName: string): void {
    this.toastr.warning(`"${itemName}" is already added in another line item.`, 'Duplicate Item');
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg',
    };
    let modalRef: any;
    if (type == 'customer') {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = 'Customer';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (item.addresses_json && typeof item.addresses_json === 'string') {
          try {
            item.addresses = JSON.parse(item.addresses_json);
          } catch (e) {
            item.addresses = [];
          }
        } else if (item.addresses) {
          item.addresses = item.addresses;
        } else {
          item.addresses = [];
        }

        if (item.contact_persons_json && typeof item.contact_persons_json === 'string') {
          try {
            item.contactPersons = JSON.parse(item.contact_persons_json);
          } catch (e) {
            item.contactPersons = [];
          }
        }

        const previousTaxApplicable = this.model.tax_applicable;
        this.model.customer = item;
        this.model.customer_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.model.currency_id = item.currency_id;
        this.bp_currency_id = item.currency_id;
        this.model.sales_emp_id = item.sales_emp_id;
        this.model.tax_applicable = item.tax_applicable;

        if (previousTaxApplicable !== this.model.tax_applicable) {
          this.updateExistingItemsTaxCode();
        }

        this.setDefaultContactPerson();
        this.autoFillFromCustomerBP(item.id);
        modalRef.close();
      });
    } else if (type == 'payment_terms') {
      const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    } else if (type == 'owner') {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.owner = item;
        this.model.owner_id = item.id;
        modalRef.close();
      });
    } else if (type == 'bp_project') {
      modalOptions = {
        keyboard: false,
        size: 'lg',
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.bp_project = item;
        this.model.bp_project_id = item.id;
        modalRef.close();
      });
    } else if (type == 'sales_emp') {
      modalOptions = {
        keyboard: false,
        size: 'xl',
      };
      modalRef = this.mService.open(SalesempComponent, modalOptions);
    } else if (type == 'executive') {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'AllEmployee';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.executive = item;
        this.model.executive_id = item.id;
        this.model.branch_showroom_id = null;
        if (item.branch_id) {
          const matchedBranch = this.branchshowroom_list?.find(
            (branch: any) => branch.id === item.branch_id
          );
          if (matchedBranch) {
            this.model.branch_showroom_id = matchedBranch.id;
          }
        }
        modalRef.close();
      });
    } else if (type == 'tele_caller') {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'AllEmployee';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.tele_caller = item;
        this.model.tele_caller_id = item.id;
        modalRef.close();
      });
    } else if (type == 'items') {
      this.updateExistingItemsTaxCode();
      this.modalService.selectMultipleItems(
        this,
        2,
        '',
        this.model.tax_applicable,
        {
          checkDuplicate: (itemId: number) => this.isItemAlreadyAdded(itemId),
          showWarning: (message: string) => this.toastr.warning(message, 'Duplicate Item')
        }
      );
    } else if (type == 'freight_charges') {
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.module_type = 'sales';
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        this.model.freight_charges = item.freight_charges;
        let freight_tax_amount = item.freight_tax_amount;
        let freight_amount = item.freight_amount;
        this.model.freight_tax_amount = freight_tax_amount;
        this.model.freight = this.formatNumber(freight_amount);
        this.updateGrandTotal();
      });
    }
  }

  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
    };
    const modalRef = this.mService.open(LocationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }

  openAddStatesModal(country_id: any): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
    };
    const modalRef = this.mService.open(StatesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.country_id = country_id;
  }

  setDefaultContactPerson(): void {
    const defaultContact = this.model.customer?.contactPersons?.find(
      (person: any) => person.is_default === 1,
    );
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }

  back() {
    this.tabService.back('sales/enquiry', this.tabId);
  }

  setNumberFormat(value: any, key: any): void {
    this.model[key] = this.formatNumber(value);
  }

  formatNumber(value: any): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }
    const num = parseFloat(value);
    if (isNaN(num)) {
      return '';
    }

    return (Math.floor(num * 100) / 100).toFixed(2);
  }
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1(
      'sales_enquiry',
      this.model,
    );
    this.contextMainMenuOptions =
      this.contextMenuService.getContextMenuOptions1(
        'sales_enquiry',
        this.model,
      );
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

  onOptionSelected(data: any): void {
    const option = data.option;
    switch (option.action) {
      case 'edit':
        break;
      case 'delete':
        break;
      case 'cancel':
        this.modalService.cancelEntry(
          this,
          'salesenquiry',
          this.model.id,
          (updatedList) => {
            this.masterService.setSenquiryDataList(updatedList);
          },
        );
        break;
      case 'close':
        this.modalService.closeEntry(
          this,
          'salesenquiry',
          this.model.id,
          (updatedList) => {
            this.masterService.setSenquiryDataList(updatedList);
          },
        );
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap(
          'sales_enquiry',
          this.model.id,
          'sales',
        );
        break;
    }
  }

  findRecord() {
    this.title = 'View Sales Enquiry';
    this.isReadOnly = false;
    this.iconButtonService.findRecord(
      this.findNo,
      this.iconButtonService.model,
      'salesenquiry',
    );
  }

  addNewRecord() {
    this.title = 'View Sales Enquiry';
    this.title = 'Add Sales Enquiry';
    this.iconButtonService.addNewRecord('salesenquiry', this, this.model.id);
  }

  previousRecord() {
    this.title = 'View Sales Enquiry';
    this.iconButtonService.previousRecord(this.model.id, 'salesenquiry');
  }

  nextRecord() {
    this.title = 'View Sales Enquiry';
    this.iconButtonService.nextRecord(this.model.id, 'salesenquiry');
  }

  firstRecord() {
    this.title = 'View Sales Enquiry';
    this.iconButtonService.firstRecord('salesenquiry', this.model.id);
  }

  async lastRecord() {
    this.title = 'View Sales Enquiry';
    await this.iconButtonService.lastRecord(this.model.id, 'salesenquiry');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'salesenquiry');
  }

  async duplicateRecord() {
    this.title = 'Add Sales Enquiry';
    await this.iconButtonService.duplicateRecord('salesenquiry', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordSalesEnquiry(this.model, 'salesenquiry');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'sales_enquiry');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(
      event,
      this.findNo,
      'salesenquiry',
    );
    this.model.sub_total = this.formatNumber(this.model.sub_total);
    this.model.discount = this.formatNumber(this.model.discount);
    this.model.tax = this.formatNumber(this.model.tax);
    this.model.round_off = this.formatNumber(this.model.round_off);
    this.model.total = this.formatNumber(this.model.total);
    this.model.items.push({
      id: '',
      item_id: '',
      item_no: '',
      warehouse_id: this.getPeedampalliWarehouseId(),
      quantity: '',
      unit_price: '',
      cog_distr_rule: '',
      discount: 0.0,
      distr_rule: '',
      tax_code: '',
      total: '',
      uom_code: '',
      remarks: '',
      cost_center_id: '',
      quotation_quantity: '',
    });
    this.isReadOnly = true;
  }

  ngAfterViewInit(): void {
    // Inner grid scroll
    this.itemsScrollContainer?.nativeElement.addEventListener('scroll', this.scrollHandler, { passive: true });
    // Outer page scroll (capture:true so it fires on any scrollable ancestor too)
    window.addEventListener('scroll', this.scrollHandler, true);
  }


  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  getState(): any {
    return { inputValue: this.inputValue };
  }

  restoreState(state: any): void {
    if (state) {
      this.inputValue = state.inputValue || '';
    }
  }

  checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    if (item.quantity <= 0) {
      this.alertService
        .showAlert('Warning!', `Quantity should be minimum 1.`, 'warning')
        .then(() => {
          input.focus();
        });
    }
  }

  checkQuotePrice(event: any, item: any): void {
    if (!item || !item.item_id || item.item_id === '' || item.is_deleted) return;

    const price = parseFloat(event.target.value);
    if (isNaN(price) || price <= 0) {
      this.alertService
        .showAlert(
          'Warning!',
          `Quote price cannot be 0 for item ${item.item_no}. Please enter a valid price.`,
          'warning'
        )
        .then(() => {
          event.target.focus();
        });
    }
  }

  hasZeroQuotePrice(): boolean {
    if (this.model.status === 'Cancelled') return false; // allow saving a cancellation
    return (this.model.items || []).some(
      (item: any) =>
        item.item_id &&
        item.item_id !== '' &&
        !item.is_deleted &&
        !(parseFloat(item.sold_price) > 0)
    );
  }

  private showZeroQuotePriceAlert(item: any): void {
    this.alertService.showAlert(
      'Warning!',
      `Quote price cannot be 0 for item ${item.item_no}. Please reduce the discount.`,
      'warning'
    );
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
    }
  }

  markForDeletion(item: any, index: number): void {
    const activeItems = this.activeItems;
    if (index >= activeItems.length) return;

    const activeItem = activeItems[index];
    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    // Check if this is the last real item (not counting empty rows)
    const realItems = this.model.items.filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);

    if (activeItem.id && activeItem.id !== '') {
      const deletedItem = this.model.items.splice(originalIndex, 1)[0];
      if (deletedItem.id && !this.itemsToDelete.includes(deletedItem.id)) {
        this.itemsToDelete.push(deletedItem.id);
      }
    } else {
      this.model.items.splice(originalIndex, 1);
    }

    if (this.itemSearchResults.length > 0) {
      this.itemSearchResults = this.model.items.map(() => []);
    }

    // Ensure there's an empty row if there are real items
    const remainingRealItems = this.model.items.filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);
    const hasEmptyRow = this.model.items.some((i: any) => !i.item_id || i.item_id === '');

    if (remainingRealItems.length > 0 && !hasEmptyRow) {
      this.addInput({});
    }

    this.updateGrandTotal();
  }

  restoreItem(item: any): void {
    item.is_deleted = false;
    const index = this.itemsToDelete.indexOf(item.id);
    if (index > -1) {
      this.itemsToDelete.splice(index, 1);
    }
  }

  deleteItem(item: any, index: number): void {
    this.modalService.deleteItem(this, 'salesenquiry', item.id, index);
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
  }

  get activeItems() {
    // Get non-deleted items
    let active = this.model.items?.filter((i: any) => !i.is_deleted) || [];
    this.applyAllowedDefaultWarehouse(active);

    // Check if there's already an empty row (item_id is empty)
    const hasEmptyRow = active.some((item: any) => !item.item_id || item.item_id === '');

    // Only add empty row if there's at least one real item and no empty row yet
    const hasRealItems = active.some((item: any) => item.item_id && item.item_id !== '');

    if (hasRealItems && !hasEmptyRow) {
      // Add empty row at the end
      active.push({
        id: '',
        item_id: '',
        item_no: '',
        quantity: 1,
        unit_price: 0,
        cog_distr_rule: '',
        discount: 0,
        discount_percent: 0,
        discount_amount: 0,
        distr_rule: '',
        tax_code: this.nilTaxCode || this.default_tax_code,
        total: 0,
        uom_code: '',
        remarks: '',
        cost_center_id: '',
        sold_price: 0,
        mrp_unit_price: 0,
        total_after_discount: 0,
        sub_total: 0,
        tax_amount: 0,
        is_deleted: false,
        // Mark as empty row so we know it's not a real item
        _isEmptyRow: true
      });
    }

    return active;
  }

  getCostHeadKey(costHeadId: number): string {
    return `cost_head_${costHeadId}`;
  }

  getCostHeadCode(costHeadId: number): string {
    return `cost_head_${costHeadId}_code`;
  }

  getCostHeadType(costHeadId: number): string {
    return `cost_head_${costHeadId}_type`;
  }

  changeCurrencyType(currency_type: any) {
    let currency_id = 0;
    if (currency_type == 'BP Currency') {
      currency_id = this.bp_currency_id;
    } else if (currency_type == 'Local Currency') {
      let local_currency = this.userService.getLocalCurrency();
      currency_id = local_currency.id;
    }
    this.model.currency_id = currency_id;
  }

  openCostProfitModal(type: string, cost_head_id: any, activeIndex: any = ''): void {
    const activeItems = this.activeItems;
    if (activeIndex >= activeItems.length) return;

    const activeItem = activeItems[activeIndex];
    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg',
    };
    let modalRef: any;
    if (type == 'cost_profit_center') {
      modalRef = this.mService.open(FindCostProfitCenterComponent, modalOptions);
      modalRef.componentInstance.cost_head_id = cost_head_id;
      modalRef.componentInstance.method_type = 'costprofit_distribution';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.items[originalIndex][this.getCostHeadKey(cost_head_id)] = item.id;
        this.model.items[originalIndex][this.getCostHeadCode(cost_head_id)] = item.code;
        this.model.items[originalIndex][this.getCostHeadType(cost_head_id)] = item.type;
        modalRef.close();
      });
    }
  }

  onPaymentTermChange() {
    // this.calculateDueDate();
  }

  calculateDueDate() {
    if (!this.model.payment_term_id) {
      return;
    }

    const selectedPaymentTerm = this.payment_terms_list.find(
      (term) => term.id == this.model.payment_term_id,
    );

    if (!selectedPaymentTerm || selectedPaymentTerm.no_of_days === undefined) {
      return;
    }

    let baseDate;

    switch (selectedPaymentTerm.due_date_based_on) {
      case 'Document Date':
        if (!this.model.enquiry_date) {
          return;
        }
        baseDate = new Date(this.model.enquiry_date);
        break;
      case 'Posting Date':
        if (!this.model.posting_date) {
          baseDate = this.model.enquiry_date
            ? new Date(this.model.enquiry_date)
            : new Date();
        } else {
          baseDate = new Date(this.model.posting_date);
        }
        break;
      case 'System Date':
        baseDate = new Date();
        break;
      default:
        baseDate = new Date();
        break;
    }

    let dueDate = new Date(baseDate);
    const name = selectedPaymentTerm.name
      ? selectedPaymentTerm.name.toLowerCase()
      : '';

    if (!name.includes('cash') && selectedPaymentTerm.no_of_days !== 0) {
      dueDate.setDate(baseDate.getDate() + selectedPaymentTerm.no_of_days);
    }

    this.model.due_date = dueDate.toISOString().split('T')[0];
  }

  onDocumentDateChange() {
    if (this.model.payment_term_id) {
      this.calculateDueDate();
    }
  }

  //////////TOtoal row calculaations///////////


  // Add these methods to your component class

  /**
   * Calculate total quantity of all active items
   */
  calculateTotalQuantity(): number {
    if (!this.activeItems || this.activeItems.length === 0) return 0;

    let totalQuantity = 0;
    this.activeItems.forEach(item => {
      if (item.item_id && !item.is_deleted) {
        totalQuantity += Number(item.quantity) || 0;
      }
    });
    return totalQuantity;
  }

  /**
   * Calculate total MRP of all active items (MRP * Quantity)
   */
  calculateTotalMRP(): number {
    if (!this.activeItems || this.activeItems.length === 0) return 0;

    let totalMRP = 0;
    this.activeItems.forEach(item => {
      if (item.item_id && !item.is_deleted) {
        const mrp = Number(item.mrp_unit_price) || 0;
        const qty = Number(item.quantity) || 0;
        totalMRP += mrp * qty;
      }
    });
    return totalMRP;
  }

  /**
   * Calculate total quote price of all active items (Quote Price * Quantity)
   */
  calculateTotalQuotePrice(): number {
    if (!this.activeItems || this.activeItems.length === 0) return 0;

    let totalQuotePrice = 0;
    this.activeItems.forEach(item => {
      if (item.item_id && !item.is_deleted) {
        const soldPrice = Number(item.sold_price) || 0;
        const qty = Number(item.quantity) || 0;
        totalQuotePrice += soldPrice * qty;
      }
    });
    return totalQuotePrice;
  }

  /**
   * Alternative: Calculate all totals at once for better performance
   */
  calculateTotals(): { totalMRP: number; totalQuotePrice: number; totalQuantity: number } {
    let totalMRP = 0;
    let totalQuotePrice = 0;
    let totalQuantity = 0;

    if (this.activeItems && this.activeItems.length > 0) {
      this.activeItems.forEach(item => {
        if (item.item_id && !item.is_deleted) {
          const qty = Number(item.quantity) || 0;
          const mrp = Number(item.mrp_unit_price) || 0;
          const soldPrice = Number(item.sold_price) || 0;

          totalQuantity += qty;
          totalMRP += mrp * qty;
          totalQuotePrice += soldPrice * qty;
        }
      });
    }

    return { totalMRP, totalQuotePrice, totalQuantity };
  }

  viewCustomerDetails() {
    if (!this.model.customer_id) {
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

  private updateDropdownPositionOnScroll(): void {
    if (this.activeDropdownIndex < 0 || !this.activeSearchInput) return;

    const rowEl = this.activeSearchInput.closest('tr');
    if (!rowEl) {
      this.activeDropdownIndex = -1;
      return;
    }

    const tds = rowEl.querySelectorAll('td');
    // td order: 0 = item no, 1 = name, 2 = quantity, 3 = uom
    if (tds.length < 4) return;

    const itemRect = tds[0].getBoundingClientRect();
    const uomRect = tds[3].getBoundingClientRect();

    // If the row scrolled out of the visible grid area, close the dropdown
    const containerRect = this.itemsScrollContainer?.nativeElement.getBoundingClientRect();
    if (containerRect && (itemRect.bottom <= containerRect.top || itemRect.top >= containerRect.bottom)) {
      this.activeDropdownIndex = -1;
      return;
    }

    this.dropdownPosition = {
      top: itemRect.bottom,
      left: itemRect.left,
      width: uomRect.right - itemRect.left,
    };
  }

  private normalize(val: any): string {
    return (val || '').toString().trim().toLowerCase();
  }

  onItemsMultiPaste(data: SapMultiPasteData): void {
    if (!data.items || data.items.length === 0) return;

    this.itemSearchResults = [];
    this.activeDropdownIndex = -1;
    this.activeSearchInput = null;

    const activeItems = this.activeItems;
    if (data.startIndex !== undefined && data.startIndex < activeItems.length) {
      const activeItem = activeItems[data.startIndex];
      if (activeItem && (!activeItem.item_id || activeItem.item_id === '')) {
        activeItem.item_no = '';
        activeItem.item_name = '';
      }
    }

    const matchedList: any[] = [];
    const notFoundList: string[] = [];
    const duplicateList: string[] = [];
    const alreadySelectedIds = this.model.items
      .filter((it: any) => it.item_id && !it.is_deleted)
      .map((it: any) => it.item_id);

    data.items.forEach((itemText: string) => {
      const cleanText = (itemText || '').toString().trim();
      if (!cleanText) return;
      const searchVal = this.normalize(cleanText);
      const matched = this.item_list?.find((it: any) =>
        this.normalize(it.item_no) === searchVal || this.normalize(it.name) === searchVal
      );

      if (matched) {
        if (alreadySelectedIds.includes(matched.id)) {
          duplicateList.push(matched.item_no || matched.name);
        } else {
          alreadySelectedIds.push(matched.id);
          matchedList.push(matched);
        }
      } else {
        notFoundList.push(cleanText);
      }
    });

    if (duplicateList.length > 0) {
      this.toastr.error(`Duplicate item(s) skipped: ${duplicateList.join(', ')}`, 'Validation Error');
    }

    if (matchedList.length === 0 && notFoundList.length > 0) {
      this.toastr.warning(`Item(s) not found in master: ${notFoundList.join(', ')}`);
      return;
    }

    if (matchedList.length === 0) return;

    this.loadingService.show();
    const fetches = matchedList.map((matched: any) =>
      this.apiService.get(`items/${matched.id}`)
    );

    forkJoin(fetches).subscribe({
      next: (responses: any[]) => {
        responses.forEach((response: any, idx: number) => {
          if (response?.status === 'success') {
            const itemDetail = response.data;
            const matched = matchedList[idx];

            let tax_code = this.nilTaxCode || this.default_tax_code || '';
            let tax_rate = '0';
            if (this.model.tax_applicable === 'No') {
              const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
              if (nilTax) {
                tax_code = nilTax.id;
                tax_rate = '0';
              }
            }

            let uom_code_id = itemDetail.s_uom_name || itemDetail.uom_code || itemDetail.uom_id || '';
            if (uom_code_id === '' || uom_code_id === null || uom_code_id === 'null') {
              uom_code_id = itemDetail.uom_group_id?.toString() || '';
            }

            const totalStock = itemDetail.warehouse_stocks?.reduce((sum: number, stock: any) => {
              return sum + (parseFloat(stock.stock_available) || 0);
            }, 0) || 0;

            const quantity = 1;
            const mrpPrice = itemDetail.mrp_unit_price || itemDetail.unit_price || 0;
            const totalAfterDiscount = quantity * mrpPrice;

            const item_new = {
              product_image: itemDetail?.product_image,
              technical_specification: itemDetail.specification,
              item_no: itemDetail.item_no || matched.item_no,
              item_id: itemDetail.id,
              item_name: itemDetail.name,
              quantity: quantity,
              standard_price: itemDetail.item_cost,
              mrp_unit_price: mrpPrice,
              unit_price: itemDetail.unit_price || mrpPrice,
              selling_price: itemDetail.selling_unit_price || null,
              approval_price: itemDetail.approval_price || null,
              dealer_price: itemDetail.dealer_price || null,
              sold_price: mrpPrice,
              discount: 0,
              discount_percent: 0,
              discount_amount: 0,
              total_after_discount: totalAfterDiscount,
              total: totalAfterDiscount,
              tax_amount: 0,
              uom_code: uom_code_id,
              tax_code: tax_code,
              tax_rate: tax_rate,
              warehouse_id: this.getPeedampalliWarehouseId(),
              warehouse_stocks: itemDetail.warehouse_stocks || [],
              stock_available: totalStock,
              item_cost: itemDetail.item_cost || null,
              inventory_account_id: itemDetail?.inventory_account_id,
              revenue_account_id: itemDetail?.revenue_account_id,
              costofgoods_account_id: itemDetail?.costofgoods_account_id,
              return_account_id: itemDetail?.return_account_id,
              purchase_account_id: itemDetail?.expense_account_id,
              purchase_offset_account_id: itemDetail?.purchase_offset_account_id,
              accounts: itemDetail?.accounts,
              i_minimum: itemDetail?.i_minimum,
              i_maximum: itemDetail?.i_maximum,
              remarks: '',
              base_type: '',
              item_type: itemDetail?.item_type,
              project_details: '',
              mailestone: '',
              cost_center_id: itemDetail?.cost_center_id,
              cost_center_name: itemDetail?.cost_center_name,
              cost_center_code: itemDetail?.cost_center_code,
              profit_percent: itemDetail?.profit_percent,
              revision_flg: 1,
              manage_itemby_id: itemDetail?.manage_itemby_id,
              selected_warehouse_stock: totalStock,
              selected_warehouse_name: 'Peedampalli',
              is_deleted: false,
              id: '',
              revision_id: 0,
            };

            this.model.items.push(item_new);
          }
        });

        this.model.items = this.model.items.filter((item: any) =>
          item.item_id && item.item_id !== '' && !item.is_deleted
        );
        this.addInput('');
        this.updateGrandTotal();
        this.model.items = [...this.model.items];
        this.loadingService.hide();

        this.toastr.success(`${matchedList.length} item(s) pasted and added successfully!`);
        if (notFoundList.length > 0) {
          this.toastr.warning(`${notFoundList.length} item(s) were not found in Item Master.`);
        }
      },
      error: (err) => {
        console.error('Error fetching items on multi-paste:', err);
        this.loadingService.hide();
        this.toastr.error('Failed to load some pasted items.');
      }
    });
  }

  onItemSearch(event: any, activeIndex: number): void {
    const activeItems = this.activeItems;
    if (activeIndex >= activeItems.length) return;

    const activeItem = activeItems[activeIndex];
    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    const query = event.target.value?.trim().toLowerCase();

    if (this.model.items[originalIndex].item_id) {
      this.model.items[originalIndex].item_id = '';
      this.model.items[originalIndex].item_name = '';
    }

    if (!query || query.length < 1) {
      this.itemSearchResults[originalIndex] = [];
      this.activeDropdownIndex = -1;
      this.activeSearchInput = null;
      return;
    }

    const selectedItemIds = this.model.items
      // .filter((_: any, i: number) => i !== originalIndex && !_.is_deleted)

      .filter((_: any, i: number) => {
        // Skip current row
        if (i === originalIndex) return false;
        // Skip deleted items
        if (_.is_deleted) return false;
        return true;
      }).map((item: any) => item.item_id)
      .filter((id: any) => id);

    const results = this.item_list?.filter((item: any) => {
      const itemNo = (item.item_no || '').toString().toLowerCase();
      const itemName = (item.name || '').toString().toLowerCase();
      return itemNo.includes(query) || itemName.includes(query);
    }) || [];

    this.itemSearchResults[originalIndex] = results
      .filter((item: any) => !selectedItemIds.includes(item.id))
      .slice(0, 50);

    if (this.itemSearchResults[originalIndex].length > 0) {
      this.activeDropdownIndex = originalIndex;

      const inputEl = event.target as HTMLInputElement;
      this.activeSearchInput = inputEl;

      const rowEl = inputEl.closest('tr');
      const tds = rowEl?.querySelectorAll('td');

      if (tds && tds.length >= 4) {
        const itemRect = tds[0].getBoundingClientRect();
        const uomRect = tds[3].getBoundingClientRect();
        this.dropdownPosition = {
          top: itemRect.bottom,
          left: itemRect.left,
          width: uomRect.right - itemRect.left,
        };
      } else {
        // fallback to old behavior
        const rect = inputEl.getBoundingClientRect();
        this.dropdownPosition = { top: rect.bottom, left: rect.left, width: rect.width + 38 };
      }
    } else {
      this.activeDropdownIndex = -1;
      this.activeSearchInput = null;
    }
  }

  selectItemFromSearch(selectedItem: any, activeIndex: number): void {
    const activeItems = this.activeItems;
    if (activeIndex >= activeItems.length) return;

    const activeItem = activeItems[activeIndex];
    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    // Check if this is an empty row
    const isEmptyRow = !this.model.items[originalIndex].item_id ||
      this.model.items[originalIndex].item_id === '';

    const isDuplicate = this.model.items.some((item: any, index: number) => {
      // Skip current row
      if (index === originalIndex) return false;
      // Skip deleted items
      if (item.is_deleted) return false;
      // Check if same item
      return item.item_id && item.item_id === selectedItem.id;
    });

    if (isDuplicate && isEmptyRow) {
      this.toastr.warning(`"${selectedItem.name}" is already added.`, 'Duplicate Item');
      this.itemSearchResults[originalIndex] = [];
      this.activeDropdownIndex = -1;
      this.activeSearchInput = null;
      return;
    }

    this.itemSearchResults[originalIndex] = [];
    this.activeDropdownIndex = -1;
    this.loadingService.show();

    this.apiService.get(`items/${selectedItem.id}`).subscribe({
      next: (response: any) => {
        if (response && response.status === 'success') {
          const itemDetail = response.data;

          let tax_code = this.nilTaxCode || this.default_tax_code || '';
          let tax_rate = '0';

          if (this.model.tax_applicable === 'No') {
            const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
            if (nilTax) {
              tax_code = nilTax.id;
              tax_rate = '0';
            }
          }

          let uom_code_id = itemDetail.s_uom_name || itemDetail.uom_code || itemDetail.uom_id || '';
          if (uom_code_id === '' || uom_code_id === null || uom_code_id === 'null') {
            uom_code_id = itemDetail.uom_group_id?.toString() || '';
          }

          const totalStock = itemDetail.warehouse_stocks?.reduce((sum: number, stock: any) => {
            return sum + (parseFloat(stock.stock_available) || 0);
          }, 0) || 0;

          const quantity = 1;
          const mrpPrice = itemDetail.mrp_unit_price || itemDetail.unit_price || 0;
          const totalAfterDiscount = quantity * mrpPrice;
          const DEFAULT_WAREHOUSE_ID = this.getPeedampalliWarehouseId();

          const item_new = {
            product_image: itemDetail?.product_image,
            technical_specification: itemDetail.specification,
            item_no: itemDetail.item_no || selectedItem.item_no || selectedItem.code,
            item_id: itemDetail.id,
            item_name: itemDetail.name,
            quantity: quantity,
            standard_price: itemDetail.item_cost,
            mrp_unit_price: mrpPrice,
            unit_price: itemDetail.unit_price || mrpPrice,
            selling_price: itemDetail.selling_unit_price || null,
            approval_price: itemDetail.approval_price || null,
            dealer_price: itemDetail.dealer_price || null,
            sold_price: mrpPrice,
            discount: 0,
            discount_percent: 0,
            discount_amount: 0,
            total_after_discount: totalAfterDiscount,
            total: totalAfterDiscount,
            tax_amount: 0,
            uom_code: uom_code_id,
            tax_code: tax_code,
            tax_rate: tax_rate,
            warehouse_id: DEFAULT_WAREHOUSE_ID,
            warehouse_stocks: itemDetail.warehouse_stocks || [],
            stock_available: totalStock,
            item_cost: itemDetail.item_cost || null,
            inventory_account_id: itemDetail?.inventory_account_id,
            revenue_account_id: itemDetail?.revenue_account_id,
            costofgoods_account_id: itemDetail?.costofgoods_account_id,
            return_account_id: itemDetail?.return_account_id,
            purchase_account_id: itemDetail?.expense_account_id,
            purchase_offset_account_id: itemDetail?.purchase_offset_account_id,
            accounts: itemDetail?.accounts,
            i_minimum: itemDetail?.i_minimum,
            i_maximum: itemDetail?.i_maximum,
            remarks: '',
            base_type: '',
            item_type: itemDetail?.item_type,
            project_details: '',
            mailestone: '',
            cost_center_id: itemDetail?.cost_center_id,
            cost_center_name: itemDetail?.cost_center_name,
            cost_center_code: itemDetail?.cost_center_code,
            profit_percent: itemDetail?.profit_percent,
            revision_flg: 1,
            manage_itemby_id: itemDetail?.manage_itemby_id,
            selected_warehouse_stock: 0,
            selected_warehouse_name: '',
            id: this.model.items[originalIndex]?.id || '',
            revision_id: this.model.items[originalIndex]?.revision_id || 0,
            is_deleted: false,
            _isEmptyRow: false
          };

          if (itemDetail.warehouse_stocks && itemDetail.warehouse_stocks.length > 0) {
            const peedampalliStock = itemDetail.warehouse_stocks.find((w: any) => Number(w.warehouse_id) === Number(DEFAULT_WAREHOUSE_ID));
            if (peedampalliStock) {
              item_new.selected_warehouse_stock = peedampalliStock.stock_available;
              item_new.selected_warehouse_name = peedampalliStock.warehouse_name || 'Peedampalli';
              item_new.item_cost = peedampalliStock.item_cost || itemDetail.item_cost;
            } else {
              item_new.selected_warehouse_stock = 0;
              item_new.selected_warehouse_name = 'Peedampalli';
              item_new.warehouse_id = DEFAULT_WAREHOUSE_ID;
            }
          }

          item_new.tax_amount = 0;
          item_new.total = item_new.total_after_discount;

          // Replace the empty row with the new item
          this.model.items[originalIndex] = item_new;

          // Add a new empty row at the end
          this.addInput({});

          // Recalculate footer totals
          this.recalculateFooterTotals();
          this.model.items = [...this.model.items];

          // ⚠️ Immediate MRP validation right after adding
          const mrpVal = parseFloat(item_new.mrp_unit_price);
          if (!item_new.mrp_unit_price || isNaN(mrpVal) || mrpVal <= 0) {
            this.alertService.showAlert(
              'Price Missing!',
              `The following item(s) do not have a price (MRP) set: ${item_new.item_no}. Please update the price before saving.`,
              'warning'
            );
          }

        } else {
          this.toastr.error('Failed to fetch item details');
        }
      },
      error: (error) => {
        console.error('Error fetching item details:', error);
        this.toastr.error('Error loading item details. Please try again.');
      },
      complete: () => {
        this.loadingService.hide();
      }
    });
  }

  onEnquiryProductChange() {
    const selected = this.enquiryProductList.find(
      (x: any) => Number(x.id) === Number(this.model.enquiry_details_id),
    );

    this.model.enquiry_detail = selected?.enquiry_product_name || '';
  }

  calculateTaxTotal(item: any): number {
    const totalAfterDiscount = parseFloat(item.total_after_discount) || 0;
    const taxRate = parseFloat(item.tax_rate) || 0;
    return (totalAfterDiscount * taxRate) / 100;
  }

  hideDropdown(index: number): void {
    setTimeout(() => {
      this.itemSearchResults[index] = [];
      this.activeDropdownIndex = -1;
      this.activeSearchInput = null;
    }, 200);
  }

  copyToOptions: CopyToOption[] = [
    { label: 'Sales Quotation', icon: 'feather icon-file-text', action: 'sales_quotation' }
  ];

  onCopyTo(action: string): void {
    switch (action) {
      case 'sales_quotation': this.copyToSalesQuotation(); break;
    }
  }

  copyToSalesQuotation(): void {
    if (!this.model.id) {
      this.toastr.warning('Save the Enquiry before copying.', 'Not Saved');
      return;
    }
    if (this.model.status !== 'Open') {
      this.toastr.warning('Only Open Enquiries can be copied to a Quotation.', 'Invalid Status');
      return;
    }
    if (!this.model.customer_id) {
      this.toastr.warning('Please select a Customer before copying.', 'No Customer');
      return;
    }
    const activeItems = this.model.items?.filter(
      (i: any) => !i.is_deleted && i.item_id && i.item_id !== ''
    );
    if (!activeItems?.length) {
      this.toastr.warning('Add at least one line item before copying.', 'No Items');
      return;
    }

    this.alertService.showConfirm(
      'Copy to Sales Quotation',
      `Copy Enquiry #${this.model.enquiry_no} to a new Sales Quotation?`
    ).then((result) => {
      if (!result.isConfirmed) return;

      this.copyToService.set({
        flowKey: 'enquiry_to_quotation',
        sourceId: this.model.id,
        sourceDocNo: this.model.enquiry_no
      });

      this.tabService.changeMenuType(
        'Add Sales Quotation',
        AddquoteComponent,
        'sales/quotation/add',
        0, 36
      );
    });
  }

  private autoFillFromCustomerBP(customerId: any): void {
    if (!customerId) return;

    this.apiService.get('businesspartner/' + customerId).subscribe((data) => {
      if (data && data.status === 'success' && data.data) {
        const bp = data.data;

        // Branch -> Enquiry's "Branch" field (always refresh on customer change)
        if (bp.branch_showroom_id) {
          this.model.branch_showroom_id = bp.branch_showroom_id;
        }

        // Sales Employee -> Enquiry's "Executive Name" field (always refresh on customer change)
        if (bp.sales_emp_id) {
          this.model.executive_id = bp.sales_emp_id;

          const nameFromBp =
            bp.sales_emp?.name || bp.SalesEmpName || bp.sales_emp_name || '';

          if (nameFromBp) {
            this.model.executive = { id: bp.sales_emp_id, name: nameFromBp };
          } else {
            this.apiService.get('employees/' + bp.sales_emp_id).subscribe(
              (empData: any) => {
                if (empData && empData.data) {
                  const emp = empData.data;
                  const fullName =
                    emp.name ||
                    `${emp.first_name || ''} ${emp.last_name || ''}`.trim() ||
                    emp.emp_no || '';
                  this.model.executive = { id: bp.sales_emp_id, name: fullName };
                }
              },
              () => {
                this.model.executive = { id: bp.sales_emp_id, name: '' };
              }
            );
          }
        } else {
          // Selected customer has no Sales Employee set — clear stale executive
          this.model.executive_id = '';
          this.model.executive = null;
        }
      }
    });
  }
}