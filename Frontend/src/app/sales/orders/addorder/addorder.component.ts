import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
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
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindenquiryComponent } from '../../enquiry/findenquiry/findenquiry.component';
import { FindquoteComponent } from '../../quotation/findquote/findquote.component';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { Subscription, forkJoin, Observable, of } from 'rxjs';
import { catchError, shareReplay } from 'rxjs/operators';
import * as XLSX from 'xlsx';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { FindsalesorderComponent } from 'src/app/production/workorder-generation/findsalesorder/findsalesorder.component';
import { ViewLogsComponent } from 'src/app/projectmanangement/job-costing/view-logs/view-logs.component';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { AdddeliveryComponent } from '../../delivery/adddelivery/adddelivery.component';
import { CopyToService } from 'src/app/_services/copy-to.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';

@Component({
  selector: 'sales-addorder',
  templateUrl: './addorder.component.html',
  styleUrl: './addorder.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddorderComponent {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };

  iconButtonConfig = [
    {
      name: 'Print',
      onclickevent: () => this.printRecord()
    },
    {
      name: 'Excel',
      onclickevent: () => this.excelRecord()
    },
    {
      name: 'PDF',
      onclickevent: () => this.viewReport()
    },
    {
      name: 'Find',
      onclickevent: () => this.findRecord()
    },
    {
      name: 'Add New',
      onclickevent: () => this.addNewRecord()
    },
    {
      name: 'First Record',
      onclickevent: () => this.firstRecord()
    },
    {
      name: 'Previous Record',
      onclickevent: () => this.previousRecord()
    },
    {
      name: 'Next Record',
      onclickevent: () => this.nextRecord()
    },
    {
      name: 'Last Record',
      onclickevent: () => this.lastRecord()
    },
    {
      name: 'Duplicate',
      onclickevent: () => this.duplicateRecord()
    },
    {
      name: 'Back',
      onclickevent: () => this.back()
    }
  ];

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;
  private isApplyingSpecialDiscount: boolean = false;
  private specialDiscountPercent: number = 0;
  private specialDiscountAmount: number = 0;
  private isCopyFromQuotation: boolean = false;
  private isLoadingStock: boolean = false;
  private stockCache: Map<string, number> = new Map();
  gst_5?: string | number;
  gst_12?: string | number;
  gst_18?: string | number;
  tax?: string | number;
  fileUrl = DattaConfig.fileUrl;
  types = "sales_order";
  tax_rates_list: any[] = [
    { id: '0', name: 'GST', rate: 0 },
    { id: '5', name: 'GST 5%', rate: 5 },
    { id: '9', name: 'GST 9%', rate: 9 },
    { id: '12', name: 'GST 12%', rate: 12 },
    { id: '18', name: 'GST 18%', rate: 18 },
    { id: '28', name: 'GST 28%', rate: 28 }
  ];
  model: any = {
    status: 'Open',
    customer_order_no: '',
    sales_type: 'Sales',
    owner: { last_name: '', first_name: '' },
    copiedFromQuotation: false,
    tele_caller_name: '',
    referred_by: '',
    referral_contact: '',
    attach_document_type: '',
    items: [{
      id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', skipValidation: false,
      sold_price: 0,  // New field for Sold Price
      discount_amount: 0,  // Calculated discount amount
      discount_percent: 0,  // Calculated discount percentage
      mrp_unit_price: 0  // MRP Unit Price (reference only, not editable)
    }]
  };
  loading = false;
  returnUrl: string | undefined;
  itemsToDelete: any[] = [];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChild('fileInput_gst') fileInput_gst!: ElementRef;
  @ViewChild('fileInput_pan') fileInput_pan!: ElementRef;
  @ViewChild('fileInput_rental_agreement') fileInput_rental_agreement!: ElementRef;
  @ViewChild('fileInput_others') fileInput_others!: ElementRef;
  country_list: any;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  private dropdownRafId: number | null = null;
  state_list: any = [];
  errors: Array<string> = [];
  item_service_type_list: any = [{ id: 'Item', name: 'Item' }, { id: 'Service', name: 'Service' }];
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;
  editMode: boolean = false;
  accountData: any;
  sales_emp_list: any;
  location_list: any = [];
  items_list: any = [];
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  grandTotal: any;
  uom_group_list: any;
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
  item_list: any;
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  attach_document_list: any = [
    { name: 'GST Certificate', value: 'gst' },
    { name: 'PAN Card', value: 'pan' },
    { name: 'Rental Agreement', value: 'rental_agreement' },
    { name: 'Others', value: 'others' }
  ];

  type_list: any = ['Sales', 'Service'];
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  restrictWarehouse: boolean = false;
  restrictedWarehouseIds: number[] = [];
  allowedWarehouseIds: number[] = [];
  // Peedampalli: always the default warehouse and always selectable, on top
  // of whatever warehouse(s) the employee is otherwise restricted to.
  private readonly peedampalliWarehouseId = 8;
  is_disabled: boolean = false;
  private dropdownLoaded: boolean = false;
  private dropdownRequest$: Observable<any> | null = null;
  private readonly excelColumns = [
    'Item No',
    'Warehouse',
    'Quantity',
    'Sold Price',
    'Discount %',
    'Discount',
    'Total (LC)'
  ];
  currency_list: any;
  userbranch_list: any;
  default_branch_id: string;
  taxDisplayValue: string = '0';
  enable_branch: any = false;
  public userPermissions: any = {};
  default_tax_code: string;
  login_user: any;
  isProjectMode = false;
  private originalTaxCodes: { [key: number]: string } = {};
  isProjectType: boolean = false;
  cost_heads_list: any = [];
  isMRPEditedManually: boolean = false;
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
  tax_applicable: string;
  salesDeliveryMenuId: number = 38;
  branchshowroom_list: any;
  isApplyingFooterDiscount: boolean;
  selectedSalesEmployee: any = null;
  sales_emp_display_name: string = '';
  company_list: any;
  // accounts receivable field
  customer_accounts_receivable_id: any = null;
  customer_accounts_receivable_no: string = '';
  customer_accounts_receivable_name: string = '';
  // For Items Search Dropdown
  itemSearchResults: any[][] = [];
  dropdownPosition = { top: 0, left: 0, width: 0 };
  activeDropdownIndex: number = -1;
  activeDropdownHighlightIndex: number = -1;
  private dropdownScrollHandler: (() => void) | null = null;
  _activeSearchInput: HTMLInputElement | null = null;
  isCopiedFromQuotation: boolean;
  selectedTaxRate: number;
  private getNilTaxCodeId(): string {
    const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
    return nilTax ? nilTax.id : '';
  }
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: WarehousesComponent,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private loadingService: LoadingService,
    private warehouseService: WarehouseService,
    private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private exchangeRateService: ExchangeRateService,
    private copyToService: CopyToService,
    private cdr: ChangeDetectorRef,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    // this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
    this.default_tax_code = '9';
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
  }

  ngOnInit() {
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.loadWarehouseRestriction();
    this.loadAllowedWarehouses();
    this.fetchAdditionalData();
    this.calculateDueDate();

    const seed = this.copyToService.consume('quotation_to_sales_order');
    if (seed) {
      this.waitForDropdownsThenLoadFromQuotation(
        Number(seed.sourceId),
        seed.sourceDocNo
      );
    }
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

  initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status !== "Open";
        this.initializeContextMenus();
      }
    });
  }

  handleItemIdChange() {
    this.itemId != 0 ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  setupAddMode() {
    this.is_disabled = false;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    this.selectedTaxRate = 0;
    this.model = {
      status: 'Open',
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      sales_type: 'Sales',
      project_name: '',
      customer_order_no: '',
      currency_type: 'BP Currency',
      branch_id: this.default_branch_id,
      special_discount_percent: 0,
      special_discount: 0,
      tax: 0,
      sales_emp_id: this.login_user?.id,
      sales_emp_id_display: '',
      tele_caller_name: '',
      referred_by: '',
      referral_contact: '',
      future_gst_no: '',

      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '9', total: '', uom_code: '', remarks: '',
        cost_center_id: '', project_details: '', mailestone: '',
        sold_price: 0,  // New field
        discount_amount: 0,  // Calculated
        discount_percent: 0,  // Calculated
        mrp_unit_price: 0
      }]
    };
    let order_date = this.current_date.toISOString().slice(0, 10);
    this.model.order_date = order_date;
    // this.model.valid_until = this.addOneMonth(this.current_date);
    this.model.posting_date = order_date;
    setTimeout(() => {
      this.initializeDefaultSalesEmployee();
    }, 100);

    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
    this.itemSearchResults = [];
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

  initializeDefaultSalesEmployee(): void {
    if (this.login_user?.id && this.sales_emp_list?.length > 0) {
      const loggedInAsSalesEmp = this.sales_emp_list.find(emp => emp.id == this.login_user.id);
      if (loggedInAsSalesEmp) {
        this.selectedSalesEmployee = loggedInAsSalesEmp;
        this.model.sales_emp_id = loggedInAsSalesEmp.id;
        this.sales_emp_display_name = loggedInAsSalesEmp.name;
        console.log('Sales Employee initialized to logged-in user:', loggedInAsSalesEmp.name);
      }
    }
  }

  setupEditMode(itemId) {
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);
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

  // addInput(item: any) {
  //   const allItemsHaveIds = this.model.items.every(item => item.item_id != '');
  //   if (allItemsHaveIds) {
  //     this.model.items.push({
  //       id: '',
  //       item_id: '',
  //       item_no: '',
  //       quantity: '',
  //       unit_price: '',
  //       cog_distr_rule: '',
  //       discount: '',
  //       distr_rule: '',
  //       // tax_code: '',
  //           tax_code: '9',
  //       total: '',
  //       uom_code: '',
  //       project_details: '',
  //       mailestone: '',
  //       remarks: '',
  //       sold_price: 0,
  //       discount_amount: 0,
  //       discount_percent: 0,
  //       mrp_unit_price: 0
  //     });
  //     this.updateGrandTotal();
  //   }
  // }
  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_id != '');
    if (allItemsHaveIds) {
      // Get the current discount percentage (preserved from quotation)
      const currentDiscountPercent = parseFloat(this.model.discount_percent) || 0;
      const motorWarranty = this.model.motor_warranty || null;
      const otherPartsWarranty = this.model.other_parts_warranty || null;
      const consumableWarranty = this.model.consumable_warranty || null;

      this.model.items.push({
        id: '',
        item_id: '',
        item_no: '',
        quantity: '',
        unit_price: '',
        cog_distr_rule: '',
        discount: '',
        distr_rule: '',
        tax_code: '9',
        total: '',
        uom_code: '',
        project_details: '',
        mailestone: '',
        remarks: '',
        sold_price: 0,
        discount_amount: 0,
        discount_percent: currentDiscountPercent, // Set the discount percent
        mrp_unit_price: 0,
        // motor_warranty: motorWarranty,
        // other_parts_warranty: otherPartsWarranty,
        // consumable_warranty: consumableWarranty,
      });

      // If we have a discount percentage set, apply it to the new empty row
      if (currentDiscountPercent > 0) {
        this.updateGrandTotal();
      }
    }
  }
  async fetchStockForItem(warehouseId: number, itemId: number, index: number): Promise<void> {
    if (!warehouseId || !itemId) return;
    const cacheKey = `${warehouseId}_${itemId}`;
    if (this.stockCache.has(cacheKey)) {
      const stock = this.stockCache.get(cacheKey);
      this.model.items[index].stock_available = stock;
      return;
    }
    try {
      const result = await this.apiService.get(`warehouses/stock/${warehouseId}/${itemId}`).toPromise();
      if (result.status === 'success') {
        const stock = result.data.stock_available || 0;
        this.stockCache.set(cacheKey, stock);
        this.model.items[index].stock_available = stock;
        if (this.model.items[index].quantity > stock) {
          this.alertService.showAlert(
            'Low Stock Warning',
            `Insufficient stock for ${this.model.items[index].item_name}. Available: ${stock}, Requested: ${this.model.items[index].quantity}`,
            'warning'
          );
        }
      }
    } catch (error) {
      console.error('Error fetching stock:', error);
    }
  }

  async fetchStockForAllItems(warehouseId: number): Promise<void> {
    if (!warehouseId) return;
    const itemsWithId = this.model.items.filter(item => item.item_id && item.item_id !== '');
    if (itemsWithId.length === 0) return;
    this.isLoadingStock = true;
    try {
      const itemIds = itemsWithId.map(item => item.item_id);
      const result = await this.apiService.post('warehouses/bulk-stock', {
        warehouse_id: warehouseId,
        item_ids: itemIds
      }).toPromise();
      if (result.status === 'success') {
        const stockMap = result.data;
        this.model.items.forEach((item, index) => {
          if (item.item_id && item.item_id !== '') {
            const stock = stockMap[item.item_id] || 0;
            this.stockCache.set(`${warehouseId}_${item.item_id}`, stock);
            item.stock_available = stock;
            if (item.quantity > stock) {
              this.alertService.showAlert(
                'Low Stock Warning',
                `Insufficient stock for ${item.item_name}. Available: ${stock}, Requested: ${item.quantity}`,
                'warning'
              );
            }
          }
        });
      }
    } catch (error) {
      console.error('Error fetching bulk stock:', error);
    } finally {
      this.isLoadingStock = false;
    }
  }

  // // Calculate discount amount and percentage based on MRP and Sold Price
  // calculateDiscounts(item: any): void {
  //   const mrp = parseFloat(item.mrp_unit_price) || 0;
  //   const soldPrice = parseFloat(item.sold_price) || 0;

  //   if (mrp > 0) {
  //     const discountAmount = mrp - soldPrice;
  //     item.discount_amount = discountAmount > 0 ? discountAmount : 0;
  //     item.discount_percent = (item.discount_amount / mrp) * 100;

  //     // Set discount field for backward compatibility
  //     item.discount = item.discount_amount;
  //   } else {
  //     item.discount_amount = 0;
  //     item.discount_percent = 0;
  //     item.discount = 0;
  //   }
  // }
  // Calculate discount amount and percentage based on MRP and Sold Price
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

      // backward compatibility
      item.discount = item.discount_amount;
    } else {
      item.discount_amount = 0;
      item.discount_percent = 0;
      item.discount = 0;
    }
  }
  // Validate that Sold Price does not exceed MRP
  validateSoldPrice(item: any): boolean {
    const mrp = parseFloat(item.mrp_unit_price) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;

    if (soldPrice > mrp) {
      this.alertService.showAlert(
        'Price Validation',
        `Sold Price (${soldPrice}) cannot be greater than MRP Price (${mrp})`,
        'warning'
      );
      return false;
    }
    return true;
  }



  calculateLineTotals(index: number, preserveDiscountPercent: boolean = false): void {
    const item = this.model.items[index];
    const quantity = parseFloat(item.quantity) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;


    const subTotal = quantity * soldPrice;
    item.sub_total = subTotal;


    item.total_after_discount = subTotal;


    // // Calculate tax if applicable
    // const taxRate = parseFloat(item.tax_rate) || 0;
    // if (item.tax_code && taxRate > 0) {
    //     item.tax_amount = (subTotal * taxRate) / 100;
    // } else {
    //     item.tax_amount = 0;
    // }

    item.tax_amount = 0;

    item.total = subTotal;

    this.updateGrandTotal();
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

  // onInputChange(event: any, index: number, field: string) {
  //     // Get active items
  //     const activeItems = this.activeItems;

  //     // Make sure we have a valid item at this index
  //     if (index >= activeItems.length) return;

  //     // Get the item from active items
  //     const activeItem = activeItems[index];
  //     if (!activeItem) return;

  //     // Find this item in the original items array
  //     const originalIndex = this.model.items.indexOf(activeItem);
  //     if (originalIndex === -1) return;

  //     // Now update using the original index
  //     let val = event.target.value;
  //     const oldWarehouseId = this.model.items[originalIndex].warehouse_id;
  //     this.model.items[originalIndex][field] = val;

  //     if (field === "sold_price") {
  //         this.calculateLineTotals(originalIndex, false);
  //     } else if (field === "quantity") {
  //         let quotation_quantity = this.model.items[originalIndex]['quotation_quantity'];
  //         if (quotation_quantity && parseFloat(val) > quotation_quantity) {
  //             this.alertService.showAlert(
  //                 'Quantity Exceeds Open Quantity',
  //                 `Requested quantity (${val}) exceeds the open quantity (${quotation_quantity}) for ${this.model.items[originalIndex].item_name}.`,
  //                 'warning'
  //             );
  //             this.model.items[originalIndex].quantity = quotation_quantity;
  //             this.recalculateItemTotals(originalIndex);
  //             return;
  //         }
  //         if (val >= quotation_quantity) {
  //             this.model.items[originalIndex]['quotation_status'] = 2;
  //         } else if (val < quotation_quantity) {
  //             this.model.items[originalIndex]['quotation_status'] = 1;
  //         }
  //         this.recalculateItemTotals(originalIndex);
  //         this.checkStockAvailability(originalIndex);
  //     } else if (field == "warehouse_id") {
  //         if (val && this.model.items[originalIndex].item_id) {
  //             this.onWarehouseChange(event, originalIndex);
  //         }
  //     } else if (field === 'total_after_discount') {
  //         this.handleTotalAfterDiscountChange(originalIndex, val);
  //     }
  // }

  onInputChange(event: any, index: number, field: string) {
    const activeItems = this.activeItems;
    if (index >= activeItems.length) return;
    const activeItem = activeItems[index];
    if (!activeItem) return;
    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    let val = event.target.value;
    this.model.items[originalIndex][field] = val;

    if (field === "sold_price") {
      this.calculateItemDiscounts(originalIndex);
      this.calculateLineTotals(originalIndex, false);
    } else if (field === "quantity") {
      let quotation_quantity = this.model.items[originalIndex]['quotation_quantity'];
      if (quotation_quantity && parseFloat(val) > quotation_quantity) {
        this.alertService.showAlert(
          'Quantity Exceeds Open Quantity',
          `Requested quantity (${val}) exceeds the open quantity (${quotation_quantity}) for ${this.model.items[originalIndex].item_name}.`,
          'warning'
        );
        this.model.items[originalIndex].quantity = quotation_quantity;
        this.recalculateItemTotals(originalIndex);
        return;
      }
      if (val >= quotation_quantity) {
        this.model.items[originalIndex]['quotation_status'] = 2;
      } else if (val < quotation_quantity) {
        this.model.items[originalIndex]['quotation_status'] = 1;
      }
      this.recalculateItemTotals(originalIndex);
      this.checkStockAvailability(originalIndex);

      // ✅ When quantity changes, recalculate everything proportionally
      // this.recalculateDiscountsProportionally();
      // this.updateGrandTotal();
    } else if (field == "warehouse_id") {
      if (val && this.model.items[originalIndex].item_id) {
        this.onWarehouseChange(event, originalIndex);
      }
    } else if (field === 'total_after_discount') {
      this.handleTotalAfterDiscountChange(originalIndex, val);
    }
  }

  recalculateItemTotals(index: number): void {
    const item = this.model.items[index];
    const quantity = parseFloat(item.quantity) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;

    // Calculate customer price (Sold Price × Quantity)
    const customerPrice = quantity * soldPrice;

    // Set total after discount to customer price
    item.total_after_discount = customerPrice;

    // // COMMENTED OUT: Tax recalculation at item level
    // const taxRate = parseFloat(item.tax_rate) || 0;
    // if (item.tax_code && taxRate > 0) {
    //     item.tax_amount = (customerPrice * taxRate) / 100;
    // } else {
    //     item.tax_amount = 0;
    // }

    // Set tax_amount to 0
    item.tax_amount = 0;

    // Set final total = Customer Price
    item.total = customerPrice;


    const mrp = parseFloat(item.mrp_unit_price) || 0;
    item.sub_total = quantity * mrp;

    // Update footer totals
    this.updateGrandTotal();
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
    item.tax_code = '9';
    item.tax_rate = '0';
    if (!(parseFloat(item.sold_price) > 0)) {
      this.showZeroSoldPriceAlert(item);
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
    item.tax_code = '9';
    item.tax_rate = '0';
    if (!(parseFloat(item.sold_price) > 0)) {
      this.showZeroSoldPriceAlert(item);
    }
    this.updateGrandTotal();
  }

  handleTotalAfterDiscountChange(index: number, totalAfterDiscount: any): void {
    const item = this.model.items[index];
    const totalAfterDiscountValue = parseFloat(totalAfterDiscount) || 0;
    const quantity = parseFloat(item.quantity) || 1;

    // Calculate Sold Price from total after discount
    const soldPrice = totalAfterDiscountValue / quantity;
    item.sold_price = soldPrice;

    // Validate Sold Price against MRP
    if (!this.validateSoldPrice(item)) {
      // Revert if validation fails
      const mrp = parseFloat(item.mrp_unit_price) || 0;
      item.sold_price = mrp;
      item.total_after_discount = quantity * mrp;
      return;
    }

    // Calculate discounts based on new Sold Price
    this.calculateLineTotals(index, false);
  }


  private validateOpenQuantities(): boolean {
    const itemsExceedingOpenQty = [];
    for (let i = 0; i < this.model.items.length; i++) {
      const item = this.model.items[i];
      if (item.item_id && item.item_id !== '') {
        const requestedQty = parseFloat(item.quantity) || 0;
        const openQty = parseFloat(item.quotation_quantity) || 0;
        if (this.model.copiedFromQuotation && openQty > 0 && requestedQty > openQty) {
          itemsExceedingOpenQty.push(`${item.item_name}: Requested ${requestedQty}, Available Open Qty ${openQty}`);
        }
      }
    }
    if (itemsExceedingOpenQty.length > 0) {
      this.alertService.showAlert(
        'Open Quantity Validation Failed',
        `The following items exceed the available open quantity from the quotation:\n\n${itemsExceedingOpenQty.join('\n')}`,
        'error'
      );
      return false;
    }
    return true;
  }

  // Always returns ALL warehouses, overlaying stock numbers where available
  private buildFullWarehouseStocks(stocks: any[] = []): any[] {
    stocks = stocks || [];
    if (!this.warehouse_list || this.warehouse_list.length === 0) return stocks;

    const full = this.warehouse_list.map((wh: any) => {
      const found = stocks.find((s: any) => s.warehouse_id == wh.id);
      return {
        warehouse_id: wh.id,
        warehouse_name: wh.name,
        warehouse_code: wh.code,
        stock_available: found ? (found.stock_available || 0) : 0,
        is_default: found ? (found.is_default || 0) : (wh.id === 8 ? 1 : 0)
      };
    });

    // keep any warehouse that has stock but isn't in warehouse_list
    stocks.forEach((s: any) => {
      if (!full.some((f: any) => f.warehouse_id == s.warehouse_id)) full.push(s);
    });
    return full;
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
        const stockData = (item.warehouse_stocks || []).find((s: any) => Number(s.warehouse_id) === firstId);
        item.selected_warehouse_stock = stockData ? (stockData.stock_available || 0) : 0;
        item.selected_warehouse_name = stockData ? (stockData.warehouse_name || '') : '';
        item.stock_available = item.selected_warehouse_stock;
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
  getWarehouseStock(item: any, warehouseId: number): string {
    if (!warehouseId || !item.warehouse_stocks || item.warehouse_stocks.length === 0) {
      return '0';
    }
    const stock = item.warehouse_stocks.find(s => s.warehouse_id == warehouseId);
    return stock ? stock.stock_available.toString() : '0';
  }

  onWarehouseChange(event: any, index: number): void {
    const warehouseId = event.target.value ? parseInt(event.target.value) : null;
    const item = this.model.items[index];
    if (warehouseId && item.warehouse_stocks && item.warehouse_stocks.length > 0) {
      const stockData = item.warehouse_stocks.find(s => s.warehouse_id === warehouseId);
      const warehouseStock = stockData ? stockData.stock_available : 0;
      item.selected_warehouse_stock = warehouseStock;
      item.selected_warehouse_name = stockData ? stockData.warehouse_name : '';
      const currentQty = parseFloat(item.quantity) || 0;
      if (currentQty > warehouseStock && warehouseStock > 0) {
        this.alertService.showAlert(
          'Stock Alert',
          `Insufficient stock for ${item.item_name} at ${item.selected_warehouse_name}. Available: ${warehouseStock}, Requested: ${currentQty}`,
          'warning'
        );
      }
    } else {
      item.selected_warehouse_stock = 0;
      item.selected_warehouse_name = '';
    }
  }

  private checkStockAvailability(index: number): void {
    const item = this.model.items[index];
    const requestedQty = parseFloat(item.quantity) || 0;
    const availableStock = parseFloat(item.selected_warehouse_stock) || 0;
    if (requestedQty > availableStock && availableStock > 0) {
      this.alertService.showAlert(
        'Insufficient Stock',
        `Insufficient stock for ${item.item_name} at ${item.selected_warehouse_name || 'selected warehouse'}. Available: ${availableStock}, Requested: ${requestedQty}`,
        'warning'
      );
    }
  }

  preventNegative(event: KeyboardEvent): void {
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  validateDiscount(item: any) {
    this.modalService.validateDiscount(this, item);
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list?.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }

  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('Tax code changed to:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
  }

  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;
    const tax_rate = parseFloat(item.tax_rate) || 0;
    const customerPrice = quantity * soldPrice;
    const tax_amount = customerPrice * tax_rate / 100;
    item.tax_amount = tax_amount;
    let total_amount = customerPrice + tax_amount;
    return total_amount;
  }

  // updateGrandTotal(): void {
  //   this.recalculateFooterTotals();
  // }

  updateGrandTotal(): void {
    if (this.isApplyingFooterDiscount || this.isApplyingSpecialDiscount) return;
    this.recalculateFooterTotals();
  }

  get activeItems() {
    // Get all non-deleted items
    const active = this.model.items?.filter(i => !i.is_deleted) || [];
    this.applyAllowedDefaultWarehouse(active);

    // ── ADD: mark lines that are fully delivered (Line Status = Closed) ──
    active.forEach((item: any) => {
      item.is_delivery_closed = (item.delivery_status === 2 || item.delivery_status === '2');
    });
    // ───────────────────────────────────────────────────────────────────

    // Check if there's already an empty row
    const hasEmptyRow = active.some(item => !item.item_id || item.item_id === '');

    // Only add empty row if there are items AND no empty row exists
    if (!hasEmptyRow && active.length > 0) {
      active.push({
        id: '',
        item_id: '',
        item_no: '',
        quantity: 1,
        unit_price: '',
        cog_distr_rule: '',
        discount: 0.00,
        distr_rule: '',
        tax_code: '9',
        total: '',
        uom_code: '',
        remarks: '',
        cost_center_id: '',
        quotation_quantity: '',
        is_deleted: false,
        project_details: '',
        mailestone: '',
        sold_price: 0,
        discount_amount: 0,
        discount_percent: 0,
        mrp_unit_price: 0,
        warehouse_id: null,
        warehouse_stocks: [],
        selected_warehouse_stock: 0,
        selected_warehouse_name: '',
        stock_available: 0,
        motor_warranty: this.model.motor_warranty ?? null,
        other_parts_warranty: this.model.other_parts_warranty ?? null,
        consumable_warranty: this.model.consumable_warranty ?? null,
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
      this.resetItemData(item);
    } else {
      this.model.items.splice(index, 1);
    }
    this.model.items = [...this.model.items];

    const remainingItems = this.model.items.filter(i => !i.is_deleted && i.item_id && i.item_id !== '');
    if (remainingItems.length === 0) {
      this.resetFooterFields();
    } else {
      // ✅ Recalculate discounts proportionally
      // this.recalculateDiscountsProportionally();
      this.updateGrandTotal();
    }
  }

  // markForDeletion(item: any, index: number): void {
  //     if (item.id && item.id !== '') {
  //         item.is_deleted = true;
  //         if (!this.itemsToDelete.includes(item.id)) {
  //             this.itemsToDelete.push(item.id);
  //         }
  //         this.resetItemData(item);
  //     } else {
  //         // For new unsaved items, just remove them completely
  //         this.model.items.splice(index, 1);
  //     }
  //     this.model.items = [...this.model.items];
  //     const remainingItems = this.model.items.filter(i => !i.is_deleted && i.item_id && i.item_id !== '');
  //     if (remainingItems.length === 0) {
  //         this.resetFooterFields();
  //     } else {
  //         // FIX: Force recalculation of footer totals
  //         this.recalculateFooterTotals();
  //     }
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
    // item.tax_code = this.default_tax_code || '';
    // item.tax_rate = this.getTaxRate(this.default_tax_code || '') || '';
    item.tax_code = '9';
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

  // private resetItemData(item: any): void {
  //     // Reset ALL item fields to empty/default state
  //     item.item_id = '';
  //     item.item_no = '';
  //     item.item_name = '';
  //     item.quantity = 1;
  //     item.sold_price = 0;
  //     item.discount = 0;
  //     item.discount_percent = 0;
  //     item.discount_amount = 0;
  //     item.total_after_discount = 0;
  //     item.total = 0;
  //     item.tax_amount = 0;
  //     item.tax_code = this.default_tax_code || '';
  //     item.tax_rate = this.getTaxRate(this.default_tax_code || '') || '';
  //     item.uom_code = '';
  //     item.warehouse_id = null;
  //     item.selected_warehouse_stock = 0;
  //     item.selected_warehouse_name = '';
  //     item.stock_available = 0;
  //     item.warehouse_stocks = [];
  //     item.mrp_unit_price = 0;
  //     item.unit_price = 0;
  // }

  private clearItemData(item: any): void {
    // Clear all item-related fields
    item.item_id = '';
    item.item_no = '';
    item.item_name = '';
    item.quantity = '';
    item.unit_price = '';
    item.sold_price = 0;
    item.discount = 0;
    item.discount_percent = 0;
    item.discount_amount = 0;
    item.total_after_discount = 0;
    item.total = 0;
    item.tax_amount = 0;
    item.tax_code = '';
    item.tax_rate = '';
    item.uom_code = '';
    item.warehouse_id = null;
    item.selected_warehouse_stock = 0;
    item.selected_warehouse_name = '';
    item.stock_available = 0;
    item.warehouse_stocks = [];
    item.mrp_unit_price = 0;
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

  restoreItem(item: any): void {
    item.is_deleted = false;
    const index = this.itemsToDelete.indexOf(item.id);
    if (index > -1) {
      this.itemsToDelete.splice(index, 1);
    }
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
    return num.toFixed(2);
  }

  addOneMonth(date: Date): string {
    const d = new Date(date);
    d.setMonth(d.getMonth() + 1);
    if (d.getMonth() !== (date.getMonth() + 1) % 12) {
      d.setDate(0);
    }
    return d.toISOString().slice(0, 10);
  }

  send() { this.ngForm.onSubmit(undefined); }

  hasMinimumAttachments(): boolean {
    return this.model.attachments_list && this.model.attachments_list.length > 0;
  }

  isAttachmentRequirementSatisfied(): boolean {
    const hasGST = !!this.getAttachmentByType('gst');
    const hasPAN = !!this.getAttachmentByType('pan');
    const hasRentalAgreement = !!this.getAttachmentByType('rental_agreement');
    if (hasGST) return true;
    if (hasPAN && hasRentalAgreement) return true;
    return false;
  }

  getAttachmentErrorMessage(): string {
    const hasGST = !!this.getAttachmentByType('gst');
    const hasPAN = !!this.getAttachmentByType('pan');
    const hasRentalAgreement = !!this.getAttachmentByType('rental_agreement');
    if (!hasGST && !hasPAN && !hasRentalAgreement) {
      return "Please upload either:\n• GST Certificate, OR\n• Both PAN Card AND Rental Agreement";
    }
    if (hasPAN && !hasRentalAgreement) {
      return "Rental Agreement is mandatory when PAN Card is uploaded";
    }
    if (hasRentalAgreement && !hasPAN) {
      return "PAN Card is mandatory when Rental Agreement is uploaded";
    }
    return "Please upload valid document combination";
  }

  private initializeWarehouseStockForItems(): void {
    this.model.items.forEach((item: any, index: number) => {
      if (item.selected_warehouse_stock !== undefined && item.selected_warehouse_stock !== null && item.selected_warehouse_stock > 0) {
        return;
      }
      if (item.warehouse_stocks && item.warehouse_stocks.length > 0) {
        if (item.warehouse_id) {
          const stockData = item.warehouse_stocks.find(s => s.warehouse_id == item.warehouse_id);
          if (stockData) {
            item.selected_warehouse_stock = stockData.stock_available;
            item.selected_warehouse_name = stockData.warehouse_name;
          } else {
            const firstStock = item.warehouse_stocks.find(s => s.stock_available > 0);
            if (firstStock) {
              item.warehouse_id = firstStock.warehouse_id;
              item.selected_warehouse_stock = firstStock.stock_available;
              item.selected_warehouse_name = firstStock.warehouse_name;
            }
          }
        } else {
          const firstStock = item.warehouse_stocks.find(s => s.stock_available > 0);
          if (firstStock) {
            item.warehouse_id = firstStock.warehouse_id;
            item.selected_warehouse_stock = firstStock.stock_available;
            item.selected_warehouse_name = firstStock.warehouse_name;
          }
        }
      }
    });
  }

  private validateWarehouseSelection(): boolean {
    const itemsWithoutWarehouse = [];
    for (let i = 0; i < this.model.items.length; i++) {
      const item = this.model.items[i];
      if (item.item_id && item.item_id !== '') {
        if (!item.warehouse_id || item.warehouse_id === '') {
          itemsWithoutWarehouse.push(item.item_name);
        }
      }
    }
    // if (itemsWithoutWarehouse.length > 0) {
    //   this.alertService.showAlert(
    //     'Warehouse Selection Required',
    //     `Please select a warehouse for the following items:\n\n${itemsWithoutWarehouse.join('\n')}`,
    //     'warning'
    //   );
    //   return false;
    // }
    return true;
  }

  //   validateAttachDocument(): boolean {
  //     if (!this.model.attach_document_type) {
  //         this.alertService.showAlert(
  //             'Attach Document Required',
  //             'Please select a document type to attach.',
  //             'warning'
  //         );
  //         return false;
  //     }

  //     const docType = this.model.attach_document_type;
  //     const hasAttachment = this.getAttachmentByType(docType);

  //     if (!hasAttachment) {
  //         const docName = this.attach_document_list.find(d => d.value === docType)?.name || docType;
  //         this.alertService.showAlert(
  //             'Attachment Required',
  //             `Please upload the ${docName} attachment. This document is mandatory for this Sales Order.`,
  //             'warning'
  //         );
  //         return false;
  //     }

  //     return true;
  // }
  /**
   * Get the name of the selected document type
   */
  getSelectedDocumentName(): string {
    if (!this.model.attach_document_type) return '';
    const doc = this.attach_document_list.find(d => d.value === this.model.attach_document_type);
    return doc ? doc.name : this.model.attach_document_type;
  }

  /**
   * Check if the required attachment exists based on selected document type
   */
  hasRequiredAttachment(): boolean {
    if (!this.model.attach_document_type) return true; // No selection = no requirement
    return !!this.getAttachmentByType(this.model.attach_document_type);
  }

  /**
   * Validate attachment requirement - only when a document type is selected
   */
  validateAttachDocument(): boolean {
    // If no document type selected, validation passes (not required)
    if (!this.model.attach_document_type) {
      return true;
    }

    const docType = this.model.attach_document_type;
    const hasAttachment = this.getAttachmentByType(docType);

    if (!hasAttachment) {
      const docName = this.getSelectedDocumentName();
      this.alertService.showAlert(
        'Attachment Required',
        `Please upload the ${docName}. This document is mandatory because you selected it in the "Attach Document" field.`,
        'warning'
      );
      return false;
    }

    return true;
  }

  isAttachmentRequired(): boolean {
    return !!this.model.attach_document_type;
  }

  // saveFormsubmit(f: NgForm) {
  //   if (this.model.customer_id && !this.model.customer?.accounts_receivable_id) {
  //   this.alertService.showAlert(
  //     "Warning!",
  //     `Accounts Receivable account is not set for "${this.model.customer?.name || this.model.name}". Please update it in the Business Partner master before saving this delivery.`,
  //     "warning"
  //   );
  //   return;  
  // }
  //   let dataModel = this.model;
  //   let itemId = dataModel.id;
  //   if (!this.validateAttachDocument()) {
  //       return;
  //   }
  //      if (this.selectedTaxRate > 0) {
  //       const matchingRate = this.tax_rates_list.find(t => t.rate === this.selectedTaxRate);
  //       if (matchingRate) {
  //           this.model.tax_rate_id = matchingRate.id;
  //       }
  //   } else if (this.selectedTaxRate === 0) {
  //       // For 0% GST, find the 0% rate ID
  //       const matchingRate = this.tax_rates_list.find(t => t.rate === 0);
  //       if (matchingRate) {
  //           this.model.tax_rate_id = matchingRate.id;
  //       }
  //   }

  //      // Convert sold_price 
  //   if (dataModel.items && dataModel.items.length) {
  //       dataModel.items.forEach(item => {
  //           if (item.sold_price !== undefined && item.sold_price !== null && item.sold_price !== '') {
  //               item.sold_price = parseFloat(item.sold_price) || 0;
  //           }
  //           // if (item.quantity !== undefined && item.quantity !== null && item.quantity !== '') {
  //           //     item.quantity = parseFloat(item.quantity) || 0;
  //           // }
  //           // if (item.discount_amount !== undefined && item.discount_amount !== null && item.discount_amount !== '') {
  //           //     item.discount_amount = parseFloat(item.discount_amount) || 0;
  //           // }
  //           // if (item.discount_percent !== undefined && item.discount_percent !== null && item.discount_percent !== '') {
  //           //     item.discount_percent = parseFloat(item.discount_percent) || 0;
  //           // }
  //           // if (item.total_after_discount !== undefined && item.total_after_discount !== null && item.total_after_discount !== '') {
  //           //     item.total_after_discount = parseFloat(item.total_after_discount) || 0;
  //           // }
  //           // if (item.total !== undefined && item.total !== null && item.total !== '') {
  //           //     item.total = parseFloat(item.total) || 0;
  //           // }
  //           // if (item.tax_amount !== undefined && item.tax_amount !== null && item.tax_amount !== '') {
  //           //     item.tax_amount = parseFloat(item.tax_amount) || 0;
  //           // }
  //           // if (item.sub_total !== undefined && item.sub_total !== null && item.sub_total !== '') {
  //           //     item.sub_total = parseFloat(item.sub_total) || 0;
  //           // }

  //             if (!item.warehouse_id || item.warehouse_id === '' || item.warehouse_id === null) {
  //               item.warehouse_id = 8; // Default to Peedampalli

  //               // Also set the selected warehouse stock from warehouse_stocks
  //               if (item.warehouse_stocks && item.warehouse_stocks.length > 0) {
  //                   const stockData = item.warehouse_stocks.find((s: any) => s.warehouse_id == 8);
  //                   if (stockData) {
  //                       item.selected_warehouse_stock = stockData.stock_available;
  //                       item.selected_warehouse_name = stockData.warehouse_name;
  //                       item.stock_available = stockData.stock_available;
  //                   } else {
  //                       // If warehouse 8 not found in stocks, use first available
  //                       const firstStock = item.warehouse_stocks[0];
  //                       item.warehouse_id = firstStock.warehouse_id;
  //                       item.selected_warehouse_stock = firstStock.stock_available;
  //                       item.selected_warehouse_name = firstStock.warehouse_name;
  //                       item.stock_available = firstStock.stock_available;
  //                   }
  //               }
  //           }
  //       });
  //   }

  //   // if (dataModel.sub_total) dataModel.sub_total = parseFloat(dataModel.sub_total) || 0;
  //   // if (dataModel.gross_amount) dataModel.gross_amount = parseFloat(dataModel.gross_amount) || 0;
  //   // if (dataModel.discount) dataModel.discount = parseFloat(dataModel.discount) || 0;
  //   // if (dataModel.discount_percent) dataModel.discount_percent = parseFloat(dataModel.discount_percent) || 0;
  //   // if (dataModel.tax) dataModel.tax = parseFloat(dataModel.tax) || 0;
  //   // if (dataModel.freight) dataModel.freight = parseFloat(dataModel.freight) || 0;
  //   // if (dataModel.special_discount) dataModel.special_discount = parseFloat(dataModel.special_discount) || 0;
  //   // if (dataModel.special_discount_percent) dataModel.special_discount_percent = parseFloat(dataModel.special_discount_percent) || 0;
  //   // if (dataModel.round_off) dataModel.round_off = parseFloat(dataModel.round_off) || 0;
  //   // if (dataModel.total) dataModel.total = parseFloat(dataModel.total) || 0;



  //   if (!this.validateOpenQuantities()) {
  //     return;
  //   }
  //   if (!this.validateWarehouseSelection()) {
  //     return;
  //   }
  //     // ✅ COMMENT OUT THIS ENTIRE STOCK VALIDATION BLOCK
  //   /*
  //   const stockValidationErrors = [];
  //   // for (let i = 0; i < this.model.items.length; i++) {
  //   //   const item = this.model.items[i];
  //   //   if (item.item_id && item.item_id !== '' && item.warehouse_id) {
  //   //     const requestedQty = parseFloat(item.quantity) || 0;
  //   //     const availableStock = parseFloat(item.selected_warehouse_stock) || 0;
  //   //     if (requestedQty > availableStock) {
  //   //       stockValidationErrors.push(
  //   //         `${item.item_name} at ${item.selected_warehouse_name || 'warehouse'}: Requested ${requestedQty}, Available ${availableStock}`
  //   //       );
  //   //     }
  //   //   }
  //   // }

  //   for (let i = 0; i < this.model.items.length; i++) {
  //     const item = this.model.items[i];
  //     if (item.is_deleted) continue;
  //     if (item.item_id && item.item_id !== '' && item.warehouse_id) {
  //       const requestedQty = parseFloat(item.quantity) || 0;
  //       // const availableStock = parseFloat(item.selected_warehouse_stock) || 0;
  //       let availableStock = parseFloat(item.selected_warehouse_stock) || 0;
  //       if (availableStock === 0 && item.warehouse_stocks && item.warehouse_stocks.length > 0) {
  //       const stockData = item.warehouse_stocks.find(s => s.warehouse_id == item.warehouse_id);
  //       if (stockData) availableStock = parseFloat(stockData.stock_available) || 0;
  //       }
  //       if (requestedQty > availableStock) {
  //         stockValidationErrors.push(
  //           `${item.item_name} at ${item.selected_warehouse_name || 'warehouse'}: Requested ${requestedQty}, Available ${availableStock}`
  //         );
  //       }
  //     }
  //   }
  //   if (stockValidationErrors.length > 0) {
  //     this.alertService.showAlert(
  //       'Stock Validation Failed',
  //       `The following items have insufficient stock:\n\n${stockValidationErrors.join('\n')}`,
  //       'error'
  //     );
  //     return;
  //   }
  //     */
  //   if (!this.model.sales_emp_id && this.login_user?.id) {
  //     this.model.sales_emp_id = this.login_user.id;
  //   }

  //   const itemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');
  //   if (itemsData.length == 0) {
  //     this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
  //     return;
  //   }

  //   // Validate all items have Sold Price <= MRP
  //   // for (let i = 0; i < itemsData.length; i++) {
  //   //   if (!this.validateSoldPrice(itemsData[i])) {
  //   //     return;
  //   //   }
  //   // }

  //   const revisionsitemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '' && existingItem.revision_flg == 1);
  //   if (revisionsitemsData.length > 0) {
  //     let old_revision_id = this.model.revision_id;
  //     let revision_id = old_revision_id + 1;
  //     this.model.revision_id = revision_id;
  //     this.model.revision_flg = 1;
  //     this.model.old_revision_id = old_revision_id;
  //     this.model.items.forEach(item => {
  //       item.revision_id = revision_id;
  //     });
  //   }

  //   if (itemId == "" || itemId == undefined) {
  //     this.saveItem(dataModel);
  //   } else {
  //     this.updateItem(dataModel);
  //   }
  // }
  saveFormsubmit(f: NgForm) {
    // if (this.model.customer_id && !this.model.customer?.accounts_receivable_id) {

    //   // NEW: if the user already picked an Accounts Receivable in the inline
    //   // field on this screen, save it to the Business Partner first, then
    //   // continue with the normal save flow unchanged.
    //   if (this.customer_accounts_receivable_id) {
    //     this.updateCustomerAccountsReceivable(
    //       this.model.customer_id,
    //       this.customer_accounts_receivable_id,
    //       () => {
    //         this.model.customer.accounts_receivable_id = this.customer_accounts_receivable_id;
    //         this.model.customer.accounts_receivable_no = this.customer_accounts_receivable_no;
    //         this.model.customer.accounts_receivable_name = this.customer_accounts_receivable_name;
    //         this.proceedWithSave(f);
    //       }
    //     );
    //     return;
    //   }

    //   this.alertService.showAlert(
    //     "Warning!",
    //     `Accounts Receivable account is not set for "${this.model.customer?.name || this.model.name}". Please update it in the Business Partner master before saving this delivery.`,
    //     "warning"
    //   );
    //   return;
    // }
    this.proceedWithSave(f);
  }

  private proceedWithSave(f: NgForm) {
    let dataModel = this.model;
    let itemId = dataModel.id;
    if (!this.validateAttachDocument()) {
      return;
    }
    if (this.selectedTaxRate > 0) {
      const matchingRate = this.tax_rates_list.find(t => t.rate === this.selectedTaxRate);
      if (matchingRate) {
        this.model.tax_rate_id = matchingRate.id;
      }
    } else if (this.selectedTaxRate === 0) {
      // For 0% GST, find the 0% rate ID
      const matchingRate = this.tax_rates_list.find(t => t.rate === 0);
      if (matchingRate) {
        this.model.tax_rate_id = matchingRate.id;
      }
    }

    // Convert sold_price 
    if (dataModel.items && dataModel.items.length) {
      dataModel.items.forEach(item => {
        if (item.sold_price !== undefined && item.sold_price !== null && item.sold_price !== '') {
          item.sold_price = parseFloat(item.sold_price) || 0;
        }

        if (!item.warehouse_id || item.warehouse_id === '' || item.warehouse_id === null) {
          item.warehouse_id = 8; // Default to Peedampalli

          if (item.warehouse_stocks && item.warehouse_stocks.length > 0) {
            const stockData = item.warehouse_stocks.find((s: any) => s.warehouse_id == 8);
            if (stockData) {
              item.selected_warehouse_stock = stockData.stock_available;
              item.selected_warehouse_name = stockData.warehouse_name;
              item.stock_available = stockData.stock_available;
            } else {
              const firstStock = item.warehouse_stocks[0];
              item.warehouse_id = firstStock.warehouse_id;
              item.selected_warehouse_stock = firstStock.stock_available;
              item.selected_warehouse_name = firstStock.warehouse_name;
              item.stock_available = firstStock.stock_available;
            }
          }
        }
      });
    }

    if (!this.validateOpenQuantities()) {
      return;
    }
    if (!this.validateWarehouseSelection()) {
      return;
    }

    if (!this.model.sales_emp_id && this.login_user?.id) {
      this.model.sales_emp_id = this.login_user.id;
    }

    const itemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');
    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
      return;
    }

    if (this.hasZeroSoldPrice()) {
      this.alertService.showAlert(
        'Warning!',
        'Sold price cannot be 0 for any item. Please update the price before saving.',
        'warning'
      );
      return;
    }

    const inactiveNames = this.getInactiveItemNames();
    if (inactiveNames.length > 0) {
      this.showInactiveItemsAlert(inactiveNames);
      return;
    }

    const revisionsitemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '' && existingItem.revision_flg == 1);
    if (revisionsitemsData.length > 0) {
      let old_revision_id = this.model.revision_id;
      let revision_id = old_revision_id + 1;
      this.model.revision_id = revision_id;
      this.model.revision_flg = 1;
      this.model.old_revision_id = old_revision_id;
      this.model.items.forEach(item => {
        item.revision_id = revision_id;
      });
    }

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: this.model.branch_id, menu_id: this.menuId })
      .subscribe(data => {
        if (data.data != '') {
          this.model.order_no = data.data;
        } else {
          this.model.order_no = '';
          this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
          return;
        }
      });
  }

  private async fetchWarehouseStocksForItemPreserveSelection(itemId: number, index: number): Promise<void> {
    try {
      const result = await this.apiService.get(`items/${itemId}/warehouse-stocks`).toPromise();

      console.log(`API Response for item ${itemId}:`, result);
      console.log(`Result status:`, result.status);
      console.log(`Result data:`, result.data);
      if (result.status === 'success' && result.data) {
        const item = this.model.items[index];
        const savedWarehouseId = item.warehouse_id;
        const savedSelectedStock = item.selected_warehouse_stock;
        const savedSelectedName = item.selected_warehouse_name;
        this.model.items[index].warehouse_stocks = result.data;
        this.model.items[index].warehouse_id = savedWarehouseId;
        this.model.items[index].selected_warehouse_stock = savedSelectedStock;
        this.model.items[index].selected_warehouse_name = savedSelectedName;
      }
    } catch (error) {
      console.error('Error fetching warehouse stocks:', error);
    }
  }


  // getItemData(item_id: any) {
  //     this.apiService.get('salesorder/' + item_id)
  //         .subscribe((data) => {
  //           this.model = data.data;
  //           this.bindSalesEmployee();
  //             this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
  //             this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
  //             this.model.discount = this.formatNumber(this.model.discount || 0);
  //             this.model.tax = this.formatNumber(this.model.tax || 0);
  //             this.model.freight = this.formatNumber(this.model.freight || 0);
  //             this.model.round_off = this.formatNumber(this.model.round_off || 0);
  //             this.model.total = this.formatNumber(this.model.total || 0);
  //     this.model.tele_caller_name = data.data.tele_caller_name || '';
  //             this.model.referred_by = data.data.referred_by || '';
  //             this.model.referral_contact = data.data.referral_contact || '';
  //             if (!this.model.so_attachments_list) {
  //                 this.model.so_attachments_list = [];
  //             }

  //             if (this.model.sales_emp_id && this.sales_emp_list?.length > 0) {
  //                 const found = this.sales_emp_list.find(emp => emp.id == this.model.sales_emp_id);
  //                 if (found) {
  //                     this.selectedSalesEmployee = found;
  //                     this.model.sales_emp_id_display = found.name;
  //                 }
  //             }

  //             // Map items with basic data including warehouse_id from database
  //             this.model.items = this.model.items.map(item => {
  //                 if (!item.item_id) return item;
  //                    let warehouseId = item.warehouse_id;
  //                 let selectedStock = item.selected_warehouse_stock || 0;
  //                 let selectedName = item.selected_warehouse_name || '';

  //                 if (!warehouseId || warehouseId === '' || warehouseId === null) {
  //                     warehouseId = 8; // Default to Peedampalli

  //                     // Find stock for warehouse 8
  //                     if (item.warehouse_stocks && item.warehouse_stocks.length > 0) {
  //                         const stockData = item.warehouse_stocks.find((s: any) => s.warehouse_id == 8);
  //                         if (stockData) {
  //                             selectedStock = stockData.stock_available;
  //                             selectedName = stockData.warehouse_name;
  //                         } else {
  //                             // Use first available
  //                             const first = item.warehouse_stocks[0];
  //                             warehouseId = first.warehouse_id;
  //                             selectedStock = first.stock_available;
  //                             selectedName = first.warehouse_name;
  //                         }
  //                     }
  //                 } else {
  //                     // Find stock for existing warehouse_id
  //                     if (item.warehouse_stocks && item.warehouse_stocks.length > 0) {
  //                         const stockData = item.warehouse_stocks.find((s: any) => s.warehouse_id == warehouseId);
  //                         if (stockData) {
  //                             selectedStock = stockData.stock_available;
  //                             selectedName = stockData.warehouse_name;
  //                         }
  //                     }
  //                 }
  //                 return {
  //                     ...item,
  //                     skipValidation: false,
  //                     warehouse_id: item.warehouse_id, // Keep the warehouse_id from database
  //                     selected_warehouse_stock: item.selected_warehouse_stock || 0,
  //                     selected_warehouse_name: item.selected_warehouse_name || '',
  //                     stock_available: item.stock_available || 0,
  //                     warehouse_stocks: [], // Will be populated
  //                     sold_price: item.sold_price || (item.total_after_discount / (item.quantity || 1)) || 0,
  //                     discount_amount: item.discount_amount || item.discount || 0,
  //                     discount_percent: item.discount_percent || 0,
  //                     mrp_unit_price: item.mrp_unit_price || item.unit_price || 0
  //                 };
  //             });

  //             // Load warehouse stocks for all items
  //             this.loadAllWarehouseStocks();

  //             if (this.model.status != "Open") {
  //                 this.is_disabled = true;
  //             }
  //             if (this.model.payment_term_id) {
  //                 this.calculateDueDate();
  //             }
  //             this.addInput('');
  //             this.initializeContextMenus();
  //         });
  // }

  getItemData(item_id: any) {
    this.apiService.get('salesorder/' + item_id)
      .subscribe((data) => {
        this.model = data.data;
        this.bindSalesEmployee();
        this.model.sub_total = this.formatNumber(this.model.sub_total || null);
        this.model.discount_percent = this.formatNumber(this.model.discount_percent || null);
        this.model.discount = this.formatNumber(this.model.discount || null);
        this.model.tax = this.formatNumber(this.model.tax || null);
        this.model.freight = this.formatNumber(this.model.freight || null);
        this.model.round_off = this.formatNumber(this.model.round_off || null);
        this.model.total = this.formatNumber(this.model.total || null);
        const savedTax = parseFloat(this.model.tax) || null;
        const savedGross = parseFloat(this.model.gross_amount) || 0;

        // // First, check if we have a specific tax rate saved
        // if (this.model.tax_rate_id) {
        //     const matchingRate = this.tax_rates_list.find(t => t.id == this.model.tax_rate_id);
        //     this.selectedTaxRate = matchingRate ? matchingRate.rate : 0;
        // } else if (savedTax > 0 && savedGross > 0) {
        //     const calculatedRate = (savedTax / savedGross) * 100;
        //     const matchingRate = this.tax_rates_list.find(t => Math.abs(t.rate - calculatedRate) < 0.5);
        //     this.selectedTaxRate = matchingRate ? matchingRate.rate : 0;
        // } else {
        //     // ✅ If tax is 0, check if it's 0% GST or just no tax
        //     if (savedTax === 0 && this.model.tax_rate_id) {
        //         const matchingRate = this.tax_rates_list.find(t => t.id == this.model.tax_rate_id);
        //         this.selectedTaxRate = matchingRate ? matchingRate.rate : 0;
        //     } else {
        //         this.selectedTaxRate = 0;
        //     }
        // }

        const hasTaxRateId = this.model.tax_rate_id !== null
          && this.model.tax_rate_id !== undefined
          && this.model.tax_rate_id !== '';

        if (hasTaxRateId) {
          const matchingRate = this.tax_rates_list.find(t => t.id == this.model.tax_rate_id);
          this.selectedTaxRate = matchingRate ? matchingRate.rate : 0;
        } else if (savedTax > 0 && savedGross > 0) {
          const calculatedRate = (savedTax / savedGross) * 100;
          const matchingRate = this.tax_rates_list.find(t => Math.abs(t.rate - calculatedRate) < 0.5);
          this.selectedTaxRate = matchingRate ? matchingRate.rate : 0;
        } else {
          this.selectedTaxRate = 0;
        }

        this.model.tele_caller_name = data.data.tele_caller_name || '';
        this.model.referred_by = data.data.referred_by || '';
        this.model.referral_contact = data.data.referral_contact || '';
        this.model.future_gst_no = data.data.future_gst_no || '';
        this.model.attach_document_type = data.data.attach_document_type || '';
        if (!this.model.so_attachments_list) {
          this.model.so_attachments_list = [];
        }

        if (this.model.sales_emp_id && this.sales_emp_list?.length > 0) {
          const found = this.sales_emp_list.find(emp => emp.id == this.model.sales_emp_id);
          if (found) {
            this.selectedSalesEmployee = found;
            this.model.sales_emp_id_display = found.name;
          }
        }

        // 🔥 FIX: Map items using all_warehouse_stocks from response
        this.model.items = this.model.items.map(item => {
          if (!item.item_id) return item;

          // 🔥 CRITICAL: Use all_warehouse_stocks from the response
          let warehouseStocks = [];

          // Check if all_warehouse_stocks exists in the response
          if (item.all_warehouse_stocks && item.all_warehouse_stocks.length > 0) {
            // Transform all_warehouse_stocks to warehouse_stocks format
            warehouseStocks = item.all_warehouse_stocks.map((wh: any) => ({
              warehouse_id: wh.warehouse_id,
              warehouse_name: wh.warehouse_name,
              warehouse_code: wh.warehouse_code,
              stock_available: wh.stock_available || 0,
              is_default: wh.is_selected ? 1 : 0
            }));
            console.log('Using all_warehouse_stocks from response:', warehouseStocks);
          }
          // Fallback: if all_warehouse_stocks is empty, use warehouse_list
          else if (this.warehouse_list && this.warehouse_list.length > 0) {
            warehouseStocks = this.warehouse_list.map((wh: any) => ({
              warehouse_id: wh.id,
              warehouse_name: wh.name,
              warehouse_code: wh.code,
              stock_available: 0,
              is_default: wh.id === 8 ? 1 : 0
            }));
          }
          // Ultimate fallback
          else if (item.warehouse_id) {
            warehouseStocks = [{
              warehouse_id: item.warehouse_id,
              warehouse_name: item.warehouse_name || this.getWarehouseName(item.warehouse_id) || 'Peedampalli',
              stock_available: item.selected_warehouse_stock || 0,
              is_default: item.warehouse_id === 8 ? 1 : 0
            }];
          }

          warehouseStocks = this.buildFullWarehouseStocks(warehouseStocks);

          // Find the selected warehouse (from database)
          let selectedWarehouseId = item.warehouse_id || 8;
          let selectedStock = item.selected_warehouse_stock || 0;
          let selectedName = item.selected_warehouse_name || '';

          // Find the stock data for the selected warehouse
          if (warehouseStocks.length > 0) {
            const stockData = warehouseStocks.find((s: any) => s.warehouse_id == selectedWarehouseId);
            if (stockData) {
              selectedStock = stockData.stock_available || 0;
              selectedName = stockData.warehouse_name || '';
            }
          }

          return {
            ...item,
            skipValidation: false,
            warehouse_id: selectedWarehouseId,
            warehouse_stocks: warehouseStocks, // ✅ ALL warehouses
            selected_warehouse_stock: selectedStock,
            selected_warehouse_name: selectedName,
            stock_available: selectedStock,
            sold_price: item.sold_price || (item.total_after_discount / (item.quantity || 1)) || 0,
            discount_amount: item.discount_amount || item.discount || 0,
            discount_percent: item.discount_percent || 0,
            mrp_unit_price: item.mrp_unit_price || item.unit_price || 0
          };
        });

        // No need to call loadAllWarehouseStocks since we already have all warehouses
        // Just update stock values if needed (optional)
        // this.loadAllWarehouseStocks();

        if (this.model.status != "Open") {
          this.is_disabled = true;
        }
        if (this.model.payment_term_id) {
          this.calculateDueDate();
        }
        this.addInput('');
        this.initializeContextMenus();
      });
  }

  // Helper method to get warehouse name from warehouse_list
  private getWarehouseName(warehouseId: number): string {
    if (!this.warehouse_list || this.warehouse_list.length === 0) return '';
    const warehouse = this.warehouse_list.find((w: any) => w.id == warehouseId);
    return warehouse ? warehouse.name : '';
  }
  // ── Inactive item check ───────────────────────────────────────────────
  private isMasterItemInactive(master: any): boolean {
    const v = master?.is_active;   // 👈 change this field name if your item master uses a different one
    return v === 0 || v === '0' || v === false || v === 'false' ||
      (typeof v === 'string' && v.toLowerCase() === 'inactive');
  }

  private getInactiveItemNames(): string[] {
    const names: string[] = [];
    // only trust the lookup once the item master list has actually loaded
    const masterLoaded = Array.isArray(this.item_list) && this.item_list.length > 0;

    (this.model.items || []).forEach((it: any) => {
      if (!it.item_id || it.item_id === '' || it.is_deleted) return;

      const master = this.item_list?.find((m: any) => m.id == it.item_id);

      // Not in the (active-only) list, or flagged inactive → inactive
      const inactive = master ? this.isMasterItemInactive(master) : masterLoaded;

      if (inactive) {
        names.push(`${it.item_no || ''} - ${it.item_name || ''}`.trim());
      }
    });
    return names;
  }

  private showInactiveItemsAlert(names: string[]): void {
    this.alertService.showAlert(
      'Inactive Item(s)',
      `The following item(s) are inactive:\n\n${names.join('\n')}\n\nPlease replace or remove them to proceed with the Sales Order.`,
      'warning'
    );
  }

  loadAllWarehouseStocks(): void {
    this.model.items.forEach((item: any, index: number) => {
      if (item.item_id && item.item_id !== '') {
        // 🔥 First, ensure we have basic warehouse data from the item itself
        if (!item.warehouse_stocks || item.warehouse_stocks.length === 0) {
          if (item.warehouse_id) {
            item.warehouse_stocks = [{
              warehouse_id: item.warehouse_id,
              warehouse_name: item.warehouse_name || this.getWarehouseName(item.warehouse_id) || 'Peedampalli',
              stock_available: item.selected_warehouse_stock || 0,
              is_default: item.warehouse_id === 8 ? 1 : 0
            }];
          } else {
            // Default to warehouse 8
            item.warehouse_id = 8;
            item.warehouse_stocks = [{
              warehouse_id: 8,
              warehouse_name: this.getWarehouseName(8) || 'Peedampalli',
              stock_available: 0,
              is_default: 1
            }];
            item.selected_warehouse_stock = 0;
            item.selected_warehouse_name = 'Peedampalli';
          }
        }

        // Then try to fetch from API (will update with more data if available)
        this.loadWarehouseStocks(item.item_id, index);
      }
    });
  }
  // loadAllWarehouseStocks(): void {
  //     this.model.items.forEach((item: any, index: number) => {
  //         if (item.item_id && item.item_id !== '') {
  //             this.loadWarehouseStocks(item.item_id, index);
  //         }
  //     });
  // }

  // loadWarehouseStocks(itemId: number, index: number): void {
  //     this.apiService.get(`items/${itemId}/warehouse-stocks`).subscribe({
  //         next: (result) => {
  //             if (result.status === 'success' && result.data && result.data.length > 0) {
  //                 // Set warehouse stocks for dropdown
  //                 this.model.items[index].warehouse_stocks = result.data;

  //                 // If no warehouse_id is set, select the first one
  //                 if (!this.model.items[index].warehouse_id && result.data.length > 0) {
  //                     this.model.items[index].warehouse_id = result.data[0].warehouse_id;
  //                     this.model.items[index].selected_warehouse_stock = result.data[0].stock_available;
  //                     this.model.items[index].selected_warehouse_name = result.data[0].warehouse_name;
  //                 } 
  //                 // If warehouse_id is set, find its stock
  //                 else if (this.model.items[index].warehouse_id) {
  //                     const stockData = result.data.find(s => s.warehouse_id == this.model.items[index].warehouse_id);
  //                     if (stockData) {
  //                         this.model.items[index].selected_warehouse_stock = stockData.stock_available;
  //                         this.model.items[index].selected_warehouse_name = stockData.warehouse_name;
  //                     }
  //                 }

  //                 // Force change detection
  //                 this.model.items = [...this.model.items];
  //             }
  //         },
  //         error: (error) => {
  //             console.error(`Error loading warehouse stocks for item ${itemId}:`, error);
  //         }
  //     });
  // }
  loadWarehouseStocks(itemId: number, index: number): void {
    // 🔥 Check if we already have warehouse_stocks with data
    const currentItem = this.model.items[index];
    if (currentItem.warehouse_stocks && currentItem.warehouse_stocks.length > 0) {
      // Already have data, just ensure selected warehouse is set
      if (currentItem.warehouse_id) {
        const stockData = currentItem.warehouse_stocks.find(s => s.warehouse_id == currentItem.warehouse_id);
        if (stockData) {
          currentItem.selected_warehouse_stock = stockData.stock_available || 0;
          currentItem.selected_warehouse_name = stockData.warehouse_name || '';
          currentItem.stock_available = stockData.stock_available || 0;
        }
      }
      return; // Skip API call if we already have data
    }

    this.apiService.get(`items/${itemId}/warehouse-stocks`).subscribe({
      next: (result) => {
        if (result.status === 'success' && result.data && result.data.length > 0) {
          // Set warehouse stocks for dropdown
          // this.model.items[index].warehouse_stocks = result.data;
          this.model.items[index].warehouse_stocks = this.buildFullWarehouseStocks(result.data);

          // If no warehouse_id is set, select the first one
          if (!this.model.items[index].warehouse_id && result.data.length > 0) {
            this.model.items[index].warehouse_id = result.data[0].warehouse_id;
            this.model.items[index].selected_warehouse_stock = result.data[0].stock_available || 0;
            this.model.items[index].selected_warehouse_name = result.data[0].warehouse_name || '';
            this.model.items[index].stock_available = result.data[0].stock_available || 0;
          }
          // If warehouse_id is set, find its stock
          else if (this.model.items[index].warehouse_id) {
            const stockData = result.data.find(s => s.warehouse_id == this.model.items[index].warehouse_id);
            if (stockData) {
              this.model.items[index].selected_warehouse_stock = stockData.stock_available || 0;
              this.model.items[index].selected_warehouse_name = stockData.warehouse_name || '';
              this.model.items[index].stock_available = stockData.stock_available || 0;
            } else {
              // If selected warehouse not found in stocks, use first available
              const firstStock = result.data[0];
              this.model.items[index].warehouse_id = firstStock.warehouse_id;
              this.model.items[index].selected_warehouse_stock = firstStock.stock_available || 0;
              this.model.items[index].selected_warehouse_name = firstStock.warehouse_name || '';
              this.model.items[index].stock_available = firstStock.stock_available || 0;
            }
          }

          // Force change detection
          this.model.items = [...this.model.items];
        } else {
          // 🔥 If API returns no data, use the data we already have from the item
          console.warn(`No warehouse stocks from API for item ${itemId}, using existing data`);
          // Ensure we have at least the basic warehouse data
          const item = this.model.items[index];
          if (item.warehouse_id && !item.warehouse_stocks?.length) {
            item.warehouse_stocks = [{
              warehouse_id: item.warehouse_id,
              warehouse_name: item.selected_warehouse_name || this.getWarehouseName(item.warehouse_id) || 'Peedampalli',
              stock_available: item.selected_warehouse_stock || 0,
              is_default: item.warehouse_id === 8 ? 1 : 0
            }];
          }
        }
      },
      error: (error) => {
        console.error(`Error loading warehouse stocks for item ${itemId}:`, error);
        // 🔥 On error, ensure we have at least basic warehouse data
        const item = this.model.items[index];
        if (item.warehouse_id && !item.warehouse_stocks?.length) {
          item.warehouse_stocks = [{
            warehouse_id: item.warehouse_id,
            warehouse_name: item.selected_warehouse_name || this.getWarehouseName(item.warehouse_id) || 'Peedampalli',
            stock_available: item.selected_warehouse_stock || 0,
            is_default: item.warehouse_id === 8 ? 1 : 0
          }];
        }
      }
    });
  }

  getDropdownData() {
    this.dropdownLoaded = false;
    const req$ = this.apiService.get('common/getDropdownData').pipe(shareReplay(1));
    this.dropdownRequest$ = req$;
    req$.subscribe({
      next: (data) => {
        this.applyDropdownData(data);
      },
      error: (err) => {
        console.error('Error loading dropdown data:', err);
        this.dropdownRequest$ = null;
      }
    });
  }

  private applyDropdownData(data: any): void {
    const dataList = data?.data;
    if (!dataList) return;
    this.sales_emp_list = dataList?.sales_emp_list;
    this.payment_terms_list = dataList?.payment_terms_list;
    this.uom_group_list = dataList?.uom_group_list;
    this.location_list = dataList?.location_list;
    this.cost_center_list = dataList?.cost_center_list;
    this.item_list = dataList?.item_list || [];
    this.tax_group_list = dataList?.output_taxgroup_list;
    this.warehouse_list = dataList?.warehouse_list || [];
    this.currency_list = dataList?.currency_list;
    this.userbranch_list = dataList?.userbranch_list;
    this.company_list = dataList?.company_list;
    this.cost_heads_list = dataList?.cost_heads_list;
    this.branchshowroom_list = dataList?.branchshowroom_list;
    this.dropdownLoaded = true;
    // this.initializeDefaultSalesEmployee();
    if (!this.itemId || this.itemId == 0) {
      this.initializeDefaultSalesEmployee();
    }
    this.bindSalesEmployee();
  }
  private bindSalesEmployee(): void {

    if (!this.model?.sales_emp_id || !this.sales_emp_list?.length) {
      return;
    }

    const emp = this.sales_emp_list.find(
      x => Number(x.id) === Number(this.model.sales_emp_id)
    );

    if (emp) {
      this.selectedSalesEmployee = emp;
      this.sales_emp_display_name = emp.name;

      console.log('Sales employee bound:', emp);
    }
  }


  selectCountry(country_id: any) {
    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;
      }
    }
  }

  saveItem(model: any) {
    this.apiService.post('salesorder/add', model)
      .subscribe(data => {
        if (data.status == "success") {
          this.toastr.success(data.message, 'Success');
          this.masterService.setSorderDataList(data.data);
          // this.back();
          this.tabService.closeTab(this.tabId);
          this.closeAllTabs();
        } else {
          this.toastr.error(data.message, 'Error');
        }
      });
  }

  updateItem(model: any) {
    this.loadingService.show();
    let itemId = model.id;
    const updateData = {
      ...model,
      items_to_delete: this.itemsToDelete
    };
    this.apiService.post('salesorder/update/' + itemId, updateData)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
            this.model.items = this.model.items.filter(item =>
              !item.is_deleted || !this.itemsToDelete.includes(item.id)
            );
            this.itemsToDelete = [];
            this.toastr.success(data.message, 'Success');
            this.masterService.setSorderDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating sales order:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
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

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked;
  }

  updateExistingItemsTaxCode(): void {
    if (!this.model.items || this.model.items.length === 0) return;
    let newTaxCode = '';
    if (this.model.tax_applicable === 'No' || this.model.tax_applicable === false || this.model.tax_applicable === 'no') {
      const nilTax = this.tax_group_list?.find(t => {
        const rate = parseFloat(t.rate_percentage);
        return rate === 0;
      });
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


  isItemAlreadyAdded(itemId: number, currentIndex?: number): boolean {
    return this.model.items.some((existingItem: any, index: number) => {
      if (currentIndex !== undefined && index === currentIndex) {
        return false;
      }
      return existingItem.item_id && existingItem.item_id === itemId;
    });
  }

  showDuplicateItemAlert(itemName: string): void {
    this.toastr.warning(`"${itemName}" is already added in another line item.`, 'Duplicate Item');
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "customer") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Customer";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        const previousTaxApplicable = this.model.tax_applicable;
        this.model.customer = item;
        this.model.customer_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.model.currency_id = item.currency_id;
        this.bp_currency_id = item.currency_id;
        this.model.tax_applicable = item.tax_applicable;
        this.customer_accounts_receivable_id = null;
        this.customer_accounts_receivable_no = '';
        this.customer_accounts_receivable_name = '';
        if (previousTaxApplicable !== this.model.tax_applicable) {
          this.updateExistingItemsTaxCode();
        }
        this.setDefaultContactPerson();
        // if (!item.accounts_receivable_id) {
        //   this.alertService.showAlert(
        //     "Warning!",
        //     `Accounts Receivable account is not set for "${item.name}". Please update it in the Business Partner master before saving this delivery.`,
        //     "warning"
        //   );
        // }
        this.autoFillFromCustomerBP(item.id);
        modalRef.close();
      });
    } else if (type == "payment_terms") {
      const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    } else if (type == "owner") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.owner = item;
        this.model.owner_id = item.id;
        modalRef.close();
      });
    } else if (type == "bp_project") {
      modalOptions = { keyboard: false, size: 'lg' };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((project: any) => {
        this.model.bp_project = project;
        this.model.bp_project_id = project.id;
        this.model.project_name = project.name;
        if (this.isProjectType) {
          this.updateTaxCodesFromProject(project);
        }
        modalRef.close();
      });
    }
    else if (type == "accounts_receivable") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.customer_accounts_receivable_id = item.id;
        this.customer_accounts_receivable_no = item.account_no;
        this.customer_accounts_receivable_name = item.account_name;
        modalRef.close();
      });
    }
    else if (type == "sales_emp") {
      modalOptions = { keyboard: false, size: 'xl' };
      modalRef = this.mService.open(FindempComponent, modalOptions);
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
    } else if (type == "items") {
      this.updateExistingItemsTaxCode();

      this.modalService.selectMultipleItems(
        this,
        2,  // item_type for sales
        '',
        this.tax_applicable,
        {
          checkDuplicate: (itemId: number) => {
            return this.model.items.some(
              (item: any) => item.item_id === itemId && item.item_name && item.item_name !== ''
            );
          },
          showWarning: (message: string) => {
            this.toastr.error(message, 'Validation Error');
          }
        }
      );
    } else if (type == "enquiry") {
      modalRef = this.mService.open(FindenquiryComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.method = 'Bided_Project';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.getFindItemData(item, 'enquiry');
      });
    } else if (type == "quotation") {
      modalRef = this.mService.open(FindquoteComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.copiedFromQuotation = true;
        this.getFindItemData(item, 'quotation');
      });
    } else if (type == "freight_charges") {
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.module_type = 'sales';
      modalRef.componentInstance.existing_freight_total = parseFloat(this.model.freight) || 0;
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        this.model.freight_charges = item.freight_charges;
        let freight_tax_amount = item.freight_tax_amount;
        let freight_amount = item.freight_amount;
        this.model.freight_tax_amount = freight_tax_amount;
        this.model.freight = this.formatNumber(freight_amount);
        this.recalculateFooterTotals();
      });
    } else if (type === 'salesorder') {
      const modalRef = this.mService.open(FindsalesorderComponent, modalOptions);
      modalRef.componentInstance.method = 'Single';
      modalRef.componentInstance.selectedSalesOrder.subscribe((item: any) => {
        this.model.sales_order = item;
        this.model.sales_order_id = item.id;
        modalRef.close();
      });
    }
  }
  private updateCustomerAccountsReceivable(customerId: any, arId: any, onSuccess: () => void): void {
    // Send the full customer object (with the AR id patched in) so nothing
    // else on the Business Partner record gets wiped out by the update.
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

  /**
 * Calculate tax from individual GST fields
 */
  calculateTaxFromGST(): void {
    const gst5 = parseFloat(this.model.gst_5) || 0;
    const gst12 = parseFloat(this.model.gst_12) || 0;
    const gst18 = parseFloat(this.model.gst_18) || 0;

    this.model.tax = (gst5 + gst12 + gst18).toString();

    // Optionally update the grand total or other calculations
    this.updateGrandTotal();
  }

  updateTaxCodesFromProject(project: any) {
    if (!project) return;
    if (this.isProjectType && project.sales_tax_id) {
      this.model.items.forEach(item => {
        if (item.item_no) {
          item.tax_code = project.sales_tax_id;
          item.tax_rate = this.getTaxRate(project.sales_tax_id);
          item.total = this.calculateTotal(item);
        }
      });
      this.updateGrandTotal();
    }
  }

  onSalesTypeChange() {
    const wasProjectMode = this.isProjectMode;
    this.isProjectMode = this.model.sales_type === 'Project';
    if (this.isProjectMode && this.model.bp_project) {
      this.model.items.forEach((item, index) => {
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

  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false };
    const modalRef = this.mService.open(LocationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }

  openAddStatesModal(country_id: any): void {
    const modalOptions: NgbModalOptions = { backdrop: 'static', keyboard: false };
    const modalRef = this.mService.open(StatesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.country_id = country_id;
  }

  setDefaultContactPerson(): void {
    const defaultContact = this.model.customer.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }

  back() {
    this.tabService.back('sales/orders', this.tabId);
  }


  // getFindItemData(item_id: any, type: any) {
  //     let url = "";
  //     if (type == "enquiry") {
  //         url = 'salesenquiry';
  //     } else if (type == "quotation") {
  //         url = 'salesquotation';
  //     }
  //     this.apiService.post(url, item_id)
  //         .subscribe(data => {
  //             let parentData = data.parentData;
  //             let res = data.data;
  //             let base_id = res.id;
  //             delete res.id;
  //             let base_type = '';

  //             if (type == "enquiry") {
  //                 delete res.enquiry_no;
  //                 delete res.enquiry_date;
  //                 base_type = "Enquiry";
  //             } else if (type == "quotation") {
  //                 delete res.quotaion_no;
  //                 delete res.quotaion_date;
  //                 base_type = "Quotation";
  //             }

  //             // Copy header fields from parent
  //             this.model.location_id = parentData.location_id;
  //             this.model.contact_person_id = parentData.contact_person_id;
  //             this.model.customer_ref_no = parentData.customer_ref_no;
  //             this.model.payment_term_id = parentData.payment_term_id;
  //             this.model.convert_currency_id = parentData.convert_currency_id;
  //             this.model.branch_id = parentData.branch_id;
  //             this.model.branch_showroom_id = parentData.branch_showroom_id;
  //             this.model.narration = parentData.narration;
  //             this.model.sales_type = parentData.sales_type;
  //             this.model.project_name = parentData.project_name;
  //             this.model.bp_project_id = parentData.bp_project_id;
  //             this.model.bp_project = parentData.bp_project;
  //             this.model.due_date = parentData.due_date;
  //             this.model.freight_charges = parentData.freight_charges;
  //             this.model.future_gst_no = parentData.future_gst_no || ''; 
  //             this.model.freight_tax_amount = parentData.freight_tax_amount;
  //             this.model.attach_document_type = parentData.attach_document_type || '';
  //             this.model.tele_caller_name = parentData.tele_caller_name || '';
  //             this.model.referred_by = parentData.referred_by || '';
  //             this.model.referral_contact = parentData.referral_contact || '';
  //             this.model.tax_applicable = parentData.tax_applicable;

  //             // ✅ PRESERVE the discount percentage from quotation
  //             const quotationDiscountPercent = parseFloat(parentData.discount_percent) || 0;
  //             this.model.discount_percent = quotationDiscountPercent;

  //             // Calculate total MRP from items first
  //             let totalMRP = 0;
  //             const itemsWithPrices = res.map((item: any) => {
  //                 const quantity = parseFloat(item.remaining_qty || item.quantity || 1);
  //                 const mrpPrice = parseFloat(item.mrp_unit_price || item.unit_price || 0);
  //                 const itemMRP = quantity * mrpPrice;
  //                 totalMRP += itemMRP;
  //                 return { ...item, quantity, mrpPrice, itemMRP };
  //             });

  //             // ✅ Calculate discount amount based on quotation discount percentage
  //             const totalDiscountAmount = (totalMRP * quotationDiscountPercent) / 100;
  //             this.model.discount = Math.round(totalDiscountAmount * 100) / 100;

  //             // ✅ DISTRIBUTE discount proportionally to each item
  //             // Map items with proportional discount
  //             this.model.items = itemsWithPrices.map((item: any, index: number) => {
  //                 // Calculate proportional discount for this item
  //                 let itemDiscountAmount = 0;
  //                 let itemDiscountPercent = 0;

  //                 if (totalMRP > 0) {
  //                     // Proportional discount based on item's MRP share
  //                     itemDiscountAmount = (item.itemMRP / totalMRP) * totalDiscountAmount;
  //                     itemDiscountAmount = Math.round(itemDiscountAmount * 100) / 100;

  //                     // Calculate discount percent for this item
  //                     if (item.itemMRP > 0) {
  //                         itemDiscountPercent = (itemDiscountAmount / item.itemMRP) * 100;
  //                         itemDiscountPercent = Math.round(itemDiscountPercent * 100) / 100;
  //                     }
  //                 }

  //                 // Calculate sold price after discount
  //                 const soldPrice = item.mrpPrice - (itemDiscountAmount / item.quantity);
  //                 const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;

  //                 const totalAfterDiscount = Math.round((item.quantity * finalSoldPrice) * 100) / 100;

  //                 // Create warehouse stocks
  //                 let warehouseStocks = [];
  //                 if (item.all_warehouse_stocks && item.all_warehouse_stocks.length > 0) {
  //                     warehouseStocks = item.all_warehouse_stocks.map((wh: any) => ({
  //                         warehouse_id: wh.warehouse_id,
  //                         warehouse_name: wh.warehouse_name,
  //                         warehouse_code: wh.warehouse_code,
  //                         stock_available: wh.stock_available || 0,
  //                         is_default: wh.is_selected ? 1 : 0
  //                     }));
  //                 } else if (this.warehouse_list && this.warehouse_list.length > 0) {
  //                     warehouseStocks = this.warehouse_list.map((wh: any) => ({
  //                         warehouse_id: wh.id,
  //                         warehouse_name: wh.name,
  //                         warehouse_code: wh.code,
  //                         stock_available: 0,
  //                         is_default: wh.id === 8 ? 1 : 0
  //                     }));
  //                 } else if (item.warehouse_id) {
  //                     warehouseStocks = [{
  //                         warehouse_id: item.warehouse_id,
  //                         warehouse_name: item.warehouse_name || this.getWarehouseName(item.warehouse_id) || 'Peedampalli',
  //                         stock_available: item.selected_warehouse_stock || 0,
  //                         is_default: item.warehouse_id === 8 ? 1 : 0
  //                     }];
  //                 }

  //                 let selectedWarehouseId = item.warehouse_id || 8;
  //                 let selectedStock = 0;
  //                 let selectedName = '';

  //                 if (warehouseStocks.length > 0) {
  //                     const stockData = warehouseStocks.find((s: any) => s.warehouse_id == selectedWarehouseId);
  //                     if (stockData) {
  //                         selectedStock = stockData.stock_available || 0;
  //                         selectedName = stockData.warehouse_name || '';
  //                     }
  //                 }

  //                 return {
  //                     ...item,
  //                     skipValidation: false,
  //                     base_type: base_type,
  //                     base_id: item_id,
  //                     base_line_id: item.id,
  //                     id: '',
  //                     stock_available: item.stock_available || 0,
  //                     warehouse_stocks: warehouseStocks,
  //                     quotation_status: 2,
  //                     quantity: item.quantity,
  //                     unit_price: item.mrpPrice,
  //                     mrp_unit_price: item.mrpPrice,
  //                     sold_price: finalSoldPrice,
  //                     discount_amount: itemDiscountAmount,
  //                     discount_percent: itemDiscountPercent,
  //                     discount: itemDiscountAmount,
  //                     total_after_discount: totalAfterDiscount,
  //                     sub_total: totalAfterDiscount,
  //                     tax_code: '9', 
  //                     tax_rate: '0',
  //                     tax_amount: 0,
  //                     total: totalAfterDiscount,
  //                     project_details: '',
  //                     mailestone: '',
  //                     revision_flg: 0,
  //                     revision_id: 0,
  //                     warehouse_id: selectedWarehouseId,
  //                     selected_warehouse_stock: selectedStock,
  //                     selected_warehouse_name: selectedName,
  //                     is_deleted: false
  //                 };
  //             });

  //             // ✅ Set GROSS AMOUNT = sum of Sold Price × Quantity
  //             let grossAmount = this.model.items.reduce((sum: number, item: any) => {
  //                 const soldPrice = parseFloat(item.sold_price) || 0;
  //                 const quantity = parseFloat(item.quantity) || 0;
  //                 return sum + (soldPrice * quantity);
  //             }, 0);
  //             this.model.gross_amount = Math.round(grossAmount * 100) / 100;

  //             // ✅ Set SUB_TOTAL = sum of MRP × Quantity (Total MRP)
  //             this.model.sub_total = Math.round(totalMRP * 100) / 100;

  //             // ✅ Tax calculation - preserve tax from quotation or auto-calculate
  //             let taxAmount = parseFloat(parentData.tax) || 0;
  //             if (taxAmount === 0 && this.selectedTaxRate > 0 && grossAmount > 0) {
  //                 taxAmount = (grossAmount * this.selectedTaxRate) / 100;
  //                 this.model.tax = Math.round(taxAmount * 100) / 100;
  //             } else {
  //                 this.model.tax = Math.round(taxAmount * 100) / 100;
  //             }

  //             // ✅ Calculate TOTAL
  //             const freight = parseFloat(this.model.freight) || 0;
  //             const specialDiscount = parseFloat(this.model.special_discount) || 0;
  //             const roundOff = parseFloat(this.model.round_off) || 0;

  //             // Total = Gross - Special Discount + Freight + Tax + Round Off
  //             let total = grossAmount - specialDiscount + freight + taxAmount + roundOff;
  //             this.model.total = Math.round(total * 100) / 100;

  //             // ✅ Set the flag
  //             this.isCopiedFromQuotation = true;
  //             this.model.remarks = parentData.remarks || '';
  //             this.addInput('');

  //             this.model = { ...this.model };
  //         });
  // }




  //////////Without gst calculation
  // getFindItemData(item_id: any, type: any) {
  //     let url = "";
  //     if (type == "enquiry") {
  //         url = 'salesenquiry';
  //     } else if (type == "quotation") {
  //         url = 'salesquotation';
  //     }
  //     this.apiService.post(url, item_id)
  //         .subscribe(data => {
  //             let parentData = data.parentData;
  //             let res = data.data;
  //             let base_id = res.id;
  //             delete res.id;
  //             let base_type = '';

  //             if (type == "enquiry") {
  //                 delete res.enquiry_no;
  //                 delete res.enquiry_date;
  //                 base_type = "Enquiry";
  //             } else if (type == "quotation") {
  //                 delete res.quotaion_no;
  //                 delete res.quotaion_date;
  //                 base_type = "Quotation";
  //             }

  //             // ✅ COPY ALL HEADER INFORMATION FROM QUOTATION
  //             this.model.location_id = parentData.location_id;
  //             this.model.contact_person_id = parentData.contact_person_id;
  //             this.model.customer_ref_no = parentData.customer_ref_no;
  //             this.model.payment_term_id = parentData.payment_term_id;
  //             this.model.convert_currency_id = parentData.convert_currency_id;
  //             this.model.branch_id = parentData.branch_id;
  //             this.model.branch_showroom_id = parentData.branch_showroom_id;
  //             this.model.narration = parentData.narration;
  //             this.model.sales_type = parentData.sales_type;
  //             this.model.project_name = parentData.project_name;
  //             this.model.bp_project_id = parentData.bp_project_id;
  //             this.model.bp_project = parentData.bp_project;
  //             this.model.due_date = parentData.due_date;
  //             this.model.freight_charges = parentData.freight_charges;
  //             this.model.future_gst_no = parentData.future_gst_no || ''; 
  //             this.model.freight_tax_amount = parentData.freight_tax_amount;
  //             this.model.attach_document_type = parentData.attach_document_type || '';
  //             this.model.tele_caller_name = parentData.tele_caller_name || '';
  //             this.model.referred_by = parentData.referred_by || '';
  //             this.model.referral_contact = parentData.referral_contact || '';
  //             this.model.tax_applicable = parentData.tax_applicable;
  //             this.model.customer_order_no = parentData.customer_order_no || '';

  //             // ✅ COPY CURRENCY INFORMATION
  //             this.model.currency_id = parentData.currency_id;
  //             this.model.currency_type = parentData.currency_type || 'BP Currency';
  //             this.model.exchange_rate = parentData.exchange_rate || 1;

  //             // ✅ PRESERVE the discount percentage from quotation
  //             const quotationDiscountPercent = parseFloat(parentData.discount_percent) || 0;
  //             this.model.discount_percent = quotationDiscountPercent;

  //             // ✅ COPY OTHER FOOTER VALUES FROM QUOTATION
  //             this.model.special_discount_percent = parseFloat(parentData.special_discount_percent || 0);
  //             this.model.special_discount = parseFloat(parentData.special_discount || 0);
  //             this.model.round_off = parseFloat(parentData.round_off || 0);
  //             this.model.freight = parseFloat(parentData.freight || 0);

  //             // ✅ COPY TAX INFORMATION
  //             if (parentData.tax_rate_id) {
  //                 this.model.tax_rate_id = parentData.tax_rate_id;
  //                 const matchingRate = this.tax_rates_list.find(t => t.id == parentData.tax_rate_id);
  //                 if (matchingRate) {
  //                     this.selectedTaxRate = matchingRate.rate;
  //                 }
  //             }

  //             // Calculate total MRP from items first
  //             let totalMRP = 0;
  //             const itemsWithPrices = res.map((item: any) => {
  //                 const quantity = parseFloat(item.remaining_qty || item.quantity || 1);
  //                 const mrpPrice = parseFloat(item.mrp_unit_price || item.unit_price || 0);
  //                 const itemMRP = quantity * mrpPrice;
  //                 totalMRP += itemMRP;
  //                 return { ...item, quantity, mrpPrice, itemMRP };
  //             });

  //             // ✅ Calculate discount amount based on quotation discount percentage
  //             const totalDiscountAmount = (totalMRP * quotationDiscountPercent) / 100;
  //             this.model.discount = Math.round(totalDiscountAmount * 100) / 100;

  //             // ✅ DISTRIBUTE discount proportionally to each item
  //             this.model.items = itemsWithPrices.map((item: any, index: number) => {
  //                 // Calculate proportional discount for this item
  //                 let itemDiscountAmount = 0;
  //                 let itemDiscountPercent = 0;

  //                 if (totalMRP > 0) {
  //                     itemDiscountAmount = (item.itemMRP / totalMRP) * totalDiscountAmount;
  //                     itemDiscountAmount = Math.round(itemDiscountAmount * 100) / 100;

  //                     if (item.itemMRP > 0) {
  //                         itemDiscountPercent = (itemDiscountAmount / item.itemMRP) * 100;
  //                         itemDiscountPercent = Math.round(itemDiscountPercent * 100) / 100;
  //                     }
  //                 }

  //                 // Calculate sold price after discount
  //                 const soldPrice = item.mrpPrice - (itemDiscountAmount / item.quantity);
  //                 const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
  //                 const totalAfterDiscount = Math.round((item.quantity * finalSoldPrice) * 100) / 100;

  //                 // Create warehouse stocks
  //                 let warehouseStocks = [];
  //                 if (item.all_warehouse_stocks && item.all_warehouse_stocks.length > 0) {
  //                     warehouseStocks = item.all_warehouse_stocks.map((wh: any) => ({
  //                         warehouse_id: wh.warehouse_id,
  //                         warehouse_name: wh.warehouse_name,
  //                         warehouse_code: wh.warehouse_code,
  //                         stock_available: wh.stock_available || 0,
  //                         is_default: wh.is_selected ? 1 : 0
  //                     }));
  //                 } else if (this.warehouse_list && this.warehouse_list.length > 0) {
  //                     warehouseStocks = this.warehouse_list.map((wh: any) => ({
  //                         warehouse_id: wh.id,
  //                         warehouse_name: wh.name,
  //                         warehouse_code: wh.code,
  //                         stock_available: 0,
  //                         is_default: wh.id === 8 ? 1 : 0
  //                     }));
  //                 } else if (item.warehouse_id) {
  //                     warehouseStocks = [{
  //                         warehouse_id: item.warehouse_id,
  //                         warehouse_name: item.warehouse_name || this.getWarehouseName(item.warehouse_id) || 'Peedampalli',
  //                         stock_available: item.selected_warehouse_stock || 0,
  //                         is_default: item.warehouse_id === 8 ? 1 : 0
  //                     }];
  //                 }

  //                 let selectedWarehouseId = item.warehouse_id || 8;
  //                 let selectedStock = 0;
  //                 let selectedName = '';

  //                 if (warehouseStocks.length > 0) {
  //                     const stockData = warehouseStocks.find((s: any) => s.warehouse_id == selectedWarehouseId);
  //                     if (stockData) {
  //                         selectedStock = stockData.stock_available || 0;
  //                         selectedName = stockData.warehouse_name || '';
  //                     }
  //                 }

  //                 // ✅ COPY ALL ITEM PROPERTIES FROM QUOTATION
  //                 return {
  //                     ...item,
  //                     skipValidation: false,
  //                     base_type: base_type,
  //                     base_id: item_id,
  //                     base_line_id: item.id,
  //                     id: '',
  //                     stock_available: item.stock_available || 0,
  //                     warehouse_stocks: warehouseStocks,
  //                     quotation_status: 2,
  //                     quantity: item.quantity,
  //                     unit_price: item.mrpPrice,
  //                     mrp_unit_price: item.mrpPrice,
  //                     sold_price: finalSoldPrice,
  //                     discount_amount: itemDiscountAmount,
  //                     discount_percent: itemDiscountPercent,
  //                     discount: itemDiscountAmount,
  //                     total_after_discount: totalAfterDiscount,
  //                     sub_total: totalAfterDiscount,
  //                     tax_code: item.tax_code || '9',
  //                     tax_rate: item.tax_rate || '0',
  //                     tax_amount: 0,
  //                     total: totalAfterDiscount,
  //                     project_details: item.project_details || '',
  //                     mailestone: item.mailestone || '',
  //                     revision_flg: 0,
  //                     revision_id: 0,
  //                     warehouse_id: selectedWarehouseId,
  //                     selected_warehouse_stock: selectedStock,
  //                     selected_warehouse_name: selectedName,
  //                     is_deleted: false,
  //                     // ✅ PRESERVE COST HEAD INFORMATION FROM QUOTATION
  //                     cost_center_id: item.cost_center_id || null,
  //                     cost_head_1: item.cost_head_1 || null,
  //                     cost_head_2: item.cost_head_2 || null,
  //                     cost_head_3: item.cost_head_3 || null,
  //                     cost_head_4: item.cost_head_4 || null,
  //                     cost_head_5: item.cost_head_5 || null,
  //                     cost_head_1_type: item.cost_head_1_type || null,
  //                     cost_head_2_type: item.cost_head_2_type || null,
  //                     cost_head_3_type: item.cost_head_3_type || null,
  //                     cost_head_4_type: item.cost_head_4_type || null,
  //                     cost_head_5_type: item.cost_head_5_type || null,
  //                     cost_head_1_code: item.cost_head_1_code || null,
  //                     cost_head_2_code: item.cost_head_2_code || null,
  //                     cost_head_3_code: item.cost_head_3_code || null,
  //                     cost_head_4_code: item.cost_head_4_code || null,
  //                     cost_head_5_code: item.cost_head_5_code || null,


  //                     // ✅ PRESERVE REMARKS
  //                     remarks: item.remarks || '',
  //                 };
  //             });

  //             // ✅ SET GROSS AMOUNT = sum of Sold Price × Quantity
  //             let grossAmount = this.model.items.reduce((sum: number, item: any) => {
  //                 const soldPrice = parseFloat(item.sold_price) || 0;
  //                 const quantity = parseFloat(item.quantity) || 0;
  //                 return sum + (soldPrice * quantity);
  //             }, 0);
  //             this.model.gross_amount = Math.round(grossAmount * 100) / 100;

  //             // ✅ SET SUB_TOTAL = sum of MRP × Quantity (Total MRP)
  //             this.model.sub_total = Math.round(totalMRP * 100) / 100;

  //             // ✅ TAX - preserve from quotation or auto-calculate
  //             let taxAmount = parseFloat(parentData.tax) || 0;
  //             if (taxAmount === 0 && this.selectedTaxRate > 0 && grossAmount > 0) {
  //                 taxAmount = (grossAmount * this.selectedTaxRate) / 100;
  //                 this.model.tax = Math.round(taxAmount * 100) / 100;
  //             } else {
  //                 this.model.tax = Math.round(taxAmount * 100) / 100;
  //             }

  //             // ✅ CALCULATE TOTAL
  //             const freight = parseFloat(this.model.freight) || 0;
  //             const specialDiscount = parseFloat(this.model.special_discount) || 0;
  //             const roundOff = parseFloat(this.model.round_off) || 0;

  //             let total = grossAmount - specialDiscount + freight + taxAmount + roundOff;
  //             this.model.total = Math.round(total * 100) / 100;

  //             // ✅ SET SALES EMPLOYEE
  //             if (type === 'enquiry') {
  //                 this.model.sales_emp_id = parentData.executive_id || parentData.sales_emp_id || '';
  //                 const execName = parentData.ExecutiveName || parentData.executive?.name || '';
  //                 if (this.model.sales_emp_id && execName) {
  //                     this.selectedSalesEmployee = { id: this.model.sales_emp_id, name: execName };
  //                     this.sales_emp_display_name = execName;
  //                 }
  //             } else if (type === 'quotation') {
  //                 this.model.sales_emp_id = parentData.sales_emp_id || '';
  //                 const execName = parentData.SalesEmployeeName || 
  //                                  parentData.sales_employee?.name || 
  //                                  parentData.employee_name || 
  //                                  parentData.sales_emp_name || '';
  //                 if (this.model.sales_emp_id && execName) {
  //                     this.selectedSalesEmployee = { id: this.model.sales_emp_id, name: execName };
  //                     this.sales_emp_display_name = execName;
  //                 }
  //             }

  //             // ✅ SET CUSTOMER
  //             this.model.customer_id = parentData.customer_id;
  //             this.model.name = parentData.name;
  //             if (parentData.customer && parentData.customer.code) {
  //                 this.model.customer = {
  //                     ...parentData.customer,
  //                     contactPersons: parentData.customer.contactPersons || [],
  //                     tax_applicable: parentData.tax_applicable || parentData.customer.tax_applicable
  //                 };
  //                 this.setDefaultContactPerson();
  //             } else if (parentData.customer_id) {
  //                 this.loadingService.show();
  //                 this.apiService.get(`businesspartner/${parentData.customer_id}`).subscribe({
  //                     next: (customerData: any) => {
  //                         if (customerData && customerData.data) {
  //                             this.model.customer = {
  //                                 ...customerData.data,
  //                                 contactPersons: customerData.data.contactPersons || []
  //                             };
  //                             this.setDefaultContactPerson();
  //                             this.model = { ...this.model };
  //                         }
  //                         this.loadingService.hide();
  //                     },
  //                     error: (err) => {
  //                         console.error('Error fetching customer details:', err);
  //                         this.model.customer = {
  //                             id: parentData.customer_id,
  //                             code: parentData.customer_code || parentData.code || '',
  //                             name: parentData.name || '',
  //                             contactPersons: [],
  //                             tax_applicable: parentData.tax_applicable
  //                         };
  //                         this.loadingService.hide();
  //                     }
  //                 });
  //             }

  //             // ✅ HANDLE ATTACHMENTS
  //             const sourceAttachments = parentData.so_attachments_list || parentData.attachments_list || [];
  //             if (sourceAttachments.length > 0) {
  //                 this.model.so_attachments_list = sourceAttachments.map((att: any) => ({
  //                     ...att,
  //                     id: undefined,
  //                     document_id: undefined,
  //                     document_no: this.model.order_no,
  //                     module_type: this.types
  //                 }));
  //                 this.model.attachments_list = [...this.model.so_attachments_list];
  //             } else {
  //                 this.model.so_attachments_list = [];
  //                 this.model.attachments_list = [];
  //             }

  //             // ✅ SET FLAG
  //             this.isCopiedFromQuotation = true;
  //             this.model.remarks = parentData.remarks || '';
  //             this.model.narration = parentData.narration || '';

  //             // Add empty row for new item
  //             this.addInput('');

  //             // Force change detection
  //             this.model = { ...this.model };
  //         });
  // }



  /////////////////with gst calculation////////////

  getFindItemData(item_id: any, type: any) {
    let url = "";
    if (type == "enquiry") {
      url = 'salesenquiry';
    } else if (type == "quotation") {
      url = 'salesquotation';
    }
    this.apiService.post(url, item_id)
      .subscribe(data => {
        let parentData = data.parentData;
        let res = data.data;
        let base_id = res.id;
        delete res.id;
        let base_type = '';

        if (type == "enquiry") {
          delete res.enquiry_no;
          delete res.enquiry_date;
          base_type = "Enquiry";
        } else if (type == "quotation") {
          delete res.quotaion_no;
          delete res.quotaion_date;
          base_type = "Quotation";
        }

        // ✅ COPY ALL HEADER INFORMATION FROM QUOTATION
        this.model.location_id = parentData.location_id;
        this.model.contact_person_id = parentData.contact_person_id;
        this.model.customer_ref_no = parentData.customer_ref_no;
        this.model.payment_term_id = parentData.payment_term_id;
        this.model.convert_currency_id = parentData.convert_currency_id;
        this.model.branch_id = parentData.branch_id;
        this.model.branch_showroom_id = parentData.branch_showroom_id;
        this.model.narration = parentData.narration;
        this.model.sales_type = parentData.sales_type;
        this.model.project_name = parentData.project_name;
        this.model.bp_project_id = parentData.bp_project_id;
        this.model.bp_project = parentData.bp_project;
        this.model.due_date = parentData.due_date;
        this.model.freight_charges = parentData.freight_charges;
        this.model.future_gst_no = parentData.future_gst_no || '';
        this.model.freight_tax_amount = parentData.freight_tax_amount;
        this.model.attach_document_type = parentData.attach_document_type || '';
        this.model.tele_caller_name = parentData.tele_caller_name || '';
        this.model.referred_by = parentData.referred_by || '';
        this.model.referral_contact = parentData.referral_contact || '';
        this.model.tax_applicable = parentData.tax_applicable;
        this.model.customer_order_no = parentData.customer_order_no || '';

        // ✅ COPY CURRENCY INFORMATION
        this.model.currency_id = parentData.currency_id;
        this.model.currency_type = parentData.currency_type || 'BP Currency';
        this.model.exchange_rate = parentData.exchange_rate || 1;

        // ✅ PRESERVE the discount percentage from quotation
        const quotationDiscountPercent = parseFloat(parentData.discount_percent) || 0;
        this.model.discount_percent = quotationDiscountPercent;

        // ✅ COPY OTHER FOOTER VALUES FROM QUOTATION
        this.model.special_discount_percent = parseFloat(parentData.special_discount_percent || 0);
        this.model.special_discount = parseFloat(parentData.special_discount || 0);
        this.model.round_off = parseFloat(parentData.round_off || 0);
        this.model.freight = parseFloat(parentData.freight || 0);

        // ✅ CRITICAL: PRESERVE TAX RATE FROM QUOTATION
        let taxRateFromQuotation = 0;
        let taxRateIdFromQuotation = null;

        // First try to get tax rate from tax_rate_id
        if (parentData.tax_rate_id) {
          taxRateIdFromQuotation = parentData.tax_rate_id;
          const matchingRate = this.tax_rates_list.find(t => t.id == parentData.tax_rate_id);
          if (matchingRate) {
            taxRateFromQuotation = matchingRate.rate;
          }
        }
        // If tax_rate_id not available, calculate from tax/gross
        else if (parentData.tax && parentData.gross_amount && parseFloat(parentData.gross_amount) > 0) {
          const calculatedRate = (parseFloat(parentData.tax) / parseFloat(parentData.gross_amount)) * 100;
          // Find the closest matching tax rate
          const matchingRate = this.tax_rates_list.find(t => Math.abs(t.rate - calculatedRate) < 0.5);
          if (matchingRate) {
            taxRateFromQuotation = matchingRate.rate;
            taxRateIdFromQuotation = matchingRate.id;
          }
        }

        // ✅ Set the selected tax rate (this will show in the dropdown)
        if (taxRateFromQuotation > 0) {
          this.selectedTaxRate = taxRateFromQuotation;
          // Find and set the tax_rate_id
          const matchingRate = this.tax_rates_list.find(t => t.rate === taxRateFromQuotation);
          if (matchingRate) {
            this.model.tax_rate_id = matchingRate.id;
          }
        } else {
          // If no tax rate found, default to 0
          this.selectedTaxRate = 0;
          const matchingRate = this.tax_rates_list.find(t => t.rate === 0);
          if (matchingRate) {
            this.model.tax_rate_id = matchingRate.id;
          }
        }

        // Calculate total MRP from items first
        // let totalMRP = 0;
        // const itemsWithPrices = res.map((item: any) => {
        //     const quantity = parseFloat(item.remaining_qty || item.quantity || 1);
        //     const mrpPrice = parseFloat(item.mrp_unit_price || item.unit_price || 0);
        //     const itemMRP = quantity * mrpPrice;
        //     totalMRP += itemMRP;
        //     return { ...item, quantity, mrpPrice, itemMRP };
        // });

        // ✅ Calculate discount amount based on quotation discount percentage
        // const totalDiscountAmount = (totalMRP * quotationDiscountPercent) / 100;
        // this.model.discount = Math.round(totalDiscountAmount * 100) / 100;

        // ✅ DISTRIBUTE discount proportionally to each item
        // this.model.items = itemsWithPrices.map((item: any, index: number) => {
        // Calculate proportional discount for this item
        // let itemDiscountAmount = 0;
        // let itemDiscountPercent = 0;

        // if (totalMRP > 0) {
        //     itemDiscountAmount = (item.itemMRP / totalMRP) * totalDiscountAmount;
        //     itemDiscountAmount = Math.round(itemDiscountAmount * 100) / 100;

        //     if (item.itemMRP > 0) {
        //         itemDiscountPercent = (itemDiscountAmount / item.itemMRP) * 100;
        //         itemDiscountPercent = Math.round(itemDiscountPercent * 100) / 100;
        //     }
        // }

        // Calculate sold price after discount
        // const soldPrice = item.mrpPrice - (itemDiscountAmount / item.quantity);
        // const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
        // const totalAfterDiscount = Math.round((item.quantity * finalSoldPrice) * 100) / 100;


        //  New for Copy From 
        // Calculate total MRP from items first (kept for header total display only)
        let totalMRP = 0;
        const itemsWithPrices = res.map((item: any) => {
          const quantity = parseFloat(item.remaining_qty || item.quantity || 1);
          const mrpPrice = parseFloat(item.mrp_unit_price || item.unit_price || 0);
          const itemMRP = quantity * mrpPrice;
          totalMRP += itemMRP;
          return { ...item, quantity, mrpPrice, itemMRP };
        });

        // ✅ COPY each line's saved discount/sold price EXACTLY as it was on the quotation.
        // The quotation calculates these per item independently (see calculateItemDiscounts
        // in addquote.component.ts), so they must NOT be re-derived from the header %.
        this.model.items = itemsWithPrices.map((item: any, index: number) => {
          let itemDiscountAmount = parseFloat(item.discount_amount ?? item.discount) || 0;
          let itemDiscountPercent = parseFloat(item.discount_percent) || 0;

          // sold_price on the quotation is stored as total_after_discount / quantity
          // (see addquote.component.ts getItemData) — prefer the direct value if present.
          let finalSoldPrice = parseFloat(item.sold_price);
          if (isNaN(finalSoldPrice) || finalSoldPrice === 0) {
            const totalAfterDiscountRaw = parseFloat(item.total_after_discount) || 0;
            finalSoldPrice = item.quantity > 0
              ? totalAfterDiscountRaw / item.quantity
              : item.mrpPrice;
          }
          finalSoldPrice = Math.round(Math.max(finalSoldPrice, 0) * 1000) / 1000;

          let totalAfterDiscount = parseFloat(item.total_after_discount);
          if (isNaN(totalAfterDiscount) || totalAfterDiscount === 0) {
            totalAfterDiscount = Math.round((item.quantity * finalSoldPrice) * 100) / 100;
          }

          // Create warehouse stocks
          let warehouseStocks = [];
          if (item.all_warehouse_stocks && item.all_warehouse_stocks.length > 0) {
            warehouseStocks = item.all_warehouse_stocks.map((wh: any) => ({
              warehouse_id: wh.warehouse_id,
              warehouse_name: wh.warehouse_name,
              warehouse_code: wh.warehouse_code,
              stock_available: wh.stock_available || 0,
              is_default: wh.is_selected ? 1 : 0
            }));
          } else if (this.warehouse_list && this.warehouse_list.length > 0) {
            warehouseStocks = this.warehouse_list.map((wh: any) => ({
              warehouse_id: wh.id,
              warehouse_name: wh.name,
              warehouse_code: wh.code,
              stock_available: 0,
              is_default: wh.id === 8 ? 1 : 0
            }));
          } else if (item.warehouse_id) {
            warehouseStocks = [{
              warehouse_id: item.warehouse_id,
              warehouse_name: item.warehouse_name || this.getWarehouseName(item.warehouse_id) || 'Peedampalli',
              stock_available: item.selected_warehouse_stock || 0,
              is_default: item.warehouse_id === 8 ? 1 : 0
            }];
          }

          warehouseStocks = this.buildFullWarehouseStocks(warehouseStocks);

          let selectedWarehouseId = item.warehouse_id || 8;
          let selectedStock = 0;
          let selectedName = '';

          if (warehouseStocks.length > 0) {
            const stockData = warehouseStocks.find((s: any) => s.warehouse_id == selectedWarehouseId);
            if (stockData) {
              selectedStock = stockData.stock_available || 0;
              selectedName = stockData.warehouse_name || '';
            }
          }

          // ✅ COPY ALL ITEM PROPERTIES FROM QUOTATION
          return {
            ...item,
            skipValidation: false,
            base_type: base_type,
            base_id: Array.isArray(item_id) ? item_id[0] : item_id,
            quotation_id: item.quotation_id || (Array.isArray(item_id) ? item_id[0] : item_id),
            base_line_id: item.id,
            id: '',
            stock_available: item.stock_available || 0,
            warehouse_stocks: warehouseStocks,
            quotation_status: 2,
            // quantity: item.quantity,
            quantity: parseFloat(item.delivery_remaining_qty ?? item.quantity) || 0,
            order_quantity: parseFloat(item.quantity) || 0,
            delivery_remaining_qty: parseFloat(item.delivery_remaining_qty ?? item.quantity) || 0,
            unit_price: item.mrpPrice,
            mrp_unit_price: item.mrpPrice,
            sold_price: finalSoldPrice,
            discount_amount: itemDiscountAmount,
            discount_percent: itemDiscountPercent,
            discount: itemDiscountAmount,
            total_after_discount: totalAfterDiscount,
            sub_total: totalAfterDiscount,
            // ✅ PRESERVE TAX CODE AND RATE FROM QUOTATION
            tax_code: item.tax_code || '9',
            tax_rate: item.tax_rate || taxRateFromQuotation.toString(),
            tax_amount: 0,
            total: totalAfterDiscount,
            project_details: item.project_details || '',
            mailestone: item.mailestone || '',
            revision_flg: 0,
            revision_id: 0,
            warehouse_id: selectedWarehouseId,
            selected_warehouse_stock: selectedStock,
            selected_warehouse_name: selectedName,
            is_deleted: false,
            cost_center_id: item.cost_center_id || null,
            cost_head_1: item.cost_head_1 || null,
            cost_head_2: item.cost_head_2 || null,
            cost_head_3: item.cost_head_3 || null,
            cost_head_4: item.cost_head_4 || null,
            cost_head_5: item.cost_head_5 || null,
            cost_head_1_type: item.cost_head_1_type || null,
            cost_head_2_type: item.cost_head_2_type || null,
            cost_head_3_type: item.cost_head_3_type || null,
            cost_head_4_type: item.cost_head_4_type || null,
            cost_head_5_type: item.cost_head_5_type || null,
            cost_head_1_code: item.cost_head_1_code || null,
            cost_head_2_code: item.cost_head_2_code || null,
            cost_head_3_code: item.cost_head_3_code || null,
            cost_head_4_code: item.cost_head_4_code || null,
            cost_head_5_code: item.cost_head_5_code || null,
            motor_warranty: this.model.motor_warranty || null,
            other_parts_warranty: this.model.other_parts_warranty || null,
            consumable_warranty: this.model.consumable_warranty || null,
            remarks: item.remarks || '',
          };
        });

        // ✅ SET GROSS AMOUNT = sum of Sold Price × Quantity
        let grossAmount = this.model.items.reduce((sum: number, item: any) => {
          const soldPrice = parseFloat(item.sold_price) || 0;
          const quantity = parseFloat(item.quantity) || 0;
          return sum + (soldPrice * quantity);
        }, 0);
        this.model.gross_amount = Math.round(grossAmount * 100) / 100;

        // ✅ SET SUB_TOTAL = sum of MRP × Quantity (Total MRP)
        this.model.sub_total = Math.round(totalMRP * 100) / 100;

        // ✅ CRITICAL: CALCULATE TAX BASED ON PRESERVED TAX RATE
        let taxAmount = 0;
        if (this.selectedTaxRate > 0 && grossAmount > 0) {
          // Calculate tax using the preserved tax rate
          taxAmount = (grossAmount * this.selectedTaxRate) / 100;
          this.model.tax = Math.round(taxAmount * 100) / 100;
        } else {
          // If no tax rate, use the tax value from quotation (or 0)
          taxAmount = parseFloat(parentData.tax) || 0;
          this.model.tax = Math.round(taxAmount * 100) / 100;
        }

        // ✅ Update each item's tax amount
        this.model.items.forEach((item: any) => {
          const itemGross = parseFloat(item.sold_price) * parseFloat(item.quantity);
          if (this.selectedTaxRate > 0) {
            item.tax_amount = Math.round((itemGross * this.selectedTaxRate) / 100 * 100) / 100;
          } else {
            item.tax_amount = 0;
          }
          // Update total with tax
          item.total = Math.round((itemGross + item.tax_amount) * 100) / 100;
        });

        // ✅ CALCULATE TOTAL
        const freight = parseFloat(this.model.freight) || 0;
        const specialDiscount = parseFloat(this.model.special_discount) || 0;
        const roundOff = parseFloat(this.model.round_off) || 0;

        let total = grossAmount - specialDiscount + freight + taxAmount + roundOff;
        this.model.total = Math.round(total * 100) / 100;

        // ✅ SET SALES EMPLOYEE
        if (type === 'enquiry') {
          this.model.sales_emp_id = parentData.executive_id || parentData.sales_emp_id || '';
          const execName = parentData.ExecutiveName || parentData.executive?.name || '';
          if (this.model.sales_emp_id && execName) {
            this.selectedSalesEmployee = { id: this.model.sales_emp_id, name: execName };
            this.sales_emp_display_name = execName;
          }
        } else if (type === 'quotation') {
          this.model.sales_emp_id = parentData.sales_emp_id || '';
          const execName = parentData.SalesEmployeeName ||
            parentData.sales_employee?.name ||
            parentData.employee_name ||
            parentData.sales_emp_name || '';
          if (this.model.sales_emp_id && execName) {
            this.selectedSalesEmployee = { id: this.model.sales_emp_id, name: execName };
            this.sales_emp_display_name = execName;
          }
        }

        // ✅ SET CUSTOMER
        this.model.customer_id = parentData.customer_id;
        this.model.name = parentData.name;
        if (parentData.customer && parentData.customer.code) {
          this.model.customer = {
            ...parentData.customer,
            contactPersons: parentData.customer.contactPersons || [],
            tax_applicable: parentData.tax_applicable || parentData.customer.tax_applicable
          };
          this.setDefaultContactPerson();
        } else if (parentData.customer_id) {
          this.loadingService.show();
          this.apiService.get(`businesspartner/${parentData.customer_id}`).subscribe({
            next: (customerData: any) => {
              if (customerData && customerData.data) {
                this.model.customer = {
                  ...customerData.data,
                  contactPersons: customerData.data.contactPersons || []
                };
                this.setDefaultContactPerson();
                this.model = { ...this.model };
              }
              this.loadingService.hide();
            },
            error: (err) => {
              console.error('Error fetching customer details:', err);
              this.model.customer = {
                id: parentData.customer_id,
                code: parentData.customer_code || parentData.code || '',
                name: parentData.name || '',
                contactPersons: [],
                tax_applicable: parentData.tax_applicable
              };
              this.loadingService.hide();
            }
          });
        }

        // ✅ HANDLE ATTACHMENTS
        const sourceAttachments = parentData.so_attachments_list || parentData.attachments_list || [];
        if (sourceAttachments.length > 0) {
          this.model.so_attachments_list = sourceAttachments.map((att: any) => ({
            ...att,
            id: undefined,
            document_id: undefined,
            document_no: this.model.order_no,
            module_type: this.types
          }));
          this.model.attachments_list = [...this.model.so_attachments_list];
        } else {
          this.model.so_attachments_list = [];
          this.model.attachments_list = [];
        }

        // ✅ SET FLAG
        this.isCopiedFromQuotation = true;
        this.model.remarks = parentData.remarks || '';
        this.model.narration = parentData.narration || '';
        if (parentData.quotation_no) {
          this.model.quotation_no = parentData.quotation_no;
        }
        if (parentData.id) {
          this.model.quotation_id = parentData.id;
        }

        // Add empty row for new item
        this.addInput('');

        // Force change detection
        this.model = { ...this.model };

        // Warn if any copied quotation item is inactive
        if (type === 'quotation') {
          const inactiveNames = this.getInactiveItemNames();
          if (inactiveNames.length > 0) {
            this.showInactiveItemsAlert(inactiveNames);
          }
        }

        // Log for debugging
        console.log('Tax Rate Preserved:', this.selectedTaxRate);
        console.log('Tax Amount Calculated:', this.model.tax);
        console.log('Gross Amount:', this.model.gross_amount);
        console.log('Total:', this.model.total);
      });
  }


  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list?.find(uom => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {
    const uom = this.item_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }

  getStatus(status: any): string {
    const uom = this.status_list?.find(item => item.id == status);
    return uom ? uom.name : '';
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

  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_order', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_order', this.model);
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
    const item = data.item;
    switch (option.action) {
      case 'edit': break;
      case 'delete': break;
      case 'cancel':
        this.modalService.cancelEntry(this, "salesorder", this.model.id, (updatedList) => {
          this.masterService.setSorderDataList(updatedList);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, "salesorder", this.model.id, (updatedList) => {
          this.masterService.setSorderDataList(updatedList);
        });
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("sales_order", this.model.id, "sales");
        break;
    }
  }

  findRecord() {
    this.title = "View Sales Order";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'salesorder');
  }

  addNewRecord() {
    this.title = "Add Sales Order";
    this.iconButtonService.addNewRecord('salesorder', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Sales Order";
    this.iconButtonService.previousRecord(this.model.id, 'salesorder');
    if (this.model.status != "Open") {
      this.is_disabled = true;
    }
  }

  nextRecord() {
    this.title = "View Sales Order";
    this.iconButtonService.nextRecord(this.model.id, 'salesorder');
    if (this.model.status != "Open") {
      this.is_disabled = true;
    }
  }

  firstRecord() {
    this.title = "View Sales Order";
    this.iconButtonService.firstRecord('salesorder', this.model.id);
  }

  async lastRecord() {
    this.title = "View Sales Order";
    await this.iconButtonService.lastRecord(this.model.id, 'salesorder');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'salesorder');
  }

  async duplicateRecord() {
    this.title = "Add Sales Order";
    await this.iconButtonService.duplicateRecord('salesorder', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordSalesOrders(this.model, 'salesorder', this.branchshowroom_list);
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'sales_order');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'salesorder');
    this.model.sub_total = this.formatNumber(this.model.sub_total);
    this.model.discount = this.formatNumber(this.model.discount);
    this.model.tax = this.formatNumber(this.model.tax);
    this.model.round_off = this.formatNumber(this.model.round_off);
    this.model.total = this.formatNumber(this.model.total);
    this.model.items.push({
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: '',
      discount: 0.0, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '',
      cost_center_id: '', quotation_quantity: '', sold_price: 0, discount_amount: 0, discount_percent: 0, mrp_unit_price: 0
    });
    this.isReadOnly = true;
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
    // this.removeDropdownScrollListener();
    this.stopDropdownTracking();
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }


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
        // this.removeDropdownScrollListener();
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

  checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    if (!item.item_id || item.item_id === '') return;
    if (item.quantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => { input.focus(); });
    }
  }

  checkSoldPrice(event: any, item: any): void {
    if (!item || !item.item_id || item.item_id === '' || item.is_deleted || item.is_delivery_closed) return;

    const price = parseFloat(event.target.value);
    if (isNaN(price) || price <= 0) {
      this.alertService
        .showAlert(
          'Warning!',
          `Sold price cannot be 0 for item ${item.item_no}. Please enter a valid price.`,
          'warning'
        )
        .then(() => {
          event.target.focus();
        });
    }
  }

  hasZeroSoldPrice(): boolean {
    return (this.model?.items || []).some(
      (item: any) =>
        item.item_id &&
        item.item_id !== '' &&
        !item.is_deleted &&
        !item.is_delivery_closed &&
        !(parseFloat(item.sold_price) > 0)
    );
  }

  private showZeroSoldPriceAlert(item: any): void {
    this.alertService.showAlert(
      'Warning!',
      `Sold price cannot be 0 for item ${item.item_no}. Please reduce the discount.`,
      'warning'
    );
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
    }
  }

  deleteItem(item: any, index: number): void {
    this.modalService.deleteItem(this, 'salesorder', item.id, index);
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
  }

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
      this.model.special_discount = parseFloat(specialDiscountAmount.toFixed(2));
      this.recalculateFooterTotals();

    } finally {
      this.isApplyingSpecialDiscount = false;
    }
  }


  onRoundOffChange(event: any): void {
    const newVal = event.target.value;
    const parsed = parseFloat(newVal);
    if (!isNaN(parsed)) {
      this.model.round_off = parsed;
      this.recalculateFooterTotals();
    }
  }

  // onSpecialDiscountAmountChange(): void {
  //   if (this.isApplyingSpecialDiscount) return;
  //   if (this.model.special_discount === '' || this.model.special_discount === null) return;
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
        this.model.special_discount = parseFloat(specialDiscountAmount.toFixed(2));
        this.alertService.showAlert('Invalid Discount', 'Special Discount cannot exceed Gross Amount', 'warning');
      }

      const specialDiscountPercent = grossAmount > 0 ? (specialDiscountAmount / grossAmount) * 100 : 0;
      this.model.special_discount_percent = parseFloat(specialDiscountPercent.toFixed(2));
      this.recalculateFooterTotals();

    } finally {
      this.isApplyingSpecialDiscount = false;
    }
  }


  // private recalculateFooterTotals(): void {
  //     // If copied from quotation, we only want to recalculate sub_total
  //     // The other values should be preserved
  //     if (this.isCopiedFromQuotation) {
  //         this.recalculateSubTotalOnly();
  //         return;
  //     }

  //     // Normal calculation for new orders (not copied from quotation)
  //     // SUB_TOTAL = sum of MRP × Quantity
  //     let subTotalMRP = this.model.items.reduce((sum: number, item: any) => {
  //         if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //         const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //         if (mrpPrice === 0) return sum;
  //         const quantity = parseFloat(item.quantity) || 0;
  //         return sum + (mrpPrice * quantity);
  //     }, 0);

  //     this.model.sub_total = Math.round(subTotalMRP * 100) / 100;

  //     let totalDiscountAmount = this.model.items.reduce((sum: number, item: any) => {
  //         if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //         const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //         if (mrpPrice === 0) return sum;
  //         return sum + (parseFloat(item.discount_amount) || 0);
  //     }, 0);

  //     const overallDiscountPercent = subTotalMRP > 0 
  //         ? (totalDiscountAmount / subTotalMRP) * 100 
  //         : 0;

  //     this.model.discount_percent = Math.round(overallDiscountPercent * 100) / 100;
  //     this.model.discount = Math.round(totalDiscountAmount * 100) / 100;

  //     const grossAmount = this.model.items.reduce((sum: number, item: any) => {
  //         if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //         const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //         if (mrpPrice === 0) return sum;
  //         const quantity = parseFloat(item.quantity) || 0;
  //         const soldPrice = parseFloat(item.sold_price) || 0;
  //         return sum + (quantity * soldPrice);
  //     }, 0);

  //     this.model.gross_amount = Math.round(grossAmount * 100) / 100;

  //     // Line items: zero tax
  //     this.model.items.forEach((item: any) => {
  //         if (item.item_id && item.item_id !== '' && !item.is_deleted) {
  //             const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //             if (mrpPrice === 0) {
  //                 item.tax_amount = 0;
  //                 item.tax_rate = '0';
  //                 item.total = 0;
  //                 item.sub_total = 0;
  //                 item.total_after_discount = 0;
  //                 item.sold_price = 0;
  //                 item.discount_amount = 0;
  //                 item.discount_percent = 0;
  //                 item.discount = 0;
  //                 return;
  //             }
  //             item.tax_amount = 0;
  //             item.tax_rate = '0';
  //             const quantity = parseFloat(item.quantity) || 0;
  //             const soldPrice = parseFloat(item.sold_price) || 0;
  //             item.total = Math.round((quantity * soldPrice) * 100) / 100;
  //             item.sub_total = Math.round((quantity * soldPrice) * 100) / 100;
  //             item.total_after_discount = Math.round((quantity * soldPrice) * 100) / 100;
  //         }
  //     });

  //     const freight = parseFloat(this.model.freight) || 0;
  //     const specialDiscount = parseFloat(this.model.special_discount) || 0;
  //     const roundOff = parseFloat(this.model.round_off) || 0;

  //     let footerTax = parseFloat(this.model.tax) || 0;
  //     if (footerTax === 0 && this.selectedTaxRate > 0 && grossAmount > 0) {
  //         footerTax = (grossAmount * this.selectedTaxRate) / 100;
  //         this.model.tax = Math.round(footerTax * 100) / 100;
  //     }

  //     const total = grossAmount - specialDiscount + freight + footerTax + roundOff;
  //     this.model.total = Math.round(total * 100) / 100;
  // }

  private recalculateFooterTotals(): void {
    // Get all valid (non-deleted) items with item_id
    const validItems = this.model.items.filter(item =>
      item.item_id && item.item_id !== '' && !item.is_deleted
    );

    // If no valid items, reset footer
    if (validItems.length === 0) {
      this.resetFooterFields();
      return;
    }

    // Calculate SUB_TOTAL = sum of MRP × Quantity
    let subTotalMRP = validItems.reduce((sum: number, item: any) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);
    this.model.sub_total = Math.round(subTotalMRP * 100) / 100;

    // Calculate total discount from all items
    let totalDiscountAmount = 0;
    validItems.forEach((item: any) => {
      const discountAmt = parseFloat(item.discount_amount) || 0;
      totalDiscountAmount += discountAmt;
    });

    // Update discount percentage
    if (subTotalMRP > 0) {
      this.model.discount_percent = Math.round((totalDiscountAmount / subTotalMRP) * 10000) / 100;
    } else {
      this.model.discount_percent = 0;
    }
    this.model.discount = Math.round(totalDiscountAmount * 100) / 100;

    // GROSS_AMOUNT = sum of Sold Price × Quantity
    let grossAmount = validItems.reduce((sum: number, item: any) => {
      const soldPrice = parseFloat(item.sold_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (soldPrice * quantity);
    }, 0);
    this.model.gross_amount = Math.round(grossAmount * 100) / 100;

    // Tax calculation
    // let taxAmount = parseFloat(this.model.tax) || 0;
    // if (this.selectedTaxRate > 0 && grossAmount > 0) {
    //     // If user selected a specific tax rate, auto-calculate
    //     taxAmount = (grossAmount * this.selectedTaxRate) / 100;
    //     this.model.tax = Math.round(taxAmount * 100) / 100;
    // }
    let taxAmount = parseFloat(this.model.tax) || 0;
    if (this.selectedTaxRate > 0 && grossAmount > 0) {
      // If user selected a specific tax rate, auto-calculate
      taxAmount = (grossAmount * this.selectedTaxRate) / 100;
      this.model.tax = Math.round(taxAmount * 100) / 100;
    }
    // For 0% tax rate, keep the existing value (manual entry)

    // Footer values
    const freight = parseFloat(this.model.freight) || 0;
    const specialDiscount = parseFloat(this.model.special_discount) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;

    // Total = Gross - Special Discount + Freight + Tax + Round Off
    let total = grossAmount - specialDiscount + freight + taxAmount + roundOff;
    this.model.total = Math.round(total * 100) / 100;

    // Update line items
    validItems.forEach((item: any) => {
      const qty = parseFloat(item.quantity) || 0;
      const soldPrice = parseFloat(item.sold_price) || 0;
      const itemTotal = Math.round((qty * soldPrice) * 100) / 100;
      item.total = itemTotal;
      item.sub_total = itemTotal;
      item.total_after_discount = itemTotal;
      item.tax_amount = 0;
      item.tax_rate = '0';
      item.tax_code = '9';
    });
  }

  /**
   * Recalculate footer totals from current items
   * Preserves the discount percentage and distributes it proportionally
   */
  // private recalculateFooterTotalsFromItems(): void {
  //     const validItems = this.model.items.filter(item => 
  //         item.item_id && item.item_id !== '' && !item.is_deleted
  //     );

  //     if (validItems.length === 0) {
  //         this.resetFooterFields();
  //         return;
  //     }

  //     // ✅ Calculate Total MRP (sub_total) = sum of MRP × Quantity
  //     let totalMRP = validItems.reduce((sum: number, item: any) => {
  //         const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //         const quantity = parseFloat(item.quantity) || 0;
  //         return sum + (mrpPrice * quantity);
  //     }, 0);
  //     this.model.sub_total = Math.round(totalMRP * 100) / 100;

  //     // ✅ PRESERVE the discount percentage (from quotation)
  //     const discountPercent = parseFloat(this.model.discount_percent) || 0;

  //     // ✅ Calculate total discount based on the preserved percentage
  //     const totalDiscountAmount = (totalMRP * discountPercent) / 100;
  //     this.model.discount = Math.round(totalDiscountAmount * 100) / 100;

  //     // ✅ DISTRIBUTE discount proportionally to items and recalculate sold prices
  //     let distributedDiscountTotal = 0;

  //     validItems.forEach((item: any, index: number) => {
  //         const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //         const quantity = parseFloat(item.quantity) || 0;
  //         const itemMRP = mrpPrice * quantity;

  //         // Calculate proportional discount
  //         let itemDiscountAmount = 0;
  //         let itemDiscountPercent = 0;

  //         if (totalMRP > 0 && itemMRP > 0) {
  //             // Proportional discount based on MRP share
  //             itemDiscountAmount = (itemMRP / totalMRP) * totalDiscountAmount;
  //             itemDiscountAmount = Math.round(itemDiscountAmount * 100) / 100;

  //             // Calculate discount percent for this item
  //             itemDiscountPercent = (itemDiscountAmount / itemMRP) * 100;
  //             itemDiscountPercent = Math.round(itemDiscountPercent * 100) / 100;
  //         }

  //         // Calculate sold price
  //         const soldPrice = mrpPrice - (itemDiscountAmount / quantity);
  //         const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;

  //         const totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;

  //         // Update item
  //         item.sold_price = finalSoldPrice;
  //         item.discount_amount = itemDiscountAmount;
  //         item.discount_percent = itemDiscountPercent;
  //         item.discount = itemDiscountAmount;
  //         item.total_after_discount = totalAfterDiscount;
  //         item.sub_total = totalAfterDiscount;
  //         item.total = totalAfterDiscount;
  //         item.tax_amount = 0;
  //         item.tax_rate = '0';
  //         item.tax_code = '9';

  //         distributedDiscountTotal += itemDiscountAmount;
  //     });

  //     // ✅ Adjust last item for rounding if needed
  //     const roundingDifference = totalDiscountAmount - distributedDiscountTotal;
  //     if (Math.abs(roundingDifference) > 0.001 && validItems.length > 0) {
  //         const lastItem = validItems[validItems.length - 1];
  //         const lastItemDiscount = parseFloat(lastItem.discount_amount) || 0;
  //         const adjustedDiscount = Math.round((lastItemDiscount + roundingDifference) * 100) / 100;

  //         // Recalculate last item with adjusted discount
  //         const mrpPrice = parseFloat(lastItem.mrp_unit_price) || 0;
  //         const quantity = parseFloat(lastItem.quantity) || 0;
  //         const itemMRP = mrpPrice * quantity;

  //         lastItem.discount_amount = adjustedDiscount;
  //         lastItem.discount_percent = Math.round((adjustedDiscount / itemMRP) * 10000) / 100;
  //         lastItem.discount = adjustedDiscount;

  //         const soldPrice = mrpPrice - (adjustedDiscount / quantity);
  //         const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
  //         const totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;

  //         lastItem.sold_price = finalSoldPrice;
  //         lastItem.total_after_discount = totalAfterDiscount;
  //         lastItem.sub_total = totalAfterDiscount;
  //         lastItem.total = totalAfterDiscount;
  //     }

  //     // ✅ Recalculate GROSS AMOUNT from items
  //     let grossAmount = validItems.reduce((sum: number, item: any) => {
  //         const soldPrice = parseFloat(item.sold_price) || 0;
  //         const quantity = parseFloat(item.quantity) || 0;
  //         return sum + (soldPrice * quantity);
  //     }, 0);
  //     this.model.gross_amount = Math.round(grossAmount * 100) / 100;

  //     // ✅ Tax - preserve existing or auto-calculate
  //     let taxAmount = parseFloat(this.model.tax) || 0;
  //     if (this.selectedTaxRate > 0 && grossAmount > 0) {
  //         taxAmount = (grossAmount * this.selectedTaxRate) / 100;
  //         this.model.tax = Math.round(taxAmount * 100) / 100;
  //     }

  //     // ✅ Calculate TOTAL
  //     const freight = parseFloat(this.model.freight) || 0;
  //     const specialDiscount = parseFloat(this.model.special_discount) || 0;
  //     const roundOff = parseFloat(this.model.round_off) || 0;

  //     let total = grossAmount - specialDiscount + freight + taxAmount + roundOff;
  //     this.model.total = Math.round(total * 100) / 100;
  // }


  /**
   * Recalculate footer totals from current items
   * Preserves the discount percentage and tax rate, distributes proportionally
   */
  private recalculateFooterTotalsFromItems(): void {
    const validItems = this.model.items.filter(item =>
      item.item_id && item.item_id !== '' && !item.is_deleted
    );

    if (validItems.length === 0) {
      this.resetFooterFields();
      return;
    }

    // ✅ Calculate Total MRP (sub_total) = sum of MRP × Quantity
    let totalMRP = validItems.reduce((sum: number, item: any) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);
    this.model.sub_total = Math.round(totalMRP * 100) / 100;

    // ✅ PRESERVE the discount percentage (from quotation)
    const discountPercent = parseFloat(this.model.discount_percent) || 0;

    // ✅ Calculate total discount based on the preserved percentage
    const totalDiscountAmount = (totalMRP * discountPercent) / 100;
    this.model.discount = Math.round(totalDiscountAmount * 100) / 100;

    // ✅ DISTRIBUTE discount proportionally to items and recalculate sold prices
    let distributedDiscountTotal = 0;
    let lastValidIndex = -1;

    validItems.forEach((item: any, index: number) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      const itemMRP = mrpPrice * quantity;

      // Calculate proportional discount
      let itemDiscountAmount = 0;
      let itemDiscountPercent = 0;

      if (totalMRP > 0 && itemMRP > 0) {
        // Proportional discount based on MRP share
        itemDiscountAmount = (itemMRP / totalMRP) * totalDiscountAmount;
        itemDiscountAmount = Math.round(itemDiscountAmount * 100) / 100;

        // Calculate discount percent for this item
        itemDiscountPercent = (itemDiscountAmount / itemMRP) * 100;
        itemDiscountPercent = Math.round(itemDiscountPercent * 100) / 100;
      }

      // Calculate sold price
      const soldPrice = mrpPrice - (itemDiscountAmount / quantity);
      const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;

      const totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;

      // Update item
      item.sold_price = finalSoldPrice;
      item.discount_amount = itemDiscountAmount;
      item.discount_percent = itemDiscountPercent;
      item.discount = itemDiscountAmount;
      item.total_after_discount = totalAfterDiscount;
      item.sub_total = totalAfterDiscount;
      item.total = totalAfterDiscount;

      // ✅ PRESERVE TAX RATE on items
      const itemGross = quantity * finalSoldPrice;
      if (this.selectedTaxRate > 0) {
        item.tax_amount = Math.round((itemGross * this.selectedTaxRate) / 100 * 100) / 100;
        item.total = Math.round((itemGross + item.tax_amount) * 100) / 100;
      } else {
        item.tax_amount = 0;
      }

      distributedDiscountTotal += itemDiscountAmount;
    });

    // ✅ Adjust last item for rounding if needed
    const roundingDifference = totalDiscountAmount - distributedDiscountTotal;
    if (Math.abs(roundingDifference) > 0.001 && validItems.length > 0) {
      const lastItem = validItems[validItems.length - 1];
      const lastItemDiscount = parseFloat(lastItem.discount_amount) || 0;
      const adjustedDiscount = Math.round((lastItemDiscount + roundingDifference) * 100) / 100;

      // Recalculate last item with adjusted discount
      const mrpPrice = parseFloat(lastItem.mrp_unit_price) || 0;
      const quantity = parseFloat(lastItem.quantity) || 0;
      const itemMRP = mrpPrice * quantity;

      lastItem.discount_amount = adjustedDiscount;
      lastItem.discount_percent = Math.round((adjustedDiscount / itemMRP) * 10000) / 100;
      lastItem.discount = adjustedDiscount;

      const soldPrice = mrpPrice - (adjustedDiscount / quantity);
      const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
      const totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;

      lastItem.sold_price = finalSoldPrice;
      lastItem.total_after_discount = totalAfterDiscount;
      lastItem.sub_total = totalAfterDiscount;
      lastItem.total = totalAfterDiscount;

      // Recalculate tax for last item
      const itemGross = quantity * finalSoldPrice;
      if (this.selectedTaxRate > 0) {
        lastItem.tax_amount = Math.round((itemGross * this.selectedTaxRate) / 100 * 100) / 100;
        lastItem.total = Math.round((itemGross + lastItem.tax_amount) * 100) / 100;
      } else {
        lastItem.tax_amount = 0;
      }
    }

    // ✅ Recalculate GROSS AMOUNT from items
    let grossAmount = validItems.reduce((sum: number, item: any) => {
      const soldPrice = parseFloat(item.sold_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (soldPrice * quantity);
    }, 0);
    this.model.gross_amount = Math.round(grossAmount * 100) / 100;

    // ✅ Tax - PRESERVE the tax rate and recalculate
    let taxAmount = 0;
    if (this.selectedTaxRate > 0 && grossAmount > 0) {
      // Calculate tax using the preserved tax rate
      taxAmount = (grossAmount * this.selectedTaxRate) / 100;
      this.model.tax = Math.round(taxAmount * 100) / 100;
    } else {
      // If no tax rate, use existing tax value
      taxAmount = parseFloat(this.model.tax) || 0;
    }

    // ✅ Calculate TOTAL
    const freight = parseFloat(this.model.freight) || 0;
    const specialDiscount = parseFloat(this.model.special_discount) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;

    let total = grossAmount - specialDiscount + freight + taxAmount + roundOff;
    this.model.total = Math.round(total * 100) / 100;
  }


  // changeDiscount(type: any) {
  //   if (this.isApplyingFooterDiscount) return;
  //   this.isApplyingFooterDiscount = true;
  //   try {
  //     // Calculate total MRP amount
  //     let totalMRP = this.model.items.reduce((sum, item) => {
  //       if (!item.item_id || item.item_id === '') return sum;
  //       const quantity = parseFloat(item.quantity) || 0;
  //       const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //       return sum + (quantity * mrpPrice);
  //     }, 0);

  //     let discountPercent = parseFloat(this.model.discount_percent) || 0;
  //     let discountAmount = parseFloat(this.model.discount) || 0;

  //     if (type === "discount_percent") {
  //       if (discountPercent < 0) discountPercent = 0;
  //       if (discountPercent > 100) {
  //         discountPercent = 100;
  //         this.model.discount_percent = 100;
  //         this.alertService.showAlert('Invalid Discount', 'Discount percent cannot exceed 100%', 'warning');
  //       }
  //       discountAmount = (totalMRP * discountPercent) / 100;
  //       this.model.discount = this.formatNumber(discountAmount);
  //     } else if (type === "discount_amount") {
  //       if (discountAmount < 0) discountAmount = 0;
  //       if (discountAmount > totalMRP) {
  //         discountAmount = totalMRP;
  //         this.model.discount = this.formatNumber(discountAmount);
  //         this.alertService.showAlert('Invalid Discount', 'Discount amount cannot exceed total amount', 'warning');
  //       }
  //       discountPercent = totalMRP > 0 ? (discountAmount / totalMRP) * 100 : 0;
  //       this.model.discount_percent = this.formatNumber(discountPercent);
  //     }

  //     this.applyUniformDiscountToItems(discountPercent);
  //     this.recalculateFooterTotals();
  //   } finally {
  //     this.isApplyingFooterDiscount = false;
  //   }
  // }

  get totalDiscount(): number {
    if (!this.activeItems || this.activeItems.length === 0) return 0;

    return this.activeItems.reduce((sum, item) => {
      if (item.is_deleted) return sum;

      // Sum the discount amount directly from each item
      const discount = item.discount || item.discount_amount || 0;
      return sum + discount;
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

        this.model.discount = 0;
        this.model.discount_percent = 0;
        return;
      }

      let discountPercent = parseFloat(this.model.discount_percent) || 0;
      let discountAmount = parseFloat(this.model.discount) || 0;

      if (type === "discount_percent") {
        if (discountPercent < 0) discountPercent = 0;
        if (discountPercent > 100) {
          discountPercent = 100;
          this.model.discount_percent = 100;
          this.alertService.showAlert('Invalid Discount', 'Discount percent cannot exceed 100%', 'warning');
        }
        discountAmount = (totalMRP * discountPercent) / 100;
        this.model.discount = parseFloat(discountAmount.toFixed(2));
      } else if (type === "discount_amount") {
        if (discountAmount < 0) discountAmount = 0;
        if (discountAmount > totalMRP) {
          discountAmount = totalMRP;
          this.model.discount = parseFloat(discountAmount.toFixed(2));
          this.alertService.showAlert('Invalid Discount', 'Discount amount cannot exceed total MRP', 'warning');
        }
        discountPercent = totalMRP > 0 ? (discountAmount / totalMRP) * 100 : 0;
        this.model.discount_percent = parseFloat(discountPercent.toFixed(2));
      }

      this.applyUniformDiscountToItems(discountPercent);
      this.recalculateFooterTotals();

      if (this.hasZeroSoldPrice()) {
        this.alertService.showAlert(
          'Warning!',
          'This discount makes the sold price 0 for one or more items. Please reduce the discount.',
          'warning'
        );
      }

    } finally {
      this.isApplyingFooterDiscount = false;
    }
  }

  //   private applyUniformDiscountToItems(discountPercent: number): void {
  //     this.model.items.forEach((item: any) => {
  //         if (item.item_id && item.item_id !== '') {
  //             const quantity = parseFloat(item.quantity) || 0;
  //             const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //             const itemMRPTotal = quantity * mrpPrice;
  //             const discountAmount = (itemMRPTotal * discountPercent) / 100;
  //             const soldPrice = (itemMRPTotal - discountAmount) / quantity;

  //             // Only update if sold price is valid and discount percent is applied
  //             if (discountPercent > 0 && soldPrice >= 0) {
  //                 item.sold_price = soldPrice;
  //                 item.discount_amount = discountAmount;
  //                 item.discount_percent = discountPercent;
  //                 item.discount = discountAmount;
  //                 item.total_after_discount = itemMRPTotal - discountAmount;

  //                 const taxRate = parseFloat(item.tax_rate) || 0;
  //                 const taxAmount = (item.total_after_discount * taxRate) / 100;
  //                 item.tax_amount = taxAmount;
  //                 item.total = this.formatNumber(item.total_after_discount + taxAmount);
  //             }
  //         }
  //     });
  // }
  private applyUniformDiscountToItems(discountPercent: number): void {
    // Calculate total MRP across all items (ONLY for items with MRP > 0)
    const totalMRP = this.model.items.reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    if (totalMRP === 0) {
      // FIX: Use 0 directly, not parseFloat(0)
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
      item.tax_code = '9';
      item.tax_rate = '0';

      delete item._tempDiscountAmount;
      delete item._tempMRPTotal;
    });

    // FIX: Use 0 directly for fallback values
    this.model.discount = parseFloat(totalDiscountAmount.toFixed(2)) || 0;
    this.model.discount_percent = parseFloat(discountPercent.toFixed(2)) || 0;
  }



  ViewRevision(document_id: any) {
    const modalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.mService.open(ViewLogsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = document_id;
    modalRef.componentInstance.document_type = "salesorder";
  }

  getDeliveryLineStatusText(item: any): string {
    if (!item || !item.item_id || item.item_id === '') return '';

    const quantity = parseFloat(item.quantity) || 0;
    const remaining = (item.delivery_remaining_qty !== null && item.delivery_remaining_qty !== undefined)
      ? parseFloat(item.delivery_remaining_qty)
      : quantity;

    if (item.delivery_status === 2 || item.delivery_status === '2') {
      return 'Closed';
    }
    if (remaining < quantity) {
      return 'Partial';
    }
    return 'Open';
  }

  getDeliveryOpenQty(item: any): number {
    if (!item || !item.item_id || item.item_id === '') return null;

    if (item.delivery_remaining_qty !== null && item.delivery_remaining_qty !== undefined && item.delivery_remaining_qty !== '') {
      return parseFloat(item.delivery_remaining_qty);
    }
    return parseFloat(item.quantity) || 0;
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

  getExchangeRate() {
    this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.order_date)
      .subscribe(exchange_rate => {
        this.model.exchange_rate = exchange_rate;
      });
  }


  // onFooterTaxChange(event: any): void {
  //   const selectedRate = parseFloat(event.target.value) || 0;
  //   this.selectedTaxRate = selectedRate;  

  //   const grossAmount = parseFloat(this.model.gross_amount) || 0;

  //   // ✅ Only auto-calculate if not 0%
  //   if (selectedRate === 0) {
  //     // For 0%, keep existing tax value if it exists (manual edit)
  //     // If tax is 0 or null, set to 0
  //     if (!this.model.tax || this.model.tax === 0) {
  //       this.model.tax = 0;
  //     }
  //     // Otherwise keep the manually entered value
  //     console.log('Switched to 0% GST, preserving manual tax value:', this.model.tax);
  //   } else {
  //     // For other rates, auto-calculate
  //     const taxAmount = (grossAmount * selectedRate) / 100;
  //     this.model.tax = parseFloat(taxAmount.toFixed(2));
  //     console.log('Switched to', selectedRate + '% GST, auto-calculated tax:', this.model.tax);
  //   }

  //   this.recalculateFooterTotals();
  // }

  onFooterTaxChange(event: any): void {
    const selectedRate = parseFloat(event.target.value) || 0;
    this.selectedTaxRate = selectedRate;

    const grossAmount = parseFloat(this.model.gross_amount) || 0;

    if (selectedRate === 0) {
      if (!this.model.tax || this.model.tax === 0) {
        this.model.tax = 0;
      }
    } else {
      const taxAmount = (grossAmount * selectedRate) / 100;
      this.model.tax = parseFloat(taxAmount.toFixed(2));
    }

    this.recalculateFooterTotals();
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

  openCostProfitModal(type: string, cost_head_id: any, index: any = ''): void {
    let modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;
    if (type == "cost_profit_center") {
      modalRef = this.mService.open(FindCostProfitCenterComponent, modalOptions);
      modalRef.componentInstance.cost_head_id = cost_head_id;
      modalRef.componentInstance.method_type = 'costprofit_distribution';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.items[index][this.getCostHeadKey(cost_head_id)] = item.id;
        this.model.items[index][this.getCostHeadCode(cost_head_id)] = item.code;
        this.model.items[index][this.getCostHeadType(cost_head_id)] = item.type;
        modalRef.close();
      });
    }
  }

  onPaymentTermChange() {
    this.calculateDueDate();
  }

  calculateDueDate() {
    if (!this.model.payment_term_id) return;
    const selectedPaymentTerm = this.payment_terms_list.find(term => term.id == this.model.payment_term_id);
    if (!selectedPaymentTerm || selectedPaymentTerm.no_of_days === undefined) return;
    let baseDate;
    switch (selectedPaymentTerm.due_date_based_on) {
      case 'Document Date':
        if (!this.model.order_date) return;
        baseDate = new Date(this.model.order_date);
        break;
      case 'Posting Date':
        if (!this.model.posting_date) {
          baseDate = this.model.order_date ? new Date(this.model.order_date) : new Date();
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
    if (name.includes('cash') || selectedPaymentTerm.no_of_days === 0) {
      // no change
    } else {
      dueDate.setDate(baseDate.getDate() + selectedPaymentTerm.no_of_days);
    }
    this.model.due_date = dueDate.toISOString().split('T')[0];
  }

  onDocumentDateChange() {
    if (this.model.payment_term_id) {
      this.calculateDueDate();
    }
  }

  getCurrencyName(item_id: any): string {
    const uom = this.currency_list?.find(item => item.id == item_id);
    return uom ? uom.code : '';
  }

  onRevRateChange(event: any, index: number): void {
    const value = event.target.value;
    this.activeItems[index].revision_rate = parseFloat(value) || 0;
    this.calculateLineTotals(index, true);
  }

  onFileSelected(event: any, documentType: string): void {
    const file = event.target.files[0];
    if (!file) return;
    this.uploadFile(file, documentType);
  }

  uploadFile(file: File, documentType: string): void {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('document_type', documentType);
    formData.append('document_id', this.model.id || '');
    formData.append('document_no', this.model.order_no);
    formData.append('module_type', this.types);

    this.apiService.upload('attachments/upload-so', formData).subscribe({
      next: (res: any) => {
        if (res.status === 'success') {
          const attachment = {
            id: res.data.id,
            document_type: documentType,
            file_name: res.data.file_name,
            file_path: res.data.file_path,
            filename: res.data.file_name,
            filepath: res.data.file_path,
            size: res.data.size
          };
          if (!this.model.so_attachments_list) this.model.so_attachments_list = [];
          if (!this.model.attachments_list) this.model.attachments_list = [];
          const existingIndex = this.model.so_attachments_list.findIndex((a: any) => a.document_type === documentType);
          if (existingIndex !== -1) {
            this.model.so_attachments_list.splice(existingIndex, 1);
          }
          this.model.so_attachments_list.push(attachment);
          this.model.attachments_list.push(attachment);
          this.clearFileInput(documentType);
          this.model = { ...this.model };
          this.toastr.success('File uploaded successfully');
        } else {
          this.toastr.error(res.message || 'Upload failed');
        }
      },
      error: (err) => {
        console.error('Upload error:', err);
        this.toastr.error('Upload failed');
      }
    });
  }

  getAttachmentByType(type: string): any {
    const soAtt = this.model.so_attachments_list?.find((a: any) => a.document_type === type);
    if (soAtt) return soAtt;
    return this.model.attachments_list?.find((a: any) => a.document_type === type);
  }

  deleteAttachment(type: string): void {
    const att = this.getAttachmentByType(type);
    if (!att) return;
    this.alertService.showConfirm(
      'Confirm Delete',
      `Are you sure you want to delete the ${type.toUpperCase()} file?`
    ).then((result) => {
      if (!result.isConfirmed) return;
      this.apiService.delete(`attachments/delete-so/${att.id}`).subscribe({
        next: (res: any) => {
          if (res.status === 'success') {
            this.model.so_attachments_list = this.model.so_attachments_list?.filter((a: any) => a.document_type !== type);
            this.model.attachments_list = this.model.attachments_list?.filter((a: any) => a.document_type !== type);
            this.clearFileInput(type);
            this.model = { ...this.model };
            this.toastr.success('File deleted successfully');
          } else {
            this.toastr.error(res.message || 'Delete failed');
          }
        },
        error: () => {
          this.toastr.error('Delete failed');
        }
      });
    });
  }

  private get fileInputMap(): { [key: string]: ElementRef } {
    return {
      gst: this.fileInput_gst,
      pan: this.fileInput_pan,
      rental_agreement: this.fileInput_rental_agreement,
      others: this.fileInput_others
    };
  }

  private clearFileInput(type: string): void {
    const inputRef = this.fileInputMap[type];
    if (inputRef?.nativeElement) {
      inputRef.nativeElement.value = '';
    }
  }

  viewAttachment(att: any): void {
    const filePath = att.file_path || att.filepath || '';
    const cleanPath = filePath.replace(/\\/g, '/').replace(/^\/+/, '');
    const baseUrl = this.fileUrl.replace(/\/+$/, '');
    const fullUrl = `${baseUrl}/${cleanPath}`;
    window.open(fullUrl, '_blank');
  }

  downloadAttachment(att: any): void {
    this.apiService.post('attachments/downloadAttachment', { file_id: att.id })
      .subscribe({
        next: (response: any) => {
          if (response.status === 'success' && response.file_data) {
            try {
              const byteCharacters = atob(response.file_data);
              const byteNumbers = new Array(byteCharacters.length);
              for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
              }
              const byteArray = new Uint8Array(byteNumbers);
              const blob = new Blob([byteArray], {
                type: response.filetype || att.filetype || 'application/octet-stream'
              });
              const link = document.createElement('a');
              link.href = URL.createObjectURL(blob);
              link.download = response.filename || att.file_name || att.filename || 'download';
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(link.href);
              this.toastr.success('File downloaded');
            } catch (e) {
              console.error('Error processing file data:', e);
              this.toastr.error('Error processing downloaded file');
            }
          } else {
            this.toastr.error(response?.message || 'Download failed');
          }
        },
        error: (err) => {
          console.error('Download error:', err);
          this.toastr.error('Download failed');
        }
      });
  }

  // viewCustomerDetails() {
  //   if (!this.model.customer_id) return;
  //   const modalRef = this.mService.open(ViewpartnerComponent, {
  //     size: 'xl',
  //     backdrop: 'static',
  //     keyboard: false,
  //   });
  //   modalRef.componentInstance.title = 'View Business Partner';
  //   modalRef.componentInstance.itemId = this.model.customer_id;
  // }


  // For Searchable Dropdowns
  // onItemSearch(event: any, index: number): void {
  // const query = event.target.value?.trim().toLowerCase();

  // if (this.model.items[index].item_id) {
  //   event.target.value = this.model.items[index].item_no;
  //   return;
  // }

  // if (!query || query.length < 1) {
  //   this.itemSearchResults[index] = [];
  //   this.activeDropdownIndex = -1;
  //   this.removeDropdownScrollListener();
  //   return;
  // }

  // const selectedItemIds = this.model.items
  //   .filter((_: any, i: number) => i !== index)
  //   .map((item: any) => item.item_id)
  //   .filter((id: any) => id);

  // const results = this.item_list?.filter((item: any) => {
  //   const itemNo = (item.item_no || '').toString().toLowerCase();
  //   const itemName = (item.name || '').toString().toLowerCase();
  //   return itemNo.includes(query) || itemName.includes(query);
  // }) || [];

  // const duplicate = results.find((item: any) => {
  //   if (!selectedItemIds.includes(item.id)) return false;
  //   const itemNo = (item.item_no || '').toString().toLowerCase();
  //   const itemName = (item.name || '').toString().toLowerCase();
  //   return itemNo === query || itemName === query;
  // });

  // if (duplicate) {
  //   this.toastr.warning(`"${duplicate.name}" is already added in another line item.`);
  // }

  // this.itemSearchResults[index] = results
  //   .filter((item: any) => !selectedItemIds.includes(item.id))
  //   .slice(0, 50);

  // if (this.itemSearchResults[index].length > 0) {
  //   this.activeDropdownIndex = index;
  //   this.activeDropdownHighlightIndex = -1;
  //   const inputEl = event.target as HTMLInputElement;
  //   this._activeSearchInput = inputEl;
  //   this.updateDropdownPosition(inputEl);
  //   this.attachDropdownScrollListener();
  // } else {
  //   this.activeDropdownIndex = -1;
  //   this.removeDropdownScrollListener();
  // }
  // }


  private normalize(val: any): string {
    return (val || '')
      .toString()
      .replace(/[\u2010-\u2015\u2212]/g, '-')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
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

            // let warehouseStocks = itemDetail.warehouse_stocks || [];
            let warehouseStocks = this.buildFullWarehouseStocks(itemDetail.warehouse_stocks);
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
              motor_warranty: this.model.motor_warranty ?? null,
              other_parts_warranty: this.model.other_parts_warranty ?? null,
              consumable_warranty: this.model.consumable_warranty ?? null,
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
      if (!item || !item.item_id || item.is_deleted || item.is_delivery_closed) return;

      const cleanText = (valText || '').toString().trim().replace(/,/g, '');
      if (!cleanText && cleanText !== '0') return;

      const numVal = parseFloat(cleanText);
      if (!isNaN(numVal) && numVal >= 0) {
        const originalIndex = this.model.items.indexOf(item);
        if (originalIndex !== -1) {
          this.model.items[originalIndex].quantity = numVal;
          this.recalculateItemTotals(originalIndex);
          this.checkStockAvailability(originalIndex);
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
      if (!item || !item.item_id || item.is_deleted || item.is_delivery_closed) return;

      const cleanText = (valText || '').toString().trim().replace(/,/g, '');
      if (!cleanText && cleanText !== '0') return;

      const numVal = parseFloat(cleanText);
      if (!isNaN(numVal) && numVal >= 0) {
        const originalIndex = this.model.items.indexOf(item);
        if (originalIndex !== -1) {
          this.model.items[originalIndex].sold_price = numVal;
          this.calculateItemDiscounts(originalIndex);
          this.calculateLineTotals(originalIndex, false);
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
      this.toastr.error(`"${duplicate.name || duplicate.item_no}" is already added in another line item.`, 'Validation Error');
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

  private clearItemAt(index: number): void {
    const item = this.model.items[index];
    item.item_id = '';
    item.item_no = '';
    item.item_name = '';
    this.clearItemData(item);
    this.model.items = [...this.model.items];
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

  removeDropdownScrollListener(): void {
    if (this.dropdownScrollHandler) {
      window.removeEventListener('scroll', this.dropdownScrollHandler, true);
      this.dropdownScrollHandler = null;
    }
    this._activeSearchInput = null;
  }

  private scrollHighlightedItemIntoView(): void {
    setTimeout(() => {
      const el = document.getElementById(`dropdown-item-${this.activeDropdownHighlightIndex}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }, 50);

  }


  onDiscountPercentChange(): void {
    this.changeDiscount('discount_percent');
  }


  onDiscountAmountChange(): void {
    this.changeDiscount('discount_amount');
  }


  // Tax Change Handler
  // onTaxChange(event: any): void {
  //   // Get the raw value from the input
  //   let rawValue = event.target.value;

  //   // // If it's a string, remove any commas and parse
  //   // if (typeof rawValue === 'string') {
  //   //   rawValue = rawValue.replace(/,/g, '');
  //   // }
  //   if (typeof rawValue === 'string') {
  //     rawValue = rawValue.replace(/,/g, '');

  //     rawValue = rawValue.replace(/^0+(?=\d)/, '');
  //   }
  //   const newTotalTax = parseFloat(rawValue) || 0;

  //   // Get the current gross amount
  //   const grossAmount = parseFloat(this.model.gross_amount) || 0;

  //   // Check if we're editing the tax value manually
  //   const taxInput = event.target;
  //   const isManuallyEdited = taxInput && document.activeElement === taxInput;

  //   // ✅ Allow manual editing for 0% tax rate
  //   if (this.selectedTaxRate === 0 && isManuallyEdited) {
  //     // User is manually editing the tax amount for 0%
  //     // Store the raw value directly as a number
  //     this.model.tax = newTotalTax;

  //     // ✅ FORCE recalculation of totals
  //     this.recalculateFooterTotals();

  //     // ✅ Force change detection
  //     this.model = { ...this.model };

  //     console.log('Manual tax edit in 0% mode:', {
  //       newTax: newTotalTax,
  //       grossAmount: grossAmount,
  //       total: this.model.total
  //     });

  //     return;
  //   }

  //   // For other tax rates or automatic calculation
  //   this.model.tax = newTotalTax;

  //   // Recalculate footer totals with the new tax value
  //   this.recalculateFooterTotals();
  // }

  onTaxChange(event: any): void {
    let rawValue = event.target.value;

    if (typeof rawValue === 'string') {
      rawValue = rawValue.replace(/,/g, '');
      rawValue = rawValue.replace(/^0+(?=\d)/, '');
    }
    const newTotalTax = parseFloat(rawValue) || 0;

    const grossAmount = parseFloat(this.model.gross_amount) || 0;
    const taxInput = event.target;
    const isManuallyEdited = taxInput && document.activeElement === taxInput;

    if (this.selectedTaxRate === 0 && isManuallyEdited) {
      this.model.tax = newTotalTax;
      this.recalculateFooterTotals();
      this.model = { ...this.model };
      return;
    }

    this.model.tax = newTotalTax;
    this.recalculateFooterTotals();
  }


  selectInputText(event: any): void {
    const input = event.target as HTMLInputElement;
    input.select();
  }
  // trackByIndex(index: number, item: any): number {
  //   return index;
  // }

  trackByIndex(index: number, item: any): any {
    if (item.id !== undefined && item.id !== null && item.id !== '') {
      return 'id_' + item.id;
    }
    if (item.item_id !== undefined && item.item_id !== null && item.item_id !== '') {
      return 'item_' + item.item_id;
    }
    return 'new_row';
  }





  // selectItemFromSearch(selectedItem: any, index: number): void {
  //     // Clear search results and dropdown immediately
  //     this.itemSearchResults[index] = [];
  //     this.activeDropdownIndex = -1;
  //     this.removeDropdownScrollListener();

  //     // Find the actual item in the model.items array
  //     // The index might be from activeItems, not the original array
  //     const activeItems = this.activeItems;
  //     if (index >= activeItems.length) return;
  //     const activeItem = activeItems[index];
  //     if (!activeItem) return;

  //     // Find the original index in model.items
  //     const originalIndex = this.model.items.indexOf(activeItem);
  //     if (originalIndex === -1) return;

  //     // If this row was previously deleted, clean it first
  //     if (this.model.items[originalIndex].is_deleted) {
  //         this.resetItemData(this.model.items[originalIndex]);
  //         this.model.items[originalIndex].is_deleted = false;
  //     }

  //     // Show loading state
  //     this.loadingService.show();

  //     // Call the API to get detailed item information
  //     this.apiService.get(`items/${selectedItem.id}`).subscribe({
  //         next: (response: any) => {
  //             if (response && response.status === 'success') {
  //                 const itemDetail = response.data;

  //                 // Get tax code
  //                 let tax_code = '9'; // GSTNIL
  //                 let tax_rate = '0';

  //                 if (this.model.tax_applicable === 'No') {
  //                     const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
  //                     if (nilTax) {
  //                         tax_code = nilTax.id;
  //                         tax_rate = '0';
  //                     }
  //                 }

  //                 // Get UOM code
  //                 let uom_code_id = itemDetail.s_uom_name || itemDetail.uom_code || itemDetail.uom_id || '';
  //                 if (uom_code_id === '' || uom_code_id === null || uom_code_id === 'null') {
  //                     uom_code_id = itemDetail.uom_group_id?.toString() || '';
  //                 }

  //                 // Calculate total stock
  //                 const totalStock = itemDetail.warehouse_stocks?.reduce((sum: number, stock: any) => {
  //                     return sum + (parseFloat(stock.stock_available) || 0);
  //                 }, 0) || 0;

  //                 const quantity = 1;
  //                 const mrpPrice = itemDetail.mrp_unit_price || itemDetail.unit_price || 0;
  //                 const totalAfterDiscount = quantity * mrpPrice;

  //                 // Get warehouse stocks
  //                 let warehouseStocks = itemDetail.warehouse_stocks || [];
  //                 if (warehouseStocks.length === 0 && this.warehouse_list && this.warehouse_list.length > 0) {
  //                     warehouseStocks = this.warehouse_list.map((wh: any) => ({
  //                         warehouse_id: wh.id,
  //                         warehouse_name: wh.name,
  //                         warehouse_code: wh.code,
  //                         stock_available: 0,
  //                         is_default: wh.id === 8 ? 1 : 0
  //                     }));
  //                 }
  //                 if (warehouseStocks.length === 0) {
  //                     warehouseStocks = [{
  //                         warehouse_id: 8,
  //                         warehouse_name: 'Peedampalli',
  //                         warehouse_code: 'WHS008',
  //                         stock_available: 0,
  //                         is_default: 1
  //                     }];
  //                 }

  //                 // Find default warehouse
  //                 let defaultWarehouse = warehouseStocks.find((w: any) => w.warehouse_id === 8);
  //                 if (!defaultWarehouse) {
  //                     defaultWarehouse = warehouseStocks.find((w: any) => w.is_default === 1);
  //                 }
  //                 if (!defaultWarehouse && warehouseStocks.length > 0) {
  //                     defaultWarehouse = warehouseStocks[0];
  //                 }

  //                 const selectedWarehouseId = defaultWarehouse ? defaultWarehouse.warehouse_id : 8;
  //                 const selectedStock = defaultWarehouse ? defaultWarehouse.stock_available || 0 : 0;
  //                 const selectedName = defaultWarehouse ? defaultWarehouse.warehouse_name || '' : 'Peedampalli';

  //                 // Create the item object
  //                 const item_new = {
  //                     product_image: itemDetail?.product_image,
  //                     technical_specification: itemDetail.specification,
  //                     item_no: itemDetail.item_no || selectedItem.item_no || selectedItem.code,
  //                     item_id: itemDetail.id,
  //                     item_name: itemDetail.name,
  //                     quantity: quantity,
  //                     standard_price: itemDetail.item_cost,
  //                     mrp_unit_price: mrpPrice,
  //                     unit_price: itemDetail.unit_price || mrpPrice,
  //                     selling_price: itemDetail.selling_unit_price || null,
  //                     approval_price: itemDetail.approval_price || null,
  //                     dealer_price: itemDetail.dealer_price || null,
  //                     sold_price: null,
  //                     discount: null,
  //                     discount_percent: 0,
  //                     discount_amount: null,
  //                     total_after_discount: totalAfterDiscount,
  //                     total: totalAfterDiscount,
  //                     tax_amount: null,
  //                     uom_code: uom_code_id,
  //                     tax_code: tax_code,
  //                     tax_rate: tax_rate,
  //                     warehouse_id: selectedWarehouseId,
  //                     warehouse_stocks: warehouseStocks,
  //                     stock_available: totalStock,
  //                     item_cost: itemDetail.item_cost || null,
  //                     inventory_account_id: itemDetail?.inventory_account_id,
  //                     revenue_account_id: itemDetail?.revenue_account_id,
  //                     costofgoods_account_id: itemDetail?.costofgoods_account_id,
  //                     return_account_id: itemDetail?.return_account_id,
  //                     purchase_account_id: itemDetail?.expense_account_id,
  //                     purchase_offset_account_id: itemDetail?.purchase_offset_account_id,
  //                     accounts: itemDetail?.accounts,
  //                     i_minimum: itemDetail?.i_minimum,
  //                     i_maximum: itemDetail?.i_maximum,
  //                     remarks: '',
  //                     base_type: '',
  //                     item_type: itemDetail?.item_type,
  //                     project_details: '',
  //                     mailestone: '',
  //                     cost_center_id: itemDetail?.cost_center_id,
  //                     cost_center_name: itemDetail?.cost_center_name,
  //                     cost_center_code: itemDetail?.cost_center_code,
  //                     profit_percent: itemDetail?.profit_percent,
  //                     revision_flg: 1,
  //                     manage_itemby_id: itemDetail?.manage_itemby_id,
  //                     selected_warehouse_stock: selectedStock,
  //                     selected_warehouse_name: selectedName,
  //                     is_deleted: false,
  //                     id: this.model.items[originalIndex].id || '', // Preserve existing ID if any
  //                     revision_id: this.model.items[originalIndex].revision_id || 0
  //                 };

  //                 // Calculate tax amount
  //                 item_new.tax_amount = this.calculateTaxTotal(item_new);
  //                 item_new.total = item_new.total_after_discount + (item_new.tax_amount || 0);

  //                 // REPLACE the item at the original index (NOT push)
  //                 this.model.items[originalIndex] = item_new;

  //                 // IMPORTANT: Don't add a new row automatically
  //                 // Check if we need to add a new empty row (only if this was the last item)
  //                 const activeItemsCount = this.model.items.filter(item => 
  //                     item.item_id && item.item_id !== '' && !item.is_deleted
  //                 ).length;

  //                 // Add a new empty row if needed
  //                 const hasEmptyRow = this.model.items.some(item => 
  //                     !item.item_id || item.item_id === ''
  //                 );

  //                 if (activeItemsCount > 0 && !hasEmptyRow) {
  //                     this.addInput(item_new);
  //                 }

  //                 this.updateGrandTotal();

  //                 // Force change detection
  //                 this.model.items = [...this.model.items];

  //                 // Clear the input field value to prevent duplicate entries
  //                 if (this._activeSearchInput) {
  //                     this._activeSearchInput.value = item_new.item_no;
  //                 }

  //             } else {
  //                 this.toastr.error('Failed to fetch item details');
  //             }
  //         },
  //         error: (error) => {
  //             console.error('Error fetching item details:', error);
  //             this.toastr.error('Error loading item details. Please try again.');
  //         },
  //         complete: () => {
  //             this.loadingService.hide();
  //         }
  //     });
  // }
  selectItemFromSearch(selectedItem: any, index: number): void {
    // Clear search results and dropdown immediately
    this.itemSearchResults[index] = [];
    this.activeDropdownIndex = -1;
    // this.removeDropdownScrollListener();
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

    const alreadyAdded = this.model.items.some(
      (it: any, i: number) => i !== originalIndex && it.item_id && it.item_id == selectedItem.id && !it.is_deleted
    );
    if (alreadyAdded) {
      this.toastr.error(`"${selectedItem.name || selectedItem.item_no}" is already added to this order.`, 'Validation Error');
      return;
    }

    this.loadingService.show();

    this.apiService.get(`items/${selectedItem.id}`).subscribe({
      next: (response: any) => {
        if (response && response.status === 'success') {
          const itemDetail = response.data;

          // Get tax code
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

          // ✅ Get the current discount percentage (preserved from quotation)
          const discountPercent = parseFloat(this.model.discount_percent) || 0;

          // ✅ Calculate discount amount for this item based on its MRP
          const itemMRP = quantity * mrpPrice;
          const discountAmount = (itemMRP * discountPercent) / 100;
          const soldPrice = mrpPrice - (discountAmount / quantity);
          const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
          const totalAfterDiscount = Math.round((quantity * finalSoldPrice) * 100) / 100;

          // Create warehouse stocks
          // let warehouseStocks = itemDetail.warehouse_stocks || [];
          let warehouseStocks = this.buildFullWarehouseStocks(itemDetail.warehouse_stocks);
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

          // motor_warranty: this.model.motor_warranty ?? null,
          //   other_parts_warranty: this.model.other_parts_warranty ?? null,
          //     consumable_warranty: this.model.consumable_warranty ?? null,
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
            motor_warranty: this.model.motor_warranty ?? null,
            other_parts_warranty: this.model.other_parts_warranty ?? null,
            consumable_warranty: this.model.consumable_warranty ?? null,
          };

          this.model.items[originalIndex] = item_new;

          // ✅ After adding new item, recalculate all discounts proportionally
          // this.recalculateDiscountsProportionally();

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

          // ✅ Update grand total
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

  /**
   * Recalculate all discounts proportionally based on the preserved discount percentage
   * This is called when items are added, removed, or quantities change
   */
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

    // ✅ Calculate total MRP
    let totalMRP = validItems.reduce((sum: number, item: any) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    // ✅ Calculate total discount amount
    const totalDiscountAmount = (totalMRP * discountPercent) / 100;
    this.model.discount = Math.round(totalDiscountAmount * 100) / 100;

    // ✅ Distribute discount proportionally
    let distributedTotal = 0;
    let lastValidIndex = -1;

    validItems.forEach((item: any, index: number) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      const itemMRP = mrpPrice * quantity;

      if (itemMRP > 0) {
        lastValidIndex = index;
        let itemDiscountAmount = (itemMRP / totalMRP) * totalDiscountAmount;
        itemDiscountAmount = Math.round(itemDiscountAmount * 100) / 100;

        // Calculate sold price
        const soldPrice = mrpPrice - (itemDiscountAmount / quantity);
        const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;

        // Calculate discount percent for this item
        const itemDiscountPercent = (itemDiscountAmount / itemMRP) * 100;

        // Store for later adjustment
        item._tempDiscountAmount = itemDiscountAmount;
        item._tempSoldPrice = finalSoldPrice;
        item._tempDiscountPercent = Math.round(itemDiscountPercent * 100) / 100;

        distributedTotal += itemDiscountAmount;
      }
    });

    // ✅ Adjust last item for rounding
    let remainingDiscount = Math.round((totalDiscountAmount - distributedTotal) * 100) / 100;

    validItems.forEach((item: any, index: number) => {
      if (index === lastValidIndex && Math.abs(remainingDiscount) > 0.001) {
        const adjustedDiscount = Math.round((item._tempDiscountAmount + remainingDiscount) * 100) / 100;
        const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
        const quantity = parseFloat(item.quantity) || 0;
        const itemMRP = mrpPrice * quantity;

        // Recalculate with adjusted discount
        const soldPrice = mrpPrice - (adjustedDiscount / quantity);
        const finalSoldPrice = Math.round(Math.max(soldPrice, 0) * 1000) / 1000;
        const itemDiscountPercent = (adjustedDiscount / itemMRP) * 100;

        item.sold_price = finalSoldPrice;
        item.discount_amount = adjustedDiscount;
        item.discount_percent = Math.round(itemDiscountPercent * 100) / 100;
        item.discount = adjustedDiscount;
        item.total_after_discount = Math.round((quantity * finalSoldPrice) * 100) / 100;
        item.sub_total = item.total_after_discount;
        item.total = item.total_after_discount;
      } else if (item._tempDiscountAmount !== undefined) {
        // Apply the calculated values
        item.sold_price = item._tempSoldPrice;
        item.discount_amount = item._tempDiscountAmount;
        item.discount_percent = item._tempDiscountPercent;
        item.discount = item._tempDiscountAmount;
        item.total_after_discount = Math.round((parseFloat(item.quantity) * item._tempSoldPrice) * 100) / 100;
        item.sub_total = item.total_after_discount;
        item.total = item.total_after_discount;
      }

      // Clean up temp properties
      delete item._tempDiscountAmount;
      delete item._tempSoldPrice;
      delete item._tempDiscountPercent;
    });

    // ✅ Recalculate gross amount from items
    let grossAmount = validItems.reduce((sum: number, item: any) => {
      const soldPrice = parseFloat(item.sold_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (soldPrice * quantity);
    }, 0);
    this.model.gross_amount = Math.round(grossAmount * 100) / 100;
    this.model.sub_total = Math.round(totalMRP * 100) / 100;

    // ✅ Tax calculation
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

  calculateTaxTotal(item: any): number {
    const totalAfterDiscount = parseFloat(item.total_after_discount) || 0;
    const taxRate = parseFloat(item.tax_rate) || 0;
    return (totalAfterDiscount * taxRate) / 100;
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

  copyToDeliveryOrder(): void {
    // Guard: must be a saved, open order with items
    if (!this.model.id || !this.model.customer_id) {
      this.alertService.showAlert(
        'Cannot Copy',
        'Please save the Sales Order first before copying.',
        'warning'
      );
      return;
    }

    if (this.model.status !== 'Open') {
      this.alertService.showAlert(
        'Cannot Copy',
        'Only Open Sales Orders can be copied to Delivery.',
        'warning'
      );
      return;
    }

    const activeItems = this.model.items.filter(
      (item: any) => item.item_id && item.item_id !== ''
    );
    if (activeItems.length === 0) {
      this.alertService.showAlert(
        'Cannot Copy',
        'No items found in this Sales Order.',
        'warning'
      );
      return;
    }

    this.alertService.showConfirm(
      'Copy to Delivery Order',
      `Are you sure you want to create a Delivery Order from Sales Order #${this.model.order_no}?`
    ).then((result) => {
      if (!result.isConfirmed) return;

      // ── Store the seed via CopyToService ──────────────────────────────────
      // The target (AdddeliveryComponent) will consume this in ngOnInit,
      // call getFindItemData(sourceId, 'orders'), and populate itself.
      this.copyToService.set({
        flowKey: 'sales_order_to_delivery',
        sourceId: this.model.id,
        sourceDocNo: this.model.order_no
      });

      // ── Open the delivery tab ─────────────────────────────────────────────
      this.tabService.changeMenuType(
        'Add Delivery Order',
        AdddeliveryComponent,
        'sales/delivery/add',
        0,
        38
      );
      setTimeout(() => {
        this.tabService.closeTab(this.tabId);
      }, 300);
    });
  }

  private waitForDropdownsThenLoadFromQuotation(
    sourceId: number,
    sourceDocNo: string
  ): void {
    const MAX_RETRIES = 50;
    let retries = 0;

    const tryLoad = () => {
      // Wait for the same dropdowns your existing getFindItemData relies on
      const ready =
        this.tax_group_list?.length > 0 &&
        this.warehouse_list?.length > 0 &&
        this.sales_emp_list?.length > 0;

      if (ready) {
        this.model.copiedFromQuotation = true;
        // FindquoteComponent emits an array of IDs — match that exact shape
        this.getFindItemData([sourceId], 'quotation');
        this.toastr.success('Copied from Quotation #' + sourceDocNo, 'Data Copied');
        return;
      }

      if (retries >= MAX_RETRIES) {
        this.model.copiedFromQuotation = true;
        this.getFindItemData([sourceId], 'quotation');
        return;
      }

      retries++;
      setTimeout(tryLoad, 200);
    };

    tryLoad();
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

  private prepareDeliveryOrderDataFromResponse(response: any): any {
    const parentData = response.parentData;
    const items = response.data;
    const today = new Date().toISOString().slice(0, 10);

    // Calculate totals
    let subTotal = 0;
    let totalTax = 0;

    const mappedItems = items.map(item => {
      const quantity = parseFloat(item.remaining_qty) || parseFloat(item.quantity) || 1;
      const soldPrice = parseFloat(item.sold_price) || 0;
      const totalAfterDiscount = quantity * soldPrice;
      const taxRate = parseFloat(item.tax_rate) || 0;
      const taxAmount = (totalAfterDiscount * taxRate) / 100;

      subTotal += totalAfterDiscount;
      totalTax += taxAmount;

      return {
        id: '',
        item_id: item.item_id,
        item_no: item.item_no,
        item_name: item.item_name,
        quantity: quantity,
        order_quantity: parseFloat(item.quantity) || 0,
        remaining_qty: item.remaining_qty,
        delivery_remaining_qty: item.remaining_qty,
        uom_code: item.uom_code,
        unit_price: item.unit_price,
        mrp_unit_price: item.mrp_unit_price,
        selling_price: item.selling_price,
        approval_price: item.approval_price,
        dealer_price: item.dealer_price,
        sold_price: soldPrice,
        total_after_discount: totalAfterDiscount,
        tax_code: item.tax_code,
        tax_rate: taxRate,
        tax_amount: taxAmount,
        total: totalAfterDiscount + taxAmount,
        sub_total: totalAfterDiscount,
        discount: 0,
        discount_percent: 0,
        warehouse_id: item.warehouse_id,
        warehouse_name: item.warehouse_name,
        warehouse_stocks: item.warehouse_stocks || [],
        stock_available: item.stock_available || 0,
        selected_warehouse_stock: item.selected_warehouse_stock || 0,
        selected_warehouse_name: item.selected_warehouse_name || '',
        remarks: item.remarks || '',
        cost_center_id: item.cost_center_id,
        manage_itemby_id: item.manage_itemby_id,
        base_type: "Orders",
        base_id: parentData.id,
        base_line_id: item.id,
        order_status: item.remaining_qty === item.quantity ? 2 : 1,
        project_details: item.project_details || '',
        mailestone: item.mailestone || '',
        // Cost head fields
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
        cost_head_5_code: item.cost_head_5_code
      };
    });

    // Calculate footer totals
    const discount = parseFloat(parentData.discount) || 0;
    const freight = parseFloat(parentData.freight) || 0;
    const freightTaxAmount = parseFloat(parentData.freight_tax_amount) || 0;
    const specialDiscount = parseFloat(parentData.special_discount) || 0;
    const roundOff = parseFloat(parentData.round_off) || 0;

    // Total tax includes freight tax
    const totalTaxWithFreight = totalTax + freightTaxAmount;

    // Calculate final total
    const total = subTotal - discount - specialDiscount + freight + totalTaxWithFreight + roundOff;

    // Prepare freight charges
    let freightCharges = [];
    if (parentData.freight_charges && parentData.freight_charges.length) {
      freightCharges = parentData.freight_charges.map((fc: any) => ({
        ...fc,
        id: '',
        document_id: '',
        document_no: ''
      }));
    }

    // Get attachments
    const attachmentsList = parentData.so_attachments_list || parentData.attachments_list || [];

    return {
      customer_id: parentData.customer_id,
      name: parentData.name,
      customer: parentData.customer,
      customer_order_no: parentData.customer_order_no || '',
      customer_ref_no: parentData.customer_ref_no || '',
      contact_person_id: parentData.contact_person_id,
      order_date_id: parentData.id,
      order_no: parentData.order_no,
      delivery_date: parentData.valid_until || today,
      posting_date: today,
      payment_term_id: parentData.payment_term_id,
      due_date: parentData.due_date,
      bp_project_id: parentData.bp_project_id,
      bp_project: parentData.bp_project,
      project_name: parentData.project_name || '',
      sales_type: parentData.sales_type || 'Sales',
      sales_emp_id: parentData.sales_emp_id,
      branch_id: parentData.branch_id,
      branch_showroom_id: parentData.branch_showroom_id,
      narration: parentData.narration || '',
      remarks: `Based on Sales Order ${parentData.order_no}.\n${parentData.remarks || ''}`,
      sub_total: this.formatNumber(subTotal),
      discount_percent: parentData.discount_percent || 0,
      discount: this.formatNumber(discount),
      gross_amount: this.formatNumber(subTotal - discount),
      freight: this.formatNumber(freight),
      freight_tax_amount: freightTaxAmount,
      freight_charges: freightCharges,
      tax: this.formatNumber(totalTaxWithFreight),
      special_discount_percent: parentData.special_discount_percent || 0,
      special_discount: this.formatNumber(specialDiscount),
      round_off: this.formatNumber(roundOff),
      total: this.formatNumber(total),
      currency_id: parentData.currency_id,
      currency_type: parentData.currency_type || 'BP Currency',
      exchange_rate: parentData.exchange_rate || 1,
      status: 'Open',
      items: mappedItems,
      attachments_list: attachmentsList,
      so_attachments_list: attachmentsList,
      _copiedFromOrder: true,
      _sourceOrderId: parentData.id,
      _sourceOrderNo: parentData.order_no
    };
  }

  private navigateToDeliveryWithData(deliveryData: any): void {
    // Store data in sessionStorage
    const storageKey = 'copy_to_delivery_data_' + Date.now();
    sessionStorage.setItem(storageKey, JSON.stringify({
      data: deliveryData,
      timestamp: Date.now(),
      source: 'sales_order'
    }));

    console.log('Stored data with key:', storageKey);
    console.log('Navigating to delivery order...');

    // Use navigateByUrl for more reliable navigation
    this.router.navigateByUrl(`/sales/delivery/add?copyFromOrder=${storageKey}`).then(success => {
      if (success) {
        console.log('Navigation successful');
        this.toastr.success(`Copied from Sales Order #${this.model.order_no} to Delivery Order`, 'Copy Successful');
      } else {
        console.error('Navigation failed');
        this.alertService.showAlert('Error', 'Failed to navigate to delivery order.', 'error');
      }
    }).catch(error => {
      console.error('Navigation error:', error);
      this.alertService.showAlert('Error', 'Failed to navigate to delivery order.', 'error');
    });
  }
  private prepareDeliveryOrderData(): any {
    const today = new Date().toISOString().slice(0, 10);

    // Prepare items with remaining quantities
    const items = this.model.items
      .filter(item => item.item_id && item.item_id !== '')
      .map(item => {
        // Calculate remaining quantity (use order_quantity if exists, otherwise use quantity)
        const orderQuantity = parseFloat(item.order_quantity) || parseFloat(item.quantity) || 0;
        const deliveredQuantity = parseFloat(item.delivered_quantity) || 0;
        const remainingQuantity = orderQuantity - deliveredQuantity;

        // Use remaining quantity or original quantity
        const deliveryQuantity = remainingQuantity > 0 ? remainingQuantity : (parseFloat(item.quantity) || 1);

        return {
          id: '',
          item_id: item.item_id,
          item_no: item.item_no,
          item_name: item.item_name,
          quantity: deliveryQuantity,
          order_quantity: orderQuantity,
          delivered_quantity: deliveredQuantity,
          remaining_qty: remainingQuantity,
          delivery_remaining_qty: remainingQuantity,
          uom_code: item.uom_code,
          mrp_unit_price: item.mrp_unit_price,
          selling_price: item.selling_price,
          approval_price: item.approval_price,
          dealer_price: item.dealer_price,
          sold_price: item.sold_price || (item.total_after_discount / deliveryQuantity) || 0,
          unit_price: item.unit_price,
          total_after_discount: deliveryQuantity * (item.sold_price || (item.total_after_discount / (parseFloat(item.quantity) || 1)) || 0),
          tax_code: item.tax_code,
          tax_rate: item.tax_rate,
          tax_amount: 0,
          total: 0,
          sub_total: 0,
          discount: 0,
          discount_percent: 0,
          warehouse_id: item.warehouse_id,
          warehouse_stocks: item.warehouse_stocks || [],
          stock_available: item.stock_available || 0,
          selected_warehouse_stock: item.selected_warehouse_stock || 0,
          selected_warehouse_name: item.selected_warehouse_name || '',
          remarks: item.remarks || '',
          cost_center_id: item.cost_center_id,
          manage_itemby_id: item.manage_itemby_id,
          base_type: "Orders",
          base_id: this.model.id,
          base_line_id: item.id,
          order_status: remainingQuantity === orderQuantity ? 2 : 1,
          project_details: item.project_details || '',
          mailestone: item.mailestone || ''
        };
      });

    // Calculate totals for delivery order
    let subTotal = 0;
    items.forEach(item => {
      subTotal += parseFloat(item.total_after_discount) || 0;
    });

    const discount = parseFloat(this.model.discount) || 0;
    const grossAfterDiscount = subTotal - discount;
    const freight = parseFloat(this.model.freight) || 0;
    const specialDiscount = parseFloat(this.model.special_discount) || 0;
    const tax = parseFloat(this.model.tax) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;
    const total = subTotal - discount - specialDiscount + freight + tax + roundOff;

    // Prepare freight charges
    let freightCharges = [];
    if (this.model.freight_charges && this.model.freight_charges.length) {
      freightCharges = this.model.freight_charges.map((fc: any) => ({
        ...fc,
        id: '',
        document_id: '',
        document_no: ''
      }));
    }

    return {
      // Header fields
      customer_id: this.model.customer_id,
      name: this.model.name,
      customer: this.model.customer,
      customer_order_no: this.model.customer_order_no,
      customer_ref_no: this.model.customer_ref_no,
      contact_person_id: this.model.contact_person_id,
      order_date_id: this.model.id,
      order_no: this.model.order_no,

      // Date fields
      delivery_date: this.model.valid_until || today,
      posting_date: today,

      // Payment and project fields
      payment_term_id: this.model.payment_term_id,
      due_date: this.model.due_date,
      bp_project_id: this.model.bp_project_id,
      bp_project: this.model.bp_project,
      project_name: this.model.project_name,
      sales_type: this.model.sales_type || 'Sales',

      // Employee and branch fields
      sales_emp_id: this.model.sales_emp_id,
      branch_id: this.model.branch_id,
      branch_showroom_id: this.model.branch_showroom_id,

      // Text fields
      narration: this.model.narration,
      remarks: `Based on Sales Order ${this.model.order_no}.\n${this.model.remarks || ''}`,

      // Footer values
      sub_total: this.formatNumber(subTotal),
      discount_percent: this.model.discount_percent,
      discount: this.formatNumber(discount),
      gross_amount: this.formatNumber(grossAfterDiscount),
      freight: this.formatNumber(freight),
      freight_tax_amount: this.model.freight_tax_amount || 0,
      freight_charges: freightCharges,
      tax: this.formatNumber(tax),
      special_discount_percent: this.model.special_discount_percent || 0,
      special_discount: this.formatNumber(specialDiscount),
      round_off: this.formatNumber(roundOff),
      total: this.formatNumber(total),

      // Currency
      currency_id: this.model.currency_id,
      currency_type: this.model.currency_type,
      exchange_rate: this.model.exchange_rate || 1,

      // Status
      status: 'Open',

      // Items
      items: items,

      // Attachments
      attachments_list: this.model.attachments_list || [],

      // Flags
      _copiedFromOrder: true,
      _sourceOrderId: this.model.id,
      _sourceOrderNo: this.model.order_no
    };
  }

  private openDeliveryOrderWithData(deliveryData: any): void {
    const storageKey = 'copy_to_delivery_data_' + Date.now();
    sessionStorage.setItem(storageKey, JSON.stringify({
      data: deliveryData,
      timestamp: Date.now(),
      source: 'sales_order'
    }));

    // Remove the /0 from the URL
    const url = this.router.createUrlTree(['/sales/delivery/add'], {
      queryParams: { copyFromOrder: storageKey }
    }).toString();

    window.open(url, '_blank');

    setTimeout(() => {
      sessionStorage.removeItem(storageKey);
    }, 300000);

    this.toastr.success('Opening Delivery Order with copied data...', 'Copy Started');
  }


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
  private autoFillFromCustomerBP(customerId: any): void {
    if (!customerId) return;

    this.apiService.get('businesspartner/' + customerId).subscribe((data) => {
      if (data && data.status === 'success' && data.data) {
        const bp = data.data;

        // Branch -> Sales Order's "Branch" field
        if (bp.branch_showroom_id) {
          this.model.branch_showroom_id = bp.branch_showroom_id;
        }

        // Sales Employee -> Sales Order's "Sales Employee (Sales Executive)" field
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

  get hasAnyItems(): boolean {
    return (this.model.items || []).some((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);
  }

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

  private ensureMasterDataLoaded(callback: () => void): void {
    if (this.dropdownLoaded && this.item_list && this.warehouse_list) {
      callback();
      return;
    }

    this.loadingService.show();
    if (!this.dropdownRequest$) {
      this.getDropdownData();
    }

    this.dropdownRequest$!.subscribe({
      next: (data) => {
        if (!this.dropdownLoaded) {
          this.applyDropdownData(data);
        }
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
      { wch: 18 }, // Item No
      { wch: 20 }, // Warehouse
      { wch: 12 }, // Quantity
      { wch: 14 }, // Sold Price
      { wch: 12 }, // Discount %
      { wch: 14 }, // Discount
      { wch: 16 }  // Total (LC)
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Items');
    XLSX.writeFile(wb, 'sales_order_items_template.xlsx');
  }

  async exportContentsTableToExcel(): Promise<void> {
    const items = (this.model.items || []).filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);
    if (!items.length) {
      this.toastr.warning('No items available to export.');
      return;
    }

    const costHeads = this.cost_heads_list || [];
    const headers: string[] = [
      '#',
      'Item No.',
      'Name',
      'Warehouse',
      'Warehouse Stock',
      'Quantity',
      'UoM Code',
      'MRP',
      'Sold Price',
      'Discount %',
      'Discount',
      'Total (LC)',
      'Warranty - Motor',
      'Warranty - Other Parts',
      ...costHeads.map((ch: any) => ch.name),
      'Line Status',
      'Open Qty'
    ];

    const openQtyColIndex = headers.length;
    const numericColIndices = [5, 6, 8, 9, 10, 11, 12, openQtyColIndex];
    const colWidths = [
      6, 18, 30, 18, 16, 12, 12, 14, 14, 12, 14, 16, 18, 20,
      ...costHeads.map(() => 16),
      14, 12
    ];

    const rows = items.map((item: any, index: number) => {
      const openQty = this.getDeliveryOpenQty(item);
      return [
        index + 1,
        item.item_no || '',
        item.item_name || this.getItemName(item.item_id) || '',
        this.getWarehouseName(item.warehouse_id) || item.selected_warehouse_name || '',
        parseFloat(this.getWarehouseStock(item, item.warehouse_id)) || 0,
        parseFloat(item.quantity) || 0,
        this.getUOMName(item.uom_code) || '',
        parseFloat(item.mrp_unit_price) || 0,
        parseFloat(item.sold_price) || 0,
        parseFloat(item.discount_percent) || 0,
        parseFloat(item.discount_amount ?? item.discount) || 0,
        parseFloat(item.total) || 0,
        this.getMotor_Warranty(item.motor_warranty) || '',
        this.getOther_Parts_Warranty(item.other_parts_warranty) || '',
        ...costHeads.map((ch: any) => item[this.getCostHeadCode(ch.id)] || ''),
        this.getDeliveryLineStatusText(item) || '',
        openQty !== null && openQty !== undefined ? openQty : ''
      ];
    });

    const totalRow = [
      '', '', '', '', 'TOTAL:',
      this.totalQuantity,
      '',
      this.totalMRP,
      '', '',
      this.totalDiscount,
      this.totalSoldPrice,
      '', '',
      ...costHeads.map(() => ''),
      '', ''
    ];

    const orderNoSafe = (this.model?.order_no || 'SO').toString().replace(/[^a-zA-Z0-9_-]+/g, '_');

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
      FileSaver.saveAs(blob, `SO_${orderNoSafe}_Contents.xlsx`);
    } catch (err) {
      console.error('Contents Excel export error:', err);
      this.toastr.error('Failed to export Contents table to Excel.');
    }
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
        skippedRows.push(`"${itemNoFromExcel}" — already added to this order`);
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

      const excelSoldPrice = this.parseOptionalNumber(row['Sold Price']);
      if (excelSoldPrice !== null && excelSoldPrice < 0) {
        skippedRows.push(`"${itemNoFromExcel}" — Sold Price cannot be negative`);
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
        this.alertService.showAlert('Nothing to import', 'Every item in this file has already been added to this order.', 'info');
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
              this.buildSalesOrderItemFromExcel(response.data, validRows[i].row, validRows[i].matched, validRows[i].matchedWh)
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
      },
      error: (err) => {
        console.error('Error fetching item details during Excel import:', err);
        this.loadingService.hide();
        this.toastr.error('Error importing items. Please try again.');
      }
    });
  }

  private buildSalesOrderItemFromExcel(itemDetail: any, row: any, matched: any, matchedWh: any): any {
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

    const excelSoldPrice = this.parseOptionalNumber(row['Sold Price']);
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

    let warehouseStocks = this.buildFullWarehouseStocks(itemDetail.warehouse_stocks);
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
      motor_warranty: this.model.motor_warranty ?? null,
      other_parts_warranty: this.model.other_parts_warranty ?? null,
      consumable_warranty: this.model.consumable_warranty ?? null,
    };
  }
}