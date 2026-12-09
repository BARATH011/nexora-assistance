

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
import { LocationComponent } from 'src/app/masters/location/location.component';
import { StatesComponent } from 'src/app/masters/states/states.component';
import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { AddpaytermsComponent } from 'src/app/masters/paymentterms/addpayterms/addpayterms.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindenquiryComponent } from '../../enquiry/findenquiry/findenquiry.component';
import { FindorderComponent } from '../../orders/findorder/findorder.component';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { Subscription, forkJoin } from 'rxjs';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { SerialnoSelectionComponent } from 'src/app/masters/items/serialno-selection/serialno-selection.component';
import { BatchesSelectionComponent } from 'src/app/masters/items/batches-selection/batches-selection.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { CopyToService } from 'src/app/_services/copy-to.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
import { ViewLogsComponent } from 'src/app/projectmanangement/job-costing/view-logs/view-logs.component';
@Component({
  selector: 'sales-adddelivery',
  templateUrl: './adddelivery.component.html',
  styleUrls: ['./adddelivery.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AdddeliveryComponent {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions = [];
  contextMainMenuOptions = [];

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

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  isReadOnly = true;
  print_flg = false;
  private subscription: Subscription;
  itemsToDelete: any[] = [];
  fileUrl = DattaConfig.fileUrl;
  types = "sales_delivery";
  private isProcessingSave = false;
  private stockCache: Map<string, number> = new Map();
  private isApplyingFooterDiscount = false;
  private isUpdatingTax = false;
  private previousFreightTaxAmount: number = 0;
  private previousFreightAmount: number = 0;
  private isProcessingCopy = false;

  customer_accounts_receivable_id: any = null;
  customer_accounts_receivable_no: string = '';
  customer_accounts_receivable_name: string = '';

  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    sales_type: 'Sales',
    customer_order_no: '',
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
    }]
  };

  loading = false;
  returnUrl: string | undefined;

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  country_list: any;
  state_list: any = [];
  errors: Array<string> = [];
  item_service_type_list = [{ id: 'Item', name: 'Item' }, { id: 'Service', name: 'Service' }];
  type_list = ['Sales', 'Service'];
  fileExt = "JPG, GIF, PNG, PDF";
  maxFiles = 5;
  maxSize = 5;
  editMode = false;
  accountData: any;
  sales_emp_list: any;
  location_list: any = [];
  items_list: any = [];
  btnName: any;
  searchIconActive = false;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  grandTotal: any;
  item_list: any;
  status_list = [{ id: 1, name: 'Open' }, { id: 2, name: 'Closed' }];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  is_disabled = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: string;
  enable_branch = false;
  public userPermissions: any = {};
  login_user: any;
  default_tax_code: string;
  titlename: any;
  isProjectType = false;
  isProjectMode = false;
  private originalTaxCodes: { [key: number]: string } = {};
  cost_heads_list: any = [];
  currency_type_list = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
  branchshowroom_list: any;
  selectedSalesEmployee: any = null;
  sales_emp_display_name = '';
  company_list: any;
  gst_5?: string | number;
  gst_12?: string | number;
  gst_18?: string | number;
  tax?: string | number;
  private isUpdatingGST: boolean = false;
  itemSearchResults: any[][] = [];
  dropdownPosition = { top: 0, left: 0, width: 0 };
  activeDropdownIndex: number = -1;
  activeDropdownHighlightIndex: number = -1;
  private dropdownScrollHandler: (() => void) | null = null;
  _activeSearchInput: HTMLInputElement | null = null;
  private dropdownRafId: number | null = null;
  preservedDiscountPercent: number = 0;
  tax_rates_list: any[] = [
    { id: '0', name: 'GST', rate: 0 },
    { id: '5', name: 'GST 5%', rate: 5 },
    { id: '9', name: 'GST 9%', rate: 9 },
    { id: '12', name: 'GST 12%', rate: 12 },
    { id: '18', name: 'GST 18%', rate: 18 },
    { id: '28', name: 'GST 28%', rate: 28 }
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

  selectedTaxRate: number = 0;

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
    private loadingService: LoadingService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private userAccessService: UserAccessService,
    private exchangeRateService: ExchangeRateService,
    private copyToService: CopyToService,
    private cdr: ChangeDetectorRef,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
  }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.titlename = this.userPermissions.title;
    if (this.login_user?.id === 1) {
      this.iconButtonConfig.splice(4, 0, { name: 'Edit', onclickevent: () => this.editRecord() });
    }
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();

    const seed = this.copyToService.consume('sales_order_to_delivery');
    if (seed) {
      this.loadingService.hide();
      this.waitForDropdownsThenLoad(seed.sourceId, seed.sourceDocNo);
    }
  }

  private waitForDropdownsThenLoad(
    sourceId: number | string,
    sourceDocNo: string
  ): void {
    const MAX_RETRIES = 50;
    let retries = 0;

    const tryLoad = () => {
      const ready =
        this.tax_group_list?.length > 0 &&
        this.warehouse_list?.length > 0 &&
        this.sales_emp_list?.length > 0;

      if (ready) {
        this.getFindItemData(sourceId as number, 'orders');
        this.toastr.success(
          `Copied from Sales Order #${sourceDocNo}`,
          'Data Copied'
        );
        return;
      }

      if (retries >= MAX_RETRIES) {
        console.warn('[CopyTo] Dropdown timeout — loading anyway');
        this.getFindItemData(sourceId as number, 'orders');
        return;
      }

      retries++;
      setTimeout(tryLoad, 200);
    };

    tryLoad();
  }

  //   private checkForCopiedData(): void {
  //     // Method 1: Check navigation state (preferred)
  //     const navigation = this.router.getCurrentNavigation();
  //     const stateData = navigation?.extras?.state?.['copyFromOrderData'];

  //     if (stateData) {
  //         setTimeout(() => {
  //             this.processCopiedDeliveryData(stateData);
  //         }, 500);
  //         return;
  //     }

  //     // Method 2: Check localStorage (fallback)
  //     const storageKey = 'copy_to_delivery_data';
  //     const storedData = localStorage.getItem(storageKey);

  //     if (storedData) {
  //         try {
  //             const copyData = JSON.parse(storedData);
  //             // Check if data is not too old (within 5 minutes)
  //             if (Date.now() - copyData.timestamp < 300000) {
  //                 setTimeout(() => {
  //                     this.processCopiedDeliveryData(copyData.data);
  //                 }, 500);
  //             }
  //             localStorage.removeItem(storageKey);
  //         } catch (e) {
  //             console.error('Error parsing copied data:', e);
  //         }
  //     }
  // }




  private loadCustomerDetails(customerId: number): void {
    this.apiService.get(`businesspartner/${customerId}`).subscribe({
      next: (response) => {
        if (response.status === 'success') {
          this.model.customer = response.data;
          this.model.name = response.data.name;
          if (this.model.customer.contactPersons) {
            const defaultContact = this.model.customer.contactPersons.find((p: any) => p.is_default === 1);
            if (defaultContact && !this.model.contact_person_id) {
              this.model.contact_person_id = defaultContact.id;
            }
          }
          // Force change detection
          this.model = { ...this.model };
        }
      },
      error: (error) => {
        console.error('Error loading customer details:', error);
      }
    });
  }

  private getNilTaxCodeId(): string {
    const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
    return nilTax ? nilTax.id : '9';
  }

  /**
   * Calculate tax from individual GST fields (5%, 12%, 18%)
   * The sum is automatically populated into the tax field
   */
  calculateTaxFromGST(): void {
    if (this.isUpdatingGST) return;
    this.isUpdatingGST = true;

    try {
      const gst5 = parseFloat(this.model.gst_5) || 0;
      const gst12 = parseFloat(this.model.gst_12) || 0;
      const gst18 = parseFloat(this.model.gst_18) || 0;

      const totalGST = gst5 + gst12 + gst18;
      this.model.tax = this.formatNumber(totalGST);

      // Redistribute tax to line items
      this.distributeFooterTaxToItems();
      this.updateGrandTotal();
    } finally {
      this.isUpdatingGST = false;
    }
  }

  /**
   * Set default tax code to NIL for all items
   */
  private setDefaultNilTaxCode(): void {
    const nilTaxCodeId = this.getNilTaxCodeId();
    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '') {
        item.tax_code = nilTaxCodeId;
        item.tax_rate = '0';
        item.tax_amount = 0;
        // Recalculate total without tax
        const customerPrice = parseFloat(item.total_after_discount) || 0;
        item.total = customerPrice;
      }
    });
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      if (this.itemId != 0) this.setupEditMode(this.itemId);
      else this.setupAddMode();
    }
  }

  //   private consumeCopyToDeliverySeedIfAny(): void {
  //   const seed = this.masterService.getCopyToDeliverySeed();
  //   if (!seed || !seed.sourceOrderId) {
  //     return;
  //   }

  //   this.masterService.clearCopyToDeliverySeed();

  //   const trySeed = () => {
  //     // Wait for ALL required data to be loaded
  //     if (this.tax_group_list && this.warehouse_list && this.sales_emp_list) {
  //       console.log('All data loaded, fetching sales order...');
  //       this.getFindItemData(seed.sourceOrderId, 'orders');
  //       this.toastr.success(`Copied from Sales Order #${seed.sourceOrderNo}`, 'Data Copied');
  //     } else {
  //       console.log('Waiting for data to load...');
  //       setTimeout(trySeed, 200);
  //     }
  //   };
  //   trySeed();
  // }

  initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.initializeContextMenus();
      }
    });
  }

  setupAddMode() {
    this.is_disabled = false;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    const defaultCurrencyId = this.getDefaultCurrencyId();
    const nilTaxCodeId = this.getNilTaxCodeId();
    this.model = {
      id: '',
      status: 'Open',
      branch_id: this.default_branch_id,
      sales_type: 'Sales',
      project_name: '',
      currency_type: 'BP Currency',
      currency_id: defaultCurrencyId,
      exchange_rate: 1,
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      sales_emp_id: this.login_user?.id ?? null,
      customer_order_no: '',
      discount_percent: 0,
      discount: 0,
      tax: 0,
      freight: 0,
      freight_tax_amount: 0,
      special_discount_percent: 0,
      special_discount: 0,
      round_off: 0,
      sub_total: 0,
      gross_amount: 0,
      total: 0,
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: nilTaxCodeId,
        tax_rate: '0', total: '', uom_code: '', remarks: '', base_type: '',
        project_details: '', mailestone: '', warehouse_stocks: [], selected_warehouse_stock: 0, selected_warehouse_name: '',
        sold_price: 0, total_after_discount: 0, tax_amount: 0, discount_percent: 0
      }]
    };
    this.previousFreightTaxAmount = 0;
    this.previousFreightAmount = 0;
    const delivery_date = this.current_date.toISOString().slice(0, 10);
    this.model.delivery_date = delivery_date;
    this.model.posting_date = delivery_date;
    this.initializeDefaultSalesEmployee();
    this.setDefaultNilTaxCode();
    this.contextMenuOptions = [
      { label: 'Batch / Serial Number', action: 'batch_serialno' },
      { label: 'Delete', action: 'delete' }
    ];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId: number) {
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);

    this.previousFreightTaxAmount = this.model.freight_tax_amount || 0;
    this.previousFreightAmount = this.model.freight || 0;
  }

  getDefaultCurrencyId(): number | null {
    try {
      const localCurrencyStr = localStorage.getItem('localCurrency');
      if (localCurrencyStr) {
        const localCurrency = JSON.parse(localCurrencyStr);
        return localCurrency.id;
      }
    } catch (e) {
      console.error('Error parsing localCurrency:', e);
    }
    return null;
  }

  initializeDefaultSalesEmployee(): void {
    if (this.selectedSalesEmployee || this.model.sales_emp_id) {
      return;
    }
    if (this.login_user?.id && this.sales_emp_list?.length > 0) {
      const loggedInAsSalesEmp = this.sales_emp_list.find(emp => emp.id == this.login_user.id);
      if (loggedInAsSalesEmp) {
        this.selectedSalesEmployee = loggedInAsSalesEmp;
        this.model.sales_emp_id = loggedInAsSalesEmp.id;
        this.sales_emp_display_name = loggedInAsSalesEmp.name;
      }
    }
  }

  getSalesEmployeeName(): string {
    if (this.selectedSalesEmployee?.name) return this.selectedSalesEmployee.name;
    if (this.model.sales_emp_id && this.sales_emp_list?.length) {
      const found = this.sales_emp_list.find(emp => emp.id == this.model.sales_emp_id);
      if (found) {
        this.selectedSalesEmployee = found;
        return found.name;
      }
    }
    return '';
  }

  fetchAdditionalData() {
    this.warehouseService.getLocationList().subscribe(data => this.location_list = data);
    this.warehouseService.getStateList().subscribe(data => this.state_list = data);
    this.warehouseService.getSalesempList().subscribe(data => this.sales_emp_list = data);
    this.warehouseService.getPaymenttermList().subscribe(data => this.payment_terms_list = data);
  }

  // addInput(item: any) {
  //   const allItemsHaveIds = this.model.items.every(item => item.item_id != '');
  //   if (allItemsHaveIds) {
  //     const currentDiscountPercent = parseFloat(this.model.discount_percent) || this.preservedDiscountPercent || 0;
  //     this.model.items.push({
  //       id: '',
  //       item_id: '',
  //       item_no: '',
  //       quantity: '',
  //       unit_price: '',
  //       cog_distr_rule: '',
  //       discount: '',
  //       distr_rule: '',
  //       tax_code: '9',
  //       total: '',
  //       uom_code: '',
  //       project_details: '',
  //       mailestone: '',
  //       remarks: '',
  //       sold_price: 0,
  //       discount_amount: 0,
  //       discount_percent: currentDiscountPercent,
  //       mrp_unit_price: 0,
  //       warehouse_id: null,
  //       warehouse_stocks: [],
  //       selected_warehouse_stock: 0,
  //       selected_warehouse_name: '',
  //       stock_available: 0,
  //       is_deleted: false
  //     });
  //   }
  // }

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_id != '');
    if (allItemsHaveIds) {
      // Get the current discount percentage (preserved)
      const currentDiscountPercent = parseFloat(this.model.discount_percent) || this.preservedDiscountPercent || 0;

      this.model.items.push({
        id: '',
        item_id: '',
        item_no: '',
        quantity: 1,
        unit_price: '',
        cog_distr_rule: '',
        discount: 0,
        distr_rule: '',
        tax_code: this.getNilTaxCodeId(),
        total: '',
        uom_code: '',
        project_details: '',
        mailestone: '',
        remarks: '',
        sold_price: 0,
        discount_amount: 0,
        discount_percent: currentDiscountPercent,
        mrp_unit_price: 0,
        warehouse_id: null,
        warehouse_stocks: [],
        selected_warehouse_stock: 0,
        selected_warehouse_name: '',
        stock_available: 0,
        is_deleted: false,
        item_name: '',

      });

      // If we have a discount percentage set, apply it to the new empty row
      if (currentDiscountPercent > 0) {
        this.updateGrandTotal();
      }
    }
  }

  private whOptionsCache = new WeakMap<any[], { len: number, opts: any[] }>();

  trackByWarehouseId(index: number, stock: any): any {
    return stock.warehouse_id;
  }

  /**
   * Full warehouse list for an item's dropdown: every warehouse in the system,
   * with the item's real stock where known and 0 for the rest.
   */
  getWarehouseOptions(item: any): any[] {
    const all: any[] = this.warehouse_list || [];
    const own: any[] = item?.warehouse_stocks || [];
    if (!all.length) return own;   // warehouse_list not loaded yet

    const cached = this.whOptionsCache.get(own);
    if (cached && cached.len === all.length) return cached.opts;

    const opts = all.map((wh: any) => {
      const stockData = own.find((s: any) => s.warehouse_id == wh.id);
      return {
        ...(stockData || {}),
        warehouse_id: wh.id,
        warehouse_name: wh.name,
        warehouse_code: wh.code,
        stock_available: stockData ? (stockData.stock_available || 0) : 0
      };
    });
    this.whOptionsCache.set(own, { len: all.length, opts });
    return opts;
  }


  // ==================== WAREHOUSE STOCK METHODS ====================

  getWarehouseStock(item: any, warehouseId: number): string {
    if (!warehouseId || !item.warehouse_stocks?.length) return '0';
    const stock = item.warehouse_stocks.find((s: any) => s.warehouse_id == warehouseId);
    return stock ? stock.stock_available.toString() : '0';
  }

  // onWarehouseChange(event: any, index: number): void {
  //   const warehouseId = event.target.value ? parseInt(event.target.value) : null;
  //   const item = this.model.items[index];

  //   if (warehouseId && item.warehouse_stocks?.length) {
  //     const stockData = item.warehouse_stocks.find((s: any) => s.warehouse_id === warehouseId);
  //     const warehouseStock = stockData ? stockData.stock_available : 0;
  //     item.selected_warehouse_stock = warehouseStock;
  //     item.selected_warehouse_name = stockData ? stockData.warehouse_name : '';

  //     const currentQty = parseFloat(item.quantity) || 0;
  //     if (currentQty > warehouseStock && warehouseStock > 0) {
  //       this.alertService.showAlert('Stock Alert', 
  //         `Insufficient stock for ${item.item_name} at ${item.selected_warehouse_name}. Available: ${warehouseStock}, Requested: ${currentQty}`, 'warning');
  //     }
  //   } else {
  //     item.selected_warehouse_stock = 0;
  //     item.selected_warehouse_name = '';
  //   }
  // }
  onWarehouseChange(event: any, index: number): void {
    const warehouseId = event.target.value ? parseInt(event.target.value) : null;
    const item = this.model.items[index];

    const warehouseOptions = this.getWarehouseOptions(item);
    if (warehouseId && warehouseOptions.length) {
      const stockData = warehouseOptions.find((s: any) => s.warehouse_id == warehouseId);
      const warehouseStock = stockData ? stockData.stock_available : 0;
      item.selected_warehouse_stock = warehouseStock;
      item.selected_warehouse_name = stockData ? stockData.warehouse_name : '';

      // ✅ CRITICAL: Update warehouse_id on the item
      item.warehouse_id = warehouseId;
      item.warehouse_code = stockData?.warehouse_code || '';
      item.warehouse_name = stockData?.warehouse_name || '';

      // ✅ CRITICAL: Update serialno_setup with selected warehouse_id
      if (item.manage_itemby_id == 2 && item.serialno_setup) {
        item.serialno_setup.warehouse_id = warehouseId;
        item.serialno_setup.warehouse_code = stockData?.warehouse_code || '';
        item.serialno_setup.warehouse_name = stockData?.warehouse_name || '';
        console.log('✅ Serial setup updated with warehouse:', warehouseId);
      }

      // ✅ CRITICAL: Update batches_setup with selected warehouse_id
      if (item.manage_itemby_id == 3 && item.batches_setup) {
        item.batches_setup.warehouse_id = warehouseId;
        item.batches_setup.warehouse_code = stockData?.warehouse_code || '';
        item.batches_setup.warehouse_name = stockData?.warehouse_name || '';
        console.log('✅ Batch setup updated with warehouse:', warehouseId);
      }

      const currentQty = parseFloat(item.quantity) || 0;
      if (currentQty > warehouseStock && warehouseStock > 0) {
        this.alertService.showAlert('Stock Alert',
          `Insufficient stock for ${item.item_name} at ${item.selected_warehouse_name}. Available: ${warehouseStock}, Requested: ${currentQty}`, 'warning');
      }
    } else {
      item.selected_warehouse_stock = 0;
      item.selected_warehouse_name = '';
      // Don't clear warehouse_id if null, keep existing
      if (warehouseId === null) {
        item.warehouse_id = null;
      }
    }
  }
  private checkStockAvailability(index: number): void {
    const item = this.model.items[index];
    const requestedQty = parseFloat(item.quantity) || 0;
    const availableStock = parseFloat(item.selected_warehouse_stock) || 0;
    if (requestedQty > availableStock && availableStock > 0) {
      this.alertService.showAlert('Insufficient Stock',
        `Insufficient stock for ${item.item_name} at ${item.selected_warehouse_name || 'selected warehouse'}. Available: ${availableStock}, Requested: ${requestedQty}`, 'warning');
    }
  }

  private initializeWarehouseStockForItems(): void {
    this.model.items.forEach((item: any) => {
      if (item.selected_warehouse_stock !== undefined && item.selected_warehouse_stock !== null) return;
      if (item.warehouse_id && item.warehouse_stocks?.length) {
        const stockData = item.warehouse_stocks.find((s: any) => s.warehouse_id == item.warehouse_id);
        if (stockData) {
          item.selected_warehouse_stock = stockData.stock_available;
          item.selected_warehouse_name = stockData.warehouse_name;
        }
      } else if (item.warehouse_stocks?.length && !item.warehouse_id) {
        const firstStock = item.warehouse_stocks[0];
        item.warehouse_id = firstStock.warehouse_id;
        item.selected_warehouse_stock = firstStock.stock_available;
        item.selected_warehouse_name = firstStock.warehouse_name;
      } else if (item.warehouse_id && !item.warehouse_stocks) {
        item.warehouse_stocks = [{
          warehouse_id: item.warehouse_id,
          warehouse_name: item.warehouse_name || 'Unknown',
          stock_available: item.stock_available || 0,
          is_default: 0,
          item_cost: null
        }];
        item.selected_warehouse_stock = item.stock_available || 0;
        item.selected_warehouse_name = item.warehouse_name || '';
      }
    });
  }

  private validateWarehouseSelection(): boolean {
    const itemsWithoutWarehouse = [];
    for (const item of this.model.items) {
      if (item.item_id && item.item_id !== '' && (!item.warehouse_id || item.warehouse_id === '')) {
        itemsWithoutWarehouse.push(item.item_name);
      }
    }
    if (itemsWithoutWarehouse.length) {
      this.alertService.showAlert('Warehouse Selection Required',
        `Please select a warehouse for:\n${itemsWithoutWarehouse.join('\n')}`, 'warning');
      return false;
    }
    return true;
  }

  async showWarehouseConfirmation(): Promise<boolean> {
    const warehouseMap = new Map();
    for (const item of this.model.items) {
      if (item.item_id && item.item_id !== '' && item.warehouse_id) {
        const warehouse = this.warehouse_list.find((w: any) => w.id == item.warehouse_id);
        if (warehouse) {
          if (!warehouseMap.has(warehouse.id)) {
            warehouseMap.set(warehouse.id, { name: warehouse.name, code: warehouse.code, items: [] });
          }
          warehouseMap.get(warehouse.id).items.push(item.item_name);
        }
      }
    }
    if (warehouseMap.size === 0) return true;

    let message = 'Confirm warehouse allocation:\n\n';
    for (const [_, wh] of warehouseMap) {
      message += `🏢 ${wh.name} (${wh.code}):\n`;
      wh.items.forEach((item: string) => message += `   • ${item}\n`);
      message += '\n';
    }
    message += 'Proceed with selected warehouses?';
    const result = await this.alertService.showConfirm('Confirm Warehouses', message);
    return result.isConfirmed;
  }

  /**
 * Manual-tax check before saving.
 * Only fires when the footer Tax dropdown is on plain "GST" (rate 0, manual entry)
 * AND an amount was typed in the Tax field.
 * Returns true  -> continue saving
 * Returns false -> user cancelled, stop saving
 */
     private async confirmManualTaxAmount(): Promise<boolean> {
    const manualTax = parseFloat(this.model.tax) || 0;

    // Only for manual tax mode with an entered amount
    if (this.selectedTaxRate !== 0 || manualTax <= 0) {
      return true;
    }

    // Orders this delivery was copied from
    const orderIds = Array.from(new Set(
      (this.model.items || [])
        .filter((i: any) => i.item_id && !i.is_deleted && i.base_type === 'Orders' && i.base_id)
        .map((i: any) => i.base_id)
    ));

    let remainingInfo = '';

    // ---------- 1. Remaining-tax check (only when copied from a Sales Order) ----------
    if (orderIds.length) {
      try {
        const res: any = await this.apiService.post('salesdelivery/check-order-tax', {
          order_ids: orderIds,
          delivery_id: this.model.id || null
        }).toPromise();

        if (res?.status !== 'success') {
          this.toastr.error(res?.message || 'Unable to verify tax against Sales Order', 'Error');
          return false;
        }

        const rows: any[] = res.data || [];
        if (rows.length) {
          const totalRemaining = Math.max(
            Math.round(rows.reduce((s, r) => s + (parseFloat(r.remaining_tax) || 0), 0) * 100) / 100, 0
          );
          const totalOrderTax = rows.reduce((s, r) => s + (parseFloat(r.order_tax) || 0), 0);
          const totalDelivered = rows.reduce((s, r) => s + (parseFloat(r.delivered_tax) || 0), 0);

          if (manualTax > totalRemaining + 0.01) {
            await this.alertService.showAlert(
              'Tax Already Collected',
              `Sales Order tax: ${totalOrderTax.toFixed(2)}\n` +
              `Already collected in earlier deliveries: ${totalDelivered.toFixed(2)}\n` +
              `Remaining tax allowed: ${totalRemaining.toFixed(2)}\n\n` +
              `The tax has been changed to ${totalRemaining.toFixed(2)}. Please check and save again.`,
              'warning'
            );
            this.model.tax = totalRemaining;
            this.recalculateFooterTotals();
            this.model = { ...this.model };
            return false;
          }

          remainingInfo =
            `Sales Order Tax : ${totalOrderTax.toFixed(2)}\n` +
            `Already Collected: ${totalDelivered.toFixed(2)}\n` +
            `Remaining Tax   : ${totalRemaining.toFixed(2)}\n\n`;
        }
      } catch (err) {
        console.error('Tax check failed:', err);
        this.toastr.error('Unable to verify tax against Sales Order', 'Error');
        return false;
      }
    }

    // ---------- 2. Confirmation alert (always shown for manual tax) ----------
    const grossAmount = parseFloat(this.model.gross_amount) || 0;
    const total = parseFloat(this.model.total) || 0;

    const message =
      `Tax was entered manually (no GST % selected).\n\n` +
      remainingInfo +
      `Gross Amount : ${grossAmount.toFixed(2)}\n` +
      `Tax Amount   : ${manualTax.toFixed(2)}\n` +
      `Total        : ${total.toFixed(2)}\n\n` +
      `Please check that this tax amount is correct and has not already been collected.\n` +
      `Do you want to continue?`;

    const result = await this.alertService.showConfirm('Confirm Tax Amount', message);
    return result.isConfirmed;
  }

  // ==================== INPUT CHANGE HANDLERS ====================

  onInputChange(event: any, index: number, field: string) {
    const activeItems = this.activeItems;
    if (index >= activeItems.length) return;
    const activeItem = activeItems[index];
    if (!activeItem) return;
    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    const val = event.target.value;
    this.model.items[originalIndex][field] = val;

    // if (field === "quantity") {
    //   this.recalculateDiscountsProportionally();
    //   this.updateGrandTotal();
    // } 
    if (field === "quantity") {
      this.recalculateSingleItemAfterQuantityChange(originalIndex);
      this.syncBatchSerialNeededQuantity(originalIndex);
      this.resumFooterDiscountFromItems();
      this.updateGrandTotal();
    }
    else if (field === "sold_price") {
      this.calculateItemDiscounts(originalIndex);   // add this
      this.calculateLineTotals(originalIndex);
      this.resumFooterDiscountFromItems();           // keep footer in sync after
      this.updateGrandTotal();

    } else if (field === "warehouse_id") {
      if (val && this.model.items[originalIndex].item_id) {
        this.onWarehouseChange(event, originalIndex);
      }
    }
  }

  // ==================== LINE ITEM CALCULATION METHODS ====================

  calculateLineTotals(index: number): void {
    const item = this.model.items[index];
    const quantity = parseFloat(item.quantity) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;

    // Calculate customer price (Sold Price × Quantity)
    const customerPrice = quantity * soldPrice;

    // Set total after discount = customer price
    item.total_after_discount = customerPrice;

    // CRITICAL: Tax is 0 at line item level in delivery
    item.tax_amount = 0;

    // Final total = customer price (no tax at line level)
    item.total = customerPrice;

    // Update sub_total for display
    item.sub_total = customerPrice;

    // Clear line item discount fields (discount only at footer level)
    // item.discount = 0;
    // item.discount_percent = 0;

    this.updateGrandTotal();
  }

  /**
   * Lets the user manually override the discount % for one specific line item.
   * Updates only this item, then re-sums the footer discount from all items —
   * no redistribution to other rows.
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
    item.tax_code = this.getNilTaxCodeId();
    item.tax_rate = '0';

    this.resumFooterDiscountFromItems();
    this.updateGrandTotal();
  }

  /**
   * Same idea, but the user enters the discount AMOUNT directly for this
   * one line item. Only this item is updated; footer is re-summed after.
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
    item.tax_code = this.getNilTaxCodeId();
    item.tax_rate = '0';

    this.resumFooterDiscountFromItems();
    this.updateGrandTotal();
  }
  // ==================== FOOTER TAX AND DISCOUNT DISTRIBUTION ====================

  /**
   * Distribute footer tax proportionally to all line items
   * Called when footer tax amount changes
   */
  // distributeFooterTaxToItems(): void {
  //   if (this.isUpdatingTax) return;
  //   this.isUpdatingTax = true;

  //   try {
  //     // Calculate total customer price (sum of all item total_after_discount)
  //     let totalCustomerPrice = 0;
  //     this.model.items.forEach((item: any) => {
  //       if (item.item_id && item.item_id !== '') {
  //         totalCustomerPrice += parseFloat(item.total_after_discount) || 0;
  //       }
  //     });

  //     const footerTax = parseFloat(this.model.tax) || 0;

  //     if (totalCustomerPrice > 0 && footerTax > 0) {
  //       let distributedTaxSum = 0;
  //       const itemsWithProducts = this.model.items.filter((i: any) => i.item_id && i.item_id !== '');

  //       itemsWithProducts.forEach((item: any, idx: number) => {
  //         const itemCustomerPrice = parseFloat(item.total_after_discount) || 0;
  //         const proportion = itemCustomerPrice / totalCustomerPrice;

  //         // Calculate proportional tax for this item
  //         let itemTax = footerTax * proportion;

  //         // For the last item, adjust to avoid rounding errors
  //         if (idx === itemsWithProducts.length - 1) {
  //           itemTax = footerTax - distributedTaxSum;
  //         }

  //         // Update item tax amount
  //         item.tax_amount = itemTax;
  //         distributedTaxSum += itemTax;

  //         // Update item total = customer price + tax
  //         item.total = itemCustomerPrice + itemTax;
  //       });
  //     } else {
  //       // No tax to distribute, set all item tax to 0
  //       this.model.items.forEach((item: any) => {
  //         if (item.item_id && item.item_id !== '') {
  //           item.tax_amount = 0;
  //           item.total = parseFloat(item.total_after_discount) || 0;
  //         }
  //       });
  //     }

  //     this.updateGrandTotal();
  //   } finally {
  //     this.isUpdatingTax = false;
  //   }
  // }
  /**
   * Distribute footer tax proportionally to all line items
   * NOTE: In delivery component, tax is NOT distributed to line items.
   * Each line item has tax_amount = 0, and only the footer tax is displayed.
   */
  distributeFooterTaxToItems(): void {
    if (this.isUpdatingTax) return;
    this.isUpdatingTax = true;

    try {
      // If tax_applicable is 'No', set all taxes to 0
      if (this.model.tax_applicable === 'No' || this.model.tax_applicable === false || this.model.tax_applicable === 'no') {
        this.model.items.forEach((item: any) => {
          if (item.item_id && item.item_id !== '') {
            item.tax_amount = 0;
            item.tax_code = this.getNilTaxCodeId();
            item.tax_rate = '0';
            // Total is just customer price (no tax)
            item.total = parseFloat(item.total_after_discount) || 0;
          }
        });
        this.model.tax = '0.00';
        this.model.gst_5 = 0;
        this.model.gst_12 = 0;
        this.model.gst_18 = 0;
        this.updateGrandTotal();
        return;
      }

      // IMPORTANT: In delivery, tax is NOT distributed to items
      // Each line item has tax_amount = 0
      // Only the footer tax is displayed

      // Set all item tax_amount to 0 and total = customer price
      this.model.items.forEach((item: any) => {
        if (item.item_id && item.item_id !== '') {
          item.tax_amount = 0;
          // Total is just customer price (Sold Price × Quantity)
          item.total = parseFloat(item.total_after_discount) || 0;
        }
      });

      // Footer tax remains as entered via GST fields
      // No distribution to items

      this.updateGrandTotal();
    } finally {
      this.isUpdatingTax = false;
    }
  }
  /**
   * Distribute footer discount proportionally to all line items
   * Called when footer discount percent or amount changes
   */
  // distributeFooterDiscountToItems(): void {
  //   if (this.isApplyingFooterDiscount) return;
  //   this.isApplyingFooterDiscount = true;

  //   try {
  //     // Calculate total customer price before discount
  //     let totalCustomerPrice = 0;
  //     this.model.items.forEach((item: any) => {
  //       if (item.item_id && item.item_id !== '') {
  //         const quantity = parseFloat(item.quantity) || 0;
  //         const soldPrice = parseFloat(item.sold_price) || 0;
  //         totalCustomerPrice += quantity * soldPrice;
  //       }
  //     });

  //     const discountPercent = parseFloat(this.model.discount_percent) || 0;
  //     let discountAmount = parseFloat(this.model.discount) || 0;

  //     // Calculate discount amount from percent if needed
  //     if (discountPercent > 0 && discountAmount === 0) {
  //       discountAmount = (totalCustomerPrice * discountPercent) / 100;
  //       this.model.discount = this.formatNumber(discountAmount);
  //     } else if (discountAmount > 0 && discountPercent === 0) {
  //       const newPercent = totalCustomerPrice > 0 ? (discountAmount / totalCustomerPrice) * 100 : 0;
  //       this.model.discount_percent = this.formatNumber(newPercent);
  //     }

  //     if (totalCustomerPrice > 0 && discountAmount > 0) {
  //       let distributedDiscountSum = 0;
  //       const itemsWithProducts = this.model.items.filter((i: any) => i.item_id && i.item_id !== '');

  //       itemsWithProducts.forEach((item: any, idx: number) => {
  //         const quantity = parseFloat(item.quantity) || 0;
  //         const soldPrice = parseFloat(item.sold_price) || 0;
  //         const itemCustomerPrice = quantity * soldPrice;
  //         const proportion = itemCustomerPrice / totalCustomerPrice;

  //         // Calculate proportional discount for this item
  //         let itemDiscount = discountAmount * proportion;

  //         // For the last item, adjust to avoid rounding errors
  //         if (idx === itemsWithProducts.length - 1) {
  //           itemDiscount = discountAmount - distributedDiscountSum;
  //         }

  //         // Update item discount (for reference, though not used in calculations)
  //         item.discount = itemDiscount;
  //         item.discount_percent = discountPercent;

  //         // Update total after discount = customer price - discount
  //         item.total_after_discount = itemCustomerPrice - itemDiscount;
  //         distributedDiscountSum += itemDiscount;

  //         // Recalculate tax for this item based on new total after discount
  //         // Tax is still distributed from footer, so we need to redistribute
  //       });
  //     } else {
  //       // No discount, reset item total_after_discount to customer price
  //       this.model.items.forEach((item: any) => {
  //         if (item.item_id && item.item_id !== '') {
  //           const quantity = parseFloat(item.quantity) || 0;
  //           const soldPrice = parseFloat(item.sold_price) || 0;
  //           item.total_after_discount = quantity * soldPrice;
  //           item.discount = 0;
  //           item.discount_percent = 0;
  //         }
  //       });
  //     }

  //     // After distributing discount, redistribute tax (since total_after_discount changed)
  //     this.distributeFooterTaxToItems();
  //     this.updateGrandTotal();
  //   } finally {
  //     this.isApplyingFooterDiscount = false;
  //   }
  // }
  distributeFooterDiscountToItems(): void {
    if (this.isApplyingFooterDiscount) return;
    this.isApplyingFooterDiscount = true;

    try {
      // Calculate Total MRP Price
      let totalMRP = this.model.items.reduce((sum: number, item: any) => {
        if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
        const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
        const quantity = parseFloat(item.quantity) || 0;
        return sum + (mrpPrice * quantity);
      }, 0);

      // ✅ USE EXACT DISCOUNT FROM FOOTER
      const totalDiscountAmount = parseFloat(this.model.discount) || 0;
      const discountPercent = parseFloat(this.model.discount_percent) || 0;

      if (totalMRP > 0 && totalDiscountAmount > 0) {
        let distributedSum = 0;
        const itemsWithProducts = this.model.items.filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);

        itemsWithProducts.forEach((item: any, idx: number) => {
          const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
          const quantity = parseFloat(item.quantity) || 0;
          const itemMRPTotal = mrpPrice * quantity;
          const proportion = itemMRPTotal / totalMRP;

          // Calculate proportional discount for this item
          let itemDiscount = totalDiscountAmount * proportion;

          // For the last item, adjust to avoid rounding errors
          if (idx === itemsWithProducts.length - 1) {
            itemDiscount = totalDiscountAmount - distributedSum;
          }

          // ✅ Round to 2 decimal places
          itemDiscount = Math.round(itemDiscount * 100) / 100;

          // Calculate sold price after discount
          const soldPrice = quantity > 0 ? (itemMRPTotal - itemDiscount) / quantity : 0;

          // Update item with rounded values
          item.discount = itemDiscount;
          item.discount_percent = discountPercent;
          item.sold_price = Math.round(soldPrice * 1000) / 1000;
          item.total_after_discount = Math.round((itemMRPTotal - itemDiscount) * 100) / 100;
          item.sub_total = item.total_after_discount;
          item.total = item.total_after_discount;

          distributedSum += itemDiscount;
        });
      } else {
        // No discount, reset items
        this.model.items.forEach((item: any) => {
          if (item.item_id && item.item_id !== '' && !item.is_deleted) {
            const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
            const quantity = parseFloat(item.quantity) || 0;
            item.total_after_discount = Math.round((mrpPrice * quantity) * 100) / 100;
            item.sold_price = mrpPrice;
            item.discount = 0;
            item.discount_percent = 0;
            item.sub_total = item.total_after_discount;
            item.total = item.total_after_discount;
          }
        });
      }

      // Recalculate footer totals
      this.recalculateFooterTotals();

    } finally {
      this.isApplyingFooterDiscount = false;
    }
  }

  /**
   * Handle footer discount change
   * Called when discount percent or amount is changed
   */

  // onFooterDiscountChange(type: string): void {
  //     if (this.isApplyingFooterDiscount) return;
  //     this.isApplyingFooterDiscount = true;

  //     try {
  //         // ✅ Get discount values directly from user input
  //         let discountPercent = parseFloat(this.model.discount_percent) || 0;
  //         let discountAmount = parseFloat(this.model.discount) || 0;

  //         // ✅ IMPORTANT: Always preserve the percentage with full precision
  //         // Don't round the percentage when user enters it

  //         if (type === "discount_percent") {
  //             // User changed discount percent
  //             if (discountPercent < 0) discountPercent = 0;
  //             if (discountPercent > 100) {
  //                 discountPercent = 100;
  //                 this.model.discount_percent = 100;
  //                 this.alertService.showAlert('Invalid Discount', 'Discount percent cannot exceed 100%', 'warning');
  //             }
  //             // ✅ Store percentage with full precision
  //             this.preservedDiscountPercent = discountPercent;
  //             // ✅ Recalculate everything based on the new percentage
  //             this.recalculateDiscountsProportionally();

  //         } else if (type === "discount_amount") {
  //             // User changed discount amount - PRESERVE THE EXACT VALUE
  //             if (discountAmount < 0) discountAmount = 0;

  //             // ✅ Calculate total MRP to validate
  //             let totalMRP = this.model.items.reduce((sum: number, item: any) => {
  //                 if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //                 const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //                 const quantity = parseFloat(item.quantity) || 0;
  //                 return sum + (mrpPrice * quantity);
  //             }, 0);

  //             if (discountAmount > totalMRP) {
  //                 discountAmount = totalMRP;
  //                 this.model.discount = parseFloat(discountAmount.toFixed(2));
  //                 this.alertService.showAlert('Invalid Discount', 'Discount amount cannot exceed total MRP', 'warning');
  //             }

  //             // ✅ Calculate the percentage from the amount
  //             discountPercent = totalMRP > 0 ? (discountAmount / totalMRP) * 100 : 0;
  //             // ✅ Store percentage with full precision
  //             this.preservedDiscountPercent = discountPercent;
  //             this.model.discount_percent = parseFloat(discountPercent.toFixed(4)); // Keep 4 decimal places

  //             // ✅ DISTRIBUTE the exact discount amount to items
  //             let distributedTotal = 0;
  //             let lastIndex = -1;
  //             const validItems = this.model.items.filter((item: any) => 
  //                 item.item_id && item.item_id !== '' && !item.is_deleted
  //             );

  //             if (validItems.length > 0) {
  //                 let totalMRPForDist = validItems.reduce((sum: number, item: any) => {
  //                     const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //                     const quantity = parseFloat(item.quantity) || 0;
  //                     return sum + (mrpPrice * quantity);
  //                 }, 0);

  //                 validItems.forEach((item: any, index: number) => {
  //                     const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //                     const quantity = parseFloat(item.quantity) || 0;
  //                     const itemMRP = mrpPrice * quantity;

  //                     if (itemMRP > 0 && totalMRPForDist > 0) {
  //                         lastIndex = index;
  //                         const rawDiscount = (itemMRP / totalMRPForDist) * discountAmount;
  //                         let itemDiscount = Math.round(rawDiscount * 100) / 100;

  //                         const rawSoldPrice = mrpPrice - (itemDiscount / quantity);
  //                         const soldPrice = Math.round(Math.max(rawSoldPrice, 0) * 1000) / 1000;
  //                         const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;

  //                         item.discount = itemDiscount;
  //                         item.discount_amount = itemDiscount;
  //                         item.discount_percent = itemMRP > 0 ? Math.round((itemDiscount / itemMRP) * 10000) / 100 : 0;
  //                         item.sold_price = soldPrice;
  //                         item.total_after_discount = totalAfterDiscount;
  //                         item.sub_total = totalAfterDiscount;
  //                         item.total = totalAfterDiscount;
  //                         item.tax_amount = 0;

  //                         distributedTotal += itemDiscount;
  //                     }
  //                 });

  //                 // Adjust last item for rounding
  //                 if (lastIndex >= 0) {
  //                     const roundingDiff = discountAmount - distributedTotal;
  //                     if (Math.abs(roundingDiff) > 0.01) {
  //                         const lastItem = validItems[lastIndex];
  //                         const adjustedDiscount = Math.round((parseFloat(lastItem.discount) + roundingDiff) * 100) / 100;
  //                         const mrpPrice = parseFloat(lastItem.mrp_unit_price) || 0;
  //                         const qty = parseFloat(lastItem.quantity) || 0;
  //                         const itemMRP = mrpPrice * qty;

  //                         lastItem.discount = adjustedDiscount;
  //                         lastItem.discount_amount = adjustedDiscount;
  //                         lastItem.discount_percent = itemMRP > 0 ? Math.round((adjustedDiscount / itemMRP) * 10000) / 100 : 0;
  //                         const soldPrice = Math.round(Math.max((mrpPrice - (adjustedDiscount / qty)), 0) * 1000) / 1000;
  //                         lastItem.sold_price = soldPrice;
  //                         lastItem.total_after_discount = Math.round((qty * soldPrice) * 100) / 100;
  //                         lastItem.sub_total = lastItem.total_after_discount;
  //                         lastItem.total = lastItem.total_after_discount;
  //                     }
  //                 }
  //             }

  //             // ✅ Update the discount in model
  //             this.model.discount = parseFloat(discountAmount.toFixed(2));
  //         }

  //         // ✅ Always recalculate footer totals
  //         this.recalculateFooterTotals();
  //         this.updateGrandTotal();

  //     } finally {
  //         this.isApplyingFooterDiscount = false;
  //     }
  // }
  onFooterDiscountChange(type: string): void {
    if (this.isApplyingFooterDiscount) return;
    this.isApplyingFooterDiscount = true;

    try {
      let discountPercent = parseFloat(this.model.discount_percent) || 0;
      let discountAmount = parseFloat(this.model.discount) || 0;

      // Calculate total MRP
      let totalMRP = this.model.items.reduce((sum: number, item: any) => {
        if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
        const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
        const quantity = parseFloat(item.quantity) || 0;
        return sum + (mrpPrice * quantity);
      }, 0);

      if (type === "discount_percent") {
        if (discountPercent < 0) discountPercent = 0;
        if (discountPercent > 100) {
          discountPercent = 100;
          this.model.discount_percent = 100;
          this.alertService.showAlert('Invalid Discount', 'Discount percent cannot exceed 100%', 'warning');
        }
        this.preservedDiscountPercent = discountPercent;
        discountAmount = (totalMRP * discountPercent) / 100;
        this.model.discount = parseFloat(discountAmount.toFixed(2));
        this.recalculateDiscountsProportionally();

      } else if (type === "discount_amount") {
        if (discountAmount < 0) discountAmount = 0;
        if (discountAmount > totalMRP) {
          discountAmount = totalMRP;
          this.model.discount = parseFloat(discountAmount.toFixed(2));
          this.alertService.showAlert('Invalid Discount', 'Discount amount cannot exceed total MRP', 'warning');
        }
        discountPercent = totalMRP > 0 ? (discountAmount / totalMRP) * 100 : 0;
        this.preservedDiscountPercent = discountPercent;
        this.model.discount_percent = parseFloat(discountPercent.toFixed(4));

        // Distribute the exact discount amount to items
        let distributedTotal = 0;
        let lastIndex = -1;
        const validItems = this.model.items.filter((item: any) =>
          item.item_id && item.item_id !== '' && !item.is_deleted
        );

        if (validItems.length > 0) {
          let totalMRPForDist = validItems.reduce((sum: number, item: any) => {
            const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
            const quantity = parseFloat(item.quantity) || 0;
            return sum + (mrpPrice * quantity);
          }, 0);

          validItems.forEach((item: any, index: number) => {
            const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
            const quantity = parseFloat(item.quantity) || 0;
            const itemMRP = mrpPrice * quantity;

            if (itemMRP > 0 && totalMRPForDist > 0) {
              lastIndex = index;
              const rawDiscount = (itemMRP / totalMRPForDist) * discountAmount;
              let itemDiscount = Math.round(rawDiscount * 100) / 100;

              const rawSoldPrice = mrpPrice - (itemDiscount / quantity);
              const soldPrice = Math.round(Math.max(rawSoldPrice, 0) * 1000) / 1000;
              const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;

              item.discount = itemDiscount;
              item.discount_amount = itemDiscount;
              item.discount_percent = itemMRP > 0 ? Math.round((itemDiscount / itemMRP) * 10000) / 100 : 0;
              item.sold_price = soldPrice;
              item.total_after_discount = totalAfterDiscount;
              item.sub_total = totalAfterDiscount;
              item.total = totalAfterDiscount;
              item.tax_amount = 0;

              distributedTotal += itemDiscount;
            }
          });

          // Adjust last item for rounding
          if (lastIndex >= 0) {
            const roundingDiff = discountAmount - distributedTotal;
            if (Math.abs(roundingDiff) > 0.01) {
              const lastItem = validItems[lastIndex];
              const adjustedDiscount = Math.round((parseFloat(lastItem.discount) + roundingDiff) * 100) / 100;
              const mrpPrice = parseFloat(lastItem.mrp_unit_price) || 0;
              const qty = parseFloat(lastItem.quantity) || 0;
              const itemMRP = mrpPrice * qty;

              lastItem.discount = adjustedDiscount;
              lastItem.discount_amount = adjustedDiscount;
              lastItem.discount_percent = itemMRP > 0 ? Math.round((adjustedDiscount / itemMRP) * 10000) / 100 : 0;
              const soldPrice = Math.round(Math.max((mrpPrice - (adjustedDiscount / qty)), 0) * 1000) / 1000;
              lastItem.sold_price = soldPrice;
              lastItem.total_after_discount = Math.round((qty * soldPrice) * 100) / 100;
              lastItem.sub_total = lastItem.total_after_discount;
              lastItem.total = lastItem.total_after_discount;
            }
          }
        }

        this.model.discount = parseFloat(discountAmount.toFixed(2));
      }

      this.recalculateFooterTotals();
      this.updateGrandTotal();

    } finally {
      this.isApplyingFooterDiscount = false;
    }
  }
  /**
   * Handle freight charges including freight tax
   * Freight tax amount is added to total tax and distributed
   */
  onFreightChargesUpdate(freightChargesData: any): void {
    // Get new values from freight modal
    const newFreightAmount = parseFloat(freightChargesData.freight_amount) || 0;
    const newFreightTaxAmount = parseFloat(freightChargesData.freight_tax_amount) || 0;

    // Calculate the difference from previous values
    const freightAmountDifference = newFreightAmount - this.previousFreightAmount;
    const freightTaxDifference = newFreightTaxAmount - this.previousFreightTaxAmount;

    // Only update if there's an actual change
    if (freightAmountDifference !== 0 || freightTaxDifference !== 0) {
      // Update freight amount
      this.model.freight = this.formatNumber(newFreightAmount);
      this.model.freight_tax_amount = newFreightTaxAmount;
      this.model.freight_charges = freightChargesData.freight_charges;

      // Update total tax with the DIFFERENCE only
      const currentTax = parseFloat(this.model.tax) || 0;
      const newTotalTax = currentTax + freightTaxDifference;
      this.model.tax = this.formatNumber(newTotalTax);

      // Store current values as previous for next comparison
      this.previousFreightAmount = newFreightAmount;
      this.previousFreightTaxAmount = newFreightTaxAmount;

      // Redistribute tax including the new freight tax difference
      this.distributeFooterTaxToItems();
      this.updateGrandTotal();
    } else {
      // No changes, just update the freight charges reference if needed
      this.model.freight_charges = freightChargesData.freight_charges;
    }
  }

  /**
   * Handle special discount change
   */
  onSpecialDiscountChange(): void {
    this.updateGrandTotal();
  }

  /**
   * Handle round off change
   */
  onRoundOffChange(): void {
    this.updateGrandTotal();
  }

  // ==================== CALCULATION METHODS ====================

  calculateTotal(item: any): number {
    return item.total || 0;
  }

  updateGrandTotal(): void {
    this.recalculateFooterTotals();
  }

  formatNumber(value: any): string {
    return value !== null && value !== undefined ? parseFloat(value).toFixed(2) : '';
  }

  getTaxRate(code: any): string {
    return this.tax_group_list?.find((item: any) => item.id == code)?.rate_percentage || '';
  }

  // onchangeTaxcode(value: any, index: number, field: string) {
  //   // Tax code change should not affect line item tax directly
  //   // Tax is managed at footer level
  //   // Just store the tax code for reference
  //   this.model.items[index]['tax_code'] = value;
  // }

  onchangeTaxcode(value: any, index: number, field: string) {
    // In delivery component, tax code change should NOT affect line item tax
    // Tax is only at footer level
    // Just store the tax code for reference
    this.model.items[index]['tax_code'] = value;
    this.model.items[index]['tax_rate'] = this.getTaxRate(value) || '0';

    // IMPORTANT: Keep tax_amount at 0 for line items
    this.model.items[index]['tax_amount'] = 0;

    // Recalculate total without tax
    const quantity = parseFloat(this.model.items[index].quantity) || 0;
    const soldPrice = parseFloat(this.model.items[index].sold_price) || 0;
    this.model.items[index].total = quantity * soldPrice;

    this.updateGrandTotal();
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
  // Tax dropdown change - same as sales order
  onFooterTaxChange(event: any): void {
    const selectedRate = parseFloat(event.target.value) || 0;
    this.selectedTaxRate = selectedRate;

    // ✅ Always recalculate tax based on the selected rate
    this.recalculateFooterTotals();
  }
  // Tax input change - same as sales order
  // Tax input change - same as sales order
  onTaxChange(event: any): void {
    let rawValue = event.target.value;

    if (typeof rawValue === 'string') {
      rawValue = rawValue.replace(/,/g, '');
      rawValue = rawValue.replace(/^0+(?=\d)/, '');
    }
    const newTotalTax = parseFloat(rawValue) || 0;

    const taxInput = event.target;
    const isManuallyEdited = taxInput && document.activeElement === taxInput;

    // Allow manual editing only for 0% tax rate
    if (this.selectedTaxRate === 0 && isManuallyEdited) {
      this.model.tax = newTotalTax;
      this.recalculateFooterTotals();
      this.model = { ...this.model };
      return;
    }

    // For other rates, recalculate from percentage
    if (this.selectedTaxRate > 0) {
      const grossAmount = parseFloat(this.model.gross_amount) || 0;
      const calculatedTax = (grossAmount * this.selectedTaxRate) / 100;
      this.model.tax = parseFloat(calculatedTax.toFixed(2));
    } else {
      this.model.tax = newTotalTax;
    }

    this.recalculateFooterTotals();
  }

  // Select text on focus - same as sales order
  selectInputText(event: any): void {
    const input = event.target as HTMLInputElement;
    input.select();
  }

  preventNegative(event: KeyboardEvent): void {
    if (event.key === '-' || event.key === '+' || event.key === 'e') event.preventDefault();
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') event.preventDefault();
  }

  checkQuantity(item: any, index: number, quantityInput: any) {
    const enteredQuantity = parseFloat(quantityInput.value) || 0;
    const currentStock = item.stock_available || 0;
    const minimumStock = item.i_minimum || 0;
    const remainingStock = currentStock - enteredQuantity;

    if (remainingStock <= minimumStock && remainingStock >= 0) {
      this.showStockAlert(item, currentStock, enteredQuantity, remainingStock, minimumStock);
    } else if (remainingStock < 0) {
      this.showOutOfStockAlert(item, currentStock, enteredQuantity);
    }

    if (enteredQuantity <= 0) {
      this.alertService.showAlert('Error', 'Quantity must be greater than 0', 'error');
      quantityInput.value = 1;
      item.quantity = 1;
      this.calculateLineTotals(index);
      this.updateGrandTotal();
      return;
    }
    if (item.quantity > item.order_quantity) {
      this.alertService.showAlert('Warning', 'Quantity should not be greater than open Quantity.', 'info');
      return;
    }
    item.quantity = enteredQuantity;
    this.calculateLineTotals(index);
    this.syncBatchSerialNeededQuantity(index);
    this.updateGrandTotal();
  }


  private recalculateDiscountsProportionally(): void {
    const validItems = this.model.items.filter(item =>
      item.item_id && item.item_id !== '' && !item.is_deleted
    );

    if (validItems.length === 0) {
      this.model.sub_total = 0;
      this.model.gross_amount = 0;
      this.model.tax = 0;
      this.model.discount = 0;
      this.model.total = 0;
      return;
    }

    // ✅ Use the exact preserved discount percentage (with full precision)
    const discountPercent = parseFloat(this.model.discount_percent) || this.preservedDiscountPercent || 0;

    let totalMRP = validItems.reduce((sum: number, item: any) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    // ✅ Calculate discount using the exact percentage with full precision
    const rawTotalDiscount = (totalMRP * discountPercent) / 100;
    const totalDiscount = Math.round(rawTotalDiscount * 100) / 100;
    this.model.discount = totalDiscount;

    // Distribute to each item
    let distributedTotal = 0;
    let lastIndex = -1;

    validItems.forEach((item: any, index: number) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      const itemMRP = mrpPrice * quantity;

      if (itemMRP > 0) {
        lastIndex = index;
        const rawDiscount = (itemMRP / totalMRP) * totalDiscount;
        let itemDiscount = Math.round(rawDiscount * 100) / 100;

        const rawSoldPrice = mrpPrice - (itemDiscount / quantity);
        const soldPrice = Math.round(Math.max(rawSoldPrice, 0) * 1000) / 1000;
        const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;

        item.discount = itemDiscount;
        item.discount_amount = itemDiscount;
        item.discount_percent = itemMRP > 0 ? Math.round((itemDiscount / itemMRP) * 10000) / 100 : 0;
        item.sold_price = soldPrice;
        item.total_after_discount = totalAfterDiscount;
        item.sub_total = totalAfterDiscount;
        item.total = totalAfterDiscount;
        item.tax_amount = 0;

        distributedTotal += itemDiscount;
      }
    });

    // Adjust last item for rounding
    if (lastIndex >= 0) {
      const roundingDiff = totalDiscount - distributedTotal;
      if (Math.abs(roundingDiff) > 0.01) {
        const lastItem = validItems[lastIndex];
        const adjustedDiscount = Math.round((parseFloat(lastItem.discount) + roundingDiff) * 100) / 100;
        const mrpPrice = parseFloat(lastItem.mrp_unit_price) || 0;
        const qty = parseFloat(lastItem.quantity) || 0;
        const itemMRP = mrpPrice * qty;

        lastItem.discount = adjustedDiscount;
        lastItem.discount_amount = adjustedDiscount;
        lastItem.discount_percent = itemMRP > 0 ? Math.round((adjustedDiscount / itemMRP) * 10000) / 100 : 0;
        const soldPrice = Math.round(Math.max((mrpPrice - (adjustedDiscount / qty)), 0) * 1000) / 1000;
        lastItem.sold_price = soldPrice;
        lastItem.total_after_discount = Math.round((qty * soldPrice) * 100) / 100;
        lastItem.sub_total = lastItem.total_after_discount;
        lastItem.total = lastItem.total_after_discount;
      }
    }

    this.recalculateFooterTotals();
  }


  /**
   * Re-sum the footer discount (amount + percent) purely from each item's
   * current discount, without touching any item's own discount or sold_price.
   * Used for item-level actions (quantity change, delete, restore, add item)
   * so manually-adjusted per-line discounts are never redistributed to
   * other rows.
   */
  // private resumFooterDiscountFromItems(): void {
  //     const validItems = this.model.items.filter((item: any) =>
  //         item.item_id && item.item_id !== '' && !item.is_deleted
  //     );

  //     if (validItems.length === 0) {
  //         this.model.discount = 0;
  //         this.model.discount_percent = 0;
  //         return;
  //     }

  //     const totalMRP = validItems.reduce((sum: number, item: any) => {
  //         const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //         const quantity = parseFloat(item.quantity) || 0;
  //         return sum + (mrpPrice * quantity);
  //     }, 0);

  //     const totalDiscount = validItems.reduce((sum: number, item: any) => {
  //         return sum + (parseFloat(item.discount_amount ?? item.discount) || 0);
  //     }, 0);

  //     this.model.discount = Math.round(totalDiscount * 100) / 100;
  //     this.model.discount_percent = totalMRP > 0
  //         ? Math.round((totalDiscount / totalMRP) * 10000) / 100
  //         : 0;
  //     this.preservedDiscountPercent = this.model.discount_percent;
  // }
  private resumFooterDiscountFromItems(): void {
    const validItems = this.model.items.filter((item: any) =>
      item.item_id && item.item_id !== '' && !item.is_deleted
    );

    if (validItems.length === 0) {
      this.model.discount = 0;
      this.model.discount_percent = 0;
      this.preservedDiscountPercent = 0;
      return;
    }

    const totalMRP = validItems.reduce((sum: number, item: any) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    const totalDiscount = validItems.reduce((sum: number, item: any) => {
      return sum + (parseFloat(item.discount_amount ?? item.discount) || 0);
    }, 0);

    this.model.discount = Math.round(totalDiscount * 100) / 100;
    this.model.discount_percent = totalMRP > 0
      ? Math.round((totalDiscount / totalMRP) * 10000) / 100
      : 0;
    this.preservedDiscountPercent = this.model.discount_percent;
  }
  /**
   * When only quantity changes on a row, keep that row's discount_amount
   * fixed and just recompute sold_price/total for the new quantity —
   * does not touch any other item.
   */
  // private recalculateSingleItemAfterQuantityChange(index: number): void {
  //   const item = this.model.items[index];
  //   const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //   const quantity = parseFloat(item.quantity) || 0;
  //   const discountAmount = parseFloat(item.discount_amount ?? item.discount) || 0;
  //   const itemMRP = mrpPrice * quantity;

  //   const soldPrice = quantity > 0
  //     ? Math.round(Math.max((itemMRP - discountAmount) / quantity, 0) * 1000) / 1000
  //     : 0;
  //   const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;

  //   item.sold_price = soldPrice;
  //   item.total_after_discount = totalAfterDiscount;
  //   item.sub_total = totalAfterDiscount;
  //   item.total = totalAfterDiscount;
  //   item.tax_amount = 0;
  // }

  private recalculateSingleItemAfterQuantityChange(index: number): void {
    const item = this.model.items[index];
    const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
    const quantity = parseFloat(item.quantity) || 0;
    const itemMRP = mrpPrice * quantity;

    // Work out the % this row currently carries. If it's missing, derive it from
    // the old discount amount, using the old quantity saved before this change.
    let discountPercent = parseFloat(item.discount_percent);
    if (isNaN(discountPercent)) {
      const oldQty = parseFloat(item.original_quantity) || quantity;
      const oldMRPTotal = mrpPrice * oldQty;
      const oldDiscount = parseFloat(item.discount_amount ?? item.discount) || 0;
      discountPercent = oldMRPTotal > 0 ? (oldDiscount / oldMRPTotal) * 100 : 0;
    }
    if (discountPercent < 0) discountPercent = 0;
    if (discountPercent > 100) discountPercent = 100;

    // Quantity is 0 or empty (user is mid-typing): don't touch the discount, just zero the totals
    if (quantity <= 0) {
      item.total_after_discount = 0;
      item.sub_total = 0;
      item.total = 0;
      item.tax_amount = 0;
      return;
    }

    // Scale the discount with the quantity, keeping the same %
    const discountAmount = Math.round(((itemMRP * discountPercent) / 100) * 100) / 100;
    const soldPrice = Math.round(Math.max((itemMRP - discountAmount) / quantity, 0) * 1000) / 1000;
    const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;

    item.discount_percent = discountPercent;
    item.discount_amount = discountAmount;
    item.discount = discountAmount;
    item.sold_price = soldPrice;
    item.total_after_discount = totalAfterDiscount;
    item.sub_total = totalAfterDiscount;
    item.total = totalAfterDiscount;
    item.tax_amount = 0;
  }

  /**
 * Keeps serialno_setup / batches_setup's needed quantity in sync whenever
 * the row's Quantity field changes. Without this, the Batch/Serial
 * Selection modal keeps showing the "Needed" value from whenever the
 * row was first loaded, even after the user edits Quantity.
 */
  private syncBatchSerialNeededQuantity(index: number): void {
    const item = this.model.items[index];
    if (!item) return;
    const newQuantity = parseFloat(item.quantity) || 0;

    if (item.manage_itemby_id == 2 && item.serialno_setup) {
      const alreadySelected = parseFloat(item.serialno_setup.total_selected_qty) || 0;
      item.serialno_setup.quantity = newQuantity;
      item.serialno_setup.total_needed = newQuantity;
      item.serialno_setup.remaining_qty = Math.max(newQuantity - alreadySelected, 0);
      item.serialno_setup.remaining_created = Math.max(newQuantity - alreadySelected, 0);
    }

    if (item.manage_itemby_id == 3 && item.batches_setup) {
      const alreadySelected = parseFloat(item.batches_setup.total_selected_qty) || 0;
      item.batches_setup.quantity = newQuantity;
      item.batches_setup.total_needed = newQuantity;
      item.batches_setup.remaining_qty = Math.max(newQuantity - alreadySelected, 0);
    }
  }


  private recalculateFooterTotals(): void {
    const validItems = this.model.items.filter(item =>
      item.item_id && item.item_id !== '' && !item.is_deleted
    );

    if (validItems.length === 0) {
      this.model.sub_total = 0;
      this.model.gross_amount = 0;
      this.model.tax = 0;
      this.model.discount = 0;
      this.model.special_discount = 0;
      this.model.special_discount_percent = 0;
      this.model.freight = 0;
      this.model.freight_tax_amount = 0;
      this.model.round_off = 0;
      this.model.total = 0;
      return;
    }

    // Total MRP
    let totalMRP = validItems.reduce((sum: number, item: any) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    this.model.sub_total = parseFloat(totalMRP.toFixed(2));

    // ✅ Use the exact discount from model (already set)
    const totalDiscount = parseFloat(this.model.discount) || 0;

    // Gross amount
    const grossAmount = totalMRP - totalDiscount;
    this.model.gross_amount = parseFloat(grossAmount.toFixed(2));

    // ✅ TAX - Handle 0% rate with manual tax value
    // let taxAmount = 0;

    // if (this.selectedTaxRate === 0 && this.model.tax > 0) {
    //   taxAmount = parseFloat(this.model.tax) || 0;
    // } else if (this.selectedTaxRate > 0 && grossAmount > 0) {
    //   taxAmount = (grossAmount * this.selectedTaxRate) / 100;
    //   this.model.tax = parseFloat(taxAmount.toFixed(2));
    // } else if (this.selectedTaxRate === 0) {
    //   this.model.tax = 0;
    //   taxAmount = 0;
    // } else {
    //   taxAmount = parseFloat(this.model.tax) || 0;
    // }
    // ✅ TAX - Handle 0% rate with manual tax value
    let taxAmount = 0;

    if (this.selectedTaxRate === 0 && this.model.tax > 0) {
      taxAmount = parseFloat(this.model.tax) || 0;
    } else if (this.selectedTaxRate > 0 && grossAmount > 0) {
      taxAmount = (grossAmount * this.selectedTaxRate) / 100;
      this.model.tax = parseFloat(taxAmount.toFixed(2));
    } else if (this.selectedTaxRate === 0) {
      this.model.tax = 0;
      taxAmount = 0;
    } else {
      taxAmount = parseFloat(this.model.tax) || 0;
    }
    // Total
    const freight = parseFloat(this.model.freight) || 0;
    const specialDiscount = parseFloat(this.model.special_discount) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;
    const total = grossAmount - specialDiscount + freight + taxAmount + roundOff;
    this.model.total = parseFloat(total.toFixed(2));
  }

  trackByIndex(index: number, item: any): number {
    return index;
  }

  async showOutOfStockAlert(item: any, currentStock: number, enteredQuantity: number) {
    await this.alertService.showAlert('Insufficient Stock',
      `Insufficient Stock for ${item.item_name} (${item.item_no})!\nAvailable: ${currentStock}\nOrdered: ${enteredQuantity}\nShortage: ${enteredQuantity - currentStock}`, 'error');
    this.calculateLineTotals(this.model.items.indexOf(item));
    this.updateGrandTotal();
  }

  async showStockAlert(item: any, currentStock: number, enteredQuantity: number, remainingStock: number, minimumStock: number) {
    let alertType: 'warning' | 'error' = 'warning';
    let alertTitle = 'Stock Alert';
    let alertMessage = '';

    if (remainingStock <= 0) {
      alertType = 'error';
      alertTitle = 'Stock Depletion Alert';
      alertMessage = `CRITICAL: ${item.item_name} will be OUT OF STOCK!\nStock: ${currentStock}\nOrder: ${enteredQuantity}\nRemaining: ${remainingStock}\nMin Level: ${minimumStock}`;
    } else if (remainingStock <= minimumStock * 0.5) {
      alertType = 'error';
      alertTitle = 'Critical Stock Alert';
      alertMessage = `CRITICAL: ${item.item_name} stock will be very low!\nStock: ${currentStock}\nOrder: ${enteredQuantity}\nRemaining: ${remainingStock}\nMin Level: ${minimumStock}`;
    } else {
      alertMessage = `Stock Alert for ${item.item_name}\nStock: ${currentStock}\nOrder: ${enteredQuantity}\nRemaining: ${remainingStock}\nMin Level: ${minimumStock}`;
    }
    await this.alertService.showAlert(alertTitle, alertMessage, alertType);
  }


  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(data => {
        if (data.data != '') this.model.delivery_no = data.data;
        else {
          this.model.delivery_no = '';
          this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
        }
      });
  }

  getItemData(item_id: number) {
    this.apiService.get('salesdelivery/' + item_id).subscribe(async (data) => {
      this.model = data.data;
      this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
      this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
      this.model.discount = this.formatNumber(this.model.discount || 0);
      this.model.tax = this.formatNumber(this.model.tax || 0);
      this.model.freight = this.formatNumber(this.model.freight || 0);
      this.model.round_off = this.formatNumber(this.model.round_off || 0);
      this.model.total = this.formatNumber(this.model.total || 0);
      this.previousFreightTaxAmount = this.model.freight_tax_amount || 0;
      this.previousFreightAmount = this.model.freight || 0;
      if (this.model.sales_emp_id && this.sales_emp_list) {
        const found = this.sales_emp_list.find((emp: any) => emp.id == this.model.sales_emp_id);
        if (found) {
          this.selectedSalesEmployee = found;
          this.sales_emp_display_name = found.name;
        }
      }

      this.model.items = this.model.items.map((item: any) => ({
        ...item,
        warehouse_id: item.warehouse_id,
        selected_warehouse_stock: item.selected_warehouse_stock || 0,
        selected_warehouse_name: item.selected_warehouse_name || '',
        stock_available: item.stock_available || 0,
        warehouse_stocks: item.warehouse_stocks || [],
        sold_price: item.sold_price || 0,
        total_after_discount: item.total_after_discount || 0,
        tax_amount: item.tax_amount || 0,
        original_quantity: parseFloat(item.quantity) || 0
      }));

      this.initializeWarehouseStockForItems();
      if (this.model.payment_term_id) this.calculateDueDate();
      this.addInput('');
      this.initializeContextMenus();
      this.model = { ...this.model };
    });
  }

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
      this.company_list = dataList?.company_list;
      this.userbranch_list = dataList?.userbranch_list;
      this.cost_heads_list = dataList?.cost_heads_list;
      this.branchshowroom_list = dataList?.branchshowroom_list;
      this.setDefaultCurrencyIfNeeded();
      this.initializeDefaultSalesEmployee();
    });
  }

  setDefaultCurrencyIfNeeded() {
    const hasValidCurrency = this.model.currency_id && this.currency_list?.some((c: any) => c.id == this.model.currency_id);
    if (!hasValidCurrency && this.currency_list?.length) {
      const defaultCurrencyId = this.getDefaultCurrencyId();
      if (defaultCurrencyId) {
        const defaultCurrency = this.currency_list.find((c: any) => c.id == defaultCurrencyId);
        if (defaultCurrency) {
          this.model.currency_id = defaultCurrencyId;
          this.model.exchange_rate = 1; // local currency → itself, always 1, no DB lookup needed
        } else this.model.currency_id = this.currency_list[0]?.id;
      } else this.model.currency_id = this.currency_list[0]?.id;
    }
  }

  // getExchangeRate() {
  //   this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.delivery_date)
  //     .subscribe(rate => this.model.exchange_rate = rate);
  // }
  private exchangeRateRequestId = 0;

  getExchangeRate() {
    const requestId = ++this.exchangeRateRequestId;
    this.exchangeRateService.getConvertRate(
      this.model.currency_id,
      this.model.delivery_date,
      () => this.getExchangeRate()   // re-fetch once a new rate is saved via the "Add Exchange Rate" modal
    ).subscribe({
      next: (rate) => {
        if (requestId !== this.exchangeRateRequestId) return;
        this.model.exchange_rate = rate;
      },
      error: () => { }
    });
  }

  onCurrencyChange(currencyId: number) {
    const localCurrencyId = this.getDefaultCurrencyId();
    if (currencyId && localCurrencyId && +currencyId === +localCurrencyId) {
      this.model.exchange_rate = 1;
      return;
    }
    if (currencyId && this.model.delivery_date) this.getExchangeRate();
  }

    /**
   * After copying from a Sales Order: if manual tax was copied, reduce it
   * to the tax still not collected in earlier deliveries of that order.
   */
  private applyRemainingOrderTax(orderId: any): void {
    const currentTax = parseFloat(this.model.tax) || 0;
    if (this.selectedTaxRate !== 0 || currentTax <= 0 || !orderId) return;

    this.apiService.post('salesdelivery/check-order-tax', {
      order_ids: [orderId],
      delivery_id: this.model.id || null
    }).subscribe({
      next: (res: any) => {
        if (res?.status !== 'success') return;
        const remaining = Math.max(
          Math.round((res.data || []).reduce((s: number, r: any) => s + (parseFloat(r.remaining_tax) || 0), 0) * 100) / 100, 0
        );
        if (currentTax > remaining + 0.01) {
          this.model.tax = remaining;
          this.recalculateFooterTotals();
          this.model = { ...this.model };
          this.toastr.info(
            `Tax adjusted to ${remaining.toFixed(2)} (remaining, not yet collected in earlier deliveries).`,
            'Tax Adjusted'
          );
        }
      },
      error: (err) => console.error('Remaining tax check failed:', err)
    });
  }

  getFindItemData(item_id: number, type: string) {
    this.apiService.post('salesorder', { orderId: item_id }).subscribe({
      next: (data) => {
        const parentData = data.parentData;
        const res = data.data;
        const document_no = data.doc_no;

        // Copy header fields
        this.model.location_id = parentData.location_id;
        this.model.contact_person_id = parentData.contact_person_id;
        this.model.customer_ref_no = parentData.customer_ref_no;
        this.model.customer_order_no = parentData.customer_order_no;
        this.model.payment_term_id = parentData.payment_term_id;
        this.model.branch_id = parentData.branch_id;
        this.model.branch_showroom_id = parentData.branch_showroom_id;
        this.model.narration = parentData.narration;
        this.model.due_date = parentData.due_date;
        this.model.sales_type = parentData.sales_type || 'Sales';
        this.model.project_name = parentData.project_name;
        this.model.bp_project_id = parentData.bp_project_id;
        this.model.bp_project = parentData.bp_project;
        this.model.sales_emp_id = parentData.sales_emp_id;
        // ✅ Sync the display name / selected object with the copied sales_emp_id
        if (parentData.sales_emp_id && this.sales_emp_list?.length) {
          const matchedEmp = this.sales_emp_list.find((emp: any) => emp.id == parentData.sales_emp_id);
          if (matchedEmp) {
            this.selectedSalesEmployee = matchedEmp;
            this.sales_emp_display_name = matchedEmp.name;
          } else {
            // Sales order's employee isn't in the current dropdown list — clear stale display
            this.selectedSalesEmployee = null;
            this.sales_emp_display_name = '';
          }
        } else {
          this.model.sales_emp_id = '';
          this.selectedSalesEmployee = null;
          this.sales_emp_display_name = '';
        }
        this.model.customer = parentData.customer;
        this.model.customer_id = parentData.customer_id;
        this.model.name = parentData.name;

        this.model.freight = this.formatNumber(parentData.freight || 0);
        this.model.freight_charges = parentData.freight_charges || [];
        this.model.freight_tax_amount = parentData.freight_tax_amount || 0;
        this.previousFreightAmount = parseFloat(this.model.freight) || 0;
        this.previousFreightTaxAmount = parseFloat(this.model.freight_tax_amount) || 0;


        this.model.motor_warranty = parentData.motor_warranty;
        this.model.other_parts_warranty = parentData.other_parts_warranty;
        this.model.consumable_warranty = parentData.consumable_warranty;

        // ✅ COPY DISCOUNT PERCENTAGE EXACTLY FROM SALES ORDER
        const discountPercent = parseFloat(parentData.discount_percent) || 0;
        this.model.discount_percent = discountPercent; // Keep as is with full precision
        this.preservedDiscountPercent = discountPercent;

        // ✅ COPY EXACT DISCOUNT AMOUNT FROM SALES ORDER - THIS IS THE KEY!
        // Use the exact total discount from parentData to avoid rounding differences
        // const exactTotalDiscount = parseFloat(parentData.discount) || 0;
        // this.model.discount = exactTotalDiscount;

        // ✅ COPY TAX RATE AND TAX VALUE
        let taxRateFromOrder = 0;
        let taxValueFromOrder = parseFloat(parentData.tax) || 0;

        if (parentData.tax_rate_id !== null && parentData.tax_rate_id !== undefined) {
          const matchingRate = this.tax_rates_list?.find(t => t.id == parentData.tax_rate_id);
          if (matchingRate) {
            taxRateFromOrder = matchingRate.rate;
          }
        } else if (parentData.tax && parentData.gross_amount && parseFloat(parentData.gross_amount) > 0) {
          const calculatedRate = (parseFloat(parentData.tax) / parseFloat(parentData.gross_amount)) * 100;
          const matchingRate = this.tax_rates_list?.find(t => Math.abs(t.rate - calculatedRate) < 0.5);
          if (matchingRate) {
            taxRateFromOrder = matchingRate.rate;
          }
        }

        // If tax_rate_id is 0, preserve manual tax value
        if (parentData.tax_rate_id === 0 || parentData.tax_rate_id === '0') {
          this.selectedTaxRate = 0;
          this.model.tax = taxValueFromOrder;
        } else {
          this.selectedTaxRate = taxRateFromOrder;
          // If tax rate > 0, recalculate tax based on gross amount
          if (taxRateFromOrder > 0) {
            // Will be recalculated in recalculateFooterTotals
          }
        }

        // Filter open items
        const openItems = res.filter((item: any) => {
          const status = item.delivery_status;
          return status !== 2 && status !== '2';
        });

        if (openItems.length === 0) {
          this.alertService.showAlert('Warning', 'All items already delivered.', 'warning');
          return;
        }

        const nilTaxCodeId = this.getNilTaxCodeId();

        // Calculate total MRP with full precision
        let totalMRP = 0;
        // const itemsWithPrices = openItems.map((item: any) => {
        //   const quantity = parseFloat(item.remaining_qty) || parseFloat(item.quantity) || 1;
        //   const mrpPrice = parseFloat(item.mrp_unit_price) || parseFloat(item.unit_price) || 0;
        //   const itemMRP = mrpPrice * quantity;
        //   totalMRP += itemMRP;
        //   return { ...item, quantity, mrpPrice, itemMRP };
        // });
        const itemsWithPrices = openItems.map((item: any) => {
          // const quantity = parseFloat(item.remaining_qty) || parseFloat(item.quantity) || 1;
          const quantity = (item.delivery_remaining_qty !== null && item.delivery_remaining_qty !== undefined)
            ? parseFloat(item.delivery_remaining_qty)
            : parseFloat(item.quantity) || 1;
          const mrpPrice = parseFloat(item.mrp_unit_price) || parseFloat(item.unit_price) || 0;
          // ✅ Use the sales order's own sold_price directly — never recompute it
          const soldPrice = parseFloat(item.sold_price) || mrpPrice;
          const itemMRP = mrpPrice * quantity;
          totalMRP += itemMRP;
          return { ...item, quantity, mrpPrice, soldPrice, itemMRP };
        });
        // ✅ DISTRIBUTE the EXACT discount amount proportionally to items
        // This ensures the total matches the sales order exactly
        let distributedTotal = 0;
        let lastIndex = -1;
        const mappedItems = itemsWithPrices.map((item: any) => {
          const quantity = item.quantity;
          const mrpPrice = item.mrpPrice;
          const soldPrice = item.soldPrice;

          const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;
          const itemDiscountAmount = Math.round(((mrpPrice - soldPrice) * quantity) * 100) / 100;
          const itemMRPTotal = mrpPrice * quantity;
          const itemDiscountPercent = itemMRPTotal > 0
            ? Math.round(((itemDiscountAmount / itemMRPTotal) * 100) * 10000) / 10000
            : 0;

          let warehouseId = item.warehouse_id;

          // Build the FULL warehouse list for this item's dropdown (same behaviour
          // as the Sales Order screen) — every warehouse in the system, with real
          // stock numbers wherever this item's own stock breakdown has them, and
          // 0 for every other warehouse. This never filters warehouses out.
          const itemsOwnStocks: any[] = item.warehouse_stocks || [];
          let warehouseStocksForItem = (this.warehouse_list || []).map((wh: any) => {
            const stockData = itemsOwnStocks.find((s: any) => s.warehouse_id == wh.id);
            return {
              warehouse_id: wh.id,
              warehouse_name: wh.name,
              warehouse_code: wh.code,
              stock_available: stockData ? (stockData.stock_available || 0) : 0
            };
          });

          // Fallback in the rare case warehouse_list isn't populated yet — use
          // whatever the item already had rather than an empty dropdown.
          if (warehouseStocksForItem.length === 0 && itemsOwnStocks.length > 0) {
            warehouseStocksForItem = itemsOwnStocks;
          }

          if (!warehouseId && warehouseStocksForItem.length > 0) {
            // Only reached when the order item had no warehouse at all.
            warehouseId = warehouseStocksForItem[0].warehouse_id;
          }

          const stockData = warehouseStocksForItem.find((s: any) => s.warehouse_id == warehouseId);
          const selectedStock = stockData ? (stockData.stock_available || 0) : 0;
          const selectedName = stockData ? stockData.warehouse_name : (item.warehouse_name || 'Unknown');
          const warehouseCode = stockData ? stockData.warehouse_code : (item.warehouse_code || '');

          return {
            ...item,
            base_type: "Orders",
            base_id: item.order_id,
            base_line_id: item.id,
            id: '',
            quantity: quantity,
            order_status: item.remaining_qty == item.quantity ? 2 : 1,
            stock_available: item.stock_available || 0,
            order_quantity: item.order_quantity || item.quantity,
            item_id: item.item_id,
            unit_price: mrpPrice,
            mrp_unit_price: mrpPrice,
            selling_price: item.selling_price,
            approval_price: item.approval_price,
            dealer_price: item.dealer_price,
            sold_price: soldPrice,                      // ✅ exact value from sales order
            discount: itemDiscountAmount,
            discount_percent: itemDiscountPercent,
            discount_amount: itemDiscountAmount,
            total_after_discount: totalAfterDiscount,
            tax_code: this.getNilTaxCodeId(),
            tax_rate: '0',
            tax_amount: 0,
            total: totalAfterDiscount,
            sub_total: totalAfterDiscount,
            warehouse_id: warehouseId,
            warehouse_code: warehouseCode,
            warehouse_name: selectedName,
            warehouse_stocks: warehouseStocksForItem,
            selected_warehouse_stock: selectedStock,
            selected_warehouse_name: selectedName,
            manage_itemby_id: item.manage_itemby_id,
            item_name: item.item_name,
            item_no: item.item_no,
            remarks: item.remarks || '',
            cost_center_id: item.cost_center_id,
            project_details: item.project_details || '',
            mailestone: item.mailestone || '',
            cost_head_1: item.cost_head_1,
            cost_head_2: item.cost_head_2,
            cost_head_3: item.cost_head_3,
            cost_head_4: item.cost_head_4,
            cost_head_5: item.cost_head_5,
            cost_head_1_type: item.cost_head_1_type,
            cost_head_2_type: item.cost_head_2_type,
            cost_head_3_type: item.cost_head_3_type,
            cost_head_4_type: item.cost_head_4_type,
            cost_head_5_type: item.cost_head_5_type,
            cost_head_1_code: item.cost_head_1_code,
            cost_head_2_code: item.cost_head_2_code,
            cost_head_3_code: item.cost_head_3_code,
            cost_head_4_code: item.cost_head_4_code,
            cost_head_5_code: item.cost_head_5_code,
            motor_warranty: item.motor_warranty,
            other_parts_warranty: item.other_parts_warranty,
          };
        });

        // ✅ Derive the footer discount from the actual line items (no separate redistribution)
        const actualTotalDiscount = mappedItems.reduce((sum, i) => sum + (parseFloat(i.discount) || 0), 0);
        this.model.discount = Math.round(actualTotalDiscount * 100) / 100;
        this.model.discount_percent = totalMRP > 0
          ? Math.round((actualTotalDiscount / totalMRP) * 10000) / 100
          : 0;
        this.preservedDiscountPercent = this.model.discount_percent;

        this.model.items = mappedItems;
        // Setup serial/batch for managed items with correct warehouse info
        this.model.items.forEach((item: any) => {
          if (item.manage_itemby_id == 2) {
            item.serialno_setup = {
              doc_no: document_no,
              item_id: item.item_id,
              item_name: item.item_name,
              item_no: item.item_no,
              remaining_created: parseFloat(item.quantity) || 1,
              total_created: 0,
              warehouse_id: item.warehouse_id,
              warehouse_code: item.warehouse_code || '',
              warehouse_name: item.warehouse_name || '',
              total_needed: parseFloat(item.quantity) || 1,
              quantity: parseFloat(item.quantity) || 1,
              total_selected_qty: 0,
              remaining_qty: parseFloat(item.quantity) || 1,
              unit_price: item.unit_price,
              createdBatches: []
            };
          } else if (item.manage_itemby_id == 3) {
            item.batches_setup = {
              doc_no: document_no,
              item_id: item.item_id,
              item_name: item.item_name,
              item_no: item.item_no,
              warehouse_id: item.warehouse_id,
              warehouse_code: item.warehouse_code || '',
              warehouse_name: item.warehouse_name || '',
              remaining_created: 1,
              total_created: 0,
              quantity: parseFloat(item.quantity) || 1,
              total_selected_qty: 0,
              remaining_qty: parseFloat(item.quantity) || 1,
              total_needed: parseFloat(item.quantity) || 1,
              unit_price: item.unit_price,
              createdBatches: []
            };
          }
        });

        // Recalculate footer with exact values
        this.recalculateFooterTotals();
        this.initializeWarehouseStockForItems();
        this.applyRemainingOrderTax(item_id);
        this.model.remarks = `Based on Sales Order ${document_no}.\n`;
        this.model = { ...this.model };
        this.loadingService.hide();
      },
      error: (err) => {
        console.error('Error loading sales order for copy:', err);
        this.loadingService.hide();
        this.toastr.error('Failed to load Sales Order data for copy.', 'Error');
      }
    });
  }

  /**
   * Recalculate ONLY the Total MRP Price (sub_total) from items
   * Preserve all other footer values (discount, tax, total, etc.)
   */
  private recalculateSubTotalOnly(): void {
    // Calculate Total MRP Price = sum of MRP × Quantity for all items
    let subTotalMRP = this.model.items.reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    // ✅ Round to 2 decimal places
    this.model.sub_total = parseFloat(subTotalMRP.toFixed(2));

    console.log('Recalculated Total MRP Price:', this.model.sub_total);
  }

  // async saveFormsubmit(f: NgForm) {
  //    this.syncWarehouseIdWithItem();

  //   if (!this.model.sales_emp_id && this.login_user?.id) this.model.sales_emp_id = this.login_user.id;
  //   if (this.isProcessingSave) return;
  //   this.isProcessingSave = true;

  //   try {
  //     const dataModel = this.model;
  //     const itemId = dataModel.id;
  //     const parent_id = " " + this.model.delivery_no;

  //     if (!this.validateWarehouseSelection()) { this.isProcessingSave = false; return; }


  //     const stockErrors = [];
  //     for (const item of this.model.items) {
  //       if (item.item_id && item.item_id !== '' && item.warehouse_id) {
  //         const requestedQty = parseFloat(item.quantity) || 0;
  //         const availableStock = parseFloat(item.selected_warehouse_stock) || 0;

  //         if (requestedQty > availableStock) {
  //           stockErrors.push(`${item.item_name}: Requested ${requestedQty}, Available ${availableStock}`);
  //         }
  //       }
  //     }

  //     if (stockErrors.length) {
  //       this.alertService.showAlert('Stock Validation Failed', stockErrors.join('\n'), 'error');
  //       this.isProcessingSave = false;
  //       return;
  //     }

  //     const itemsData = this.model.items.filter((i: any) => i.item_id && i.item_id !== '');
  //     if (!itemsData.length) { this.alertService.showAlert("Warning!", "Items cannot be empty.", "warning"); this.isProcessingSave = false; return; }
  //     if (this.model.items.some((i: any) => i.item_id !== '' && !i.quantity)) { this.alertService.showAlert("Warning!", "Quantity is required.", "warning"); this.isProcessingSave = false; return; }
  //     if (this.model.items.some((i: any) => i.item_id !== '' && !i.warehouse_id)) { this.alertService.showAlert("Warning!", "Warehouse is required.", "warning"); this.isProcessingSave = false; return; }

  //     if (!await this.showWarehouseConfirmation()) { this.isProcessingSave = false; return; }

  //     const serialnoSetupItems = this.model.items.filter((i: any) => i.manage_itemby_id == 2).map((i: any) => i.serialno_setup);
  //     const batchesSetupItems = this.model.items.filter((i: any) => i.manage_itemby_id == 3).map((i: any) => i.batches_setup);
  //     const hasPendingSerial = serialnoSetupItems.some((i: any) => i?.remaining_qty > 0);
  //     const hasPendingBatch = batchesSetupItems.some((i: any) => i?.remaining_qty > 0);

  //     if (hasPendingSerial || hasPendingBatch) {
  //       await this.processBatchSerialSelections(parent_id, serialnoSetupItems, batchesSetupItems, dataModel, itemId);
  //     } else {
  //       await this.showSaveConfirmationAndSave(dataModel, itemId);
  //     }
  //   } catch (error) {
  //     console.error('Save error:', error);
  //     this.isProcessingSave = false;
  //   }
  // }


  async saveFormsubmit(f: NgForm) {
    this.syncWarehouseIdWithItem();

    // --- ACCOUNTS RECEIVABLE VALIDATION ---
    if (this.model.customer_id && !this.model.customer?.accounts_receivable_id) {
      // If the user already picked an Accounts Receivable in the inline field,
      // update the Business Partner first, then continue with the normal save flow.
      if (this.customer_accounts_receivable_id) {
        this.updateCustomerAccountsReceivable(
          this.model.customer_id,
          this.customer_accounts_receivable_id,
          () => {
            this.model.customer.accounts_receivable_id = this.customer_accounts_receivable_id;
            this.model.customer.accounts_receivable_no = this.customer_accounts_receivable_no;
            this.model.customer.accounts_receivable_name = this.customer_accounts_receivable_name;
            this.proceedWithSave(f);
          }
        );
        return;
      }

      this.alertService.showAlert(
        "Warning!",
        `Accounts Receivable account is not set for "${this.model.customer?.name || this.model.name}". Please update it in the Business Partner master before saving this delivery.`,
        "warning"
      );
      return;
    }

    // Continue with normal save flow
    this.proceedWithSave(f);
  }

  private proceedWithSave(f: NgForm) {
    if (!this.model.sales_emp_id && this.login_user?.id) {
      this.model.sales_emp_id = this.login_user.id;
    }
    if (this.isProcessingSave) return;
    this.isProcessingSave = true;

    try {
      const dataModel = this.model;
      const itemId = dataModel.id;
      const parent_id = " " + this.model.delivery_no;

      if (!this.validateWarehouseSelection()) {
        this.isProcessingSave = false;
        return;
      }

      // Stock validation
      const stockErrors = [];
      for (const item of this.model.items) {
        if (item.item_id && item.item_id !== '' && item.warehouse_id) {
          const requestedQty = parseFloat(item.quantity) || 0;
          const availableStock = parseFloat(item.selected_warehouse_stock) || 0;
          // If this line was already saved before (has an id), its original quantity
          // is already reserved/deducted for this document — add it back so editing
          // without increasing quantity doesn't falsely fail.
          const alreadyReserved = item.id ? (parseFloat(item.original_quantity) || 0) : 0;
          const netAvailable = availableStock + alreadyReserved;
          if (requestedQty > netAvailable) {
            stockErrors.push(`${item.item_name}: Requested ${requestedQty}, Available ${netAvailable}`);
          }
        }
      }

      if (stockErrors.length) {
        this.alertService.showAlert('Stock Validation Failed', stockErrors.join('\n'), 'error');
        this.isProcessingSave = false;
        return;
      }

      const itemsData = this.model.items.filter((i: any) => i.item_id && i.item_id !== '');
      if (!itemsData.length) {
        this.alertService.showAlert("Warning!", "Items cannot be empty.", "warning");
        this.isProcessingSave = false;
        return;
      }
      if (this.model.items.some((i: any) => i.item_id !== '' && !i.quantity)) {
        this.alertService.showAlert("Warning!", "Quantity is required.", "warning");
        this.isProcessingSave = false;
        return;
      }
      if (this.model.items.some((i: any) => i.item_id !== '' && !i.warehouse_id)) {
        this.alertService.showAlert("Warning!", "Warehouse is required.", "warning");
        this.isProcessingSave = false;
        return;
      }

      this.showWarehouseConfirmation().then(async (confirmed) => {
        if (!confirmed) {
          this.isProcessingSave = false;
          return;
        }

        // ✅ NEW: manual tax confirmation
        const taxConfirmed = await this.confirmManualTaxAmount();
        if (!taxConfirmed) {
          this.isProcessingSave = false;
          return;
        }

        const serialnoSetupItems = this.model.items.filter((i: any) => i.manage_itemby_id == 2).map((i: any) => i.serialno_setup);
        // ... rest stays exactly the same
        const batchesSetupItems = this.model.items.filter((i: any) => i.manage_itemby_id == 3).map((i: any) => i.batches_setup);
        const hasPendingSerial = serialnoSetupItems.some((i: any) => i?.remaining_qty > 0);
        const hasPendingBatch = batchesSetupItems.some((i: any) => i?.remaining_qty > 0);

        if (hasPendingSerial || hasPendingBatch) {
          this.processBatchSerialSelections(parent_id, serialnoSetupItems, batchesSetupItems, dataModel, itemId);
        } else {
          this.showSaveConfirmationAndSave(dataModel, itemId);
        }
      });
    } catch (error) {
      console.error('Save error:', error);
      this.isProcessingSave = false;
    }
  }

  // private async processBatchSerialSelections(parent_id: string, serialItems: any[], batchItems: any[], dataModel: any, itemId: any) {
  //   serialItems.forEach((i: any) => i.is_selected = false);
  //   const serialIdx = serialItems.findIndex((i: any) => i?.remaining_qty != 0);
  //   if (serialIdx !== -1) serialItems[serialIdx].is_selected = true;

  //   batchItems.forEach((i: any) => i.is_selected = false);
  //   if (batchItems.length) batchItems[0].is_selected = true;

  //   const updatedSerial = serialItems.map((i: any) => ({ ...i, doc_no: parent_id, is_selected: false }));
  //   const updatedBatch = batchItems.map((i: any) => ({ ...i, doc_no: parent_id, is_selected: false }));
  //   const totalSerialRemaining = serialItems.reduce((sum, i) => sum + (i?.remaining_qty || 0), 0);
  //   const totalBatchRemaining = batchItems.reduce((sum, i) => sum + (i?.remaining_qty || 0), 0);

  //   if (totalSerialRemaining > 0) this.openSerialNoSetupModal(updatedSerial, parent_id, dataModel, itemId);
  //   else if (totalBatchRemaining > 0) this.openBatchesSetupModal(updatedBatch, parent_id, dataModel, itemId);
  //   else await this.showSaveConfirmationAndSave(dataModel, itemId);
  // }

  private async processBatchSerialSelections(parent_id: string, serialItems: any[], batchItems: any[], dataModel: any, itemId: any) {
    // ✅ Get the selected warehouse_id from the actual item
    serialItems.forEach((serialItem: any) => {
      const actualItem = this.model.items.find((i: any) => i.item_id === serialItem.item_id);
      if (actualItem && actualItem.warehouse_id) {
        serialItem.warehouse_id = actualItem.warehouse_id;
        serialItem.warehouse_code = actualItem.warehouse_code || '';
        serialItem.warehouse_name = actualItem.warehouse_name || '';
      }
    });

    batchItems.forEach((batchItem: any) => {
      const actualItem = this.model.items.find((i: any) => i.item_id === batchItem.item_id);
      if (actualItem && actualItem.warehouse_id) {
        batchItem.warehouse_id = actualItem.warehouse_id;
        batchItem.warehouse_code = actualItem.warehouse_code || '';
        batchItem.warehouse_name = actualItem.warehouse_name || '';
        console.log(`✅ Batch item ${batchItem.item_name} using warehouse: ${batchItem.warehouse_id}`);
      }
    });
    serialItems.forEach((i: any) => i.is_selected = false);
    const serialIdx = serialItems.findIndex((i: any) => i?.remaining_qty != 0);
    if (serialIdx !== -1) serialItems[serialIdx].is_selected = true;

    batchItems.forEach((i: any) => i.is_selected = false);
    if (batchItems.length) batchItems[0].is_selected = true;

    const updatedSerial = serialItems.map((i: any) => ({ ...i, doc_no: parent_id, is_selected: false }));
    const updatedBatch = batchItems.map((i: any) => ({ ...i, doc_no: parent_id, is_selected: false }));
    const totalSerialRemaining = serialItems.reduce((sum, i) => sum + (i?.remaining_qty || 0), 0);
    const totalBatchRemaining = batchItems.reduce((sum, i) => sum + (i?.remaining_qty || 0), 0);

    if (totalSerialRemaining > 0) this.openSerialNoSetupModal(updatedSerial, parent_id, dataModel, itemId);
    else if (totalBatchRemaining > 0) this.openBatchesSetupModal(updatedBatch, parent_id, dataModel, itemId);
    else await this.showSaveConfirmationAndSave(dataModel, itemId);
  }

  /**
   * Ensures that the warehouse_id in serialno_setup and batches_setup
   * is always in sync with the item's selected warehouse_id
   */
  private syncWarehouseIdWithItem(): void {
    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '') {
        // Skip if no warehouse_id is set
        if (!item.warehouse_id) return;

        // Sync serialno_setup
        if (item.manage_itemby_id == 2 && item.serialno_setup) {
          if (item.serialno_setup.warehouse_id !== item.warehouse_id) {
            console.log(`🔄 Syncing warehouse for serial item: ${item.item_name}`, {
              old: item.serialno_setup.warehouse_id,
              new: item.warehouse_id
            });
            item.serialno_setup.warehouse_id = item.warehouse_id;
            item.serialno_setup.warehouse_code = item.warehouse_code || '';
            item.serialno_setup.warehouse_name = item.warehouse_name || '';
          }
        }

        // Sync batches_setup
        if (item.manage_itemby_id == 3 && item.batches_setup) {
          if (item.batches_setup.warehouse_id !== item.warehouse_id) {
            console.log(`🔄 Syncing warehouse for batch item: ${item.item_name}`, {
              old: item.batches_setup.warehouse_id,
              new: item.warehouse_id
            });
            item.batches_setup.warehouse_id = item.warehouse_id;
            item.batches_setup.warehouse_code = item.warehouse_code || '';
            item.batches_setup.warehouse_name = item.warehouse_name || '';
          }
        }
      }
    });
  }

  private async showSaveConfirmationAndSave(dataModel: any, itemId: any) {
    const result = await this.alertService.showConfirm('Are you sure?', 'You cannot change this document after it is saved. Continue?');
    if (result.isConfirmed) {
      this.model._warehouseConfirmed = true;
      if (!itemId) this.saveItem(dataModel);
      else this.updateItem(dataModel);
    }
    this.isProcessingSave = false;
  }

  saveItem(model: any) {
    if (!model.sales_emp_id && this.login_user?.id) model.sales_emp_id = this.login_user.id;
    this.apiService.post('salesdelivery/add', model).subscribe({
      next: (data) => {
        if (data.status == "success") {
          this.toastr.success(data.message, 'Success');
          // this.tabService.back('sales/orders', 24);    // for moving to sales order after save 
          this.masterService.setSdeliveryDataList(data.data);
          FinditemComponent.clearCache();
          this.back();
        } else this.toastr.error(data.message, 'Error');
        this.isProcessingSave = false;
      },
      error: (err) => { console.error(err); this.toastr.error('Error saving record', 'Error'); this.isProcessingSave = false; }
    });
  }

  ViewRevision(document_id: any) {
    const modalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(ViewLogsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = document_id;
    modalRef.componentInstance.document_type = "sales_delivery";
  }

  updateItem(model: any) {
    this.loadingService.show();
    const revisionsitemsData = (this.model.items || []).filter((existingItem: any) =>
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
    const updateData = { ...model, items_to_delete: this.itemsToDelete };
    this.apiService.post('salesdelivery/update/' + model.id, updateData).subscribe({
      next: (data) => {
        if (data.status == "success") {
          this.model.items = this.model.items.filter((item: any) => !item.is_deleted || !this.itemsToDelete.includes(item.id));
          this.itemsToDelete = [];
          this.toastr.success(data.message, 'Success');
          this.masterService.setSdeliveryDataList(data.data);
          FinditemComponent.clearCache();
          this.back();
        } else this.toastr.error(data.message, 'Error');
        this.isProcessingSave = false;
      },
      error: (err) => { console.error(err); this.toastr.error('Error updating record', 'Error'); this.isProcessingSave = false; },
      complete: () => this.loadingService.hide()
    });
  }



  openAddModal(type: string, index: any = ''): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;

    if (type == "customer") {
      modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Customer";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        const prevCurrency = this.model.currency_id;
        this.model.customer = item;
        this.model.customer_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        if (item.currency_id) { this.model.currency_id = item.currency_id; this.bp_currency_id = item.currency_id; }
        this.model.sales_emp_id = item.sales_emp_id;
        this.model.tax_applicable = item.tax_applicable;
        if (prevCurrency !== this.model.currency_id) this.getExchangeRate();
        this.setDefaultContactPerson();
        if (!item.accounts_receivable_id) {
          this.alertService.showAlert(
            "Warning!",
            `Accounts Receivable account is not set for "${item.name}". Please update it in the Business Partner master before saving this delivery.`,
            "warning"
          );
        }
        this.autoFillFromCustomerBP(item.id);
        modalRef.close();
      });
    } else if (type == "payment_terms") {
      modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    } else if (type == "bp_project") {
      modalRef = this.mService.open(FindbppComponent, { keyboard: false, size: 'lg' });
      modalRef.componentInstance.selectedWarehouse.subscribe((project: any) => {
        this.model.bp_project = project;
        this.model.bp_project_id = project.id;
        this.model.project_name = project.name;
        modalRef.close();
      });
    } else if (type == "sales_emp") {
      modalRef = this.mService.open(FindempComponent, { keyboard: false, size: 'xl' });
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (item?.id) {
          this.selectedSalesEmployee = item;
          this.model.sales_emp_id = item.id;
          this.sales_emp_display_name = item.name;
          if (this.ngForm?.controls['sales_emp_id']) this.ngForm.controls['sales_emp_id'].updateValueAndValidity();
        }
        modalRef.close();
      });
    } else if (type == "items") {
      this.updateExistingItemsTaxCode();
      this.modalService.selectMultipleItems(this, 2, '', this.model.tax_applicable);
    } else if (type == "orders") {
      modalRef = this.mService.open(FindorderComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((selected: any) => this.getFindItemData(selected, 'orders'));
    } else if (type == "freight_charges") {
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.module_type = 'sales';
      modalRef.componentInstance.existing_freight_total = parseFloat(this.model.freight) || 0;
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        this.onFreightChargesUpdate(item);
      });
    } else if (type == "accounts_receivable") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.customer_accounts_receivable_id = item.id;
        this.customer_accounts_receivable_no = item.account_no;
        this.customer_accounts_receivable_name = item.account_name;
        modalRef.close();
      });
    }
  }

  // updateExistingItemsTaxCode(): void {
  //   const newTaxCode = this.default_tax_code || localStorage.getItem('default_tax_code') || '';
  //   this.model.items.forEach((item: any) => {
  //     if (item.item_id && item.item_id !== '') {
  //       item.tax_code = newTaxCode;
  //       item.tax_rate = this.getTaxRate(newTaxCode);
  //     }
  //   });
  //   this.updateGrandTotal();
  // }
  updateExistingItemsTaxCode(): void {
    const nilTaxCodeId = this.getNilTaxCodeId();
    let newTaxCode = nilTaxCodeId;

    // If tax_applicable is 'No', always use NIL
    if (this.model.tax_applicable === 'No' || this.model.tax_applicable === false || this.model.tax_applicable === 'no') {
      newTaxCode = nilTaxCodeId;
    } else {
      // Otherwise use default or NIL
      newTaxCode = this.default_tax_code || localStorage.getItem('default_tax_code') || nilTaxCodeId;
    }

    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '') {
        item.tax_code = newTaxCode;
        item.tax_rate = this.getTaxRate(newTaxCode) || '0';
        // Recalculate without tax
        const customerPrice = parseFloat(item.total_after_discount) || 0;
        item.tax_amount = 0;
        item.total = customerPrice;
      }
    });
    this.updateGrandTotal();
  }

  setDefaultContactPerson(): void {
    const defaultContact = this.model.customer?.contactPersons?.find((p: any) => p.is_default === 1);
    if (defaultContact) this.model.contact_person_id = defaultContact.id;
  }

  // ==================== BATCH/SERIAL MODALS ====================

  // openSerialNoSetupModal(ids: any[], parent_id: string, dataModel?: any, itemId?: any) {
  //   const modalRef = this.mService.open(SerialnoSelectionComponent, { backdrop: 'static', keyboard: false, size: "xl" });
  //   modalRef.componentInstance.itemId = ids;
  //   modalRef.componentInstance.parent_id = parent_id;
  //   modalRef.componentInstance.updateItemBatchesSerialNo.subscribe(async (serialItems: any) => {
  //     serialItems.forEach((row: any) => {
  //       const idx = this.model.items.findIndex((i: any) => i.item_id === row.item_id);
  //       if (idx !== -1) this.model.items[idx].serialno_setup = { ...row };
  //     });
  //     if (dataModel && itemId !== undefined) await this.showSaveConfirmationAndSave(dataModel, itemId);
  //     else { this.isProcessingSave = false; this.saveFormsubmit(this.ngForm); }
  //   });
  //   modalRef.dismissed.subscribe(() => this.isProcessingSave = false);
  // }

  // openBatchesSetupModal(ids: any[], parent_id: string, dataModel?: any, itemId?: any) {
  //   const modalRef = this.mService.open(BatchesSelectionComponent, { backdrop: 'static', keyboard: false, size: "xl" });
  //   modalRef.componentInstance.itemId = ids;
  //   modalRef.componentInstance.parent_id = parent_id;
  //   modalRef.componentInstance.updateItemBatchesSerialNo.subscribe(async (batchItems: any) => {
  //     batchItems.forEach((row: any) => {
  //       const idx = this.model.items.findIndex((i: any) => i.item_id === row.item_id);
  //       if (idx !== -1) this.model.items[idx].batches_setup = { ...row };
  //     });
  //     if (dataModel && itemId !== undefined) await this.showSaveConfirmationAndSave(dataModel, itemId);
  //     else { this.isProcessingSave = false; this.saveFormsubmit(this.ngForm); }
  //   });
  //   modalRef.dismissed.subscribe(() => this.isProcessingSave = false);
  // }

  openSerialNoSetupModal(ids: any[], parent_id: string, dataModel?: any, itemId?: any) {

    this.syncWarehouseIdWithItem();

    const modalRef = this.mService.open(SerialnoSelectionComponent, {
      backdrop: 'static',
      keyboard: false,
      size: "xl"
    });

    // ✅ Pass the selected warehouse_id from the item
    const selectedItem = this.model.items.find((i: any) => i.item_id === ids[0]?.item_id);
    if (selectedItem && selectedItem.warehouse_id) {
      // Update the ids array with the selected warehouse_id
      ids = ids.map((item: any) => ({
        ...item,
        warehouse_id: selectedItem.warehouse_id,
        warehouse_code: selectedItem.warehouse_code || '',
        warehouse_name: selectedItem.warehouse_name || ''
      }));
    }

    modalRef.componentInstance.itemId = ids;
    modalRef.componentInstance.parent_id = parent_id;
    modalRef.componentInstance.updateItemBatchesSerialNo.subscribe(async (serialItems: any) => {
      serialItems.forEach((row: any) => {
        const idx = this.model.items.findIndex((i: any) => i.item_id === row.item_id);
        if (idx !== -1) this.model.items[idx].serialno_setup = { ...row };
      });
      if (dataModel && itemId !== undefined) await this.showSaveConfirmationAndSave(dataModel, itemId);
      else { this.isProcessingSave = false; this.saveFormsubmit(this.ngForm); }
    });
    modalRef.dismissed.subscribe(() => this.isProcessingSave = false);
  }

  // openBatchesSetupModal(ids: any[], parent_id: string, dataModel?: any, itemId?: any) {

  //   this.syncWarehouseIdWithItem();
  //   const modalRef = this.mService.open(BatchesSelectionComponent, { 
  //     backdrop: 'static', 
  //     keyboard: false, 
  //     size: "xl" 
  //   });

  //   // ✅ Pass the selected warehouse_id from the item
  //   const selectedItem = this.model.items.find((i: any) => i.item_id === ids[0]?.item_id);
  //   if (selectedItem && selectedItem.warehouse_id) {
  //     // Update the ids array with the selected warehouse_id
  //     ids = ids.map((item: any) => ({
  //       ...item,
  //       warehouse_id: selectedItem.warehouse_id,
  //       warehouse_code: selectedItem.warehouse_code || '',
  //       warehouse_name: selectedItem.warehouse_name || ''
  //     }));
  //   }

  //   modalRef.componentInstance.itemId = ids;
  //   modalRef.componentInstance.parent_id = parent_id;
  //   modalRef.componentInstance.updateItemBatchesSerialNo.subscribe(async (batchItems: any) => {
  //     batchItems.forEach((row: any) => {
  //       const idx = this.model.items.findIndex((i: any) => i.item_id === row.item_id);
  //       if (idx !== -1) this.model.items[idx].batches_setup = { ...row };
  //     });
  //     if (dataModel && itemId !== undefined) await this.showSaveConfirmationAndSave(dataModel, itemId);
  //     else { this.isProcessingSave = false; this.saveFormsubmit(this.ngForm); }
  //   });
  //   modalRef.dismissed.subscribe(() => this.isProcessingSave = false);
  // }

  openBatchesSetupModal(ids: any[], parent_id: string, dataModel?: any, itemId?: any) {
    this.syncWarehouseIdWithItem();

    console.log('📦 Opening batches modal with IDs:', ids);

    const modalRef = this.mService.open(BatchesSelectionComponent, {
      backdrop: 'static',
      keyboard: false,
      size: "xl"
    });

    // ✅ Pass the items with their correct warehouse IDs
    const itemsToPass = ids.map((item: any) => {
      const actualItem = this.model.items.find((i: any) => i.item_id === item.item_id);
      if (actualItem) {
        // ✅ Ensure we pass the existing selected batches if any
        const existingSelections = actualItem.batches_setup?.selectedSerialBatch || [];
        return {
          ...item,
          warehouse_id: actualItem.warehouse_id,
          warehouse_code: actualItem.warehouse_code || '',
          warehouse_name: actualItem.warehouse_name || '',
          selectedSerialBatch: existingSelections // ✅ Pass existing selections
        };
      }
      return item;
    });

    modalRef.componentInstance.itemId = itemsToPass;
    modalRef.componentInstance.parent_id = parent_id;

    modalRef.componentInstance.updateItemBatchesSerialNo.subscribe(async (returnData: any) => {
      console.log('📦 Received data from modal:', returnData);

      // ✅ Update each item's batches_setup with the returned data
      returnData.forEach((returnedItem: any) => {
        const idx = this.model.items.findIndex((i: any) => i.item_id === returnedItem.item_id);
        if (idx !== -1) {
          const currentItem = this.model.items[idx];

          // ✅ Update only this item's batches_setup
          currentItem.batches_setup = {
            ...currentItem.batches_setup,
            // Preserve the warehouse info
            warehouse_id: currentItem.warehouse_id,
            warehouse_code: currentItem.warehouse_code || '',
            warehouse_name: currentItem.warehouse_name || '',
            // Update the selected batches
            selectedSerialBatch: returnedItem.selectedSerialBatch || [],
            total_selected_qty: returnedItem.total_selected_qty || 0,
            remaining_qty: returnedItem.remaining_qty || currentItem.batches_setup?.quantity || 0
          };

          console.log(`✅ Updated item ${currentItem.item_name}: ${currentItem.batches_setup.selectedSerialBatch.length} batches selected`);
        }
      });

      // ✅ Force change detection
      this.model.items = [...this.model.items];

      if (dataModel && itemId !== undefined) {
        await this.showSaveConfirmationAndSave(dataModel, itemId);
      } else {
        this.isProcessingSave = false;
        this.saveFormsubmit(this.ngForm);
      }
    });

    modalRef.dismissed.subscribe(() => {
      this.isProcessingSave = false;
    });
  }

  // ==================== UTILITY METHODS ====================

  get activeItems() {
    const active = this.model.items?.filter((i: any) => !i.is_deleted) || [];
    const hasEmptyRow = active.some((i: any) => !i.item_id || i.item_id === '');
    if (!hasEmptyRow) {
      active.push({
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: '',
        discount: 0.00, distr_rule: '', tax_code: this.default_tax_code, total: '', uom_code: '',
        remarks: '', cost_center_id: '', quotation_quantity: '', is_deleted: false, base_type: '',
        warehouse_stocks: [], selected_warehouse_stock: 0, selected_warehouse_name: '',
        sold_price: 0, total_after_discount: 0, tax_amount: 0, discount_percent: 0
      });
    }
    return active;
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

    const remainingItems = this.model.items.filter(i => !i.is_deleted && i.item_id && i.item_id !== '');
    if (remainingItems.length === 0) {
      // ✅ DON'T reset discount_percent
      this.model.sub_total = 0;
      this.model.gross_amount = 0;
      this.model.tax = 0;
      this.model.discount = 0;
      this.model.total = 0;
    } else {
      // this.recalculateDiscountsProportionally();
      this.resumFooterDiscountFromItems();
    }
    this.updateGrandTotal();
  }
  restoreItem(item: any): void {
    item.is_deleted = false;
    const index = this.itemsToDelete.indexOf(item.id);
    if (index > -1) {
      this.itemsToDelete.splice(index, 1);
    }
    // this.recalculateDiscountsProportionally();
    this.resumFooterDiscountFromItems();
    this.updateGrandTotal();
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
      item.discount_percent = totalMRP > 0 ? (item.discount_amount / totalMRP) * 100 : 0;

      item.discount = item.discount_amount;
    } else {
      item.discount_amount = 0;
      item.discount_percent = 0;
      item.discount = 0;
    }
  }

  applyHeaderWarrantyToItems(): void {
    if (!this.model.items || this.model.items.length === 0) return;

    const motorWarranty = this.model.motor_warranty;
    const otherPartsWarranty = this.model.other_parts_warranty;
    const consumableWarranty = this.model.consumable_warranty;

    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '') {
        if (motorWarranty !== undefined && motorWarranty !== null) {
          item.motor_warranty = motorWarranty;
        }
        if (otherPartsWarranty !== undefined && otherPartsWarranty !== null) {
          item.other_parts_warranty = otherPartsWarranty;
        }
        if (consumableWarranty !== undefined && consumableWarranty !== null) {
          item.consumable_warranty = consumableWarranty;
        }
      }
    });
  }

  onHeaderWarrantyChange(): void {
    this.alertService.showConfirm(
      'Apply Warranty to All Items?',
      'Do you want to apply the selected header warranty to all existing line items?'
    ).then((result) => {
      if (result.isConfirmed) {
        this.applyHeaderWarrantyToItems();
        this.toastr.success('Warranty applied to all line items');
      }
    });
  }
  // selectItemFromSearch(selectedItem: any, index: number): void {
  //   // this.itemSearchResults[index] = [];
  //   // this.activeDropdownIndex = -1;
  //   // this.removeDropdownScrollListener();

  //   const activeItems = this.activeItems;
  //   if (index >= activeItems.length) return;
  //   const activeItem = activeItems[index];
  //   if (!activeItem) return;

  //   const originalIndex = this.model.items.indexOf(activeItem);
  //   if (originalIndex === -1) return;

  //   if (this.model.items[originalIndex].is_deleted) {
  //     this.resetItemData(this.model.items[originalIndex]);
  //     this.model.items[originalIndex].is_deleted = false;
  //   }

  //   this.loadingService.show();

  //   this.apiService.get(`items/${selectedItem.id}`).subscribe({
  //     next: (response: any) => {
  //       if (response && response.status === 'success') {
  //         const itemDetail = response.data;

  //         const discountPercent = parseFloat(this.model.discount_percent) || this.preservedDiscountPercent || 0;
  //         const mrpPrice = itemDetail.mrp_unit_price || itemDetail.unit_price || 0;
  //         const quantity = 1;
  //         const itemMRP = mrpPrice * quantity;
  //         const discountAmount = (itemMRP * discountPercent) / 100;
  //         const soldPrice = Math.round(Math.max((mrpPrice - (discountAmount / quantity)), 0) * 1000) / 1000;
  //         const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;

  //         let warehouseStocks = itemDetail.warehouse_stocks || [];
  //         let defaultWarehouse = warehouseStocks.find((w: any) => w.warehouse_id === 8) || warehouseStocks[0] || null;
  //         const selectedWarehouseId = defaultWarehouse ? defaultWarehouse.warehouse_id : 8;
  //         const selectedStock = defaultWarehouse ? defaultWarehouse.stock_available || 0 : 0;
  //         const selectedName = defaultWarehouse ? defaultWarehouse.warehouse_name || '' : 'Peedampalli';

  //         const item_new = {
  //           item_no: itemDetail.item_no || selectedItem.item_no,
  //           item_id: itemDetail.id,
  //           item_name: itemDetail.name,
  //           quantity: quantity,
  //           mrp_unit_price: mrpPrice,
  //           unit_price: itemDetail.unit_price || mrpPrice,
  //           selling_price: itemDetail.selling_unit_price || null,
  //           approval_price: itemDetail.approval_price || null,
  //           dealer_price: itemDetail.dealer_price || null,
  //           sold_price: soldPrice,
  //           discount: discountAmount,
  //           discount_percent: discountPercent,
  //           discount_amount: discountAmount,
  //           total_after_discount: totalAfterDiscount,
  //           total: totalAfterDiscount,
  //           tax_amount: 0,
  //           uom_code: itemDetail.s_uom_name || itemDetail.uom_code || '',
  //           tax_code: this.getNilTaxCodeId(),
  //           tax_rate: '0',
  //           warehouse_id: selectedWarehouseId,
  //           warehouse_stocks: warehouseStocks,
  //           stock_available: itemDetail.warehouse_stocks?.reduce((sum: number, s: any) => sum + (s.stock_available || 0), 0) || 0,
  //           selected_warehouse_stock: selectedStock,
  //           selected_warehouse_name: selectedName,
  //           remarks: '',
  //           cost_center_id: itemDetail.cost_center_id,
  //           is_deleted: false,
  //           id: this.model.items[originalIndex].id || ''
  //         };

  //         this.model.items[originalIndex] = item_new;
  //         // this.recalculateDiscountsProportionally();
  //               this.resumFooterDiscountFromItems();

  //         const activeItemsCount = this.model.items.filter(item => item.item_id && item.item_id !== '' && !item.is_deleted).length;
  //         const hasEmptyRow = this.model.items.some(item => !item.item_id || item.item_id === '');
  //         if (activeItemsCount > 0 && !hasEmptyRow) {
  //           this.addInput(item_new);
  //         }

  //         this.updateGrandTotal();
  //         this.model.items = [...this.model.items];
  //       }
  //       this.loadingService.hide();
  //     },
  //     error: () => {
  //       this.loadingService.hide();
  //       this.toastr.error('Error loading item details');
  //     }
  //   });
  // }
  selectItemFromSearch(selectedItem: any, index: number): void {
    // Clear search results and dropdown immediately
    this.itemSearchResults[index] = [];
    this.activeDropdownIndex = -1;
    this.stopDropdownTracking();

    // Find the actual item in the model.items array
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

          // Get tax code
          let tax_code = this.getNilTaxCodeId();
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

          // Get the current discount percentage (preserved)
          const discountPercent = parseFloat(this.model.discount_percent) || this.preservedDiscountPercent || 0;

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
            revision_id: this.model.items[originalIndex].revision_id || 0
          };

          this.model.items[originalIndex] = item_new;

          // After adding new item, recalculate discounts
          this.resumFooterDiscountFromItems();

          // Check if we need to add a new empty row
          const activeItemsCount = this.model.items.filter(item =>
            item.item_id && item.item_id !== '' && !item.is_deleted
          ).length;

          const hasEmptyRow = this.model.items.some(item =>
            !item.item_id || item.item_id === ''
          );

          if (activeItemsCount > 0 && !hasEmptyRow) {
            this.addInput(item_new);
          }

          this.updateGrandTotal();
          this.model.items = [...this.model.items];

          if (this._activeSearchInput) {
            this._activeSearchInput.value = item_new.item_no;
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
  // private resetItemData(item: any): void {
  //   // ✅ PRESERVE the discount percentage from the model
  //   const currentDiscountPercent = parseFloat(this.model.discount_percent) || this.preservedDiscountPercent || 0;

  //   item.item_id = '';
  //   item.item_no = '';
  //   item.item_name = '';
  //   item.quantity = 1;
  //   item.sold_price = 0;
  //   item.discount = 0;
  //   item.discount_percent = currentDiscountPercent;
  //   item.discount_amount = 0;
  //   item.total_after_discount = 0;
  //   item.total = 0;
  //   item.tax_amount = 0;
  //   item.tax_code = '9';
  //   item.tax_rate = '0';
  //   item.uom_code = '';
  //   item.warehouse_id = null;
  //   item.selected_warehouse_stock = 0;
  //   item.selected_warehouse_name = '';
  //   item.stock_available = 0;
  //   item.warehouse_stocks = [];
  //   item.mrp_unit_price = 0;
  //   item.remarks = '';
  //   item.cost_center_id = null;
  // }
  private resetItemData(item: any): void {
    // Reset ALL item fields to empty/default state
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
    item.tax_code = this.getNilTaxCodeId();
    item.tax_rate = '0';
    item.uom_code = '';
    item.warehouse_id = null;
    item.selected_warehouse_stock = 0;
    item.selected_warehouse_name = '';
    item.stock_available = 0;
    item.warehouse_stocks = [];
    item.mrp_unit_price = 0;
    item.unit_price = 0;
    item.selling_price = 0;
    item.approval_price = 0;
    item.dealer_price = 0;
    item.remarks = '';
    item.cost_center_id = null;
    item.quotation_quantity = '';
    item.quotation_status = null;
  }
  getStatus(status: any): string { return this.status_list?.find((s: any) => s.id == status)?.name || ''; }

  getInvoiceLineStatusText(item: any): string {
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

  getInvoiceOpenQty(item: any): number {
    if (!item || !item.item_id || item.item_id === '') return null;

    if (item.remaining_qty !== null && item.remaining_qty !== undefined && item.remaining_qty !== '') {
      return parseFloat(item.remaining_qty);
    }
    return parseFloat(item.quantity) || 0;
  }
  getMotor_Warranty(status: any): string {
    const uom = this.motor_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  getOther_Parts_Warranty(status: any): string {
    const uom = this.other_parts_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  getConsumable_Warranty(status: any): string {
    const uom = this.consumable_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  isOutOfStock(item: any): boolean { return (item.quantity || 0) > (item.stock_available || 0); }
  isLowStock(item: any): boolean {
    if (!item.stock_available || !item.i_minimum) return false;
    const remaining = (item.stock_available || 0) - (item.quantity || 0);
    return remaining <= (item.i_minimum || 0) && remaining > 0;
  }

  getCostHeadKey(id: number): string { return `cost_head_${id}`; }
  getCostHeadCode(id: number): string { return `cost_head_${id}_code`; }
  getCostHeadType(id: number): string { return `cost_head_${id}_type`; }

  onPaymentTermChange() { this.calculateDueDate(); }

  calculateDueDate() {
    if (!this.model.payment_term_id) return;
    const term = this.payment_terms_list?.find((t: any) => t.id == this.model.payment_term_id);
    if (!term || term.no_of_days === undefined) return;
    let baseDate;
    switch (term.due_date_based_on) {
      case 'Document Date': if (!this.model.delivery_date) return; baseDate = new Date(this.model.delivery_date); break;
      case 'Posting Date': baseDate = this.model.posting_date ? new Date(this.model.posting_date) : (this.model.delivery_date ? new Date(this.model.delivery_date) : new Date()); break;
      default: baseDate = new Date(); break;
    }
    let dueDate = new Date(baseDate);
    if (!term.name?.toLowerCase().includes('cash') && term.no_of_days !== 0) dueDate.setDate(baseDate.getDate() + term.no_of_days);
    this.model.due_date = dueDate.toISOString().split('T')[0];
  }

  // onDocumentDateChange() { if (this.model.payment_term_id) this.calculateDueDate(); }
  onDocumentDateChange() {
    if (this.model.payment_term_id) this.calculateDueDate();

    const localCurrencyId = this.getDefaultCurrencyId();
    if (this.model.currency_id && localCurrencyId && +this.model.currency_id === +localCurrencyId) {
      this.model.exchange_rate = 1;
      return;
    }
    if (this.model.currency_id && this.model.delivery_date) this.getExchangeRate();
  }
  onProjectSelected(project: any) { this.model.bp_project = project; }

  openCostProfitModal(type: string, cost_head_id: any, index: any = ''): void {
    const modalRef = this.mService.open(FindCostProfitCenterComponent, { keyboard: false, size: 'lg' });
    modalRef.componentInstance.cost_head_id = cost_head_id;
    modalRef.componentInstance.method_type = 'costprofit_distribution';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      this.model.items[index][this.getCostHeadKey(cost_head_id)] = item.id;
      this.model.items[index][this.getCostHeadCode(cost_head_id)] = item.code;
      this.model.items[index][this.getCostHeadType(cost_head_id)] = item.type;
      modalRef.close();
    });
  }

  toggleSearchIcon(active: boolean) { this.searchIconActive = active; }

  initializeContextMenus() {
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_delivery', this.model);
  }

  onRightClick(event: MouseEvent, item: any) { event.preventDefault(); if (this.contextMenuOptions.length) this.contextMenu.show(event, item, this.contextMenuOptions); }
  onMainRightClick(event: MouseEvent) { event.preventDefault(); if (this.contextMainMenuOptions.length) this.contextMenu.show(event, '', this.contextMainMenuOptions); }

  onOptionSelected(data: any) {
    const option = data.option;
    const item = data.item;
    switch (option.action) {
      case 'cancel': this.modalService.cancelEntry(this, "salesdelivery", this.model.id, (list: any) => this.masterService.setSdeliveryDataList(list)); break;
      case 'close': this.modalService.closeEntry(this, "salesdelivery", this.model.id, (list: any) => this.masterService.setSdeliveryDataList(list)); break;
      case 'viewReport': this.viewReport(); break;
      case 'openRelationshipMap': this.modalService.openRelationshipMap("sales_delivery", this.model.id, "sales"); break;
      case 'batch_serialno':
        this.syncWarehouseIdWithItem();
        const parent_id = this.model.delivery_no;
        if (item.manage_itemby_id == 2) {
          const serialItems = this.model.items.filter((i: any) => i.manage_itemby_id == 2).map((i: any) => i.serialno_setup);
          if (serialItems.length) {
            const updated = serialItems.map((i: any) => ({ ...i, doc_no: parent_id, is_selected: false }));
            const idx = updated.findIndex((i: any) => i.remaining_created !== 0);
            if (idx !== -1) updated[idx].is_selected = true;
            this.openSerialNoSetupModal(updated, parent_id);
          }
        } else if (item.manage_itemby_id == 3) {
          const batchItems = this.model.items.filter((i: any) => i.manage_itemby_id == 3).map((i: any) => i.batches_setup);
          if (batchItems.length) {
            const updated = batchItems.map((i: any) => ({ ...i, doc_no: parent_id, is_selected: false }));
            const idx = updated.findIndex((i: any) => i.remaining_qty !== 0);
            if (idx !== -1) updated[idx].is_selected = true;
            this.openBatchesSetupModal(updated, parent_id);
          }
        }
        break;
    }
  }

  findRecord() { this.title = "View " + this.titlename; this.isReadOnly = false; this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'salesdelivery'); }
  addNewRecord() { this.title = "Add " + this.titlename; this.iconButtonService.addNewRecord('salesdelivery', this, this.model.id); }
  previousRecord() { this.title = "View " + this.titlename; this.iconButtonService.previousRecord(this.model.id, 'salesdelivery'); }
  nextRecord() { this.title = "View " + this.titlename; this.iconButtonService.nextRecord(this.model.id, 'salesdelivery'); }
  firstRecord() { this.title = "View " + this.titlename; this.iconButtonService.firstRecord('salesdelivery', this.model.id); }
  async lastRecord() { this.title = "View " + this.titlename; await this.iconButtonService.lastRecord(this.model.id, 'salesdelivery'); }
  printRecord() { this.iconButtonService.printRecord(this.printContent, 'salesdelivery'); }
  async duplicateRecord() { this.title = "Add " + this.titlename; await this.iconButtonService.duplicateRecord('salesdelivery', this.model); }
  excelRecord() { this.iconButtonService.excelRecordSalesDelivery(this.model, 'salesdelivery'); }
  viewReport() { this.iconButtonService.downloadPdf(this.model, 'sales_delivery'); }
  viewDocument(journal_id: any) { this.modalService.viewDocument('Journal Entry', journal_id); }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'salesdelivery');
    this.model.sub_total = this.formatNumber(this.model.sub_total);
    this.model.discount = this.formatNumber(this.model.discount);
    this.model.tax = this.formatNumber(this.model.tax);
    this.model.round_off = this.formatNumber(this.model.round_off);
    this.model.total = this.formatNumber(this.model.total);
    this.model.items.push({
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: '',
      discount: 0.0, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '',
      cost_center_id: '', quotation_quantity: '', warehouse_stocks: [], selected_warehouse_stock: 0, selected_warehouse_name: '',
      sold_price: 0, total_after_discount: 0, tax_amount: 0, discount_percent: 0
    });
    this.isReadOnly = true;
  }

  // onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
  //   const input = event.target as HTMLInputElement;
  //   if (event.key === 'Tab' && input.value.trim() === '') { event.preventDefault(); this.openAddModal(modelType, index); }
  // }
  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    if (modelType === 'items' && this.activeDropdownIndex === index &&
      this.itemSearchResults[index]?.length > 0) {

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.activeDropdownHighlightIndex = Math.min(
          this.activeDropdownHighlightIndex + 1,
          this.itemSearchResults[index].length - 1
        );
        this.scrollHighlightedItemIntoView();
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.activeDropdownHighlightIndex = Math.max(
          this.activeDropdownHighlightIndex - 1, 0
        );
        this.scrollHighlightedItemIntoView();
        return;
      }

      if (event.key === 'Enter') {
        event.preventDefault();
        if (this.activeDropdownHighlightIndex >= 0 &&
          this.itemSearchResults[index][this.activeDropdownHighlightIndex]) {
          this.selectItemFromSearch(
            this.itemSearchResults[index][this.activeDropdownHighlightIndex],
            index
          );
          this.activeDropdownHighlightIndex = -1;
        }
        return;
      }

      if (event.key === 'Escape') {
        this.itemSearchResults[index] = [];
        this.activeDropdownIndex = -1;
        this.activeDropdownHighlightIndex = -1;
        this.stopDropdownTracking();
        return;
      }
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Enter') {
      this.activeDropdownHighlightIndex = -1;
    }

    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }
  updateAttachments(updated: any[]) {
    this.model.attachments_list = updated;
  }
  checkPrice(item: any, index: number, field: string): boolean { return true; }
  back() {
    this.tabService.back('sales/delivery', this.tabId);
  }

  editRecord(): void {
    if (!this.model?.id) {
      this.alertService.showAlert('Warning', 'No record loaded to edit.', 'warning');
      return;
    }
    if (!this.is_disabled) {
      return;
    }
    this.is_disabled = false;
    this.toastr.info(`Editing enabled for Delivery #${this.model.delivery_no}`, 'Edit Mode');
  }
  ngOnDestroy() {
    this.model = null; if (this.subscription) this.subscription.unsubscribe();
  }

  private checkForCopyFromOrder(): void {

    this.route.queryParams.subscribe(params => {
      console.log('Query params received:', params);
      const storageKey = params['copyFromOrder'];

      if (storageKey) {
        console.log('Found storage key:', storageKey);
        const storedData = sessionStorage.getItem(storageKey);
        console.log('Stored data:', storedData);

        if (storedData) {
          try {
            const copyData = JSON.parse(storedData);
            console.log('Parsed copy data:', copyData);

            if (copyData.data && copyData.source === 'sales_order') {

              this.waitForDataAndProcess(copyData.data);
            }

            sessionStorage.removeItem(storageKey);
          } catch (e) {
            console.error('Error parsing copy data:', e);
          }
        }
      }
    });
  }

  private waitForDataAndProcess(deliveryData: any): void {

    const checkInterval = setInterval(() => {
      if (this.warehouse_list && this.warehouse_list.length > 0 &&
        this.sales_emp_list && this.sales_emp_list.length > 0) {
        clearInterval(checkInterval);
        console.log('All dropdown data loaded, processing...');
        this.processCopiedDeliveryData(deliveryData);
      } else {
        console.log('Waiting for data... warehouse:', this.warehouse_list?.length, 'sales_emp:', this.sales_emp_list?.length);
      }
    }, 500);


    setTimeout(() => {
      clearInterval(checkInterval);
      if (!this.warehouse_list || this.warehouse_list.length === 0) {
        console.log('Timeout waiting for data, processing anyway...');
        this.processCopiedDeliveryData(deliveryData);
      }
    }, 10000);
  }
  // private checkForCopyFromOrder(): void {
  //     this.route.queryParams.subscribe(params => {
  //         const storageKey = params['copyFromOrder'];
  //         if (storageKey) {
  //             const storedData = sessionStorage.getItem(storageKey);
  //             if (storedData) {
  //                 try {
  //                     const copyData = JSON.parse(storedData);
  //                     if (copyData.data && copyData.source === 'sales_order') {
  //                         // Process the copied data
  //                         setTimeout(() => {
  //                             this.processCopiedDeliveryData(copyData.data);
  //                         }, 500);
  //                     }
  //                     // Clean up
  //                     sessionStorage.removeItem(storageKey);
  //                 } catch (e) {
  //                     console.error('Error parsing copy data:', e);
  //                 }
  //             }
  //         }
  //     });
  // }


  private processCopiedDeliveryData(deliveryData: any): void {
    if (this.isProcessingCopy) return;
    this.isProcessingCopy = true;

    try {
      console.log('Processing copied delivery data:', deliveryData);


      this.model = {
        ...this.model,
        ...deliveryData,
        id: '',
        delivery_no: '',
        status: 'Open'
      };


      this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
      this.model.discount = this.formatNumber(this.model.discount || 0);
      this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
      this.model.tax = this.formatNumber(this.model.tax || 0);
      this.model.freight = this.formatNumber(this.model.freight || 0);
      this.model.freight_tax_amount = this.model.freight_tax_amount || 0;
      this.model.special_discount = this.formatNumber(this.model.special_discount || 0);
      this.model.special_discount_percent = this.formatNumber(this.model.special_discount_percent || 0);
      this.model.round_off = this.formatNumber(this.model.round_off || 0);
      this.model.total = this.formatNumber(this.model.total || 0);
      this.model.gross_amount = this.formatNumber(this.model.gross_amount || 0);


      this.previousFreightAmount = parseFloat(this.model.freight) || 0;
      this.previousFreightTaxAmount = parseFloat(this.model.freight_tax_amount) || 0;


      // if (this.model.items && this.model.items.length) {
      //     this.model.items = this.model.items.map((item: any) => {

      //         let soldPrice = parseFloat(item.sold_price) || 0;
      //         if (soldPrice === 0 && item.total_after_discount > 0 && item.quantity > 0) {
      //             soldPrice = item.total_after_discount / item.quantity;
      //         }
      //         if (soldPrice === 0 && item.mrp_unit_price > 0) {
      //             soldPrice = item.mrp_unit_price;
      //         }

      //         return {
      //             ...item,
      //             id: '',
      //             base_line_id: item.base_line_id || item.id,
      //             is_deleted: false,
      //             quantity: parseFloat(item.quantity) || 1,
      //             sold_price: soldPrice,
      //             total_after_discount: parseFloat(item.total_after_discount) || (soldPrice * (parseFloat(item.quantity) || 1)),
      //             tax_amount: parseFloat(item.tax_amount) || 0,
      //             total: parseFloat(item.total) || 0,
      //             warehouse_stocks: item.warehouse_stocks || [],
      //             selected_warehouse_stock: item.selected_warehouse_stock || 0,
      //             selected_warehouse_name: item.selected_warehouse_name || '',

      //             serialno_setup: item.manage_itemby_id == 2 ? {
      //                 doc_no: '',
      //                 item_id: item.item_id,
      //                 item_name: item.item_name,
      //                 item_no: item.item_no,
      //                 remaining_created: parseFloat(item.quantity) || 1,
      //                 total_created: 0,
      //                 warehouse_id: item.warehouse_id,
      //                 total_needed: parseFloat(item.quantity) || 1,
      //                 quantity: parseFloat(item.quantity) || 1,
      //                 total_selected_qty: 0,
      //                 remaining_qty: parseFloat(item.quantity) || 1,
      //                 unit_price: item.unit_price,
      //                 createdBatches: []
      //             } : undefined,
      //             batches_setup: item.manage_itemby_id == 3 ? {
      //                 doc_no: '',
      //                 item_id: item.item_id,
      //                 item_name: item.item_name,
      //                 item_no: item.item_no,
      //                 warehouse_id: item.warehouse_id,
      //                 remaining_created: 1,
      //                 total_created: 0,
      //                 quantity: parseFloat(item.quantity) || 1,
      //                 total_selected_qty: 0,
      //                 remaining_qty: parseFloat(item.quantity) || 1,
      //                 total_needed: parseFloat(item.quantity) || 1,
      //                 unit_price: item.unit_price,
      //                 createdBatches: []
      //             } : undefined
      //         };
      //     });
      // }

      if (this.model.items && this.model.items.length) {
        this.model.items = this.model.items.map((item: any) => {
          let soldPrice = parseFloat(item.sold_price) || 0;
          if (soldPrice === 0 && item.total_after_discount > 0 && item.quantity > 0) {
            soldPrice = item.total_after_discount / item.quantity;
          }
          if (soldPrice === 0 && item.mrp_unit_price > 0) {
            soldPrice = item.mrp_unit_price;
          }

          // CRITICAL FIX: Ensure warehouse_id is set
          let warehouseId = item.warehouse_id;
          if (!warehouseId && item.warehouse_stocks && item.warehouse_stocks.length > 0) {
            warehouseId = item.warehouse_stocks[0].warehouse_id;
          }

          return {
            ...item,
            id: '',
            base_line_id: item.base_line_id || item.id,
            is_deleted: false,
            quantity: parseFloat(item.quantity) || 1,
            sold_price: soldPrice,
            total_after_discount: parseFloat(item.total_after_discount) || (soldPrice * (parseFloat(item.quantity) || 1)),
            tax_amount: parseFloat(item.tax_amount) || 0,
            total: parseFloat(item.total) || 0,
            warehouse_stocks: item.warehouse_stocks || [],
            selected_warehouse_stock: item.selected_warehouse_stock || 0,
            selected_warehouse_name: item.selected_warehouse_name || '',
            // FIX: Ensure warehouse_id is set
            warehouse_id: warehouseId,

            serialno_setup: item.manage_itemby_id == 2 ? {
              doc_no: '',
              item_id: item.item_id,
              item_name: item.item_name,
              item_no: item.item_no,
              remaining_created: parseFloat(item.quantity) || 1,
              total_created: 0,
              // CRITICAL: Pass the warehouse_id here
              warehouse_id: warehouseId,
              warehouse_code: item.warehouse_code || '',
              warehouse_name: item.warehouse_name || '',
              total_needed: parseFloat(item.quantity) || 1,
              quantity: parseFloat(item.quantity) || 1,
              total_selected_qty: 0,
              remaining_qty: parseFloat(item.quantity) || 1,
              unit_price: item.unit_price,
              createdBatches: []
            } : undefined,
            batches_setup: item.manage_itemby_id == 3 ? {
              doc_no: '',
              item_id: item.item_id,
              item_name: item.item_name,
              item_no: item.item_no,
              // CRITICAL: Pass the warehouse_id here
              warehouse_id: warehouseId,
              warehouse_code: item.warehouse_code || '',
              warehouse_name: item.warehouse_name || '',
              remaining_created: 1,
              total_created: 0,
              quantity: parseFloat(item.quantity) || 1,
              total_selected_qty: 0,
              remaining_qty: parseFloat(item.quantity) || 1,
              total_needed: parseFloat(item.quantity) || 1,
              unit_price: item.unit_price,
              createdBatches: []
            } : undefined
          };
        });
      }

      if (this.model.sales_emp_id && this.sales_emp_list) {
        const found = this.sales_emp_list.find((emp: any) => emp.id == this.model.sales_emp_id);
        if (found) {
          this.selectedSalesEmployee = found;
          this.sales_emp_display_name = found.name;
        }
      }


      if (this.model.customer_id && !this.model.customer) {
        this.loadCustomerDetails(this.model.customer_id);
      }


      this.initializeWarehouseStockForItems();

      this.distributeFooterTaxToItems();

      this.getNextItem();

      this.updateGrandTotal();

      this.model = { ...this.model };

      console.log('Delivery order populated successfully');
      this.toastr.success(`Copied from Sales Order #${this.model.order_no || 'N/A'}`, 'Data Copied Successfully');
      this.isProcessingCopy = false;

    } catch (error) {
      console.error('Error processing copied data:', error);
      this.alertService.showAlert('Error', 'Failed to copy data. Please try again.', 'error');
      this.isProcessingCopy = false;
    }
  }
  //   viewCustomerDetails(): void {
  //     if (!this.model.customer_id) return;
  //     const modalRef = this.mService.open(ViewpartnerComponent, {
  //         size: 'xl',
  //         backdrop: 'static',
  //         keyboard: false,
  //     });
  //     modalRef.componentInstance.title = 'View Business Partner';
  //     modalRef.componentInstance.itemId = this.model.customer_id;
  // }

  viewCustomerDetails(): void {
    if (!this.model.customer_id) {
      this.alertService.showAlert('Warning', 'No customer selected to view.', 'warning');
      return;
    }
    const customerId = this.model.customer_id;
    this.tabService.changeMenuType(
      "Edit Business Partner",
      AddpartnerComponent,
      'masters/businesspartner/edit/' + customerId,
      customerId,
      18
    );
  }

  private updateCustomerAccountsReceivable(customerId: any, arId: any, onSuccess: () => void): void {
    const updatedCustomer = {
      ...this.model.customer,
      id: customerId,
      accounts_receivable_id: arId
    };
    this.apiService.post('businesspartner/update/' + customerId, updatedCustomer).subscribe({
      next: (data: any) => {
        if (data.status == "success") {
          onSuccess();
        } else {
          this.toastr.error(data.message || 'Failed to update Accounts Receivable for customer', 'Error');
        }
      },
      error: (error) => {
        console.error('Error updating customer AR:', error);
        this.toastr.error('Failed to update Accounts Receivable for customer', 'Error');
      }
    });
  }

  private autoFillFromCustomerBP(customerId: any): void {
    if (!customerId) return;

    this.apiService.get('businesspartner/' + customerId).subscribe((data) => {
      if (data && data.status === 'success' && data.data) {
        const bp = data.data;

        // Branch -> Delivery's "Branch" field
        if (bp.branch_showroom_id) {
          this.model.branch_showroom_id = bp.branch_showroom_id;
        }

        // Sales Employee -> Delivery's "Sales Employee" field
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
          this.model.sales_emp_id = '';
          this.selectedSalesEmployee = null;
          this.sales_emp_display_name = '';
        }
      }
    });
  }

  get totalDiscount(): number {
    return this.model.items.reduce((sum, item) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      return sum + (parseFloat(item.discount) || 0);
    }, 0);
  }

  get totalMRP(): number {
    return this.model.items.reduce((sum, item) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);
  }

  // Add these methods after the existing methods

  onItemSearch(event: any, index: number): void {
    const activeItems = this.activeItems;
    if (index >= activeItems.length) return;
    const activeItem = activeItems[index];
    if (!activeItem) return;

    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    const query = event.target.value?.trim().toLowerCase();
    const currentItem = this.model.items[originalIndex];

    // If this row was deleted and user is typing something new
    if (currentItem.is_deleted) {
      this.resetItemData(currentItem);
      currentItem.is_deleted = false;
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
        this.stopDropdownTracking();
        return;
      }
    }

    if (!query || query.length < 1) {
      this.itemSearchResults[index] = [];
      this.activeDropdownIndex = -1;
      this.stopDropdownTracking();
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
      this.startDropdownTracking();
    } else {
      this.activeDropdownIndex = -1;
      this.stopDropdownTracking();
    }
  }

  updateDropdownPosition(inputEl: HTMLInputElement): void {
    const rect = inputEl.getBoundingClientRect();
    let width = rect.width + 38;

    const table = inputEl.closest('table');
    const headerRow = table?.querySelector('tr');
    const headerCells = headerRow ? Array.from(headerRow.querySelectorAll('th')) : [];

    if (headerCells.length) {
      const itemNoTh = headerCells.find(th => th.textContent?.trim().startsWith('Item No'));
      const uomTh = headerCells.find(th => th.textContent?.trim().startsWith('UoM Code'));

      if (itemNoTh && uomTh) {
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

  hideDropdown(index: number): void {
    setTimeout(() => {
      this.itemSearchResults[index] = [];
      this.activeDropdownIndex = -1;
      this.activeDropdownHighlightIndex = -1;
      this.stopDropdownTracking();
    }, 200);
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
        this.resumFooterDiscountFromItems();
        this.updateGrandTotal();
        this.model.items = [...this.model.items];
        this.loadingService.hide();

        this.toastr.success(`${matchedList.length} item(s) pasted and added successfully!`);
        if (notFoundList.length > 0) {
          this.toastr.warning(`Item(s) not found in master: ${notFoundList.join(', ')}`);
        }
      },
      error: (err) => {
        console.error('Error fetching items detail on paste:', err);
        this.loadingService.hide();
        this.toastr.error('Failed to fetch details for some pasted items.');
      }
    });
  }

  private scrollHighlightedItemIntoView(): void {
    setTimeout(() => {
      const el = document.getElementById(`dropdown-item-${this.activeDropdownHighlightIndex}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }, 50);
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
      if (!item || !item.item_id || item.is_deleted) return;

      const cleanText = (valText || '').toString().trim().replace(/,/g, '');
      if (!cleanText && cleanText !== '0') return;

      const numVal = parseFloat(cleanText);
      if (!isNaN(numVal) && numVal >= 0) {
        const originalIndex = this.model.items.indexOf(item);
        if (originalIndex !== -1) {
          this.model.items[originalIndex].quantity = numVal;
          this.recalculateSingleItemAfterQuantityChange(originalIndex);
          this.syncBatchSerialNeededQuantity(originalIndex);
          this.resumFooterDiscountFromItems();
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
      if (!item || !item.item_id || item.is_deleted) return;

      const cleanText = (valText || '').toString().trim().replace(/,/g, '');
      if (!cleanText && cleanText !== '0') return;

      const numVal = parseFloat(cleanText);
      if (!isNaN(numVal) && numVal >= 0) {
        const originalIndex = this.model.items.indexOf(item);
        if (originalIndex !== -1) {
          this.model.items[originalIndex].sold_price = numVal;
          this.calculateItemDiscounts(originalIndex);
          this.calculateLineTotals(originalIndex);
          this.resumFooterDiscountFromItems();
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

}