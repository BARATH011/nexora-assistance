import { ChangeDetectorRef, Component, ElementRef, Input, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { AddpaytermsComponent } from 'src/app/masters/paymentterms/addpayterms/addpayterms.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindenquiryComponent } from '../../enquiry/findenquiry/findenquiry.component';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import * as XLSX from 'xlsx';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { ViewLogsComponent } from 'src/app/projectmanangement/job-costing/view-logs/view-logs.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { CopyToService, CopyToOption } from 'src/app/_services/copy-to.service';
import { AddorderComponent } from '../../orders/addorder/addorder.component';
@Component({
  selector: 'sales-addquote',
  templateUrl: './addquote.component.html',
  styleUrl: './addquote.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddquoteComponent {
  // Context Menu
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  // Icon Button Config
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

  // View Children
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  // Inputs
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  private dropdownRafId: number | null = null;
  // Properties
  fileUrl = DattaConfig.fileUrl;
  types = "sales_quotation";
  loading = false;
  isReadOnly: boolean = true;
  editMode: boolean = false;
  btnName: any;
  searchIconActive: boolean;
  is_disabled: boolean = false;
  isProjectMode = false;
  enable_branch: any = false;
  // For Items Search Dropdown
  itemSearchResults: any[][] = [];
  dropdownPosition = { top: 0, left: 0, width: 0 };
  activeDropdownIndex: number = -1;
  activeDropdownHighlightIndex: number = -1;
  private dropdownScrollHandler: (() => void) | null = null;
  _activeSearchInput: HTMLInputElement | null = null;
  default_branch_id: string;
  default_tax_code: string;
  login_user: any;
  enable_product_image: any = 0;
  private subscription: Subscription;
  private isApplyingFooterDiscount: boolean = false;
  private isApplyingSpecialDiscount: boolean = false;
  itemsToDelete: any[] = [];
  private originalTaxCodes: { [key: number]: string } = {};
  private stockCache: Map<string, number> = new Map();
    private originalWarehouseIds: { [key: string]: any } = {};
  tele_caller_name: string = '';
  referred_by: string = '';
  referral_contact: string = '';
  private readonly excelColumns = [
    'Item No.',
    'Quantity',
    'Quote Price',
    'Discount %',
    'Discount',
    'Total (LC)',
    'Warehouse'
  ];

  get hasAnyItems(): boolean {
    return (this.model.items || []).some((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);
  }
  // Lists
  sales_emp_list: any;
  payment_terms_list: any;
  uom_group_list: any;
  location_list: any = [];

  selectedSalesEmployee: any = null;
  sales_emp_display_name: string = '';

  tax_rates_list: any[] = [
    { id: '0', name: 'GST', rate: 0 },
    { id: '5', name: 'GST 5%', rate: 5 },
    { id: '9', name: 'GST 9%', rate: 9 },
    { id: '12', name: 'GST 12%', rate: 12 },
    { id: '18', name: 'GST 18%', rate: 18 },
    { id: '28', name: 'GST 28%', rate: 28 }
  ];

  selectedTaxRate: number = 0;
  cost_center_list: any;
  item_list: any;
  tax_group_list: any;
  warehouse_list: any;
  restrictWarehouse: boolean = false;
  restrictedWarehouseIds: number[] = [];
  allowedWarehouseIds: number[] = [];
  // Peedampalli: always the default warehouse and always selectable, on top
  // of whatever warehouse(s) the employee is otherwise restricted to.
  private readonly peedampalliWarehouseId = 8;
  currency_list: any;
  userbranch_list: any;
  company_list: any;
  branchshowroom_list: any;
  cost_heads_list: any = [];
  type_list: any = ['Sales', 'Service'];
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  currency_type_list: any = ['BP Currency', 'Local Currency'];

  // Debtors-group-based price-list approval (Sundry Debtors => Selling Price, Sundry Debtors - Dealer => Dealer Price)
  isDealerCustomer: boolean = false;
  requiresPriceApproval: boolean = false;

  // Model
  model: any = {
    status: 'Open',
    sales_type: 'Sales',
    owner: { last_name: '', first_name: '' },
    enquiry_id: '',
    enquiry_no: '',
    special_discount_percent: 0,
    special_discount: 0,
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '',
      cog_distr_rule: "", discount: "", distr_rule: '',
      tax_code: '', total: '', uom_code: '', remarks: '',
      sold_price: 0,
      discount_amount: 0,
      discount_percent: 0,
      mrp_unit_price: 0,
      total_after_discount: 0,
      sub_total: 0,
      tax_amount: 0
    }],
    terms_conditions: ''
  };


  // Editor Modules
  editorModules = {
    toolbar: [
      ['bold', 'italic', 'underline'],
      [{ 'header': 1 }, { 'header': 2 }],
      [{ 'list': 'ordered' }, { 'list': 'bullet' }],
      [{ 'script': 'sub' }, { 'script': 'super' }],
      [{ 'indent': '-1' }, { 'indent': '+1' }],
      [{ 'direction': 'rtl' }],
      [{ 'size': ['small', false, 'large', 'huge'] }],
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      [{ 'color': [] }, { 'background': [] }],
      [{ 'font': [] }],
      [{ 'align': [] }],
      ['clean']
    ]
  };
  state_list: any[];
  bp_currency_id: number;
  nilTaxCode: any;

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
    private tabService: TabService,
    private userService: UsersService,
    private exchangeRateService: ExchangeRateService,
    private loadingService: LoadingService,
    private copyToService: CopyToService,
    private cdr: ChangeDetectorRef,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
    this.enable_product_image = this.userService.getEnableProductImage();
  }

  // Lifecycle Hooks
  ngOnInit() {
    this.getDropdownData();
    this.initializeSubscription();
    this.loadWarehouseRestriction();
    this.loadAllowedWarehouses();
    this.tabService.changeFormMenuType(this);
    this.fetchAdditionalData();
    // ── ADD THIS BLOCK ──────────────────────────────────────────
    const seed = this.copyToService.consume('enquiry_to_quotation');
    if (seed) {
      this.waitForDropdownsThenLoadFromEnquiry(Number(seed.sourceId), seed.sourceDocNo);
    }
    // ─────────────────────────────────────────────────────────────
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      if (this.itemId != 0) {
        this.setupEditMode(this.itemId);
      } else {
        this.setupAddMode();
      }
    }
  }



  private startDropdownTracking(): void {
    this.stopDropdownTracking();
    const loop = () => {
      if (this.activeDropdownIndex < 0 || !this._activeSearchInput || !document.body.contains(this._activeSearchInput)) {
        this.dropdownRafId = null;
        this.activeDropdownIndex = -1;
        return;
      }
      this.updateDropdownPosition(this._activeSearchInput);
      this.dropdownRafId = requestAnimationFrame(loop);
    };
    this.dropdownRafId = requestAnimationFrame(loop);
  }

  private stopDropdownTracking(): void {
    if (this.dropdownRafId) {
      cancelAnimationFrame(this.dropdownRafId);
      this.dropdownRafId = null;
    }
  }

  ngOnDestroy() {
    this.model = null;
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
    this.stopDropdownTracking();
  }
  // Initialization Methods
  private initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status !== "Open";
        this.initializeContextMenus();
      }
    });
  }

  setupAddMode() {
    this.is_disabled = false;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;

    const currentDate = new Date();
    const quotationDate = currentDate.toISOString().slice(0, 10);
    this.selectedTaxRate = 0;
    this.model.tax = this.formatNumber(0);
    this.model = {
      id: '',
      status: 'Open',
      branch_id: this.default_branch_id,
      sales_type: 'Sales',
      project_name: '',
      currency_type: 'BP Currency',
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      enquiry_id: '',
      enquiry_no: '',
      quotation_no: '',
      name: '',
      quotation_date: quotationDate,
      valid_until: this.addOneMonth(currentDate),
      posting_date: quotationDate,
      special_discount_percent: 0,
      special_discount: 0,
      tele_caller_name: '',
      referred_by: '',
      referral_contact: '',
      items: [{
        id: '', item_id: '', item_no: '', quantity: 1, unit_price: 0,
        cog_distr_rule: "", discount: 0, distr_rule: '',
        total: 0, uom_code: '', remarks: '',
        sold_price: 0,
        discount_amount: 0,
        discount_percent: 0,
        mrp_unit_price: 0,
        total_after_discount: 0,
        sub_total: 0,
        tax_code: this.nilTaxCode || this.default_tax_code, // ← USE NIL TAX
        tax_rate: '0',
        tax_amount: 0,
      }],
      terms_conditions: '',

    };

    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId: number) {
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);
  }

  // Add this method to your AddquoteComponent class
  forceNilTaxForAllItems(): void {
    if (!this.model.items || this.model.items.length === 0) {
      return;
    }

    // Find the NIL tax code from tax_group_list (0% rate)
    let nilTaxCode = '';

    // Find tax with 0% rate
    const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
    if (nilTax) {
      nilTaxCode = nilTax.id;
    } else {
      // If no 0% tax found, use default tax code (fallback)
      nilTaxCode = this.default_tax_code || '';
    }

    if (!nilTaxCode) {
      console.warn('No NIL tax code found');
      return;
    }

    this.model.items.forEach((item: any) => {
      // Only update items that have item_id (real items)
      if (item.item_id && item.item_id !== '' && !item.is_deleted) {
        item.tax_code = nilTaxCode;
        item.tax_rate = '0';
        item.tax_amount = 0;

        // Recalculate total without tax
        const quantity = parseFloat(item.quantity) || 0;
        const soldPrice = parseFloat(item.sold_price) || 0;
        const subTotal = quantity * soldPrice;
        item.sub_total = subTotal;
        item.total_after_discount = subTotal;
        item.total = subTotal; // No tax added
      }
    });

    // Update footer totals
    this.recalculateFooterTotals();
  }

  // Data Fetching
  getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe(data => {
      const dataList = data.data;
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

      const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
      if (nilTax) {
        this.nilTaxCode = nilTax.id;
        console.log('NIL Tax Code found:', this.nilTaxCode);
      } else {
        // If no 0% tax found, use default
        this.nilTaxCode = this.default_tax_code || '';
        console.warn('No NIL tax found, using default:', this.nilTaxCode);
      }
    });
  }

  fetchAdditionalData() {
    this.warehouseService.getLocationList().subscribe(dataList => {
      this.location_list = dataList;
    });
    this.warehouseService.getStateList().subscribe(dataList => {
      this.state_list = dataList;
    });
    this.warehouseService.getSalesempList().subscribe(dataList => {
      this.sales_emp_list = dataList;
    });
    this.warehouseService.getPaymenttermList().subscribe(dataList => {
      this.payment_terms_list = dataList;
    });
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', {
      code_type: this.model.branch_id,
      menu_id: this.menuId
    }).subscribe(data => {
      if (data.data != '') {
        this.model.quotation_no = data.data;
      } else {
        this.model.quotation_no = '';
        this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
      }
    });
  }

  // getItemData(itemId: number) {
  //   this.apiService.get('salesquotation/' + itemId).subscribe(data => {
  //     this.model = data.data;

  //     // Format numbers
  //     this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
  //     this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
  //     this.model.gross_amount = this.formatNumber(this.model.gross_amount || 0);
  //     this.model.discount = this.formatNumber(this.model.discount || 0);
  //     this.model.tax = this.formatNumber(this.model.tax || 0);
  //     this.model.freight = this.formatNumber(this.model.freight || 0);
  //     this.model.round_off = this.formatNumber(this.model.round_off || 0);
  //     this.model.total = this.formatNumber(this.model.total || 0);

  //     // Set enquiry no
  //     if (this.model.enquiry_id) {
  //       this.model.enquiry_no = this.model.enquiry_no || '';
  //     }
  //   const taxCode = '9';
  //     const taxRate = '0';
  //     const taxAmount = 0;
  //     // Map items
  //     this.model.items = this.model.items.map((item: any) => {
  //       if (!item.item_id) return item;
  //       return {
  //         ...item,
  //          tax_code: taxCode,
  //       tax_rate: taxRate,
  //       tax_amount: taxAmount,
  //          sold_price: parseFloat(item.total_after_discount) || 0,
  //         discount_amount: item.discount_amount || item.discount || 0,
  //         discount_percent: item.discount_percent || 0,
  //         mrp_unit_price: item.mrp_unit_price || item.unit_price || 0,
  //         total_after_discount: item.total_after_discount || item.sub_total || 0,
  //         sub_total: item.sub_total || 0,

  //         product_image: this.getImageUrl(item)
  //       };
  //     });

  //     // Add empty row
  //     this.addInput('');

  //     this.is_disabled = this.model.status !== "Open";
  //     if (this.model.payment_term_id) {
  //       this.calculateDueDate();
  //     }

  //     this.initializeContextMenus();
  //   });
  // }
  getItemData(itemId: number) {
    this.apiService.get('salesquotation/' + itemId).subscribe(data => {
      this.model = data.data;

      // Format numbers
      this.model.sub_total = this.model.sub_total || 0;
      this.model.discount_percent = this.model.discount_percent || 0;
      this.model.gross_amount = this.model.gross_amount || 0;
      this.model.discount = this.model.discount || 0;
      this.model.tax = this.model.tax || 0;
      this.model.freight = this.model.freight || 0;
      this.model.round_off = this.model.round_off || 0;
      this.model.total = this.model.total || 0;

      // ── RESTORE selectedTaxRate FROM SAVED TAX + GROSS AMOUNT ──
      const savedTax = parseFloat(this.model.tax) || 0;
      const savedGross = parseFloat(this.model.gross_amount) || 0;
      if (savedTax > 0 && savedGross > 0) {
        const calculatedRate = (savedTax / savedGross) * 100;
        const matchingRate = this.tax_rates_list.find(t => Math.abs(t.rate - calculatedRate) < 0.5);
        this.selectedTaxRate = matchingRate ? matchingRate.rate : 0;
      } else {
        this.selectedTaxRate = 0;
      }
      // ───────────────────────────────────────────────────────────

      if (this.model.enquiry_id) {
        this.model.enquiry_no = this.model.enquiry_no || '';
      }

      const taxCode = '9';
      const taxRate = '0';
      const taxAmount = 0;

      // this.model.items = this.model.items.map((item: any) => {
      //   if (!item.item_id) return item;
      //   return {
      //     ...item,
      //     tax_code: taxCode,
      //     tax_rate: taxRate,
      //     tax_amount: taxAmount,
      //     sold_price: parseFloat(item.total_after_discount) || 0,
      //     discount_amount: item.discount_amount || item.discount || 0,
      //     discount_percent: item.discount_percent || 0,
      //     mrp_unit_price: item.mrp_unit_price || item.unit_price || 0,
      //     total_after_discount: item.total_after_discount || item.sub_total || 0,
      //     sub_total: item.sub_total || 0,
      //     product_image: this.getImageUrl(item)
      //   };
      // });
      this.model.items = this.model.items.map((item: any) => {
        if (!item.item_id) return item;

        const quantity = parseFloat(item.quantity) || 1;
        const totalAfterDiscount = parseFloat(item.total_after_discount) || 0;
        const mrpUnitPrice = parseFloat(item.mrp_unit_price) || parseFloat(item.unit_price) || 0;

        // ✅ Derive per-unit sold_price from saved total_after_discount ÷ quantity
        const soldPrice = quantity > 0 ? totalAfterDiscount / quantity : totalAfterDiscount;

        return {
          ...item,
          tax_code: taxCode,
          tax_rate: taxRate,
          tax_amount: taxAmount,
          sold_price: soldPrice,
          mrp_unit_price: mrpUnitPrice,
          discount_amount: item.discount_amount || item.discount || 0,
          discount_percent: item.discount_percent || 0,
          total_after_discount: totalAfterDiscount,
          sub_total: totalAfterDiscount,
          total: totalAfterDiscount,
          product_image: this.getImageUrl(item)
        };
      });
      this.originalWarehouseIds = {};
      (this.model.items || []).forEach((it: any) => {
        if (it.id) this.originalWarehouseIds[it.id] = it.warehouse_id;
      });
      this.addInput('');
      this.is_disabled = this.model.status !== "Open";
      if (this.model.payment_term_id) {
        this.calculateDueDate();
      }
      this.initializeContextMenus();

      if (this.model.customer) {
        this.applyDebtorsGroup(this.model.customer);
        (this.model.items || []).forEach((item: any, idx: number) => this.checkPriceBelowList(idx, true));
      }
      if (this.model.customer_id) {
        this.apiService.get('businesspartner/' + this.model.customer_id).subscribe((bpData: any) => {
          if (bpData && bpData.status === 'success' && bpData.data) {
            this.applyDebtorsGroup(bpData.data);
            (this.model.items || []).forEach((item: any, idx: number) => this.checkPriceBelowList(idx, true));
          }
        });
      }
    });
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

  isWarehouseAllowed(warehouseId: any, currentId?: any): boolean {
    if (Number(warehouseId) === this.peedampalliWarehouseId) return true;
    if (!this.allowedWarehouseIds.length) return true;
    if (this.allowedWarehouseIds.includes(Number(warehouseId))) return true;
    return currentId !== undefined && currentId !== null && currentId !== '' && Number(warehouseId) === Number(currentId);
  }

  private applyAllowedDefaultWarehouse(items: any[]): void {
    if (!this.allowedWarehouseIds.length) return;
    const firstId = this.allowedWarehouseIds[0];
    for (const item of items || []) {
      if (!item || !item.item_id || item.id) continue;
      if (Number(item.warehouse_id) === this.peedampalliWarehouseId) continue;
      if (!this.allowedWarehouseIds.includes(Number(item.warehouse_id))) {
        item.warehouse_id = firstId;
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

  isItemConverted(item: any): boolean {

    return item && (item.status === 2 || item.status === '2');
  }

  getLineStatusText(item: any): string {
    if (!item || !item.item_id || item.item_id === '') return '';

    const quantity = parseFloat(item.quantity) || 0;
    const remaining = (item.remaining_qty !== null && item.remaining_qty !== undefined)
      ? parseFloat(item.remaining_qty)
      : quantity;

    if (item.status === 2 || item.status === '2') {
      return 'Closed';
    }
    if (remaining < quantity) {
      return 'Partial';
    }
    return 'Open';
  }

  getOpenQty(item: any): number {
    if (!item || !item.item_id || item.item_id === '') return null;

    if (item.remaining_qty !== null && item.remaining_qty !== undefined && item.remaining_qty !== '') {
      return parseFloat(item.remaining_qty);
    }
    return parseFloat(item.quantity) || 0;
  }
  // ────────────────────────────────────────────────────────────

  // get activeItems() {
  //   // Get non-deleted items
  //   let active = this.model.items?.filter((i: any) => !i.is_deleted) || [];

  //   // Check if there's already an empty row (item_id is empty)
  //   const hasEmptyRow = active.some((item: any) => !item.item_id || item.item_id === '');

  //   // Only add empty row if there's at least one real item and no empty row yet
  //   const hasRealItems = active.some((item: any) => item.item_id && item.item_id !== '');

  //   if (hasRealItems && !hasEmptyRow) {
  //     // Add empty row at the end
  //     active.push({
  //       id: '',
  //       item_id: '',
  //       item_no: '',
  //       quantity: 1,
  //       unit_price: 0,
  //       cog_distr_rule: '',
  //       discount: 0,
  //       discount_percent: 0,
  //       discount_amount: 0,
  //       distr_rule: '',
  //       tax_code: this.nilTaxCode || this.default_tax_code,
  //       total: 0,
  //       uom_code: '',
  //       remarks: '',
  //       cost_center_id: '',
  //       sold_price: 0,
  //       mrp_unit_price: 0,
  //       total_after_discount: 0,
  //       sub_total: 0,
  //       tax_amount: 0,
  //       is_deleted: false,
  //       _isEmptyRow: true
  //     });
  //   }

  //   return active;
  // }



  get activeItems() {
    // Get non-deleted items
    let active = this.model.items?.filter((i: any) => !i.is_deleted) || [];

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
        _isEmptyRow: true,
        is_converted: false // Mark empty row as not converted
      });
    }

    this.applyAllowedDefaultWarehouse(active);

    // Mark each item as converted if status is 2
    active = active.map((item: any) => {
      // If item has status === 2, mark as converted
      if (item.status === 2 || item.status === '2') {
        item.is_converted = true;
        item._isConverted = true; // Alternative flag
      } else {
        item.is_converted = false;
        item._isConverted = false;
      }
      return item;
    });

    return active;
  }
  //   addInput(item: any) {
  //   // Check if there's already an empty row
  //   const hasEmptyRow = this.model.items.some(
  //     (existingItem: any) => !existingItem.item_id || existingItem.item_id === ''
  //   );

  //   // Only add if no empty row exists
  //   if (!hasEmptyRow) {
  //     this.model.items.push({
  //       id: '',
  //       item_id: '',
  //       item_no: '',
  //       quantity: 1,
  //       unit_price: 0,
  //       cog_distr_rule: '',
  //       discount: 0,
  //       discount_percent: 0,
  //       discount_amount: 0,
  //       distr_rule: '',
  //       tax_code: this.nilTaxCode || this.default_tax_code,
  //       total: 0,
  //       uom_code: '',
  //       remarks: '',
  //       cost_center_id: '',
  //       sold_price: 0,
  //       mrp_unit_price: 0,
  //       total_after_discount: 0,
  //       sub_total: 0,
  //       tax_amount: 0,
  //       is_deleted: false,
  //       _isEmptyRow: true
  //     });
  //   }
  //   this.updateGrandTotal();
  // }

  addInput(item: any) {
    const hasEmptyRow = this.model.items.some(
      (existingItem: any) => !existingItem.item_id || existingItem.item_id === ''
    );

    if (!hasEmptyRow) {
      // Get the current discount percentage (preserved from quotation or footer)
      const currentDiscountPercent = parseFloat(this.model.discount_percent) || 0;

      this.model.items.push({
        id: '',
        item_id: '',
        item_no: '',
        quantity: 1,
        unit_price: 0,
        cog_distr_rule: '',
        discount: 0,
        discount_percent: currentDiscountPercent, // Set the discount percent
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



  markForDeletion(item: any, index: number): void {
    const originalIndex = this.model.items.indexOf(item);
    if (originalIndex === -1) return;

    if (item.id && item.id !== '') {
      item.is_deleted = true;
      this.resetItemData(item);
      if (!this.itemsToDelete.includes(item.id)) {
        this.itemsToDelete.push(item.id);
      }
    } else {
      this.model.items.splice(originalIndex, 1);
    }

    this.model.items = [...this.model.items];

    const remainingItems = this.model.items.filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);
    if (remainingItems.length === 0) {
      this.resetFooterFields();
    } else {
      // ✅ Recalculate discounts proportionally
      // this.recalculateDiscountsProportionally();
      this.updateGrandTotal();
    }

    const hasEmptyRow = this.model.items.some((i: any) => !i.item_id || i.item_id === '');
    if (remainingItems.length > 0 && !hasEmptyRow) {
      this.addInput({});
    }
  }

  restoreItem(item: any): void {
    if (item.id && item.id !== '') {
      item.is_deleted = false;
      const index = this.itemsToDelete.indexOf(item.id);
      if (index > -1) {
        this.itemsToDelete.splice(index, 1);
      }
      this.recalculateFooterTotals();
    }
  }

  private resetItemData(item: any): void {
    item.item_id = '';
    item.item_no = '';
    item.item_name = '';
    item.quantity = 1;
    item.sold_price = 0;
    item.discount = 0;
    item.discount_percent = 0;
    item.discount_amount = 0;
    item.total_after_discount = 0;
    item.total = 0;
    item.tax_amount = 0;
    item.tax_code = this.default_tax_code || '';
    item.tax_rate = this.getTaxRate(this.default_tax_code || '') || '';
    item.uom_code = '';
    item.warehouse_id = null;
    item.mrp_unit_price = 0;
    item.unit_price = 0;
    item.selling_price = 0;
    item.approval_price = 0;
    item.dealer_price = 0;
    item.remarks = '';
    item.cost_center_id = null;
    item.quotation_quantity = '';
    item.quotation_status = null;
    item.sub_total = 0;
  }

  private resetFooterFields(): void {
    this.model.sub_total = null;
    this.model.gross_amount = null;
    this.model.tax = null;
    this.model.discount = null;
    this.model.discount_percent = null;
    this.model.special_discount = null;
    this.model.special_discount_percent = null;
    this.model.freight = null;
    this.model.freight_tax_amount = null;
    this.model.round_off = null;
    this.model.total = null;
  }



  // Image Handling
  getImageUrl(item: any): string {
    if (!item) return 'assets/images/noimage.png';

    const imagePath = item.product_image || item.product_image_url;
    if (!imagePath) return 'assets/images/noimage.png';

    if (imagePath.startsWith('http')) return imagePath;
    if (imagePath.startsWith('assets')) return imagePath;

    let cleanPath = imagePath.replace(/\\/g, '/');
    cleanPath = cleanPath.replace(/^\/+/, '');
    const baseUrl = this.fileUrl.replace(/\/$/, '');
    const fullUrl = `${baseUrl}/${cleanPath}`;
    return fullUrl.replace(/([^:]\/)\/+/g, "$1");
  }




  onInputChange(event: any, index: number, field: string) {
    const activeItems = this.activeItems;
    if (index >= activeItems.length) return;

    const item = activeItems[index];
    if (!item) return;

    let val = event.target.value;

    const originalIndex = this.model.items.indexOf(item);
    if (originalIndex === -1) return;

    this.model.items[originalIndex][field] = val;

    if (field === "sold_price") {
      this.calculateItemDiscounts(originalIndex);
      this.calculateLineTotals(originalIndex);
      this.checkPriceBelowList(originalIndex, true); // silent while typing; alert comes on (change)
    } else if (field === "quantity") {
      let enquiry_quantity = this.model.items[originalIndex]['enquiry_quantity'];
      if (enquiry_quantity && parseFloat(val) > enquiry_quantity) {
        this.alertService.showAlert(
          'Quantity Exceeds Open Quantity',
          `Requested quantity (${val}) exceeds the open quantity (${enquiry_quantity}) for ${this.model.items[originalIndex].item_name}.`,
          'warning'
        );
        this.model.items[originalIndex].quantity = enquiry_quantity;
        this.calculateItemDiscounts(originalIndex);
        this.calculateLineTotals(originalIndex);
        return;
      }
      if (val >= enquiry_quantity) {
        this.model.items[originalIndex]['enquiry_status'] = 2;
      } else if (val < enquiry_quantity) {
        this.model.items[originalIndex]['enquiry_status'] = 1;
      }
      this.calculateItemDiscounts(originalIndex);
      this.calculateLineTotals(originalIndex);

      // ✅ When quantity changes, recalculate everything proportionally
      // this.recalculateDiscountsProportionally();
      // this.updateGrandTotal();
    } else if (field === "unit_price" || field === "mrp_unit_price") {
      this.calculateLineTotals(originalIndex);
    }

    this.updateGrandTotal();
    this.ensureEmptyRowExists();
  }

  onSoldPriceChange(event: any, index: number): void {
    const activeItem = this.activeItems[index];
    if (!activeItem) return;
    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;
    // Zero price is handled by checkQuotePrice (blur) – avoid a duplicate alert
    if (!(parseFloat(activeItem.sold_price) > 0)) return;
    // Alert every time the committed Quote Price is below Selling/Dealer price
    this.checkPriceBelowList(originalIndex, false, true);
  }


  private ensureEmptyRowExists(): void {
    const activeItems = this.model.items.filter((i: any) => !i.is_deleted);
    const hasEmptyRow = activeItems.some((item: any) => !item.item_id || item.item_id === '');
    const hasRealItems = activeItems.some((item: any) => item.item_id && item.item_id !== '');

    if (hasRealItems && !hasEmptyRow) {
      this.addInput({});
    }
  }

  // calculateItemDiscounts(index: number): void {
  //     const item = this.model.items[index];
  //     const quantity = parseFloat(item.quantity) || 0;
  //     const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //     const soldPrice = parseFloat(item.sold_price) || 0;

  //     if (mrpPrice > 0 && soldPrice >= 0) {
  //         // Calculate discount amount (MRP - Sold Price) * Quantity
  //         const discountAmount = (mrpPrice - soldPrice) * quantity;
  //         item.discount_amount = discountAmount > 0 ? discountAmount : 0;

  //         // Calculate discount percentage
  //         const totalMRP = mrpPrice * quantity;
  //         item.discount_percent = totalMRP > 0 ? (discountAmount / totalMRP) * 100 : 0;

  //         // Set discount field for backward compatibility
  //         item.discount = item.discount_amount;
  //     } else {
  //         // If sold price is 0 or negative, no discount
  //         item.discount_amount = 0;
  //         item.discount_percent = 0;
  //         item.discount = 0;
  //     }

  //     console.log(`Item ${index} Discount Calculation:`, {
  //         mrpPrice,
  //         soldPrice,
  //         quantity,
  //         discountAmount: item.discount_amount,
  //         discountPercent: item.discount_percent
  //     });
  // }

  calculateItemDiscounts(index: number): void {
    const item = this.model.items[index];
    const quantity = parseFloat(item.quantity) || 0;
    const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;

    if (mrpPrice > 0 && soldPrice >= 0) {
      // Calculate discount amount (MRP - Sold Price) * Quantity
      const discountAmount = (mrpPrice - soldPrice) * quantity;
      item.discount_amount = discountAmount > 0 ? discountAmount : 0;

      // Calculate discount percentage
      const totalMRP = mrpPrice * quantity;
      item.discount_percent = totalMRP > 0 ? (discountAmount / totalMRP) * 100 : 0;

      // Set discount field for backward compatibility
      item.discount = item.discount_amount;
    } else {
      // If sold price is 0 or negative, no discount
      item.discount_amount = 0;
      item.discount_percent = 0;
      item.discount = 0;
    }
  }

  /**
   * Lets the user manually override the discount % for one specific line item
   * (e.g. footer/overall discount is 50%, but this item needs 55%).
   *
   * IMPORTANT: This only updates the single item. It does NOT call
   * applyUniformDiscountToItems() or recalculateDiscountsProportionally(),
   * so the extra discount is never pushed back out onto the other rows.
   * It simply lets recalculateFooterTotals() re-sum every item's
   * discount_amount, which naturally absorbs the extra amount into the
   * overall footer discount % (increasing it slightly), without touching
   * any other item's sold_price/discount.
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

    // Parse user input (guard against stray '%' or invalid text)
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

    // Update only this item
    item.sold_price = soldPrice;
    item.discount_amount = discountAmount;
    item.discount_percent = enteredPercent;
    item.discount = discountAmount;
    item.total_after_discount = Math.round((quantity * soldPrice) * 100) / 100;
    item.sub_total = item.total_after_discount;
    item.total = item.total_after_discount;

    // Line items carry no tax — same convention used everywhere else in this file
    item.tax_amount = 0;
    item.tax_code = this.nilTaxCode || this.default_tax_code || '';
    item.tax_rate = '0';

    item._manualDiscountOverride = true;
    if (!(parseFloat(item.sold_price) > 0)) {
      this.showZeroQuotePriceAlert(item);
    } else {
      this.checkPriceBelowList(originalIndex, false, true);
    }
    // Re-sum footer totals from all items. This folds the extra discount
    // into the footer discount % without redistributing it to other rows.
    this.updateGrandTotal();
  }


  /**
   * Same idea as onItemDiscountPercentChange, but the user enters the
   * discount AMOUNT directly for this one line item instead of a %.
   * We back-calculate the % from the amount, update only this item,
   * then let recalculateFooterTotals() re-sum everything into the
   * footer discount — no proportional redistribution to other rows.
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

    // Update only this item
    item.sold_price = soldPrice;
    item.discount_amount = discountAmount;
    item.discount_percent = discountPercent;
    item.discount = discountAmount;
    item.total_after_discount = Math.round((quantity * soldPrice) * 100) / 100;
    item.sub_total = item.total_after_discount;
    item.total = item.total_after_discount;

    // Line items carry no tax — same convention used everywhere else
    item.tax_amount = 0;
    item.tax_code = this.nilTaxCode || this.default_tax_code || '';
    item.tax_rate = '0';

    item._manualDiscountOverride = true;
    this.checkPriceBelowList(originalIndex, false, true);
    // Re-sum footer totals from all items — folds this item's discount
    // into the footer discount % without touching other rows.
    this.updateGrandTotal();
  }

  calculateLineTotals(index: number): void {
    const item = this.model.items[index];
    const quantity = parseFloat(item.quantity) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;

    // Calculate sub-total (Sold Price × Quantity)
    const subTotal = quantity * soldPrice;
    item.sub_total = subTotal;
    item.total_after_discount = subTotal;

    // LINE ITEMS HAVE NO TAX (tax at footer level)
    item.tax_code = this.nilTaxCode || this.default_tax_code || '9';
    item.tax_rate = '0';
    item.tax_amount = 0;
    item.total = subTotal;

    // Update footer totals
    this.updateGrandTotal();
  }

  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;
    const tax_rate = parseFloat(item.tax_rate) || 0;
    const customerPrice = quantity * soldPrice;
    const tax_amount = customerPrice * tax_rate / 100;
    item.tax_amount = tax_amount;
    return customerPrice + tax_amount;
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list?.find((item: any) => item.id == code);
    return uom ? uom.rate_percentage : '';
  }

  onchangeTaxcode(value: any, index: number, field: string) {
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
  }

  // Footer Calculations
  // updateGrandTotal(): void {
  //   if (this.isApplyingFooterDiscount || this.isApplyingSpecialDiscount) return;
  //   this.recalculateFooterTotals();
  // }


  updateGrandTotal(): void {
    if (this.isApplyingFooterDiscount || this.isApplyingSpecialDiscount) return;
    this.recalculateFooterTotals();
  }




  // private recalculateFooterTotals(): void {
  //   // SUB_TOTAL = sum of MRP × Quantity
  //   let subTotalMRP = this.model.items.reduce((sum: number, item: any) => {
  //     if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //     const quantity = parseFloat(item.quantity) || 0;
  //     const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //     return sum + (mrpPrice * quantity);
  //   }, 0);

  //   this.model.sub_total = this.formatNumber(subTotalMRP);

  //   let totalDiscountAmount = this.model.items.reduce((sum: number, item: any) => {
  //     if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //     return sum + (parseFloat(item.discount_amount) || 0);
  //   }, 0);

  //   this.model.discount_percent = subTotalMRP > 0
  //     ? this.formatNumber((totalDiscountAmount / subTotalMRP) * 100)
  //     : this.formatNumber(0);
  //   this.model.discount = this.formatNumber(totalDiscountAmount);

  //   // GROSS AMOUNT = sum of (sold_price × quantity) per item
  //   const grossAmount = this.model.items.reduce((sum: number, item: any) => {
  //     if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //     const quantity = parseFloat(item.quantity) || 0;
  //     const soldPrice = parseFloat(item.sold_price) || 0;
  //     return sum + (quantity * soldPrice);
  //   }, 0);

  //   this.model.gross_amount = this.formatNumber(grossAmount);

  //   // Line items: always zero tax
  //   this.model.items.forEach((item: any) => {
  //     if (item.item_id && item.item_id !== '' && !item.is_deleted) {
  //       item.tax_amount = 0;
  //       item.tax_rate = '0';
  //       const quantity = parseFloat(item.quantity) || 0;
  //       const soldPrice = parseFloat(item.sold_price) || 0;
  //       item.total = quantity * soldPrice;
  //     }
  //   });

  //   const freight = parseFloat(this.model.freight) || 0;
  //   const specialDiscount = parseFloat(this.model.special_discount) || 0;
  //   const roundOff = parseFloat(this.model.round_off) || 0;

  //   // Get the current tax value (may have been manually edited)
  //   let footerTax = parseFloat(this.model.tax) || 0;

  //   // If tax is 0 or null, calculate it based on selected rate
  //   if (footerTax === 0 && this.selectedTaxRate > 0) {
  //     footerTax = (grossAmount * this.selectedTaxRate) / 100;
  //     this.model.tax = this.formatNumber(footerTax);
  //   }

  //   const total = grossAmount - specialDiscount + freight + footerTax + roundOff;
  //   this.model.total = this.formatNumber(total);
  // }

  private recalculateFooterTotals(): void {
    // SUB_TOTAL = sum of MRP × Quantity (ONLY for items with MRP > 0)
    let subTotalMRP = this.model.items.reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum; // Skip items with zero MRP
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    // this.model.sub_total = this.formatNumber(subTotalMRP);
    this.model.sub_total = subTotalMRP;

    // Total discount = sum of all line item discounts (ONLY for items with MRP > 0)
    let totalDiscountAmount = this.model.items.reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum; // Skip items with zero MRP
      return sum + (parseFloat(item.discount_amount) || 0);
    }, 0);

    // Calculate overall discount percentage based on total MRP
    const overallDiscountPercent = subTotalMRP > 0
      ? (totalDiscountAmount / subTotalMRP) * 100
      : 0;

    // this.model.discount_percent = this.formatNumber(overallDiscountPercent);
    // this.model.discount = this.formatNumber(totalDiscountAmount);
    this.model.discount_percent = Math.round(overallDiscountPercent * 1000) / 1000;
    // this.model.discount_percent = overallDiscountPercent;

    this.model.discount = totalDiscountAmount;

    // GROSS AMOUNT = sum of (sold_price × quantity) (ONLY for items with MRP > 0)
    const grossAmount = this.model.items.reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum; // Skip items with zero MRP
      const quantity = parseFloat(item.quantity) || 0;
      const soldPrice = parseFloat(item.sold_price) || 0;
      return sum + (quantity * soldPrice);
    }, 0);

    // this.model.gross_amount = this.formatNumber(grossAmount);
    this.model.gross_amount = grossAmount;

    // Line items: zero tax (tax at footer level)
    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '' && !item.is_deleted) {
        const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
        if (mrpPrice === 0) {
          // Zero MRP items: set everything to 0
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
    const specialDiscount = parseFloat(this.model.special_discount) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;

    // Calculate tax based on selected rate
    // let footerTax = parseFloat(this.model.tax) || 0;
    // if (footerTax === 0 && this.selectedTaxRate > 0 && grossAmount > 0) {
    //   footerTax = (grossAmount * this.selectedTaxRate) / 100;
    //   // this.model.tax = this.formatNumber(footerTax);
    //     this.model.tax = footerTax;
    // }
    let footerTax = parseFloat(this.model.tax) || 0;
    if (this.selectedTaxRate > 0) {
      footerTax = (grossAmount * this.selectedTaxRate) / 100;
      this.model.tax = this.formatNumber(footerTax);
    }

    const total = grossAmount - specialDiscount + freight + footerTax + roundOff;

    this.model.total = parseFloat(this.formatNumber(total));
    //  this.model.total = total;
  }





  // private applyUniformDiscountToItems(discountPercent: number): void {
  //   // Calculate total MRP across all items (ONLY for items with MRP > 0)
  //   const totalMRP = this.model.items.reduce((sum: number, item: any) => {
  //     if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //     const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //     if (mrpPrice === 0) return sum; // Skip items with zero MRP
  //     const quantity = parseFloat(item.quantity) || 0;
  //     return sum + (mrpPrice * quantity);
  //   }, 0);

  //   if (totalMRP === 0) {
  //     // this.model.discount = this.formatNumber(0);
  //     // this.model.discount_percent = this.formatNumber(0);
  //         this.model.discount = 0;
  //     this.model.discount_percent = 0;
  //     return;
  //   }

  //   // Calculate total discount amount based on percentage
  //   const totalDiscountAmount = (totalMRP * discountPercent) / 100;

  //   // Track sum of distributed discounts for rounding adjustment
  //   let distributedTotal = 0;
  //   let lastValidIndex = -1;

  //   // First pass: calculate all discounts
  //   this.model.items.forEach((item: any, index: number) => {
  //     // Skip empty rows, deleted items, and items with zero MRP
  //     if (!item.item_id || item.item_id === '' || item.is_deleted) return;
  //     const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //     if (mrpPrice === 0) {
  //       // Zero MRP items: reset everything
  //       item.sold_price = 0;
  //       item.discount_amount = 0;
  //       item.discount_percent = 0;
  //       item.discount = 0;
  //       item.total_after_discount = 0;
  //       item.sub_total = 0;
  //       item.total = 0;
  //       item.tax_amount = 0;
  //       return;
  //     }

  //     lastValidIndex = index;
  //     const quantity = parseFloat(item.quantity) || 0;
  //     const itemMRPTotal = quantity * mrpPrice;

  //     // Calculate proportional discount amount for this item
  //     let itemDiscountAmount = (itemMRPTotal / totalMRP) * totalDiscountAmount;

  //     // Round to 2 decimal places
  //     itemDiscountAmount = Math.round(itemDiscountAmount * 100) / 100;

  //     // Store the calculated amount (will adjust last item later)
  //     item._tempDiscountAmount = itemDiscountAmount;
  //     item._tempMRPTotal = itemMRPTotal;
  //     distributedTotal += itemDiscountAmount;
  //   });

  //   // Second pass: adjust the last item for rounding
  //   let remainingDiscount = totalDiscountAmount - distributedTotal;

  //   this.model.items.forEach((item: any, index: number) => {
  //     if (!item.item_id || item.item_id === '' || item.is_deleted) return;
  //     const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //     if (mrpPrice === 0) return;

  //     let itemDiscountAmount = item._tempDiscountAmount || 0;
  //     const itemMRPTotal = item._tempMRPTotal || 0;

  //     // Add rounding adjustment to the last valid item
  //     if (index === lastValidIndex && Math.abs(remainingDiscount) > 0.001) {
  //       itemDiscountAmount = Math.round((itemDiscountAmount + remainingDiscount) * 100) / 100;
  //     }

  //     // Calculate discount percentage for this item
  //     const itemDiscountPercent = itemMRPTotal > 0 
  //       ? (itemDiscountAmount / itemMRPTotal) * 100 
  //       : 0;

  //     // Calculate sold price after discount
  //     const quantity = parseFloat(item.quantity) || 0;
  //     const soldPrice = quantity > 0 
  //       ? (itemMRPTotal - itemDiscountAmount) / quantity 
  //       : 0;

  //     // Update item with calculated values
  //     item.discount_amount = itemDiscountAmount;
  //     item.discount_percent = Math.round(itemDiscountPercent * 100) / 100;
  //     item.discount = item.discount_amount;
  //     item.sold_price = Math.round(soldPrice * 1000) / 1000; // 3 decimal places
  //     item.total_after_discount = itemMRPTotal - itemDiscountAmount;
  //     item.sub_total = item.total_after_discount;
  //     item.total = item.total_after_discount;

  //     // Reset tax (tax applied at footer level)
  //     item.tax_amount = 0;
  //     item.tax_code = this.nilTaxCode || this.default_tax_code || '';
  //     item.tax_rate = '0';

  //     // Clean up temp properties
  //     delete item._tempDiscountAmount;
  //     delete item._tempMRPTotal;
  //   });

  //   // Update footer discount values
  //   this.model.discount = this.formatNumber(totalDiscountAmount);
  //   this.model.discount_percent = this.formatNumber(discountPercent);
  // }
  private applyUniformDiscountToItems(discountPercent: number): void {

    // Footer discount edit intentionally overrides every row uniformly,
    // so clear any per-line manual overrides first.
    this.model.items.forEach((item: any) => {
      if (item._manualDiscountOverride) {
        delete item._manualDiscountOverride;
      }
    });

    // Calculate total MRP across all items (ONLY for items with MRP > 0)
    const totalMRP = this.model.items.reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum; // Skip items with zero MRP
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    if (totalMRP === 0) {
      this.model.discount = 0;
      this.model.discount_percent = 0;
      return;
    }

    // Calculate total discount amount based on percentage
    const totalDiscountAmount = (totalMRP * discountPercent) / 100;

    // Track sum of distributed discounts for rounding adjustment
    let distributedTotal = 0;
    let lastValidIndex = -1;

    // First pass: calculate all discounts
    this.model.items.forEach((item: any, index: number) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) {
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

      lastValidIndex = index;
      const quantity = parseFloat(item.quantity) || 0;
      const itemMRPTotal = quantity * mrpPrice;

      let itemDiscountAmount = (itemMRPTotal / totalMRP) * totalDiscountAmount;
      itemDiscountAmount = Math.round(itemDiscountAmount * 100) / 100;

      item._tempDiscountAmount = itemDiscountAmount;
      item._tempMRPTotal = itemMRPTotal;
      distributedTotal += itemDiscountAmount;
    });

    // Second pass: adjust the last item for rounding
    let remainingDiscount = totalDiscountAmount - distributedTotal;

    this.model.items.forEach((item: any, index: number) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return;

      let itemDiscountAmount = item._tempDiscountAmount || 0;
      const itemMRPTotal = item._tempMRPTotal || 0;

      if (index === lastValidIndex && Math.abs(remainingDiscount) > 0.001) {
        itemDiscountAmount = Math.round((itemDiscountAmount + remainingDiscount) * 100) / 100;
      }

      const itemDiscountPercent = itemMRPTotal > 0
        ? (itemDiscountAmount / itemMRPTotal) * 100
        : 0;

      const quantity = parseFloat(item.quantity) || 0;
      const soldPrice = quantity > 0
        ? (itemMRPTotal - itemDiscountAmount) / quantity
        : 0;

      item.discount_amount = itemDiscountAmount;
      item.discount_percent = Math.round(itemDiscountPercent * 100) / 100;
      item.discount = item.discount_amount;
      item.sold_price = Math.round(soldPrice * 1000) / 1000;
      item.total_after_discount = itemMRPTotal - itemDiscountAmount;
      item.sub_total = item.total_after_discount;
      item.total = item.total_after_discount;
      item.tax_amount = 0;
      item.tax_code = this.nilTaxCode || this.default_tax_code || '';
      item.tax_rate = '0';

      delete item._tempDiscountAmount;
      delete item._tempMRPTotal;
    });

    this.model.discount = Math.round(totalDiscountAmount * 100) / 100;
    this.model.discount_percent = Math.round(discountPercent * 100) / 100;
  }

  /**
   * Recalculate all discounts proportionally based on the preserved discount percentage
   * This is called when items are added, removed, or quantities change
   */

  /**
   * Recalculate all discounts proportionally based on the preserved discount percentage
   * This is called when items are added, removed, or quantities change
   */
  // private recalculateDiscountsProportionally(): void {
  //     const validItems = this.model.items.filter(item => 
  //         item.item_id && item.item_id !== '' && !item.is_deleted
  //     );

  //     if (validItems.length === 0) {
  //         this.resetFooterFields();
  //         return;
  //     }

  //     // ✅ Get the preserved discount percentage
  //     const discountPercent = parseFloat(this.model.discount_percent) || 0;

  //     // ✅ Calculate total MRP (ONLY for items with MRP > 0)
  //     let totalMRP = validItems.reduce((sum: number, item: any) => {
  //         const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //         if (mrpPrice === 0) return sum;
  //         const quantity = parseFloat(item.quantity) || 0;
  //         return sum + (mrpPrice * quantity);
  //     }, 0);

  //     if (totalMRP === 0) {
  //         this.model.discount = 0;
  //         this.model.discount_percent = 0;
  //         return;
  //     }

  //     // ✅ Calculate total discount amount
  //     const totalDiscountAmount = (totalMRP * discountPercent) / 100;
  //     this.model.discount = Math.round(totalDiscountAmount * 100) / 100;

  //     // ✅ Distribute discount proportionally
  //     let distributedTotal = 0;
  //     let lastValidIndex = -1;

  //     validItems.forEach((item: any, index: number) => {
  //         const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //         if (mrpPrice === 0) {
  //             // Zero MRP items: reset everything
  //             item.sold_price = 0;
  //             item.discount_amount = 0;
  //             item.discount_percent = 0;
  //             item.discount = 0;
  //             item.total_after_discount = 0;
  //             item.sub_total = 0;
  //             item.total = 0;
  //             item.tax_amount = 0;
  //             return;
  //         }

  //         const quantity = parseFloat(item.quantity) || 0;
  //         const itemMRP = mrpPrice * quantity;

  //         if (itemMRP > 0) {
  //             lastValidIndex = index;
  //             let itemDiscountAmount = (itemMRP / totalMRP) * totalDiscountAmount;
  //             itemDiscountAmount = Math.round(itemDiscountAmount * 100) / 100;

  //             // Calculate sold price
  //             const soldPrice = mrpPrice - (itemDiscountAmount / quantity);
  //             const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;

  //             // Calculate discount percent for this item
  //             const itemDiscountPercent = (itemDiscountAmount / itemMRP) * 100;

  //             // Store for later adjustment
  //             item._tempDiscountAmount = itemDiscountAmount;
  //             item._tempSoldPrice = finalSoldPrice;
  //             item._tempDiscountPercent = Math.round(itemDiscountPercent * 100) / 100;

  //             distributedTotal += itemDiscountAmount;
  //         }
  //     });

  //     // ✅ Adjust last item for rounding
  //     let remainingDiscount = Math.round((totalDiscountAmount - distributedTotal) * 100) / 100;

  //     validItems.forEach((item: any, index: number) => {
  //         if (index === lastValidIndex && Math.abs(remainingDiscount) > 0.001) {
  //             const adjustedDiscount = Math.round((item._tempDiscountAmount + remainingDiscount) * 100) / 100;
  //             const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //             const quantity = parseFloat(item.quantity) || 0;
  //             const itemMRP = mrpPrice * quantity;

  //             // Recalculate with adjusted discount
  //             const soldPrice = mrpPrice - (adjustedDiscount / quantity);
  //             const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
  //             const itemDiscountPercent = (adjustedDiscount / itemMRP) * 100;

  //             item.sold_price = finalSoldPrice;
  //             item.discount_amount = adjustedDiscount;
  //             item.discount_percent = Math.round(itemDiscountPercent * 100) / 100;
  //             item.discount = adjustedDiscount;
  //             item.total_after_discount = Math.round((quantity * finalSoldPrice) * 100) / 100;
  //             item.sub_total = item.total_after_discount;
  //             item.total = item.total_after_discount;
  //             // Reset tax (tax applied at footer level)
  //             item.tax_amount = 0;
  //             item.tax_code = this.nilTaxCode || this.default_tax_code || '';
  //             item.tax_rate = '0';
  //         } else if (item._tempDiscountAmount !== undefined) {
  //             // Apply the calculated values
  //             item.sold_price = item._tempSoldPrice;
  //             item.discount_amount = item._tempDiscountAmount;
  //             item.discount_percent = item._tempDiscountPercent;
  //             item.discount = item._tempDiscountAmount;
  //             item.total_after_discount = Math.round((parseFloat(item.quantity) * item._tempSoldPrice) * 100) / 100;
  //             item.sub_total = item.total_after_discount;
  //             item.total = item.total_after_discount;
  //             // Reset tax (tax applied at footer level)
  //             item.tax_amount = 0;
  //             item.tax_code = this.nilTaxCode || this.default_tax_code || '';
  //             item.tax_rate = '0';
  //         }

  //         // Clean up temp properties
  //         delete item._tempDiscountAmount;
  //         delete item._tempSoldPrice;
  //         delete item._tempDiscountPercent;
  //     });

  //     // ✅ Recalculate gross amount from items
  //     let grossAmount = validItems.reduce((sum: number, item: any) => {
  //         const soldPrice = parseFloat(item.sold_price) || 0;
  //         const quantity = parseFloat(item.quantity) || 0;
  //         return sum + (soldPrice * quantity);
  //     }, 0);
  //     this.model.gross_amount = Math.round(grossAmount * 100) / 100;
  //     this.model.sub_total = Math.round(totalMRP * 100) / 100;

  //     // ✅ Tax calculation - preserve existing or auto-calculate
  //     let taxAmount = parseFloat(this.model.tax) || 0;
  //     if (this.selectedTaxRate > 0 && grossAmount > 0) {
  //         taxAmount = (grossAmount * this.selectedTaxRate) / 100;
  //         this.model.tax = Math.round(taxAmount * 100) / 100;
  //     }

  //     // ✅ Calculate total
  //     const freight = parseFloat(this.model.freight) || 0;
  //     const specialDiscount = parseFloat(this.model.special_discount) || 0;
  //     const roundOff = parseFloat(this.model.round_off) || 0;

  //     let total = grossAmount - specialDiscount + freight + taxAmount + roundOff;
  //     this.model.total = Math.round(total * 100) / 100;
  // }

  private recalculateDiscountsProportionally(): void {
    const validItems = this.model.items.filter(item =>
      item.item_id && item.item_id !== '' && !item.is_deleted
    );

    if (validItems.length === 0) {
      this.resetFooterFields();
      return;
    }

    // ✅ Get the preserved discount percentage
    const discountPercent = parseFloat(this.model.discount_percent) || 0;

    // ✅ Calculate total MRP (ONLY for items with MRP > 0) — includes overridden items too,
    // since the footer % is based on the whole document's MRP.
    let totalMRP = validItems.reduce((sum: number, item: any) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    if (totalMRP === 0) {
      this.model.discount = 0;
      this.model.discount_percent = 0;
      return;
    }

    // ✅ Calculate total discount amount (target, based on footer %)
    const totalDiscountAmount = (totalMRP * discountPercent) / 100;
    this.model.discount = Math.round(totalDiscountAmount * 100) / 100;

    // Split items: manually overridden rows keep their existing discount_amount as-is.
    const overriddenItems = validItems.filter((item: any) => item._manualDiscountOverride);
    const normalItems = validItems.filter((item: any) => !item._manualDiscountOverride);

    // Sum of discount already "locked in" by overridden rows.
    const fixedDiscountAmount = overriddenItems.reduce((sum: number, item: any) => {
      return sum + (parseFloat(item.discount_amount) || 0);
    }, 0);

    // Total MRP belonging to the normal (non-overridden) rows only —
    // that's the base we distribute the *remaining* discount across.
    const normalItemsMRP = normalItems.reduce((sum: number, item: any) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    // Remaining discount amount to spread over normal rows.
    const remainingDiscountAmount = Math.max(totalDiscountAmount - fixedDiscountAmount, 0);

    // ✅ Distribute remaining discount proportionally among normal rows only
    let distributedTotal = 0;
    let lastValidIndex = -1;

    normalItems.forEach((item: any, index: number) => {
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
      const itemMRP = mrpPrice * quantity;

      if (itemMRP > 0 && normalItemsMRP > 0) {
        lastValidIndex = index;
        let itemDiscountAmount = (itemMRP / normalItemsMRP) * remainingDiscountAmount;
        itemDiscountAmount = Math.round(itemDiscountAmount * 100) / 100;

        const soldPrice = mrpPrice - (itemDiscountAmount / quantity);
        const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;

        const itemDiscountPercent = (itemDiscountAmount / itemMRP) * 100;

        item._tempDiscountAmount = itemDiscountAmount;
        item._tempSoldPrice = finalSoldPrice;
        item._tempDiscountPercent = Math.round(itemDiscountPercent * 100) / 100;

        distributedTotal += itemDiscountAmount;
      }
    });

    // ✅ Adjust last normal item for rounding
    let remainingRounding = Math.round((remainingDiscountAmount - distributedTotal) * 100) / 100;

    normalItems.forEach((item: any, index: number) => {
      if (index === lastValidIndex && Math.abs(remainingRounding) > 0.001) {
        const adjustedDiscount = Math.round((item._tempDiscountAmount + remainingRounding) * 100) / 100;
        const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
        const quantity = parseFloat(item.quantity) || 0;
        const itemMRP = mrpPrice * quantity;

        const soldPrice = mrpPrice - (adjustedDiscount / quantity);
        const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
        const itemDiscountPercent = itemMRP > 0 ? (adjustedDiscount / itemMRP) * 100 : 0;

        item.sold_price = finalSoldPrice;
        item.discount_amount = adjustedDiscount;
        item.discount_percent = Math.round(itemDiscountPercent * 100) / 100;
        item.discount = adjustedDiscount;
        item.total_after_discount = Math.round((quantity * finalSoldPrice) * 100) / 100;
        item.sub_total = item.total_after_discount;
        item.total = item.total_after_discount;
        item.tax_amount = 0;
        item.tax_code = this.nilTaxCode || this.default_tax_code || '';
        item.tax_rate = '0';
      } else if (item._tempDiscountAmount !== undefined) {
        item.sold_price = item._tempSoldPrice;
        item.discount_amount = item._tempDiscountAmount;
        item.discount_percent = item._tempDiscountPercent;
        item.discount = item._tempDiscountAmount;
        item.total_after_discount = Math.round((parseFloat(item.quantity) * item._tempSoldPrice) * 100) / 100;
        item.sub_total = item.total_after_discount;
        item.total = item.total_after_discount;
        item.tax_amount = 0;
        item.tax_code = this.nilTaxCode || this.default_tax_code || '';
        item.tax_rate = '0';
      }

      delete item._tempDiscountAmount;
      delete item._tempSoldPrice;
      delete item._tempDiscountPercent;
    });

    // Overridden items: leave sold_price/discount_amount/percent exactly as the
    // user set them — just make sure tax fields stay consistent (no other change).
    overriddenItems.forEach((item: any) => {
      item.tax_amount = 0;
      item.tax_code = this.nilTaxCode || this.default_tax_code || '';
      item.tax_rate = '0';
      item.total_after_discount = Math.round(
        (parseFloat(item.quantity) * parseFloat(item.sold_price)) * 100
      ) / 100;
      item.sub_total = item.total_after_discount;
      item.total = item.total_after_discount;
    });

    // ✅ Recalculate gross amount from ALL valid items (overridden + normal)
    let grossAmount = validItems.reduce((sum: number, item: any) => {
      const soldPrice = parseFloat(item.sold_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (soldPrice * quantity);
    }, 0);
    this.model.gross_amount = Math.round(grossAmount * 100) / 100;
    this.model.sub_total = Math.round(totalMRP * 100) / 100;

    // ✅ Tax calculation - preserve existing or auto-calculate
    let taxAmount = parseFloat(this.model.tax) || 0;
    if (this.selectedTaxRate > 0 && grossAmount > 0) {
      taxAmount = (grossAmount * this.selectedTaxRate) / 100;
      this.model.tax = Math.round(taxAmount * 100) / 100;
    }

    // ✅ Calculate total
    const freight = parseFloat(this.model.freight) || 0;
    const specialDiscount = parseFloat(this.model.special_discount) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;

    let total = grossAmount - specialDiscount + freight + taxAmount + roundOff;
    this.model.total = Math.round(total * 100) / 100;
  }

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

  // Special Discount Handlers
  // onSpecialDiscountPercentChange(): void {
  //   if (this.isApplyingSpecialDiscount) return;

  //   this.isApplyingSpecialDiscount = true;

  //   try {
  //     const grossAmount = parseFloat(this.model.gross_amount) || 0;
  //     let specialDiscountPercent = parseFloat(this.model.special_discount_percent) || 0;

  //     if (specialDiscountPercent < 0) specialDiscountPercent = 0;
  //     if (specialDiscountPercent > 100) {
  //       specialDiscountPercent = 100;
  //       this.model.special_discount_percent = 100;
  //       this.alertService.showAlert('Invalid Discount', 'Special Discount percent cannot exceed 100%', 'warning');
  //     }

  //     const specialDiscountAmount = (grossAmount * specialDiscountPercent) / 100;
  //     this.model.special_discount = this.formatNumber(specialDiscountAmount);
  //     this.recalculateFooterTotals();

  //   } finally {
  //     this.isApplyingSpecialDiscount = false;
  //   }
  // }


  onSpecialDiscountPercentChange(): void {
    if (this.isApplyingSpecialDiscount) return;

    this.isApplyingSpecialDiscount = true;

    try {
      const grossAmount = parseFloat(this.model.gross_amount) || 0;
      let specialDiscountPercent = parseFloat(this.model.special_discount_percent) || 0;

      if (specialDiscountPercent < 0) specialDiscountPercent = 0;
      if (specialDiscountPercent > 100) {
        specialDiscountPercent = 100;
        this.model.special_discount_percent = 100;
        this.alertService.showAlert('Invalid Discount', 'Special Discount percent cannot exceed 100%', 'warning');
      }

      const specialDiscountAmount = (grossAmount * specialDiscountPercent) / 100;
      this.model.special_discount = this.formatNumber(specialDiscountAmount);
      this.recalculateFooterTotals();

    } finally {
      this.isApplyingSpecialDiscount = false;
    }
  }
  // onSpecialDiscountAmountChange(): void {
  //   if (this.isApplyingSpecialDiscount) return;

  //   this.isApplyingSpecialDiscount = true;

  //   try {
  //     const grossAmount = parseFloat(this.model.gross_amount) || 0;
  //     let specialDiscountAmount = parseFloat(this.model.special_discount) || 0;

  //     if (specialDiscountAmount < 0) specialDiscountAmount = 0;
  //     if (specialDiscountAmount > grossAmount) {
  //       specialDiscountAmount = grossAmount;
  //       this.model.special_discount = this.formatNumber(specialDiscountAmount);
  //       this.alertService.showAlert('Invalid Discount', 'Special Discount cannot exceed Gross Amount', 'warning');
  //     }

  //     const specialDiscountPercent = grossAmount > 0 ? (specialDiscountAmount / grossAmount) * 100 : 0;
  //     this.model.special_discount_percent = this.formatNumber(specialDiscountPercent);
  //     this.recalculateFooterTotals();

  //   } finally {
  //     this.isApplyingSpecialDiscount = false;
  //   }
  // }
  onSpecialDiscountAmountChange(): void {
    if (this.isApplyingSpecialDiscount) return;

    this.isApplyingSpecialDiscount = true;

    try {
      const grossAmount = parseFloat(this.model.gross_amount) || 0;
      let specialDiscountAmount = parseFloat(this.model.special_discount) || 0;

      if (specialDiscountAmount < 0) specialDiscountAmount = 0;
      if (specialDiscountAmount > grossAmount) {
        specialDiscountAmount = grossAmount;
        this.model.special_discount = this.formatNumber(specialDiscountAmount);
        this.alertService.showAlert('Invalid Discount', 'Special Discount cannot exceed Gross Amount', 'warning');
      }

      const specialDiscountPercent = grossAmount > 0 ? (specialDiscountAmount / grossAmount) * 100 : 0;
      this.model.special_discount_percent = this.formatNumber(specialDiscountPercent);
      this.recalculateFooterTotals();

    } finally {
      this.isApplyingSpecialDiscount = false;
    }
  }

  // Tax Change Handler
  // onTaxChange(event: any): void {
  //   const newTotalTax = parseFloat(event.target.value) || 0;

  //   // Get the current gross amount
  //   const grossAmount = parseFloat(this.model.gross_amount) || 0;

  //   // Check if we're editing the tax value manually
  //   const taxInput = event.target;
  //   const isManuallyEdited = taxInput && document.activeElement === taxInput;

  //   // Only allow manual editing for 9% tax rate
  //   if (this.selectedTaxRate === 0 && isManuallyEdited) {
  //     // User is manually editing the tax amount for 9%
  //     // Just update the model with the new value
  //     // this.model.tax = this.formatNumber(newTotalTax);
  //     this.model.tax = event.target.value;

  //     // Optionally, you can try to calculate the effective rate from the manual input
  //     // but don't change the selectedTaxRate
  //     if (grossAmount > 0 && newTotalTax > 0) {
  //       const effectiveRate = (newTotalTax / grossAmount) * 100;
  //       // You might want to update the dropdown to show the effective rate
  //       // but keep the selectedTaxRate as 9%
  //     }

  //     this.recalculateFooterTotals();
  //     return;
  //   }

  //   // For other tax rates or automatic calculation
  //   // Update the model tax value (footer tax)
  //   // this.model.tax = this.formatNumber(newTotalTax);
  //   this.model.tax = event.target.value; 

  //   // DO NOT distribute tax to items
  //   // Line items should keep tax_amount = 0

  //   // Recalculate footer totals with the new tax value
  //   this.recalculateFooterTotals();
  // }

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
      // this.model.tax = this.formatNumber(recalculatedTax);
      this.model.tax = recalculatedTax;
    }

    this.recalculateFooterTotals();
  }





  formatNumber(value: any): string {
    if (value === null || value === undefined || value === '') {
      return '';
    }
    const num = parseFloat(value);
    if (isNaN(num)) {
      return '';
    }

    const truncated = Math.trunc(num * 100) / 100;
    return truncated.toFixed(2);
  }
  addOneMonth(date: Date): string {
    const d = new Date(date);
    d.setMonth(d.getMonth() + 1);
    if (d.getMonth() !== (date.getMonth() + 1) % 12) {
      d.setDate(0);
    }
    return d.toISOString().slice(0, 10);
  }

  preventNegative(event: KeyboardEvent): void {
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
    }
  }

  checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    if (item.quantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => { input.focus(); });
    }
  }

  checkQuotePrice(event: any, item: any): void {
    if (!item || !item.item_id || item.item_id === '' || item.is_deleted || item.is_converted) return;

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
    return (this.model?.items || []).some(
      (item: any) =>
        item.item_id &&
        item.item_id !== '' &&
        !item.is_deleted &&
        !item.is_converted &&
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

  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list?.find((uom: any) => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {
    const item = this.item_list?.find((item: any) => item.id == item_id);
    return item ? item.name : '';
  }

  getStatus(status: any): string {
    const item = this.status_list?.find((item: any) => item.id == status);
    return item ? item.name : '';
  }

  getCurrencyName(item_id: any): string {
    const currency = this.currency_list?.find((item: any) => item.id == item_id);
    return currency ? currency.code : '';
  }

  // Tax Methods
  updateExistingItemsTaxCode(): void {
    if (!this.model.items || this.model.items.length === 0) return;

    let newTaxCode = '';

    if (this.model.tax_applicable === 'No' || this.model.tax_applicable === false || this.model.tax_applicable === 'no') {
      const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
      newTaxCode = nilTax ? nilTax.id : '';
    } else {
      newTaxCode = this.default_tax_code || localStorage.getItem('default_tax_code') || '';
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

  // Payment Terms
  onPaymentTermChange() {
    this.calculateDueDate();
  }

  calculateDueDate() {
    if (!this.model.payment_term_id) return;

    const selectedPaymentTerm = this.payment_terms_list.find((term: any) => term.id == this.model.payment_term_id);
    if (!selectedPaymentTerm || selectedPaymentTerm.no_of_days === undefined) return;

    let baseDate;
    switch (selectedPaymentTerm.due_date_based_on) {
      case 'Document Date':
        if (!this.model.quotation_date) return;
        baseDate = new Date(this.model.quotation_date);
        break;
      case 'Posting Date':
        if (!this.model.posting_date) {
          baseDate = this.model.quotation_date ? new Date(this.model.quotation_date) : new Date();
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
    const name = selectedPaymentTerm.name ? selectedPaymentTerm.name.toLowerCase() : '';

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

  // Currency
  getExchangeRate() {
    this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.quotation_date)
      .subscribe(exchange_rate => {
        this.model.exchange_rate = exchange_rate;
      });
  }

  changeCurrencyType(currency_type: any) {
    let currency_id = 0;
    if (currency_type == "BP Currency") {
      currency_id = this.bp_currency_id;
    } else if (currency_type == "Local Currency") {
      let local_currency = this.userService.getLocalCurrency();
      currency_id = local_currency.id;
    }
    this.model.currency_id = currency_id;
  }

  // Cost Head Methods
  getCostHeadKey(costHeadId: number): string {
    return `cost_head_${costHeadId}`;
  }

  getCostHeadCode(costHeadId: number): string {
    return `cost_head_${costHeadId}_code`;
  }

  getCostHeadType(costHeadId: number): string {
    return `cost_head_${costHeadId}_type`;
  }

  // Modal Methods
  openAddModal(type: string, index: any = ''): void {

    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;

    if (type == "customer") {
      modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Customer";
      modalRef.componentInstance.page_type = "Sales Quotation";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        const previousTaxApplicable = this.model.tax_applicable;
        console.log("Customer selected:", item);

        this.model.customer = item;
        this.model.customer_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.model.currency_id = item.currency_id;
        this.bp_currency_id = item.currency_id;
        this.model.tax_applicable = item.tax_applicable;
        this.setDefaultContactPerson();
        if (previousTaxApplicable !== this.model.tax_applicable) {
          this.updateExistingItemsTaxCode();
        }

        this.setDefaultContactPerson();
        this.autoFillFromCustomerBP(item.id);
        modalRef.close();
      });
    } else if (type == "payment_terms") {
      modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    } else if (type == "owner") {
      modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.owner = item;
        this.model.owner_id = item.id;
        modalRef.close();
      });
    } else if (type == "bp_project") {
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((project: any) => {
        this.model.bp_project = project;
        this.model.bp_project_id = project.id;
        this.model.project_name = project.name;
        modalRef.close();
      });
    } else if (type == "sales_emp") {
      const salesEmpModalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
      modalRef = this.mService.open(FindempComponent, salesEmpModalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'AllEmployee';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (item && item.id) {
          this.selectedSalesEmployee = item;
          this.model.sales_emp_id = item.id;
          this.sales_emp_display_name = item.name;
          if (this.ngForm && this.ngForm.controls['sales_emp_id']) {
            this.ngForm.controls['sales_emp_id'].updateValueAndValidity();
          }
        }
        modalRef.close();
      });
    }
    else if (type == "items") {
      this.updateExistingItemsTaxCode();
      this.modalService.selectMultipleItems(this, 1, '', this.model.tax_applicable);
    } else if (type == "enquiry") {
      modalRef = this.mService.open(FindenquiryComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.getFindItemData(item, 'enquiry');
        modalRef.close();
      });
    } else if (type == "freight_charges") {
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.module_type = 'sales';
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        this.model.freight_charges = item.freight_charges;
        this.model.freight_tax_amount = item.freight_tax_amount;
        this.model.freight = this.formatNumber(item.freight_amount);
        this.recalculateFooterTotals();
      });
    }
  }

  //   exportItemsToExcel(): void {
  //   const activeItems = this.model.items?.filter(
  //     (item: any) => !item.is_deleted && item.item_id && item.item_id !== ''
  //   );

  //   if (!activeItems || activeItems.length === 0) {
  //     this.toastr.warning('No items to export.', 'Export Items');
  //     return;
  //   }

  //   // Build rows
  //   const rows = activeItems.map((item: any, i: number) => {
  //     const qty    = parseFloat(item.quantity)        || 0;
  //     const mrp    = parseFloat(item.mrp_unit_price)  || 0;
  //     const sold   = parseFloat(item.sold_price)      || 0;
  //     const discAmt = parseFloat(item.discount_amount) || 0;
  //     const discPct = parseFloat(item.discount_percent)|| 0;
  //     const total  = qty * sold;

  //     return {
  //       'Item No.'        : item.item_no         || '',
  //       'Name'            : item.item_name       || '',
  //       'Specification'   : item.technical_specification || '',
  //       'Quantity'        : qty,
  //       'UoM Code'        : this.getUOMName(item.uom_code),
  //       'MRP'             : mrp,
  //       'Selling Price'   : parseFloat(item.selling_price)  || 0,
  //       'Approval Price'  : parseFloat(item.approval_price) || 0,
  //       'DP'              : parseFloat(item.dealer_price)    || 0,
  //       'Quote Price'     : sold,
  //       'Discount %'      : parseFloat(discPct.toFixed(2)),
  //       'Discount'        : parseFloat(discAmt.toFixed(2)),
  //       'Total (LC)'      : parseFloat(total.toFixed(2)),
  //     };
  //   });

  //   // Dynamically load SheetJS (already available in the Angular project via xlsx package,
  //   // or fall back to CDN)
  //   import('xlsx').then(XLSX => {
  //     const ws = XLSX.utils.json_to_sheet(rows);

  //     // Optional: set column widths for readability
  //     ws['!cols'] = [
  //       { wch: 14 }, { wch: 30 }, { wch: 30 }, { wch: 10 },
  //       { wch: 10 }, { wch: 12 }, { wch: 14 }, { wch: 14 },
  //       { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 14 }
  //     ];

  //     const wb = XLSX.utils.book_new();
  //     XLSX.utils.book_append_sheet(wb, ws, 'Items');

  //     const fileName = `Quotation_${this.model.quotation_no || 'Items'}_${new Date().toISOString().slice(0,10)}.xlsx`;
  //     XLSX.writeFile(wb, fileName);

  //     this.toastr.success('Items exported successfully.', 'Export Items');
  //   }).catch(() => {
  //     // If dynamic import fails (no xlsx package), use a simple CSV fallback
  //     this.exportItemsToCSV(rows);
  //   });
  // }
  private parseOptionalNumber(val: any): number | null {
    if (val === null || val === undefined) return null;
    const clean = val.toString().trim().replace(/,/g, '');
    if (clean === '') return null;
    const num = parseFloat(clean);
    return isNaN(num) ? null : num;
  }

  private findWarehouseByText(text: string): any | null {
    const norm = this.normalize(text);
    if (!norm || !this.warehouse_list?.length) return null;
    return this.warehouse_list.find((w: any) => {
      const code = this.normalize(w.code || w.warehouse_code);
      const name = this.normalize(w.name || w.warehouse_name);
      const combined = this.normalize(`${w.code || w.warehouse_code || ''} - ${w.name || w.warehouse_name || ''}`);
      return code === norm || name === norm || combined === norm;
    }) || null;
  }

  getWarehouseName(warehouseId: any): string {
    if (!this.warehouse_list || this.warehouse_list.length === 0) return '';
    const warehouse = this.warehouse_list.find((w: any) => w.id == warehouseId);
    return warehouse ? warehouse.name : '';
  }

  private ensureMasterDataLoaded(callback: () => void): void {
    if (this.item_list && this.warehouse_list) {
      callback();
      return;
    }
    this.loadingService.show();
    this.apiService.get('common/getDropdownData').subscribe({
      next: (data: any) => {
        const dataList = data.data;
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
        this.loadingService.hide();
        callback();
      },
      error: () => {
        this.loadingService.hide();
        this.toastr.error('Failed to load master data. Please try again.');
      }
    });
  }

  downloadExcelTemplate(): void {
    const ws = XLSX.utils.aoa_to_sheet([this.excelColumns]);
    ws['!cols'] = [
      { wch: 18 }, // Item No.
      { wch: 12 }, // Quantity
      { wch: 14 }, // Quote Price
      { wch: 12 }, // Discount %
      { wch: 14 }, // Discount
      { wch: 16 }, // Total (LC)
      { wch: 20 }  // Warehouse
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Items');
    XLSX.writeFile(wb, 'sales_quotation_items_template.xlsx');
  }

  async exportContentsTableToExcel(): Promise<void> {
    const items = (this.model.items || []).filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);
    if (!items.length) {
      this.toastr.warning('No items available to export.');
      return;
    }

    const costHeads = this.cost_heads_list || [];
    const sellingPriceLabel = this.isDealerCustomer ? 'Dealer Price' : 'Selling Price';
    const headers: string[] = [
      '#',
      'Item No.',
      'Name',
      'Quantity',
      'UoM Code',
      'MRP',
      sellingPriceLabel,
      'Quote Price',
      'Discount %',
      'Discount',
      'Total (LC)',
      'Warehouse',
      ...costHeads.map((ch: any) => ch.name),
      'Line Status',
      'Open Qty'
    ];

    const openQtyColIndex = headers.length;
    const numericColIndices = [4, 6, 7, 8, 9, 10, 11, openQtyColIndex];
    const colWidths = [
      6,
      18,
      30,
      12,
      12,
      14,
      14,
      14,
      12,
      14,
      16,
      18,
      ...costHeads.map(() => 16),
      14,
      12
    ];

    const rows = items.map((item: any, index: number) => {
      const openQty = this.getOpenQty(item);
      const sellingOrDealerPrice = this.isDealerCustomer
        ? (parseFloat(item.dealer_price) || 0)
        : (parseFloat(item.selling_price) || 0);

      return [
        index + 1,
        item.item_no || '',
        item.item_name || this.getItemName(item.item_id) || '',
        parseFloat(item.quantity) || 0,
        this.getUOMName(item.uom_code) || '',
        parseFloat(item.mrp_unit_price) || 0,
        sellingOrDealerPrice,
        parseFloat(item.sold_price) || 0,
        parseFloat(item.discount_percent) || 0,
        parseFloat(item.discount_amount ?? item.discount) || 0,
        parseFloat(item.total) || 0,
        this.getWarehouseName(item.warehouse_id) || item.selected_warehouse_name || '',
        ...costHeads.map((ch: any) => item[this.getCostHeadCode(ch.id)] || ''),
        this.getLineStatusText(item) || '',
        openQty !== null && openQty !== undefined ? openQty : ''
      ];
    });

    const totalRow = [
      '', '', 'TOTAL:',
      this.totalQuantity,
      '',
      this.totalMRP,
      '', '', '',
      this.totalDiscount,
      this.totalSoldPrice,
      '',
      ...costHeads.map(() => ''),
      '', ''
    ];

    const quoteNoSafe = (this.model?.quotation_no || 'SQ').toString().replace(/[^a-zA-Z0-9_-]+/g, '_');

    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Contents');

      const borderStyle: Partial<ExcelJS.Borders> = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };

      const headerRow = worksheet.addRow(headers);
      headerRow.height = 24;
      headerRow.eachCell({ includeEmpty: true }, (cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF4A7EBC' },
        };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = borderStyle;
      });

      const numericSet = new Set(numericColIndices);
      rows.forEach((rowData) => {
        const row = worksheet.addRow(rowData);
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.border = borderStyle;
          if (colNumber === 1) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else if (numericSet.has(colNumber) && typeof cell.value === 'number') {
            cell.numFmt = '#,##0.00';
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
        });
      });

      const footerRow = worksheet.addRow(totalRow);
      footerRow.height = 22;
      footerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { bold: true, color: { argb: 'FF000000' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8F9FA' },
        };
        cell.border = {
          top: { style: 'medium' },
          left: { style: 'thin' },
          bottom: { style: 'medium' },
          right: { style: 'thin' },
        };
        if (numericSet.has(colNumber) && typeof cell.value === 'number') {
          cell.numFmt = '#,##0.00';
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (cell.value === 'TOTAL:') {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        }
      });

      colWidths.forEach((w, idx) => {
        worksheet.getColumn(idx + 1).width = w;
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      FileSaver.saveAs(blob, `SQ_${quoteNoSafe}_Contents.xlsx`);
    } catch (err) {
      console.error('Contents Excel export error:', err);
      this.toastr.error('Failed to export Contents table to Excel.');
    }
  }

  exportItemsToExcel(): void {
    this.exportContentsTableToExcel();
  }

  onExcelFileSelected(event: any): void {
    const file = event.target?.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e: any) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

        if (!rows.length) {
          this.toastr.warning('The uploaded file has no data rows.');
          return;
        }
        this.ensureMasterDataLoaded(() => this.processExcelRows(rows));
      } catch (err) {
        console.error('Excel parse error:', err);
        this.toastr.error('Could not read the Excel file. Please use the provided template.');
      }
    };
    reader.readAsArrayBuffer(file);
  }

  private processExcelRows(rows: any[]): void {
    this.loadingService.show();

    const alreadySelectedIds = (this.model.items || [])
      .filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted)
      .map((i: any) => i.item_id);

    const validRows: any[] = [];
    const skippedRows: string[] = [];
    let duplicateCount = 0;

    rows.forEach((row: any) => {
      const itemNoFromExcel = (row['Item No'] ?? row['Item No.'] ?? '').toString().trim();
      if (!itemNoFromExcel) return;

      const searchVal = this.normalize(itemNoFromExcel);
      const matched = (this.item_list || []).find((it: any) =>
        this.normalize(it.item_no) === searchVal || this.normalize(it.name) === searchVal
      );

      if (!matched) {
        skippedRows.push(`"${itemNoFromExcel}" — not found in item master`);
        return;
      }
      if (alreadySelectedIds.includes(matched.id)) {
        duplicateCount++;
        skippedRows.push(`"${itemNoFromExcel}" — already added to this quotation`);
        return;
      }

      const quantity = this.parseOptionalNumber(row['Quantity']);
      if (quantity === null || quantity <= 0) {
        skippedRows.push(`"${itemNoFromExcel}" — quantity missing or invalid`);
        return;
      }

      const whText = (row['Warehouse'] ?? '').toString().trim();
      let matchedWh: any = null;
      if (whText) {
        matchedWh = this.findWarehouseByText(whText);
        if (!matchedWh) {
          skippedRows.push(`"${itemNoFromExcel}" — Warehouse "${whText}" not found`);
          return;
        }
        if (this.isWarehouseRestricted(matchedWh.id) || !this.isWarehouseAllowed(matchedWh.id)) {
          skippedRows.push(`"${itemNoFromExcel}" — Warehouse "${whText}" is not allowed`);
          return;
        }
      }

      const excelSoldPrice = this.parseOptionalNumber(row['Quote Price'] ?? row['Sold Price']);
      if (excelSoldPrice !== null && excelSoldPrice < 0) {
        skippedRows.push(`"${itemNoFromExcel}" — Quote Price cannot be negative`);
        return;
      }

      const excelDiscountPct = this.parseOptionalNumber(row['Discount %']);
      if (excelDiscountPct !== null && (excelDiscountPct < 0 || excelDiscountPct > 100)) {
        skippedRows.push(`"${itemNoFromExcel}" — Discount % must be between 0 and 100`);
        return;
      }

      const excelDiscountAmt = this.parseOptionalNumber(row['Discount']);
      if (excelDiscountAmt !== null && excelDiscountAmt < 0) {
        skippedRows.push(`"${itemNoFromExcel}" — Discount cannot be negative`);
        return;
      }

      const excelTotal = this.parseOptionalNumber(row['Total (LC)']);
      if (excelTotal !== null && excelTotal < 0) {
        skippedRows.push(`"${itemNoFromExcel}" — Total (LC) cannot be negative`);
        return;
      }

      alreadySelectedIds.push(matched.id);
      validRows.push({ row, matched, matchedWh });
    });

    if (!validRows.length) {
      this.loadingService.hide();
      if (duplicateCount > 0 && duplicateCount === skippedRows.length) {
        this.alertService.showAlert('Nothing to import', 'Every item in this file has already been added to this quotation.', 'info');
      } else if (skippedRows.length) {
        const message = skippedRows.map(r => '• ' + r).join('\n');
        this.alertService.showAlert(`${skippedRows.length} row(s) could not be imported`, message, 'warning');
      } else {
        this.toastr.warning('No valid rows found in the uploaded file.');
      }
      return;
    }

    const fetches = validRows.map(({ matched }) =>
      this.apiService.get(`items/${matched.id}`).pipe(catchError(() => of(null)))
    );

    forkJoin(fetches).subscribe({
      next: (responses: any[]) => {
        const addedItems: any[] = [];
        responses.forEach((response: any, i: number) => {
          if (response?.status === 'success') {
            addedItems.push(
              this.buildSalesQuotationItemFromExcel(response.data, validRows[i].row, validRows[i].matched, validRows[i].matchedWh)
            );
          } else {
            skippedRows.push(`Item "${validRows[i].matched.item_no}": failed to fetch details`);
          }
        });

        this.model.items = (this.model.items || []).filter((item: any) =>
          item.item_id && item.item_id !== '' && !item.is_deleted
        );
        this.model.items.push(...addedItems);
        this.addInput('');
        this.recalculateApprovalRequirement();
        this.updateGrandTotal();
        this.model.items = [...this.model.items];
        this.cdr.detectChanges();
        this.loadingService.hide();

        this.toastr.success(`${addedItems.length} item(s) imported successfully.`);
        if (skippedRows.length) {
          const message = skippedRows.map(r => '• ' + r).join('\n');
          this.alertService.showAlert(
            `${addedItems.length} imported, ${skippedRows.length} skipped`,
            message,
            'warning'
          );
        }

        const belowListCount = addedItems.filter(i => i._belowListPrice).length;
        if (belowListCount > 0) {
          const listLabel = this.isDealerCustomer ? 'Dealer Price' : 'Selling Price';
          this.alertService.showAlert(
            'Price Below ' + listLabel,
            `${belowListCount} item(s) are quoted below ${listLabel} and will require approval before proceeding.`,
            'warning'
          );
        }
      },
      error: (err) => {
        console.error('Error fetching item details during Excel import:', err);
        this.loadingService.hide();
        this.toastr.error('Error importing items. Please try again.');
      }
    });
  }

  private buildSalesQuotationItemFromExcel(itemDetail: any, row: any, matched: any, matchedWh: any): any {
    let tax_code = '9';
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

    const quantity = this.parseOptionalNumber(row['Quantity']) ?? 1;
    const mrpPrice = parseFloat(itemDetail.mrp_unit_price) || parseFloat(itemDetail.unit_price) || 0;
    const itemMRPTotal = quantity * mrpPrice;

    const excelSoldPrice = this.parseOptionalNumber(row['Quote Price'] ?? row['Sold Price']);
    const excelDiscountPct = this.parseOptionalNumber(row['Discount %']);
    const excelDiscountAmt = this.parseOptionalNumber(row['Discount']);
    const excelTotal = this.parseOptionalNumber(row['Total (LC)']);

    let finalSoldPrice = 0;
    let discountAmount = 0;
    let discountPercent = 0;
    let totalAfterDiscount = 0;

    if (excelSoldPrice !== null) {
      finalSoldPrice = Math.round(excelSoldPrice * 1000) / 1000;
      discountAmount = mrpPrice > 0 ? Math.max(Math.round(((mrpPrice - finalSoldPrice) * quantity) * 100) / 100, 0) : 0;
      discountPercent = itemMRPTotal > 0 ? Math.round(((discountAmount / itemMRPTotal) * 100) * 100) / 100 : 0;
      totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;
    } else if (excelDiscountPct !== null) {
      discountPercent = excelDiscountPct;
      if (mrpPrice > 0) {
        discountAmount = Math.round(((itemMRPTotal * discountPercent) / 100) * 100) / 100;
        finalSoldPrice = Math.round(Math.max((itemMRPTotal - discountAmount) / quantity, 0) * 1000) / 1000;
      }
      totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;
    } else if (excelDiscountAmt !== null) {
      discountAmount = Math.round(excelDiscountAmt * 100) / 100;
      if (mrpPrice > 0) {
        const cappedDiscount = Math.min(discountAmount, itemMRPTotal);
        discountAmount = cappedDiscount;
        discountPercent = itemMRPTotal > 0 ? Math.round(((cappedDiscount / itemMRPTotal) * 100) * 100) / 100 : 0;
        finalSoldPrice = Math.round(Math.max((itemMRPTotal - cappedDiscount) / quantity, 0) * 1000) / 1000;
      }
      totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;
    } else if (excelTotal !== null) {
      totalAfterDiscount = Math.round(excelTotal * 100) / 100;
      finalSoldPrice = quantity > 0 ? Math.round((totalAfterDiscount / quantity) * 1000) / 1000 : 0;
      discountAmount = mrpPrice > 0 ? Math.max(Math.round(((mrpPrice - finalSoldPrice) * quantity) * 100) / 100, 0) : 0;
      discountPercent = itemMRPTotal > 0 ? Math.round(((discountAmount / itemMRPTotal) * 100) * 100) / 100 : 0;
    } else {
      discountPercent = parseFloat(this.model.discount_percent) || 0;
      discountAmount = (itemMRPTotal * discountPercent) / 100;
      const soldPrice = mrpPrice - (discountAmount / quantity);
      finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
      totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;
    }

    let warehouseStocks = itemDetail.warehouse_stocks || [];
    if (warehouseStocks.length === 0 && this.warehouse_list && this.warehouse_list.length > 0) {
      warehouseStocks = this.warehouse_list.map((wh: any) => ({
        warehouse_id: wh.id,
        warehouse_name: wh.name,
        warehouse_code: wh.code,
        stock_available: 0,
        is_default: wh.id === 8 ? 1 : 0
      }));
    }
    if (warehouseStocks.length === 0) {
      warehouseStocks = [{
        warehouse_id: 8,
        warehouse_name: 'Peedampalli',
        warehouse_code: 'WHS008',
        stock_available: 0,
        is_default: 1
      }];
    }

    let selectedWhEntry: any = null;
    if (matchedWh) {
      selectedWhEntry = warehouseStocks.find((w: any) => w.warehouse_id == matchedWh.id);
    }
    if (!selectedWhEntry) {
      selectedWhEntry = warehouseStocks.find((w: any) => w.warehouse_id === 8);
    }
    if (!selectedWhEntry) {
      selectedWhEntry = warehouseStocks.find((w: any) => w.is_default === 1);
    }
    if (!selectedWhEntry && warehouseStocks.length > 0) {
      selectedWhEntry = warehouseStocks[0];
    }

    const selectedWarehouseId = matchedWh ? matchedWh.id : (selectedWhEntry ? selectedWhEntry.warehouse_id : 8);
    const selectedStock = selectedWhEntry ? (selectedWhEntry.stock_available || 0) : 0;
    const selectedName = matchedWh ? (matchedWh.name || selectedWhEntry?.warehouse_name || '') : (selectedWhEntry ? (selectedWhEntry.warehouse_name || '') : 'Peedampalli');

    const listPrice = this.isDealerCustomer
      ? parseFloat(itemDetail.dealer_price) || 0
      : parseFloat(itemDetail.selling_unit_price) || 0;
    const isBelow = listPrice > 0 && finalSoldPrice < listPrice;

    return {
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
      sold_price: finalSoldPrice,
      discount: discountAmount,
      discount_percent: discountPercent,
      discount_amount: discountAmount,
      total_after_discount: totalAfterDiscount,
      total: totalAfterDiscount,
      tax_amount: 0,
      uom_code: uom_code_id,
      tax_code: tax_code,
      tax_rate: tax_rate,
      warehouse_id: selectedWarehouseId,
      warehouse_stocks: warehouseStocks,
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
      selected_warehouse_stock: selectedStock,
      selected_warehouse_name: selectedName,
      is_deleted: false,
      id: '',
      revision_id: 0,
      _belowListPrice: isBelow,
      _isEmptyRow: false
    };
  }

  private exportItemsToCSV(rows: any[]): void {
    if (!rows.length) return;
    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map(row =>
        headers.map(h => {
          const val = row[h] ?? '';
          return typeof val === 'string' && val.includes(',') ? `"${val}"` : val;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Quotation_${this.model.quotation_no || 'Items'}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.toastr.success('Items exported as CSV.', 'Export Items');
  }
  setDefaultContactPerson(): void {
    // First check if contactPersons array exists and has items
    if (this.model.customer?.contactPersons && this.model.customer.contactPersons.length > 0) {
      // Find the default contact person
      const defaultContact = this.model.customer.contactPersons.find((person: any) => person.is_default === 1);

      // If default contact exists, use it
      if (defaultContact) {
        this.model.contact_person_id = defaultContact.id;
        this.model.ContactPersonName = defaultContact.name || `${defaultContact.first_name} ${defaultContact.last_name}`;
        return;
      }

      // If no default contact, use the first one
      if (this.model.customer.contactPersons.length > 0) {
        const firstContact = this.model.customer.contactPersons[0];
        this.model.contact_person_id = firstContact.id;
        this.model.ContactPersonName = firstContact.name || `${firstContact.first_name} ${firstContact.last_name}`;
        return;
      }
    }

    // Check if contact_persons_json exists (stringified JSON)
    if (this.model.customer?.contact_persons_json) {
      try {
        const contactPersonsJson = typeof this.model.customer.contact_persons_json === 'string'
          ? JSON.parse(this.model.customer.contact_persons_json)
          : this.model.customer.contact_persons_json;

        if (Array.isArray(contactPersonsJson) && contactPersonsJson.length > 0) {
          // Find default contact
          const defaultContact = contactPersonsJson.find((person: any) => person.is_default === 1);

          if (defaultContact) {
            this.model.contact_person_id = defaultContact.id;
            this.model.ContactPersonName = defaultContact.name || `${defaultContact.first_name} ${defaultContact.last_name}`;
            return;
          }

          // If no default, use first contact
          if (contactPersonsJson.length > 0) {
            const firstContact = contactPersonsJson[0];
            this.model.contact_person_id = firstContact.id;
            this.model.ContactPersonName = firstContact.name || `${firstContact.first_name} ${firstContact.last_name}`;
            return;
          }
        }
      } catch (error) {
        console.error('Error parsing contact_persons_json:', error);
      }
    }

    // If no contact person found, set to null
    this.model.contact_person_id = null;
    this.model.ContactPersonName = '';
  }

  openCostProfitModal(type: string, cost_head_id: any, index: any = ''): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(FindCostProfitCenterComponent, modalOptions);
    modalRef.componentInstance.cost_head_id = cost_head_id;
    modalRef.componentInstance.method_type = 'costprofit_distribution';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.model.items[index][this.getCostHeadKey(cost_head_id)] = item.id;
      this.model.items[index][this.getCostHeadCode(cost_head_id)] = item.code;
      this.model.items[index][this.getCostHeadType(cost_head_id)] = item.type;
      modalRef.close();
    });
  }

  // setDefaultContactPerson(): void {
  //   const defaultContact = this.model.customer?.contactPersons?.find((person: any) => person.is_default === 1);
  //   if (defaultContact) {
  //     this.model.contact_person_id = defaultContact.id;
  //   }
  // }

  // Copy From Methods
  getFindItemData(item_id: any, type: any) {
    let url = type == "enquiry" ? 'salesenquiry' : 'salesquotation';

    this.apiService.post(url, item_id).subscribe(data => {
      const parentData = data.parentData;
      const res = data.data;
      let document_no = type == "enquiry" ? parentData.enquiry_no : parentData.quotation_no;

      if (type == "enquiry") {
        this.model.enquiry_id = parentData.id;
        this.model.enquiry_no = parentData.enquiry_no;
      }

      this.model.location_id = parentData.location_id;
      this.model.contact_person_id = parentData.contact_person_id;
      this.model.customer_ref_no = parentData.customer_ref_no;
      this.model.payment_term_id = parentData.payment_term_id;
      this.model.branch_id = parentData.branch_id;
      this.model.narration = parentData.narration;
      this.model.branch_showroom_id = parentData.branch_showroom_id;
      this.model.discount_percent = parentData.discount_percent;
      this.model.discount = parentData.discount;
      this.model.special_discount_percent = parentData.special_discount_percent;
      this.model.special_discount = parentData.special_discount;
      this.model.round_off = parentData.round_off;
      this.model.freight = parentData.freight;
      this.model.tax = parentData.tax;
      this.model.total = parentData.total;
      this.model.freight_charges = parentData.freight_charges || [];
      this.model.freight_tax_amount = parentData.freight_tax_amount;

      if (this.model.freight_charges && this.model.freight_charges.length) {
        this.model.freight_charges.forEach((item: any) => { item.id = ''; });
      }

      this.model.sales_type = parentData.sales_type;
      this.model.project_name = parentData.project_name;
      // this.model.sales_emp_id = parentData.sales_emp_id;
      if (type === 'enquiry') {
        this.model.sales_emp_id = parentData.executive_id || parentData.sales_emp_id || '';
        const execName = parentData.ExecutiveName || parentData.executive?.name || '';
        if (this.model.sales_emp_id && execName) {
          this.selectedSalesEmployee = { id: this.model.sales_emp_id, name: execName };
          this.sales_emp_display_name = execName;
        }
      } else {
        this.model.sales_emp_id = parentData.sales_emp_id;
      }
      this.model.tele_caller_name = parentData.TeleCallerName || parentData.tele_caller?.name || '';

      this.model.referred_by = parentData.referred_by || '';
      this.model.referral_contact = parentData.referral_contact || '';
      // --- FIX: Properly set customer data ---
      this.model.customer_id = parentData.customer_id;
      this.model.name = parentData.name;
      this.model.tax_applicable = parentData.tax_applicable;


      // ✅ SIMPLE FIX: Ensure customer object has contactPersons
      if (parentData.customer) {
        // Just assign the customer object directly - it already has contactPersons
        this.model.customer = parentData.customer;
      } else {
        // If customer object doesn't exist, create minimal object
        this.model.customer = {
          id: parentData.customer_id,
          code: parentData.customer_code,
          name: parentData.name,
          contactPersons: parentData.contactPersons || []
        };
      }

      // ✅ Set the contact person ID and name from parentData
      this.model.contact_person_id = parentData.contact_person_id;
      this.model.ContactPersonName = parentData.ContactPersonName || '';

      // Log to verify
      console.log('Contact Person ID:', this.model.contact_person_id);
      console.log('Contact Person Name:', this.model.ContactPersonName);
      console.log('Customer contactPersons:', this.model.customer?.contactPersons);
      this.selectedTaxRate = 0;
      const parentSavedTax = parseFloat(parentData.tax) || 0;
      const parentGrossAmount = parseFloat(parentData.gross_amount) || 0;
      if (parentSavedTax > 0 && parentGrossAmount > 0) {
        const matchingRate = this.tax_rates_list.find(t => {
          if (t.rate === 0) return false;
          const expectedTax = (parentGrossAmount * t.rate) / 100;
          return Math.abs(expectedTax - parentSavedTax) < 0.01;
        });
        if (matchingRate) {
          this.selectedTaxRate = matchingRate.rate;
        }
      }
      const baseUrl = this.fileUrl.replace(/\/$/, '');
      const nilTaxCode = this.nilTaxCode || this.default_tax_code;
      this.model.items = res.map((item: any) => {
        const quantity = parseFloat(item.remaining_qty || item.quantity || 1);
        const mrpPrice = parseFloat(item.mrp_unit_price || item.unit_price || 0);
        const existingSoldPrice = parseFloat(item.sold_price) || 0;
        const existingTotalAfterDiscount = parseFloat(item.total_after_discount) || 0;

        let soldPrice = existingSoldPrice;
        if (soldPrice === 0 && existingTotalAfterDiscount > 0) {
          soldPrice = existingTotalAfterDiscount / quantity;
        }
        if (soldPrice === 0) {
          soldPrice = mrpPrice;
        }

        const discountAmount = (mrpPrice - soldPrice) * quantity;
        const discountPercent = (mrpPrice * quantity) > 0 ? (discountAmount / (mrpPrice * quantity)) * 100 : 0;

        let productImageUrl = 'assets/images/noimage.png';
        const imagePath = item.product_image_url || item.product_image;

        if (imagePath) {
          let cleanPath = imagePath.replace(/\\/g, '/');
          cleanPath = cleanPath.replace(/^\/+/, '');
          if (!cleanPath.startsWith('http') && !cleanPath.startsWith('assets')) {
            productImageUrl = `${baseUrl}/${cleanPath}`;
            productImageUrl = productImageUrl.replace(/([^:]\/)\/+/g, "$1");
          } else {
            productImageUrl = cleanPath;
          }
        }
        let taxCode = item.tax_code || this.default_tax_code || '';
        if (this.model.tax_applicable === 'No' || this.model.tax_applicable === false) {
          const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
          if (nilTax) {
            taxCode = nilTax.id;
          }
        }

        return {
          ...item,
          base_type: "Enquiry",
          base_id: item.enquiry_id,
          base_line_id: item.id,
          id: '',
          enquiry_status: 2,
          quantity: quantity,
          unit_price: mrpPrice,
          mrp_unit_price: mrpPrice,
          selling_price: item.selling_price || 0,
          approval_price: item.approval_price || 0,
          dealer_price: item.dealer_price || 0,
          sold_price: soldPrice,
          discount_amount: discountAmount > 0 ? discountAmount : 0,
          discount_percent: discountPercent > 0 ? discountPercent : 0,
          discount: discountAmount > 0 ? discountAmount : 0,
          total_after_discount: quantity * soldPrice,
          sub_total: quantity * soldPrice,
          technical_specification: item.specification,
          product_image: productImageUrl,
          product_image_url: productImageUrl,
          tax_code: '9', // ← FORCE NIL TAX
          tax_rate: '0', // ← FORCE 0%
          tax_amount: 0,
          total: 0,
          revision_flg: 0,
          revision_id: 0,
          warehouse_stocks: item.warehouse_stocks || [],
          warehouse_id: item.warehouse_id,
          remarks: ''
        };
      });

      // Calculate tax for each item
      // this.model.items.forEach((item: any) => {
      //   const taxRate = parseFloat(item.tax_rate) || 0;
      //   if (taxRate > 0) {
      //     item.tax_amount = (item.total_after_discount * taxRate) / 100;
      //     item.total = item.total_after_discount + item.tax_amount;
      //   } else {
      //     item.total = item.total_after_discount;
      //   }
      // });

      // Set contact person
      this.setDefaultContactPerson();

      this.model.remarks = parentData.remarks || '';
      this.addInput('');
      this.recalculateFooterTotals();
    });
  }

  viewEnquiry(): void {
    if (this.model.enquiry_id) {
      this.modalService.viewDocument('Sales Enquiry', this.model.enquiry_id);
    }
  }

  get totalQuantity(): number {
    return this.model.items.reduce((sum, item) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);
  }

  get totalSoldPrice(): number {
    return this.model.items.reduce((sum, item) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const quantity = parseFloat(item.quantity) || 0;
      const soldPrice = parseFloat(item.sold_price) || 0;
      return sum + (quantity * soldPrice);
    }, 0);
  }

  get totalMRP(): number {
    return this.model.items.reduce((sum, item) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const quantity = parseFloat(item.quantity) || 0;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      return sum + (quantity * mrpPrice);
    }, 0);
  }


  get totalDiscount(): number {
    if (!this.activeItems || this.activeItems.length === 0) return 0;

    return this.activeItems.reduce((sum, item) => {
      if (item.is_deleted) return sum;

      // Sum the discount amount directly from each item
      const discount = item.discount || item.discount_amount || 0;
      return sum + discount;
    }, 0);
  }
  viewCustomerDetails() {
    if (!this.model.customer_id) return;

    const modalRef = this.mService.open(ViewpartnerComponent, {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
    });
    modalRef.componentInstance.title = 'View Business Partner';
    modalRef.componentInstance.itemId = this.model.customer_id;
  }

  ViewRevision(document_id: any) {
    const modalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(ViewLogsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = document_id;
    modalRef.componentInstance.document_type = "sales_quotation";
  }

  // Form Submission
  send() {
    this.ngForm.onSubmit(undefined);
  }

  private getItemsWithoutMRP(): any[] {
    const realItems = (this.model.items || []).filter(
      (item: any) => item.item_id && item.item_id !== '' && !item.is_deleted
    );

    return realItems.filter((item: any) => {
      const mrp = item.mrp_unit_price;
      if (mrp === null || mrp === undefined || mrp === '') {
        return true;
      }
      const mrpNum = parseFloat(mrp);
      return isNaN(mrpNum) || mrpNum <= 0;
    });
  }

  saveFormsubmit(f: NgForm) {
    const dataModel = this.model;
    const itemId = dataModel.id;

    const itemsData = this.model.items.filter((existingItem: any) => existingItem.item_id && existingItem.item_id !== '');
    if (!this.model.branch_showroom_id) {
      this.alertService.showAlert("Warning!", "Branch is required. Please select a Branch.", "warning");
      return;
    }

    if (!this.model.sales_emp_id) {
      this.alertService.showAlert("Warning!", "Sales Employee (Sales Executive) is required. Please select a Sales Employee.", "warning");
      return;
    }
    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
      return;
    }

    // ⚠️ Block save if any item is missing its price (MRP)
    const invalidItems = this.getItemsWithoutMRP();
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
    const nilTaxCode = this.nilTaxCode || this.default_tax_code;
    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '' && !item.is_deleted) {
        item.tax_code = nilTaxCode;
        item.tax_rate = '0';
        item.tax_amount = 0;


        // const quantity = parseFloat(item.quantity) || 0;
        // const soldPrice = parseFloat(item.sold_price) || 0;
        // const subTotal = quantity * soldPrice;
        // item.sub_total = subTotal;
        // item.total_after_discount = subTotal;
        // item.total = subTotal;
      }
    });
    // Handle revisions
    const revisionsitemsData = this.model.items.filter((existingItem: any) =>
      existingItem.item_id && existingItem.item_id !== '' && existingItem.revision_flg == 1
    );

    if (revisionsitemsData.length > 0) {
      let old_revision_id = this.model.revision_id || 0;
      let revision_id = old_revision_id + 1;
      this.model.revision_id = revision_id;
      this.model.revision_flg = 1;
      this.model.old_revision_id = old_revision_id;
      this.model.items.forEach((item: any) => {
        item.revision_id = revision_id;
      });
    }

    // Ensure tax code consistency
    this.ensureTaxCodeConsistency();

    // Ensure debtors group is set if customer is present
    if (this.model.customer) {
      this.applyDebtorsGroup(this.model.customer);
    }

    // Evaluate price comparison on every line item
    (this.model.items || []).forEach((item: any, idx: number) => {
      this.checkPriceBelowList(idx, true);
    });

    // Items quoted below the applicable Selling/Dealer price-list price route this
    // quotation into the approval workflow instead of blocking the save.
    this.recalculateApprovalRequirement();
    this.model.approval_flg = this.requiresPriceApproval ? 1 : 0;

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  private ensureTaxCodeConsistency(): void {
    let currentTaxCode = this.default_tax_code;

    for (const item of this.model.items) {
      if (item.item_id && item.item_id !== '' && item.tax_code) {
        currentTaxCode = item.tax_code;
        break;
      }
    }

    if (this.model.tax_applicable === 'No' || this.model.tax_applicable === 'no') {
      const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
      if (nilTax) {
        currentTaxCode = nilTax.id;
      }
    }

    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '') {
        item.tax_code = currentTaxCode;
        item.tax_rate = this.getTaxRate(currentTaxCode);
      }
    });
  }

  // saveItem(model: any) {
  //   this.apiService.post('salesquotation/add', model).subscribe(data => {
  //     if (data.status == "success") {
  //       this.toastr.success(data.message, 'Success');
  //       this.masterService.setSquoteDataList(data.data);


  //     this.tabService.closeTab(this.tabId);
  //       this.closeAllTabs();
  //     // Navigate back to quotation list
  //     // this.tabService.back('sales/quotation');
  //       // this.back();
  //             // this.tabService.closeTab(10); // enquiry tab id 10
  //     } else {
  //       this.toastr.error(data.message, 'Error');
  //     }
  //   });
  // }

  // updateItem(model: any) {
  //   this.loadingService.show();
  //   const itemId = model.id;

  //   const updateData = {
  //     ...model,
  //     items_to_delete: this.itemsToDelete
  //   };

  //   this.apiService.post('salesquotation/update/' + itemId, updateData).subscribe({
  //     next: (data) => {
  //       if (data.status == "success") {
  //         this.model.items = this.model.items.filter((item: any) =>
  //           !item.is_deleted || !this.itemsToDelete.includes(item.id)
  //         );
  //         this.itemsToDelete = [];
  //         this.toastr.success(data.message, 'Success');
  //         this.masterService.setSquoteDataList(data.data);
  //         this.back();
  //       } else {
  //         this.toastr.error(data.message, 'Error');
  //       }
  //     },
  //     error: (error) => {
  //       console.error('Error updating sales quotation:', error);
  //       this.toastr.error('Error updating sales quotation');
  //     },
  //     complete: () => {
  //       this.loadingService.hide();
  //     }
  //   });
  // }

  saveItem(model: any) {
    this.apiService.post('salesquotation/add', model).subscribe({
      next: (data: any) => {
        if (data.status == "success") {
          this.toastr.success(data.message, 'Success');
          this.masterService.setSquoteDataList(data.data);
          this.tabService.closeTab(this.tabId);
          this.closeAllTabs();
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to create sales quotation.';
        this.alertService.showAlert('Error', msg, 'error');
      }
    });
  }

  updateItem(model: any) {
    const warehouseMsg = this.getWarehouseNotAllowedMessage();
    if (warehouseMsg) {
      this.alertService.showAlert('Error', warehouseMsg, 'error');
      return;
    }
    this.loadingService.show();
    const itemId = model.id;

    const updateData = {
      ...model,
      items_to_delete: this.itemsToDelete
    };

    this.apiService.post('salesquotation/update/' + itemId, updateData).subscribe({
      next: (data: any) => {
        if (data.status == "success") {
          this.model.items = this.model.items.filter((item: any) =>
            !item.is_deleted || !this.itemsToDelete.includes(item.id)
          );
          this.itemsToDelete = [];
          this.toastr.success(data.message, 'Success');
          this.masterService.setSquoteDataList(data.data);

          // Update local status & approval state to match persisted outcome
          if (this.requiresPriceApproval) {
            this.model.status = 'Pending';
            this.model.approval_status = 'Pending';
            this.is_disabled = true;
          } else {
            this.model.status = 'Open';
            this.model.approval_status = null;
            this.is_disabled = false;
          }

          this.back();
        } else {
          this.toastr.error(data.message, 'Error');
        }
      },
      error: (err) => {
        console.error('Error updating sales quotation:', err);
        const msg = err?.error?.message || 'Error updating sales quotation';
        this.alertService.showAlert('Error', msg, 'error');
      },
      complete: () => {
        this.loadingService.hide();
      }
    });
  }

    private getWarehouseNotAllowedMessage(): string {
    for (const item of (this.model.items || [])) {
      if (!item || !item.item_id || item.item_id === '' || item.is_deleted) continue;
      const wid = item.warehouse_id;
      if (wid === null || wid === undefined || wid === '') continue;

      // Saved line whose warehouse is unchanged: not re-checked
      if (item.id) {
        if (!(item.id in this.originalWarehouseIds)) continue;
        if (Number(this.originalWarehouseIds[item.id]) === Number(wid)) continue;
      }

      if (!this.isWarehouseAllowed(wid) || this.isWarehouseRestricted(wid)) {
        const wh = (this.warehouse_list || []).find((w: any) => Number(w.id) === Number(wid));
        return `Warehouse '${wh?.name || wid}' is not allowed for your user Login.`;
      }
    }
    return '';
  }
  
  private closeAllTabs(): void {
    try {
      // Get all saved tabs from localStorage
      const savedTabs = this.tabService.getSavedTabs();
      console.log('Tabs before closing:', savedTabs);

      if (savedTabs && savedTabs.length > 0) {
        // Close each tab except the first one (index 0)
        savedTabs.forEach((tab: any, index: number) => {
          // Skip the first tab (Dashboard)
          if (index === 0) {
            console.log('Keeping first tab:', tab.id, tab.title);
            return;
          }

          if (tab.id) {
            console.log('Closing tab:', tab.id, tab.title);
            this.tabService.closeTab(tab.id);
          }
        });
      }

      // Clear localStorage after closing all tabs
      // But we need to save the first tab back
      if (savedTabs && savedTabs.length > 0) {
        const firstTab = savedTabs[0];
        this.tabService.clearTabs();
        // Save only the first tab back
        this.tabService.saveTabs([firstTab]);
      } else {
        this.tabService.clearTabs();
      }

      console.log('All tabs except first closed and localStorage updated');

    } catch (error) {
      console.error('Error closing tabs:', error);
    }
  }

  // Navigation Methods
  back() {
    this.tabService.back('sales/quotation', this.tabId);
  }

  findRecord() {
    this.title = "View Sales Quotation";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'salesquotation');
  }

  addNewRecord() {
    this.title = "Add Sales Quotation";
    this.iconButtonService.addNewRecord('salesquotation', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Sales Quotation";
    this.iconButtonService.previousRecord(this.model.id, 'salesquotation');
  }

  nextRecord() {
    this.title = "View Sales Quotation";
    this.iconButtonService.nextRecord(this.model.id, 'salesquotation');
  }

  firstRecord() {
    this.title = "View Sales Quotation";
    this.iconButtonService.firstRecord('salesquotation', this.model.id);
  }

  async lastRecord() {
    this.title = "View Sales Quotation";
    await this.iconButtonService.lastRecord(this.model.id, 'salesquotation');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'salesquotation');
  }

  async duplicateRecord() {
    this.title = "Add Sales Quotation";
    await this.iconButtonService.duplicateRecord('salesquotation', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordSalesQuotation(this.model, 'salesquotation');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'sales_quotation');
  }

  // Context Menu
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_quotation', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_quotation', this.model);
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
        this.modalService.cancelEntry(this, "salesquotation", this.model.id, (updatedList: any) => {
          this.masterService.setSquoteDataList(updatedList);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "salesquotation", this.model.id, (updatedList: any) => {
          this.masterService.setSquoteDataList(updatedList);
        });
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("sales_quotation", this.model.id, "sales");
        break;
    }
  }

  // Keyboard Events
  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  onFooterTaxChange(event: any): void {
    const selectedRate = parseFloat(event.target.value) || 0;
    this.selectedTaxRate = selectedRate;

    const grossAmount = parseFloat(this.model.gross_amount) || 0;
    const taxAmount = (grossAmount * selectedRate) / 100;
    // this.model.tax = this.formatNumber(taxAmount);
    this.model.tax = taxAmount;
    this.recalculateFooterTotals();
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'salesquotation');
    this.model.sub_total = this.formatNumber(this.model.sub_total);
    this.model.discount = this.formatNumber(this.model.discount);
    this.model.tax = this.formatNumber(this.model.tax);
    this.model.round_off = this.formatNumber(this.model.round_off);
    this.model.total = this.formatNumber(this.model.total);

    this.model.items.push({
      id: '', item_id: '', item_no: '', quantity: 1, unit_price: 0,
      cog_distr_rule: '', discount: 0, distr_rule: '',
      tax_code: this.default_tax_code, total: 0, uom_code: '', remarks: '',
      cost_center_id: '', quotation_quantity: '', sold_price: 0,
      discount_amount: 0, discount_percent: 0, mrp_unit_price: 0,
      total_after_discount: 0, sub_total: 0, tax_amount: 0
    });

    this.isReadOnly = true;
  }

  // Attachments
  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
  }

  // Toggle Methods
  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }
  onProjectSelected(project: any) {
    let project1 = this.model.bp_project;
    if (project1.sales_tax_id) {
      this.model.items.forEach(item => {
        if (item.item_no) {
          item.tax_code = project1.sales_tax_id;
        }
      });
    }
  }
  // Sales Type Change
  onSalesTypeChange() {
    const wasProjectMode = this.isProjectMode;
    this.isProjectMode = this.model.sales_type === 'Project';

    if (this.isProjectMode && this.model.bp_project) {
      this.model.items.forEach((item: any, index: number) => {
        if (item.item_no) {
          this.originalTaxCodes[index] = item.tax_code;
          item.tax_code = this.model.bp_project.sales_tax_id;
        }
      });
    } else if (wasProjectMode && !this.isProjectMode) {
      this.restoreOriginalTaxCodes();
    }
  }

  private restoreOriginalTaxCodes() {
    Object.keys(this.originalTaxCodes).forEach(index => {
      const idx = Number(index);
      if (this.model.items[idx]) {
        this.model.items[idx].tax_code = this.originalTaxCodes[idx];
      }
    });
    this.originalTaxCodes = {};
  }

  trackByIndex(index: number, item: any): number {
    return index;
  }

  // common for copy to

  copyToOptions: CopyToOption[] = [
    { label: 'Sales Order', icon: 'feather icon-file-text', action: 'sales_order' }
  ];

  onCopyTo(action: string): void {
    switch (action) {
      case 'sales_order': this.copyToSalesOrder(); break;
    }
  }
  isCopyToDisabled(): boolean {
    if (!this.model?.id || this.model?.status !== 'Open' || !this.model?.customer_id) {
      return true;
    }
    // If the quotation's approval was rejected, Copy To is disabled until the price
    // is higher than the selling price or dealer price and updated in the quotation.
    if (this.model?.approval_status === 'Rejected') {
      return true;
    }
    // If quotation has prices below list price and has not been approved
    if (this.requiresPriceApproval && this.model?.approval_status !== 'Approved') {
      return true;
    }
    return false;
  }

  copyToSalesOrder(): void {
    if (!this.model.id) {
      this.toastr.warning('Save the Quotation before copying.', 'Not Saved');
      return;
    }
    if (this.model.status !== 'Open') {
      this.toastr.warning('Only Open Quotations can be copied to a Sales Order.', 'Invalid Status');
      return;
    }
    if (this.isCopyToDisabled()) {
      const listLabel = this.isDealerCustomer ? 'Dealer Price' : 'Selling Price';
      if (this.model.approval_status === 'Rejected' || this.requiresPriceApproval) {
        this.toastr.warning(
          `Cannot copy to Sales Order: Quotation price is below the ${listLabel}. Please update item prices to be higher than or equal to the ${listLabel} and update the quotation first.`,
          'Cannot Copy'
        );
      } else {
        this.toastr.warning('Copy to Sales Order is not allowed for this Quotation.', 'Cannot Copy');
      }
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
      'Copy to Sales Order',
      `Copy Quotation #${this.model.quotation_no} to a new Sales Order?`
    ).then((result) => {
      if (!result.isConfirmed) return;

      this.copyToService.set({
        flowKey: 'quotation_to_sales_order',
        sourceId: this.model.id,
        sourceDocNo: this.model.quotation_no
      });

      this.tabService.changeMenuType(
        'Add Sales Order',
        AddorderComponent,
        'sales/orders/add',
        0,
        37
      );
    });
  }
  calculateTaxTotal(item: any): number {
    const totalAfterDiscount = parseFloat(item.total_after_discount) || 0;
    const taxRate = parseFloat(item.tax_rate) || 0;
    return (totalAfterDiscount * taxRate) / 100;
  }
  private normalize(val: any): string {
    return (val || '').toString().trim().toLowerCase();
  }

  onItemsMultiPaste(data: SapMultiPasteData): void {
    if (!data.items || data.items.length === 0) return;

    this.itemSearchResults = [];
    this.activeDropdownIndex = -1;
    this.stopDropdownTracking();

    const activeItems = this.activeItems;
    if (data.startIndex !== undefined && data.startIndex < activeItems.length) {
      const activeItem = activeItems[data.startIndex];
      if (activeItem && (!activeItem.item_id || activeItem.item_id === '')) {
        this.resetItemData(activeItem);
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

            let tax_code = '9';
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
            const discountPercent = parseFloat(this.model.discount_percent) || 0;
            const itemMRP = quantity * mrpPrice;
            const discountAmount = (itemMRP * discountPercent) / 100;
            const soldPrice = mrpPrice - (discountAmount / quantity);
            const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
            const totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;

            let warehouseStocks = itemDetail.warehouse_stocks || [];
            if (warehouseStocks.length === 0 && this.warehouse_list && this.warehouse_list.length > 0) {
              warehouseStocks = this.warehouse_list.map((wh: any) => ({
                warehouse_id: wh.id,
                warehouse_name: wh.name,
                warehouse_code: wh.code,
                stock_available: 0,
                is_default: wh.id === 8 ? 1 : 0
              }));
            }
            if (warehouseStocks.length === 0) {
              warehouseStocks = [{
                warehouse_id: 8,
                warehouse_name: 'Peedampalli',
                warehouse_code: 'WHS008',
                stock_available: 0,
                is_default: 1
              }];
            }

            let defaultWarehouse = warehouseStocks.find((w: any) => w.warehouse_id === 8);
            if (!defaultWarehouse) {
              defaultWarehouse = warehouseStocks.find((w: any) => w.is_default === 1);
            }
            if (!defaultWarehouse && warehouseStocks.length > 0) {
              defaultWarehouse = warehouseStocks[0];
            }

            const selectedWarehouseId = defaultWarehouse ? defaultWarehouse.warehouse_id : 8;
            const selectedStock = defaultWarehouse ? defaultWarehouse.stock_available || 0 : 0;
            const selectedName = defaultWarehouse ? defaultWarehouse.warehouse_name || '' : 'Peedampalli';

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
              sold_price: finalSoldPrice,
              discount: discountAmount,
              discount_percent: discountPercent,
              discount_amount: discountAmount,
              total_after_discount: totalAfterDiscount,
              total: totalAfterDiscount,
              tax_amount: 0,
              uom_code: uom_code_id,
              tax_code: tax_code,
              tax_rate: tax_rate,
              warehouse_id: selectedWarehouseId,
              warehouse_stocks: warehouseStocks,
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
              selected_warehouse_stock: selectedStock,
              selected_warehouse_name: selectedName,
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

  onQuantityMultiPaste(data: SapMultiPasteData): void {
    if (!data || !data.items || data.items.length === 0) return;

    const rawValues = data.items;
    const startIndex = data.startIndex;
    const activeItems = this.activeItems;
    let updatedCount = 0;

    rawValues.forEach((valText: string, offset: number) => {
      const activeIndex = startIndex + offset;
      if (activeIndex >= activeItems.length) return;
      const item = activeItems[activeIndex];
      if (!item || !item.item_id || item.is_deleted || item.is_converted) return;

      const cleanText = (valText || '').toString().trim().replace(/,/g, '');
      if (!cleanText && cleanText !== '0') return;

      const numVal = parseFloat(cleanText);
      if (!isNaN(numVal) && numVal >= 0) {
        const originalIndex = this.model.items.indexOf(item);
        if (originalIndex !== -1) {
          this.model.items[originalIndex].quantity = numVal;
          this.calculateItemDiscounts(originalIndex);
          this.calculateLineTotals(originalIndex);
          updatedCount++;
        }
      }
    });

    this.updateGrandTotal();
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} quantity value(s) updated successfully!`);
    }
  }

  onPriceMultiPaste(data: SapMultiPasteData): void {
    if (!data || !data.items || data.items.length === 0) return;

    const rawValues = data.items;
    const startIndex = data.startIndex;
    const activeItems = this.activeItems;
    let updatedCount = 0;

    rawValues.forEach((valText: string, offset: number) => {
      const activeIndex = startIndex + offset;
      if (activeIndex >= activeItems.length) return;
      const item = activeItems[activeIndex];
      if (!item || !item.item_id || item.is_deleted || item.is_converted) return;

      const cleanText = (valText || '').toString().trim().replace(/,/g, '');
      if (!cleanText && cleanText !== '0') return;

      const numVal = parseFloat(cleanText);
      if (!isNaN(numVal) && numVal >= 0) {
        const originalIndex = this.model.items.indexOf(item);
        if (originalIndex !== -1) {
          this.model.items[originalIndex].sold_price = numVal;
          this.calculateItemDiscounts(originalIndex);
          this.calculateLineTotals(originalIndex);
          this.checkPriceBelowList(originalIndex);
          updatedCount++;
        }
      }
    });

    this.updateGrandTotal();
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} price value(s) updated successfully!`);
    }
  }

  onItemSearch(event: any, index: number): void {
    const activeItems = this.activeItems;
    if (index >= activeItems.length) return;
    const activeItem = activeItems[index];
    if (!activeItem) return;

    // Find original index
    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    const query = event.target.value?.trim().toLowerCase();
    const currentItem = this.model.items[originalIndex];


    // If this row was deleted and user is typing something new,
    // make sure we're working with a clean slate
    if (currentItem.is_deleted) {
      // Clear any residual data from the deleted item
      this.resetItemData(currentItem);
      currentItem.is_deleted = false; // Remove deleted flag since user is adding new item
      this.model.items = [...this.model.items];
    }

    // If the item has an ID but the input is empty or different, clear it
    if (currentItem.item_id &&
      (!query || currentItem.item_no !== event.target.value)) {
      this.resetItemData(currentItem);
      this.model.items = [...this.model.items];

      if (!query) {
        this.itemSearchResults[index] = [];
        this.activeDropdownIndex = -1;
        this.removeDropdownScrollListener();
        return;
      }
    }

    if (!query || query.length < 1) {
      this.itemSearchResults[index] = [];
      this.activeDropdownIndex = -1;
      this.removeDropdownScrollListener();
      return;
    }

    // Get IDs of active items (excluding deleted ones and current row)
    const selectedItemIds = this.model.items
      .filter((_: any, i: number) => i !== index && !_.is_deleted && _.item_id)
      .map((item: any) => item.item_id)
      .filter((id: any) => id);

    const results = this.item_list?.filter((item: any) => {
      const itemNo = (item.item_no || '').toString().toLowerCase();
      const itemName = (item.name || '').toString().toLowerCase();
      return itemNo.includes(query) || itemName.includes(query);
    }) || [];

    const duplicate = results.find((item: any) => selectedItemIds.includes(item.id));
    if (duplicate && (duplicate.item_no.toLowerCase() === query || duplicate.name.toLowerCase() === query)) {
      this.toastr.warning(`"${duplicate.name}" is already added in another line item.`);
      this.itemSearchResults[index] = [];
      this.activeDropdownIndex = -1;
      return;
    }

    this.itemSearchResults[index] = results
      .filter((item: any) => !selectedItemIds.includes(item.id))
      .slice(0, 50);

    if (this.itemSearchResults[index].length > 0) {
      this.activeDropdownIndex = index;
      this.activeDropdownHighlightIndex = -1;
      const inputEl = event.target as HTMLInputElement;
      this._activeSearchInput = inputEl;
      this.updateDropdownPosition(inputEl);
      // this.attachDropdownScrollListener();
      this.startDropdownTracking();
    } else {
      this.activeDropdownIndex = -1;
      // this.removeDropdownScrollListener();
      this.stopDropdownTracking();
    }
  }

  attachDropdownScrollListener(): void {
    this.removeDropdownScrollListener();
    this.dropdownScrollHandler = () => {
      requestAnimationFrame(() => {
        if (this._activeSearchInput) {
          this.updateDropdownPosition(this._activeSearchInput);
        }
      });
    };
    window.addEventListener('scroll', this.dropdownScrollHandler, true);
  }
  // updateDropdownPosition(inputEl: HTMLInputElement): void {
  // const rect = inputEl.getBoundingClientRect();
  // this.dropdownPosition = {
  //   top: rect.bottom,       
  //   left: rect.left,
  //   width: rect.width + 38
  // };
  // }

  updateDropdownPosition(inputEl: HTMLInputElement): void {
    const rect = inputEl.getBoundingClientRect();
    let width = rect.width + 38; // fallback

    const table = inputEl.closest('table');
    const headerRow = table?.querySelector('tr'); // first tr = header row
    const headerCells = headerRow ? Array.from(headerRow.querySelectorAll('th')) : [];

    if (headerCells.length) {
      const itemNoTh = headerCells.find(th => th.textContent?.trim().startsWith('Item No'));
      const uomTh = headerCells.find(th => th.textContent?.trim().startsWith('UoM Code'));

      if (itemNoTh && uomTh) {
        const itemNoRect = itemNoTh.getBoundingClientRect();
        const uomRect = uomTh.getBoundingClientRect();
        if (uomRect.right > rect.left) {
          width = uomRect.right - rect.left;
        }
      }
    }

    this.dropdownPosition = {
      top: rect.bottom,
      left: rect.left,
      width: width
    };
  }

  hideDropdown(index: number): void {
    setTimeout(() => {
      this.itemSearchResults[index] = [];
      this.activeDropdownIndex = -1;
      this.activeDropdownHighlightIndex = -1;
      // this.removeDropdownScrollListener();
      this.stopDropdownTracking();
    }, 200);
  }
  removeDropdownScrollListener(): void {
    if (this.dropdownScrollHandler) {
      window.removeEventListener('scroll', this.dropdownScrollHandler, true);
      this.dropdownScrollHandler = null;
    }
    this._activeSearchInput = null;
  }




  selectItemFromSearch(selectedItem: any, index: number): void {
    this.itemSearchResults[index] = [];
    this.activeDropdownIndex = -1;
    this.removeDropdownScrollListener();

    const activeItems = this.activeItems;
    if (index >= activeItems.length) return;

    const activeItem = activeItems[index];
    if (!activeItem) return;

    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    if (this.model.items[originalIndex].is_deleted) {
      this.resetItemData(this.model.items[originalIndex]);
      this.model.items[originalIndex].is_deleted = false;
    }

    this.loadingService.show();

    this.apiService.get(`items/${selectedItem.id}`).subscribe({
      next: (response: any) => {
        if (response && response.status === 'success') {
          const itemDetail = response.data;

          let tax_code = '9';
          let tax_rate = '0';
          if (this.model.tax_applicable === 'No') {
            const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
            if (nilTax) {
              tax_code = nilTax.id;
              tax_rate = '0';
            }
          }

          let uom_code_id = itemDetail.uom_code || itemDetail.uom_id || itemDetail.uom_group_id || '';
          if (uom_code_id === '' || uom_code_id === null || uom_code_id === 'null') {
            uom_code_id = itemDetail.s_uom_name?.toString() || '';
          }

          const totalStock = itemDetail.warehouse_stocks?.reduce((sum: number, stock: any) => {
            return sum + (parseFloat(stock.stock_available) || 0);
          }, 0) || 0;

          const quantity = 1;
          const mrpPrice = itemDetail.mrp_unit_price || itemDetail.unit_price || 0;

          // ✅ Get the current discount percentage (preserved from quotation or footer)
          // const discountPercent = parseFloat(this.model.discount_percent) || 0;

          // // ✅ Calculate discount amount for this item based on its MRP
          // const itemMRP = quantity * mrpPrice;
          // const discountAmount = (itemMRP * discountPercent) / 100;
          // const soldPrice = mrpPrice - (discountAmount / quantity);
          // const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
          // const totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;

          // Get the current discount percentage (preserved from quotation or footer)
          const discountPercent = parseFloat(this.model.discount_percent) || 0;

          // Calculate discount amount for this item based on its MRP
          const itemMRP = quantity * mrpPrice;
          const discountAmount = (itemMRP * discountPercent) / 100;
          const soldPrice = mrpPrice - (discountAmount / quantity);
          const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
          const totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;

          // Create warehouse stocks
          let warehouseStocks = itemDetail.warehouse_stocks || [];
          if (warehouseStocks.length === 0 && this.warehouse_list && this.warehouse_list.length > 0) {
            warehouseStocks = this.warehouse_list.map((wh: any) => ({
              warehouse_id: wh.id,
              warehouse_name: wh.name,
              warehouse_code: wh.code,
              stock_available: 0,
              is_default: wh.id === 8 ? 1 : 0
            }));
          }
          if (warehouseStocks.length === 0) {
            warehouseStocks = [{
              warehouse_id: 8,
              warehouse_name: 'Peedampalli',
              warehouse_code: 'WHS008',
              stock_available: 0,
              is_default: 1
            }];
          }

          let defaultWarehouse = warehouseStocks.find((w: any) => w.warehouse_id === 8);
          if (!defaultWarehouse) {
            defaultWarehouse = warehouseStocks.find((w: any) => w.is_default === 1);
          }
          if (!defaultWarehouse && warehouseStocks.length > 0) {
            defaultWarehouse = warehouseStocks[0];
          }

          const selectedWarehouseId = defaultWarehouse ? defaultWarehouse.warehouse_id : 8;
          const selectedStock = defaultWarehouse ? defaultWarehouse.stock_available || 0 : 0;
          const selectedName = defaultWarehouse ? defaultWarehouse.warehouse_name || '' : 'Peedampalli';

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
            sold_price: finalSoldPrice,
            discount: discountAmount,
            discount_percent: discountPercent,
            discount_amount: discountAmount,
            total_after_discount: totalAfterDiscount,
            total: totalAfterDiscount,
            tax_amount: 0,
            uom_code: uom_code_id,
            tax_code: tax_code,
            tax_rate: tax_rate,
            warehouse_id: selectedWarehouseId,
            warehouse_stocks: warehouseStocks,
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
            selected_warehouse_stock: selectedStock,
            selected_warehouse_name: selectedName,
            is_deleted: false,
            id: this.model.items[originalIndex].id || '',
            revision_id: this.model.items[originalIndex].revision_id || 0,
            _isEmptyRow: false
          };

          this.model.items[originalIndex] = item_new;

          // ✅ After adding new item, recalculate all discounts proportionally
          // this.recalculateDiscountsProportionally();

          // ⚠️ Immediate MRP validation right after adding
          const mrpVal = parseFloat(item_new.mrp_unit_price);
          if (!item_new.mrp_unit_price || isNaN(mrpVal) || mrpVal <= 0) {
            this.alertService.showAlert(
              'Price Missing!',
              `The following item(s) do not have a price (MRP) set: ${item_new.item_no}. Please update the price before saving.`,
              'warning'
            );
          }

          // Check if we need to add a new empty row
          const activeItemsCount = this.model.items.filter(item =>
            item.item_id && item.item_id !== '' && !item.is_deleted
          ).length;

          const hasEmptyRow = this.model.items.some(item =>
            !item.item_id || item.item_id === ''
          );

          if (activeItemsCount > 0 && !hasEmptyRow) {
            this.addInput({});
          }

          this.updateGrandTotal();
          this.model.items = [...this.model.items];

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

  private waitForDropdownsThenLoadFromEnquiry(sourceId: number, sourceDocNo: string): void {
    const MAX_RETRIES = 50;
    let retries = 0;

    const tryLoad = () => {
      const ready = this.tax_group_list?.length > 0 && this.warehouse_list?.length > 0;

      if (ready || retries >= MAX_RETRIES) {
        this.getFindItemData([sourceId], 'enquiry'); // matches your existing getFindItemData signature
        this.toastr.success('Copied from Enquiry #' + sourceDocNo, 'Data Copied');
        return;
      }
      retries++;
      setTimeout(tryLoad, 200);
    };

    tryLoad();
  }

  getSalesEmployeeName(): string {
    if (this.selectedSalesEmployee && this.selectedSalesEmployee.name) {
      return this.selectedSalesEmployee.name;
    }
    if (this.model.sales_emp_id && this.sales_emp_list && this.sales_emp_list.length > 0) {
      const found = this.sales_emp_list.find(emp => emp.id == this.model.sales_emp_id);
      if (found) {
        this.selectedSalesEmployee = found;
        return found.name;
      }
    }
    return '';
  }

  private autoFillFromCustomerBP(customerId: any): void {
    if (!customerId) return;

    this.apiService.get('businesspartner/' + customerId).subscribe((data) => {
      if (data && data.status === 'success' && data.data) {
        const bp = data.data;

        this.applyDebtorsGroup(bp);

        // Branch -> Quotation's "Branch" field
        if (bp.branch_showroom_id) {
          this.model.branch_showroom_id = bp.branch_showroom_id;
        }

        // Sales Employee -> Quotation's "Sales Employee (Sales Executive)" field
        if (bp.sales_emp_id) {
          this.model.sales_emp_id = bp.sales_emp_id;

          const nameFromBp =
            bp.sales_emp?.name || bp.SalesEmpName || bp.sales_emp_name || '';

          if (nameFromBp) {
            this.selectedSalesEmployee = { id: bp.sales_emp_id, name: nameFromBp };
            this.sales_emp_display_name = nameFromBp;
          } else {
            this.apiService.get('employees/' + bp.sales_emp_id).subscribe(
              (empData: any) => {
                if (empData && empData.data) {
                  const emp = empData.data;
                  const fullName =
                    emp.name ||
                    `${emp.first_name || ''} ${emp.last_name || ''}`.trim() ||
                    emp.emp_no || '';
                  this.selectedSalesEmployee = { id: bp.sales_emp_id, name: fullName };
                  this.sales_emp_display_name = fullName;
                }
              },
              () => {
                this.selectedSalesEmployee = { id: bp.sales_emp_id, name: '' };
                this.sales_emp_display_name = '';
              }
            );
          }
        } else {
          // Selected customer has no Sales Employee set — clear stale value
          this.model.sales_emp_id = '';
          this.selectedSalesEmployee = null;
          this.sales_emp_display_name = '';
        }
      }
    });
  }

  /**
   * Determine whether the customer belongs to the "Sundry Debtors - Dealer" group
   * (checked via whichever level of the bp_group hierarchy holds it) so item prices
   * are compared against Dealer Price instead of Selling Price.
   */
  private applyDebtorsGroup(bp: any): void {
    const candidates = [bp?.level2_group_name, bp?.level1_group_name, bp?.group_name].filter(Boolean);
    this.isDealerCustomer = candidates.some((name: string) => name.toString().trim().toLowerCase().includes('dealer'));
    this.recalculateApprovalRequirement();
  }

  /**
   * Compares an item's entered sold_price against the applicable price-list price
   * (Dealer Price for "Sundry Debtors - Dealer" customers, Selling Price otherwise).
   * A lower entered price is allowed, but flags the item/quotation as needing approval.
   */
  checkPriceBelowList(originalIndex: number, silent: boolean = false, forceAlert: boolean = false): void {
    const item = this.model.items[originalIndex];
    if (!item || !item.item_id || item.is_deleted) return;

    const soldPrice = parseFloat(item.sold_price) || 0;
    const listLabel = this.isDealerCustomer ? 'Dealer Price' : 'Selling Price';
    const listPrice = this.isDealerCustomer
      ? parseFloat(item.dealer_price) || 0
      : parseFloat(item.selling_price) || 0;

    const wasBelow = !!item._belowListPrice;
    item._belowListPrice = listPrice > 0 && soldPrice < listPrice;

    if (item._belowListPrice && (!wasBelow || forceAlert) && !silent) {
      this.alertService.showAlert(
        'Price Below ' + listLabel,
        `${item.item_name || 'This item'} is being quoted at ${soldPrice} which is below the ${listLabel} (${listPrice}). This quotation will require approval before it can proceed.`,
        'warning'
      );
    }

    this.recalculateApprovalRequirement();
  }

  private recalculateApprovalRequirement(): void {
    this.requiresPriceApproval = (this.model.items || []).some(
      (item: any) => item.item_id && item.item_id !== '' && !item.is_deleted && item._belowListPrice
    );
  }

  isItemBelowList(item: any): boolean {
    if (!item || !item.item_id || item.item_id === '' || item.is_deleted) return false;
    const soldPrice = parseFloat(item.sold_price) || 0;
    const listPrice = this.getItemListPrice(item);
    return listPrice > 0 && soldPrice < listPrice;
  }

  getItemListPrice(item: any): number {
    if (!item) return 0;
    return this.isDealerCustomer
      ? (parseFloat(item.dealer_price) || 0)
      : (parseFloat(item.selling_price) || 0);
  }

  getBelowListPriceCount(): number {
    return (this.activeItems || []).filter((item: any) => this.isItemBelowList(item)).length;
  }
}