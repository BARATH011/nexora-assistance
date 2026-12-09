import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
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
// import { FindenquiryComponent } from '../../enquiry/findenquiry/findenquiry.component';
// import { FindorderComponent } from '../../orders/findorder/findorder.component';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
// import { FinddeliveryComponent } from '../../delivery/finddelivery/finddelivery.component';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { Subscription } from 'rxjs';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { RoundingService } from 'src/app/_services/rounding.service';
import { DownPaymentComponent } from 'src/app/masters/down-payment/down-payment.component';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { CopyToService } from 'src/app/_services/copy-to.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { BatchesSelectionComponent } from 'src/app/masters/items/batches-selection/batches-selection.component';
import { SerialnoSelectionComponent } from 'src/app/masters/items/serialno-selection/serialno-selection.component';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { FindServiceCallComponent } from '../../service-call/find-service-call/find-service-call.component';
import { FindSpareDeliveryComponent } from '../../spare-delivery/find-spare-delivery/find-spare-delivery.component';

@Component({
  selector: 'sales-addinvoice',
  templateUrl: './add-spare-invoice.component.html',
  styleUrl: './add-spare-invoice.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddSpareInvoiceComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions = [];
  contextMainMenuOptions = [];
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

  itemsToDelete: any[] = [];
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;
  gst_5?: string | number;
  gst_12?: string | number;
  gst_18?: string | number;
  private isUpdatingGST: boolean = false;
  private _loadedInvoiceDiscount: { discount: number; discount_percent: number } | null = null;
  // ==================== ITEM SEARCH DROPDOWN (added) ====================
  itemSearchResults: any[][] = [];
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
    @Input() modalRef?: any;
  @Input() viewMode = false;
  EDITABLE = ['Open'];
  dropdownPosition = { top: 0, left: 0, width: 0 };
  activeDropdownIndex: number = -1;
  activeDropdownHighlightIndex: number = -1;
  private dropdownScrollHandler: (() => void) | null = null;
  _activeSearchInput: HTMLInputElement | null = null;
  private dropdownRafId: number | null = null;
  private _isCopiedFromDelivery: boolean;
  private getNilTaxCodeId(): string {
    const nilTax = this.tax_group_list?.find((t: any) => parseFloat(t.rate_percentage) === 0);
    return nilTax ? nilTax.id : '';
  }
  fileUrl = DattaConfig.fileUrl;
  types = "sales_invoice";
  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    sales_type: 'Sales',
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
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  state_list: any = [];
  errors: Array<string> = [];
  item_service_type_list: any = [{ id: 'Item', name: 'Item' }, { id: 'Service', name: 'Service' }];
  type_list: any = ['Sales', 'Service']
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
  customer_accounts_receivable_id: any = null;
  customer_accounts_receivable_no: string = '';
  customer_accounts_receivable_name: string = '';
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  grandTotal: any;
  item_list: any;
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  // is_disabled: boolean = false;
  restrictEditToBranchSalesEmp: boolean = false;
  restrictEditToWarranty: boolean = false;


  get generalFieldsDisabled(): boolean {
    return this.is_disabled || this.restrictEditToBranchSalesEmp || this.restrictEditToWarranty;
  }
  currency_list: any;
  userbranch_list: any;
  company_list: any;
  default_branch_id: string;
  enable_branch: any = false;
  public userPermissions: any = {};
  login_user: any;
  default_tax_code: string;
  isProjectType: boolean = false;
  isProjectMode = false;
  private originalTaxCodes: { [key: number]: string } = {};
  sales_delivery_id: any = '';
  sales_order_id: any = '';
  base_type: any = '';
  cost_heads_list: any = [];
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
  branchshowroom_list: any;
  tax_rates_list: any[] = [
    { id: '0', name: 'GST', rate: 0 },
    { id: '5', name: 'GST 5%', rate: 5 },
    { id: '9', name: 'GST 9%', rate: 9 },
    { id: '12', name: 'GST 12%', rate: 12 },
    { id: '18', name: 'GST 18%', rate: 18 },
    { id: '28', name: 'GST 28%', rate: 28 }
  ];
  selectedTaxRate: number = 0;
  preservedDiscountPercent: number = 0;
  // New properties for footer-level calculations (like delivery component)
  private isApplyingFooterDiscount = false;
  private isUpdatingTax = false;
  private previousFreightTaxAmount: number = 0;
  private previousFreightAmount: number = 0;
  selectedSalesEmployee: any = null;
  sales_emp_display_name = '';
  private isProcessingSave = false;
  private exchangeRateRequestId = 0;
  private stockCache: Map<string, number> = new Map();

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
    private loadingService: LoadingService,
    private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private numberFormatPipe: NumberFormatPipe,
    private roundingService: RoundingService,
    private exchangeRateService: ExchangeRateService,
    private copyToService: CopyToService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales');
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
  }

  ngOnInit() {
    console.log('=== ADD INVOICE COMPONENT INIT ===');
    console.log('Menu ID from @Input:', this.menuId);
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();

    this.consumeCopyToInvoiceSeedIfAny();
    this.consumeCopyToSeed();
    // this.consumeCopyFromDeliveryQueryParam();
    if (!this.menuId || this.menuId === 0) {
      this.menuId = 40;
    }
      if (this.modalRef && this.itemId) {
    this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
  }
  }

  // private consumeCopyToInvoiceSeedIfAny(): void {
  //   const seed = this.masterService.getCopyToInvoiceSeed();
  //   if (!seed || !seed.sourceDeliveryId) {
  //     return;
  //   }
  //   this.masterService.clearCopyToInvoiceSeed();
  //   const trySeed = () => {
  //     if (this.tax_group_list && this.sales_emp_list) {
  //       this.getFindItemData(seed.sourceDeliveryId, 'delivery');
  //       this.toastr.success(`Copied from Sales Delivery #${seed.sourceDeliveryNo}`, 'Data Copied');
  //     } else {
  //       setTimeout(trySeed, 200);
  //     }
  //   };
  //   trySeed();
  // }

  // private consumeCopyToInvoiceSeedIfAny(): void {
  //   const seed = this.masterService.getCopyToInvoiceSeed();
  //   if (!seed || !seed.sourceDeliveryId) {
  //       return;
  //   }
  //   this.masterService.clearCopyToInvoiceSeed();

  //   // Instead of calling getFindItemData directly, use the processed data approach
  //   this.apiService.post('salesdelivery', { deliveryId: seed.sourceDeliveryId }).subscribe({
  //       next: (data) => {
  //           const deliveryData = this.prepareDeliveryDataFromResponse(data);
  //           this.processCopiedDeliveryData(deliveryData);
  //           this.toastr.success(`Copied from Sales Delivery #${seed.sourceDeliveryNo}`, 'Data Copied');
  //       },
  //       error: (error) => {
  //           console.error('Error fetching delivery data:', error);
  //           this.alertService.showAlert('Error', 'Failed to load sales delivery data.', 'error');
  //       }
  //   });
  // }

  private prepareDeliveryDataFromResponse(response: any): any {
    const parentData = response.parentData;
    const items = response.data;
    const today = new Date().toISOString().slice(0, 10);

    const mappedItems = items.map((item: any) => {
      const quantity = parseFloat(item.remaining_qty) || parseFloat(item.quantity) || 1;
      const soldPrice = parseFloat(item.sold_price) || 0;
      const totalAfterDiscount = quantity * soldPrice;
      const taxRate = parseFloat(item.tax_rate) || 0;
      const taxAmount = (totalAfterDiscount * taxRate) / 100;

      return {
        ...item,
        id: '',
        quantity: quantity,
        sold_price: soldPrice,
        total_after_discount: totalAfterDiscount,
        tax_amount: taxAmount,
        total: totalAfterDiscount + taxAmount,
        sub_total: totalAfterDiscount,
        base_type: "sales_delivery",
        base_id: parentData.id,
        base_line_id: item.id
      };
    });

    return {
      customer_id: parentData.customer_id,
      name: parentData.name,
      customer: parentData.customer,
      service_call_no: parentData.customer_order_no || '',
      customer_ref_no: parentData.customer_ref_no || '',
      contact_person_id: parentData.contact_person_id,
      delivery_id: parentData.id,
      order_no: parentData.delivery_no,
      invoice_date: parentData.delivery_date || today,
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
      remarks: `Based on Sales Delivery ${parentData.delivery_no}.\n${parentData.remarks || ''}`,
      sub_total: this.formatNumber(parentData.sub_total || 0),
      discount_percent: parentData.discount_percent || 0,
      discount: parentData.discount || 0,
      gross_amount: this.formatNumber(parentData.gross_amount || 0),
      freight: parentData.freight || 0,
      freight_tax_amount: parentData.freight_tax_amount || 0,
      freight_charges: parentData.freight_charges || [],
      tax: parentData.tax || 0,
      special_discount_percent: parentData.special_discount_percent || 0,
      special_discount: parentData.special_discount || 0,
      round_off: parentData.round_off || 0,
      total: this.formatNumber(parentData.total || 0),
      currency_id: parentData.currency_id,
      currency_type: parentData.currency_type || 'Local Currency',
      exchange_rate: parentData.exchange_rate || 1,
      status: 'Open',
      items: mappedItems,
      attachments_list: parentData.attachments_list || [],
      _copiedFromDelivery: true,
      _sourceDeliveryId: parentData.id,
      _sourceDeliveryNo: parentData.delivery_no
    };
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] && this.itemId && !this.modalRef) {
    this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
  }
  }

  setupViewMode(itemId: number) {
  this.editMode = true;
  this.viewMode = true;
  this.title = 'View Spare Invoice';
  this.getItemData(itemId);
}

  get canEdit(): boolean {
  return !this.viewMode && this.EDITABLE.includes(this.model.status);
}
get is_disabled(): boolean {
  return !this.canEdit;
}

  initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
     if (data && !this.viewMode) {     // ignore First/Next/Prev from the tab behind the modal
      this.model = data;
      this.initializeContextMenus();
    }
    });
  }

  initializeRouteParams() {
    this.route.params.subscribe((params) => {
      this.itemId = params['id'] || '';
      this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
    });
  }

  handleItemIdChange() {
    this.itemId != 0 ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  // ==================== SALES EMPLOYEE METHODS ====================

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

  initializeDefaultSalesEmployee(): void {
    if (this.login_user?.id && this.sales_emp_list?.length) {
      const loggedInAsSalesEmp = this.sales_emp_list.find(emp => emp.id == this.login_user.id);
      if (loggedInAsSalesEmp) {
        this.selectedSalesEmployee = loggedInAsSalesEmp;
        this.model.sales_emp_id = loggedInAsSalesEmp.id;
        this.sales_emp_display_name = loggedInAsSalesEmp.name;
      }
    }
  }

  // ==================== CURRENCY METHODS ====================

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
    if (this.currency_list?.length) {
      const inrCurrency = this.currency_list.find((c: any) =>
        c.code === 'INR' || c.name?.toLowerCase().includes('inr')
      );
      if (inrCurrency) return inrCurrency.id;
      return this.currency_list[0]?.id;
    }
    return null;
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
        } else {
          this.model.currency_id = this.currency_list[0]?.id;
        }
      } else {
        this.model.currency_id = this.currency_list[0]?.id;
      }
    }
  }

  onCurrencyChange(currencyId: number) {
    const localCurrencyId = this.getDefaultCurrencyId();
    if (currencyId && localCurrencyId && +currencyId === +localCurrencyId) {
      this.model.exchange_rate = 1;
      return;
    }
    if (currencyId && this.model.invoice_date) {
      this.getExchangeRate();
    }
  }
  // Add this method to calculate end date
  onWarrantyHeaderChange(selectedId: string, type: string) {
    console.log('onWarrantyChange called with selectedId:', selectedId, 'type:', type);
    let selectedPeriod
    if (type === 'motor') {
      selectedPeriod = this.motor_warranty_period_list.find(p => p.id === parseInt(selectedId));
    } else if (type === 'other_parts') {
      selectedPeriod = this.other_parts_warranty_period_list.find(p => p.id === parseInt(selectedId));
    }
    console.log('selectedPeriod:', selectedPeriod);
    if (selectedPeriod) {

      const periodValue = parseInt(selectedPeriod.name);
      const periodType = selectedPeriod.name.includes('Year') ? 'years' : 'months';
      console.log('periodValue:', periodValue, 'periodType:', periodType);

      const startDate = this.model.invoice_date;

      let endDate = new Date(startDate);

      if (periodType === 'years') {
        endDate.setFullYear(endDate.getFullYear() + periodValue);
      } else if (periodType === 'months') {
        endDate.setMonth(endDate.getMonth() + periodValue);
      }
      console.log('Calculated endDate:', endDate);

      let formattedDate
      if (String(selectedId) === "1") { formattedDate = 'N/A'; } else { formattedDate = this.formatDate(endDate); }
      console.log('Formatted endDate:', formattedDate);
      this.model.items.forEach((item: any) => {
        if (item.item_id && item.item_id !== '') {
          if (type === 'motor') {
            console.log('selectedid', selectedId);
            item.motor_warranty_period_end_date = formattedDate;


            // this.model.items[index].motor_warranty = selectedId;
          } else if (type === 'other_parts') {
            item.other_parts_warranty_period_end_date = formattedDate;

            // this.model.items[index].other_parts_warranty = selectedId;
          }
        }
      })
    }
  }

  onWarrantyChange(selectedId: string, index: number, type: string) {
    console.log('onWarrantyChange called with selectedId:', selectedId, 'index:', index, 'type:', type);
    let selectedPeriod
    if (type === 'motor') {
      selectedPeriod = this.motor_warranty_period_list.find(p => p.id === parseInt(selectedId));
    } else if (type === 'other_parts') {
      selectedPeriod = this.other_parts_warranty_period_list.find(p => p.id === parseInt(selectedId));
    }
    console.log('selectedPeriod:', selectedPeriod);
    if (selectedPeriod) {

      const periodValue = parseInt(selectedPeriod.name);
      const periodType = selectedPeriod.name.includes('Year') ? 'years' : 'months';
      console.log('periodValue:', periodValue, 'periodType:', periodType);

      const startDate = this.model.invoice_date;

      let endDate = new Date(startDate);

      if (periodType === 'years') {
        endDate.setFullYear(endDate.getFullYear() + periodValue);
      } else if (periodType === 'months') {
        endDate.setMonth(endDate.getMonth() + periodValue);
      }
      console.log('Calculated endDate:', endDate);

      let formattedDate;
      if (String(selectedId) === "1") { formattedDate = 'N/A'; } else { formattedDate = this.formatDate(endDate); }
      console.log('Formatted endDate:', formattedDate);

      if (type === 'motor') {
        this.model.items[index].motor_warranty_period_end_date = formattedDate;
        this.model.items[index].motor_warranty = selectedId;
      } else if (type === 'other_parts') {
        this.model.items[index].other_parts_warranty_period_end_date = formattedDate;
        this.model.items[index].other_parts_warranty = selectedId;
      }
    }
  }

  // Helper method to format date
  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  setupAddMode() {
    // this.is_disabled = false;
    this.restrictEditToBranchSalesEmp = false;
    this.restrictEditToWarranty = false;
    this.btnName = "Save";
    this.editMode = true;

    const defaultCurrencyId = this.getDefaultCurrencyId();
    const invoice_date = this.current_date.toISOString().slice(0, 10);
    const nilTaxCodeId = this.getNilTaxCodeId();
    this.model = {
      id: '',
      status: 'Open',
      customer_id: '',
      branch_id: this.default_branch_id,
      branch_showroom_id: '',
      sales_type: 'Sales',
      project_name: '',
      service_call_no: '',
      currency_type: 'Local Currency',
      currency_id: defaultCurrencyId,
      exchange_rate: 1,
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      sales_emp_id: this.login_user?.id ?? null,
      total_without_roundoff: 0,
      tax_rate_id: 0,
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', total: '', uom_code: '', remarks: '', base_type: '',
        project_details: '', mailestone: '', discount_percent: 0, sub_total: 0, total_after_discount: 0, tax_code: nilTaxCodeId,
        tax_rate: '0',
        tax_amount: 0, sold_price: 0, warehouse_stocks: [], selected_warehouse_stock: 0, selected_warehouse_name: ''
      }],
      freight: 0,
      invoice_date: invoice_date,
      posting_date: invoice_date,
      discount_percent: 0,
      discount: 0,
      sub_total: 0,
      gross_amount: 0,
      gst_5: 0,
      gst_12: 0,
      gst_18: 0,
      tax: 0,
      total: 0,
      round_off: 0,
      special_discount_percent: 0,
      special_discount: 0,
      freight_tax_amount: 0
    };

    this.initializeDefaultSalesEmployee();
    this.getNextItem();
    this.previousFreightTaxAmount = 0;
    this.previousFreightAmount = 0;

    this.contextMenuOptions = [
      { label: 'Batch / Serial Number', action: 'batch_serialno' },
      { label: 'Delete', action: 'delete' }
    ];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    this.editMode = true;
    this.btnName = "Update";
    this.restrictEditToBranchSalesEmp = true;
    this.restrictEditToWarranty = true;
    this.getItemData(itemId);
    this.previousFreightTaxAmount = this.model.freight_tax_amount || 0;
    this.previousFreightAmount = this.model.freight || 0;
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

  addInput(item: any) {
    if (!this.canEdit) return;
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        item_id: '',
        item_no: '',
        quantity: '',
        unit_price: '',
        cog_distr_rule: '',
        discount: '',
        distr_rule: '',
        tax_code: '',
        total: '',
        uom_code: '',
        remarks: '',
        project_details: '',
        mailestone: '',
        warehouse_stocks: [],
        selected_warehouse_stock: 0,
        selected_warehouse_name: '',
        sold_price: 0,
        total_after_discount: 0,
        tax_amount: 0,
        discount_percent: 0
      });
      this.updateGrandTotal();
    }
  }

  // ==================== WAREHOUSE STOCK METHODS ====================

  getWarehouseStock(item: any, warehouseId: number): string {
    if (!warehouseId || !item.warehouse_stocks?.length) return '0';
    const stock = item.warehouse_stocks.find((s: any) => s.warehouse_id == warehouseId);
    return stock ? stock.stock_available.toString() : '0';
  }

  onWarehouseChange(event: any, index: number): void {
    const warehouseId = event.target.value ? parseInt(event.target.value) : null;
    const item = this.model.items[index];

    if (warehouseId && item.warehouse_stocks?.length) {
      const stockData = item.warehouse_stocks.find((s: any) => s.warehouse_id === warehouseId);
      const warehouseStock = stockData ? stockData.stock_available : 0;
      item.selected_warehouse_stock = warehouseStock;
      item.selected_warehouse_name = stockData ? stockData.warehouse_name : '';

      const currentQty = parseFloat(item.quantity) || 0;
      if (currentQty > warehouseStock && warehouseStock > 0) {
        this.alertService.showAlert('Stock Alert',
          `Insufficient stock for ${item.item_name} at ${item.selected_warehouse_name}. Available: ${warehouseStock}, Requested: ${currentQty}`, 'warning');
      }
    } else {
      item.selected_warehouse_stock = 0;
      item.selected_warehouse_name = '';
    }
  }

  // private initializeWarehouseStockForItems(): void {
  //   this.model.items.forEach((item: any) => {
  //     if (item.selected_warehouse_stock !== undefined && item.selected_warehouse_stock !== null) return;
  //     if (item.warehouse_id && item.warehouse_stocks?.length) {
  //       const stockData = item.warehouse_stocks.find((s: any) => s.warehouse_id == item.warehouse_id);
  //       if (stockData) {
  //         item.selected_warehouse_stock = stockData.stock_available;
  //         item.selected_warehouse_name = stockData.warehouse_name;
  //       }
  //     } else if (item.warehouse_stocks?.length && !item.warehouse_id) {
  //       const firstStock = item.warehouse_stocks[0];
  //       item.warehouse_id = firstStock.warehouse_id;
  //       item.selected_warehouse_stock = firstStock.stock_available;
  //       item.selected_warehouse_name = firstStock.warehouse_name;
  //     } else if (item.warehouse_id && !item.warehouse_stocks) {
  //       item.warehouse_stocks = [{
  //         warehouse_id: item.warehouse_id,
  //         warehouse_name: item.warehouse_name || 'Unknown',
  //         stock_available: item.stock_available || 0,
  //         is_default: 0,
  //         item_cost: null
  //       }];
  //       item.selected_warehouse_stock = item.stock_available || 0;
  //       item.selected_warehouse_name = item.warehouse_name || '';
  //     }
  //   });
  // }
  private resolvePendingWarehouseNames(): void {
    if (!this.warehouse_list?.length || !this.model?.items?.length) return;
    let changed = false;
    this.model.items.forEach((item: any) => {
      if (item.warehouse_id && item.warehouse_stocks?.length === 1
        && item.warehouse_stocks[0].warehouse_name === 'Unknown') {
        const wh = this.warehouse_list.find((w: any) => w.id == item.warehouse_id);
        if (wh) {
          item.warehouse_stocks[0].warehouse_name = wh.name;
          item.selected_warehouse_name = wh.name;
          changed = true;
        }
      }
    });
    if (changed) {
      this.model = { ...this.model };
    }
  }
  private initializeWarehouseStockForItems(): void {
    this.model.items.forEach((item: any) => {
      if (item.warehouse_stocks?.length) {
        if (item.warehouse_id) {
          const stockData = item.warehouse_stocks.find((s: any) => s.warehouse_id == item.warehouse_id);
          if (stockData) {
            item.selected_warehouse_stock = stockData.stock_available;
            item.selected_warehouse_name = stockData.warehouse_name;
          }
        } else {
          const firstStock = item.warehouse_stocks[0];
          item.warehouse_id = firstStock.warehouse_id;
          item.selected_warehouse_stock = firstStock.stock_available;
          item.selected_warehouse_name = firstStock.warehouse_name;
        }
        return;
      }

      if (item.warehouse_id) {
        const resolvedName = item.warehouse_name
          || item.selected_warehouse_name
          || this.warehouse_list?.find((w: any) => w.id == item.warehouse_id)?.name
          || 'Unknown';
        item.warehouse_stocks = [{
          warehouse_id: item.warehouse_id,
          warehouse_name: resolvedName,
          stock_available: item.selected_warehouse_stock || item.stock_available || 0,
          is_default: 0,
          item_cost: null
        }];
        item.selected_warehouse_stock = item.selected_warehouse_stock || item.stock_available || 0;
        item.selected_warehouse_name = resolvedName;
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

  // ==================== INPUT CHANGE HANDLERS ====================

  // onInputChange(event: any, index: number, field: string) {
  //   const inputValue = event?.target?.value || '0';
  //   let value = parseFloat(inputValue);
  //   if (isNaN(value) || value < 0) value = 0;

  //   let val = event.target.value;
  //   this.model.items[index][field] = val;
  //   this.model.items[index].total = this.calculateTotal(this.model.items[index]);
  //   const item = this.model.items[index];
  //   this.updateGrandTotal();

  //   if (field === 'technical_specification') {
  //     item.technical_specification = inputValue;
  //     return;
  //   }
  //   else if (field == "quantity") {
  //     let order_quantity = this.model.items[index]['order_quantity'];
  //     if (val >= order_quantity) {
  //       this.model.items[index]['order_status'] = 2;
  //     }
  //     else if (val < order_quantity) {
  //       this.model.items[index]['order_status'] = 1;
  //     }
  //     // Recalculate line totals when quantity changes
  //     this.calculateLineTotals(index);
  //     this.checkStockAvailability(index);
  //   } else if (field == "sold_price") {
  //     // When sold price changes, recalculate line totals
  //     this.calculateLineTotals(index);
  //   } else if (field == "warehouse_id" && val && this.model.items[index].item_id) {
  //     this.onWarehouseChange(event, index);
  //   } else if (field == "discount_percent") {
  //     this.handleDiscountPercentChange(index, val);
  //   }
  //   else if (field == "discount") {
  //     this.handleDiscountAmountChange(index, val);
  //   }
  //   else if (field === "unit_price") {
  //     this.calculateLineTotals(index);
  //   }
  //   else {
  //     this.calculateLineTotals(index);
  //   }
  // }
  onInputChange(event: any, index: number, field: string) {
    // Any hand-edit to a line item — quantity, price, discount, warehouse,
    // etc. — must break out of the frozen "copied from delivery" footer
    // snapshot. Previously this only fired for sold_price/discount_percent/
    // discount, so editing quantity (or anything else) left the footer stuck
    // on the old copied-in totals.
    this._loadedInvoiceDiscount = null;
    this._isCopiedFromDelivery = false;
    const inputValue = event?.target?.value || '0';
    let value = parseFloat(inputValue);
    if (isNaN(value) || value < 0) value = 0;

    let val = event.target.value;
    this.model.items[index][field] = val;
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    const item = this.model.items[index];

    // Ensure tax is always 0 for line items
    const nilTaxCodeId = this.getNilTaxCodeId();
    if (nilTaxCodeId) {
      this.model.items[index].tax_code = nilTaxCodeId;
      this.model.items[index].tax_rate = '0';
      this.model.items[index].tax_amount = 0;
    }

    this.updateGrandTotal();

    if (field === 'technical_specification') {
      item.technical_specification = inputValue;
      return;
    }
    else if (field == "quantity") {
      let order_quantity = this.model.items[index]['order_quantity'];
      if (val >= order_quantity) {
        this.model.items[index]['order_status'] = 2;
      }
      else if (val < order_quantity) {
        this.model.items[index]['order_status'] = 1;
      }
      // Recalculate line totals when quantity changes
      this.calculateLineTotals(index);
      this.checkStockAvailability(index);
    } else if (field == "sold_price") {

      // this.calculateLineTotals(index);
      this.calculateItemDiscounts(index);
      // When sold price changes, recalculate line totals
      this.calculateLineTotals(index);
      this.resumFooterDiscountFromItems();
      this.updateGrandTotal();
      // Force Angular to pick up the footer field mutations (discount,
      // discount_percent, gross_amount, total) — same pattern used after
      // getItemData/getFindItemData load. Without this, the two-way bound
      // footer inputs (ngModel) can lag behind the live item totals.
      this.model = { ...this.model };
    } else if (field == "warehouse_id" && val && this.model.items[index].item_id) {
      this.onWarehouseChange(event, index);
    } else if (field == "discount_percent") {
      this.handleDiscountPercentChange(index, val);
    }
    else if (field == "discount") {
      this.handleDiscountAmountChange(index, val);
    }
    else if (field === "unit_price") {
      this.calculateLineTotals(index);
    }
    else {
      this.calculateLineTotals(index);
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

  checkPrice(item: any, index: number, field: string): boolean {
    if (item.total < item.selling_price) {
      this.alertService.showAlert(
        'Unit Price',
        `Customer Price after discount (${item.total}) cannot be less than Selling Price (${item.selling_price})`,
        'warning'
      );
      return false;
    }
    return true;
  }

  handleDiscountPercentChange(index: number, discountPercent: any): void {
    this._loadedInvoiceDiscount = null;
    this._isCopiedFromDelivery = false;
    const item = this.model.items[index];
    const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
    const quantity = parseFloat(item.quantity) || 0;

    let discountPercentValue = parseFloat(discountPercent) || 0;
    if (discountPercentValue < 0) discountPercentValue = 0;
    if (discountPercentValue > 100) discountPercentValue = 100;

    if (mrpPrice > 0 && quantity > 0) {
      const itemMRPTotal = mrpPrice * quantity;
      const discountAmount = Math.round(((itemMRPTotal * discountPercentValue) / 100) * 100) / 100;
      const soldPrice = Math.round(Math.max((itemMRPTotal - discountAmount) / quantity, 0) * 1000) / 1000;

      item.sold_price = soldPrice;
      item.discount = discountAmount;
      item.discount_percent = discountPercentValue;
      item.total_after_discount = Math.round((quantity * soldPrice) * 100) / 100;
      item.sub_total = item.total_after_discount;
      item.total = item.total_after_discount;
      item.tax_amount = 0;
      const nilTaxCodeId = this.getNilTaxCodeId();
      if (nilTaxCodeId) {
        item.tax_code = nilTaxCodeId;
        item.tax_rate = '0';
      }
    } else {
      item.discount_percent = discountPercentValue;
      item.discount = 0;
    }

    this.resumFooterDiscountFromItems();
    this.updateGrandTotal();
    this.model = { ...this.model };
  }

  // handleDiscountAmountChange(index: number, discountAmount: any): void {
  //   this._loadedInvoiceDiscount = null;
  //   const item = this.model.items[index];
  //   let discountAmountValue = parseFloat(discountAmount) || 0;
  //   const subTotal = parseFloat(item.sub_total) || 0;
  //   if (discountAmountValue < 0) discountAmountValue = 0;
  //   if (discountAmountValue > subTotal) discountAmountValue = subTotal;
  //   item.discount = discountAmountValue;

  //   if (subTotal > 0 && item.discount > 0) {
  //     item.discount_percent = (item.discount / subTotal) * 100;
  //   } else {
  //     item.discount_percent = 0;
  //   }
  //   this.resumFooterDiscountFromItems();
  //   this.calculateLineTotals(index);
  // }
  handleDiscountAmountChange(index: number, discountAmount: any): void {
    this._loadedInvoiceDiscount = null;
    this._isCopiedFromDelivery = false;
    const item = this.model.items[index];
    const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
    const quantity = parseFloat(item.quantity) || 0;
    const itemMRPTotal = mrpPrice * quantity;

    let discountAmountValue = parseFloat(discountAmount) || 0;
    if (discountAmountValue < 0) discountAmountValue = 0;

    if (itemMRPTotal > 0 && quantity > 0) {
      if (discountAmountValue > itemMRPTotal) discountAmountValue = itemMRPTotal;

      const soldPrice = Math.round(Math.max((itemMRPTotal - discountAmountValue) / quantity, 0) * 1000) / 1000;
      const discountPercent = Math.round((discountAmountValue / itemMRPTotal) * 10000) / 100;

      item.sold_price = soldPrice;
      item.discount = discountAmountValue;
      item.discount_amount = discountAmountValue;
      item.discount_percent = discountPercent;
      item.total_after_discount = Math.round((quantity * soldPrice) * 100) / 100;
      item.sub_total = item.total_after_discount;
      item.total = item.total_after_discount;
      item.tax_amount = 0;
      const nilTaxCodeId = this.getNilTaxCodeId();
      if (nilTaxCodeId) {
        item.tax_code = nilTaxCodeId;
        item.tax_rate = '0';
      }
    } else {
      item.discount = discountAmountValue;
      item.discount_amount = discountAmountValue;
      item.discount_percent = 0;
    }

    this.resumFooterDiscountFromItems();
    this.updateGrandTotal();
    this.model = { ...this.model };
  }


  onItemDiscountPercentChange(event: any, index: number): void {
    this._loadedInvoiceDiscount = null;
    this._isCopiedFromDelivery = false;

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
    this.model = { ...this.model };
  }

  /**
   * Same idea, but the user enters the discount AMOUNT directly for this
   * one line item. Only this item is updated; footer is re-summed after.
   */
  onItemDiscountAmountChange(event: any, index: number): void {
    this._loadedInvoiceDiscount = null;
    this._isCopiedFromDelivery = false;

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
    this.model = { ...this.model };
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
    }
    // NOTE: intentionally no "else" reset here — if mrp_unit_price is 0
    // (e.g. manually-added item without MRP), your existing discount fields
    // are left untouched so handleDiscountPercentChange/handleDiscountAmountChange
    // keep working exactly as before.
  }

  // ==================== LINE ITEM CALCULATION METHODS ====================

  // calculateLineTotals(index: number): void {
  //   const item = this.model.items[index];
  //   const quantity = parseFloat(item.quantity) || 0;
  //   const soldPrice = parseFloat(item.sold_price) || parseFloat(item.unit_price) || 0;

  //   // Customer price = Sold Price × Quantity
  //   const customerPrice = quantity * soldPrice;

  //   // Total after discount = customer price (discount is applied at footer level)
  //   item.total_after_discount = customerPrice;

  //   // Tax is managed at footer level, not line item
  //   if (!item.tax_amount) item.tax_amount = 0;

  //   // Final total = customer price + tax
  //   item.total = customerPrice + (item.tax_amount || 0);

  //   // Sub_total for display
  //   item.sub_total = customerPrice;

  //   // Reset line item discounts (discount only at footer level)
  //   // Only reset if not using line item discounts
  //   if (!this.model.discount_percent && !this.model.discount) {
  //     item.discount = 0;
  //     item.discount_percent = 0;
  //   }

  //   this.updateGrandTotal();
  // }
  calculateLineTotals(index: number): void {
    const item = this.model.items[index];
    const quantity = parseFloat(item.quantity) || 0;
    const soldPrice = parseFloat(item.sold_price) || parseFloat(item.unit_price) || 0;

    // Customer price = Sold Price × Quantity
    const customerPrice = quantity * soldPrice;

    // Total after discount = customer price (discount is applied at footer level)
    item.total_after_discount = customerPrice;

    // CRITICAL: Tax is 0 at line item level in invoice
    item.tax_amount = 0;

    // Ensure tax_code is NIL
    const nilTaxCodeId = this.getNilTaxCodeId();
    if (nilTaxCodeId) {
      item.tax_code = nilTaxCodeId;
      item.tax_rate = '0';
    }

    // Final total = customer price (no tax at line level)
    item.total = customerPrice;

    // Sub_total for display
    item.sub_total = customerPrice;

    // Reset line item discounts (discount only at footer level)
    // Only reset if not using line item discounts
    if (!this.model.discount_percent && !this.model.discount) {
      item.discount = 0;
      item.discount_percent = 0;
    }

    console.log('CALCULATE_LINE_TOTALS ran for index', index, 'item.discount now', item.discount);
    this.updateGrandTotal();
    console.log('AFTER updateGrandTotal, model.discount is', this.model.discount);
  }
  synchronizeDiscounts(item: any): void {
    const subTotal = parseFloat(item.sub_total) || 0;
    const discountPercent = parseFloat(item.discount_percent) || 0;
    const discountAmount = parseFloat(item.discount) || 0;
    if (discountPercent === 0 && discountAmount === 0) return;

    if (discountPercent > 0 && subTotal > 0) {
      const calculatedAmount = (subTotal * discountPercent) / 100;
      if (Math.abs(calculatedAmount - discountAmount) > 0.01) {
        item.discount = calculatedAmount;
      }
    }
    if (discountAmount > 0 && subTotal > 0) {
      const calculatedPercent = (discountAmount / subTotal) * 100;
      if (Math.abs(calculatedPercent - discountPercent) > 0.01) {
        item.discount_percent = calculatedPercent;
      }
    }
  }

  // onchangeTaxcode(value: any, index: number, field: string) {
  //   // Tax is managed at footer level, just store the tax code for reference
  //   this.model.items[index]['tax_code'] = value;
  // }

  onchangeTaxcode(value: any, index: number, field: string) {
    const nilTaxCodeId = this.getNilTaxCodeId();
    this.model.items[index]['tax_code'] = nilTaxCodeId;
    this.model.items[index]['tax_rate'] = '0';

    this.model.items[index]['tax_amount'] = 0;

    const quantity = parseFloat(this.model.items[index].quantity) || 0;
    const soldPrice = parseFloat(this.model.items[index].sold_price) || 0;
    this.model.items[index].total = quantity * soldPrice;

    this.updateGrandTotal();
  }

  //   calculateTaxFromGST(): void {
  //     if (this.isUpdatingGST) return;
  //     this.isUpdatingGST = true;

  //     try {
  //         const gst5 = parseFloat(this.model.gst_5) || 0;
  //         const gst12 = parseFloat(this.model.gst_12) || 0;
  //         const gst18 = parseFloat(this.model.gst_18) || 0;

  //         const totalGST = gst5 + gst12 + gst18;
  //         this.model.tax = this.formatNumber(totalGST);

  //         // Redistribute tax to line items
  //         this.distributeFooterTaxToItems();
  //         this.updateGrandTotal();
  //     } finally {
  //         this.isUpdatingGST = false;
  //     }
  // }
  calculateTaxFromGST(): void {
    if (this.isUpdatingGST) return;
    this.isUpdatingGST = true;

    try {
      const gst5 = parseFloat(this.model.gst_5) || 0;
      const gst12 = parseFloat(this.model.gst_12) || 0;
      const gst18 = parseFloat(this.model.gst_18) || 0;

      const totalGST = gst5 + gst12 + gst18;
      this.model.tax = this.formatNumber(totalGST);

      this.updateGrandTotal();
    } finally {
      this.isUpdatingGST = false;
    }
  }
  calculateTotal(item: any): number {
    return item.total || 0;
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
   * NOTE: In invoice component, tax is NOT distributed to line items.
   * Each line item has tax_amount = 0, and only the footer tax is displayed.
   */
  distributeFooterTaxToItems(): void {
    if (this.isUpdatingTax) return;
    this.isUpdatingTax = true;

    try {
      // IMPORTANT: In invoice, tax is NOT distributed to items
      // Each line item has tax_amount = 0
      // Only the footer tax is displayed

      // Set all item tax_amount to 0 and total = customer price
      this.model.items.forEach((item: any) => {
        if (item.item_id && item.item_id !== '') {
          item.tax_amount = 0;
          // Total is just customer price (Sold Price × Quantity)
          item.total = parseFloat(item.total_after_discount) || 0;
          // Ensure tax_code is set to NIL
          const nilTaxCodeId = this.getNilTaxCodeId();
          if (nilTaxCodeId) {
            item.tax_code = nilTaxCodeId;
            item.tax_rate = '0';
          }
        }
      });

      // Footer tax remains as entered via GST fields
      // No distribution to items
      // Ensure tax is formatted
      this.model.tax = this.formatNumber(parseFloat(this.model.tax) || 0);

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
  //     if (this.isApplyingFooterDiscount) return;
  //     this.isApplyingFooterDiscount = true;

  //     try {
  //         // Calculate Total MRP Price
  //         let totalMRP = this.model.items.reduce((sum: number, item: any) => {
  //             if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //             const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //             const quantity = parseFloat(item.quantity) || 0;
  //             return sum + (mrpPrice * quantity);
  //         }, 0);

  //         const totalDiscountAmount = parseFloat(this.model.discount) || 0;
  //         const discountPercent = parseFloat(this.model.discount_percent) || 0;

  //         if (totalMRP > 0 && totalDiscountAmount > 0) {
  //             let distributedSum = 0;
  //             const itemsWithProducts = this.model.items.filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);

  //             itemsWithProducts.forEach((item: any, idx: number) => {
  //                 const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //                 const quantity = parseFloat(item.quantity) || 0;
  //                 const itemMRPTotal = mrpPrice * quantity;
  //                 const proportion = itemMRPTotal / totalMRP;

  //                 let itemDiscount = totalDiscountAmount * proportion;

  //                 if (idx === itemsWithProducts.length - 1) {
  //                     itemDiscount = totalDiscountAmount - distributedSum;
  //                 }

  //                 itemDiscount = Math.round(itemDiscount * 100) / 100;

  //                 const soldPrice = quantity > 0 ? (itemMRPTotal - itemDiscount) / quantity : 0;

  //                 item.discount = itemDiscount;
  //                 item.discount_percent = discountPercent;
  //                 item.discount_amount = itemDiscount;
  //                 item.sold_price = Math.round(soldPrice * 1000) / 1000;
  //                 item.total_after_discount = Math.round((itemMRPTotal - itemDiscount) * 100) / 100;
  //                 item.sub_total = item.total_after_discount;
  //                 item.total = item.total_after_discount;

  //                 distributedSum += itemDiscount;
  //             });
  //         } else {
  //             // No discount, reset items
  //             this.model.items.forEach((item: any) => {
  //                 if (item.item_id && item.item_id !== '' && !item.is_deleted) {
  //                     const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //                     const quantity = parseFloat(item.quantity) || 0;
  //                     item.total_after_discount = Math.round((mrpPrice * quantity) * 100) / 100;
  //                     item.sold_price = mrpPrice;
  //                     item.discount = 0;
  //                     item.discount_percent = 0;
  //                     item.discount_amount = 0;
  //                     item.sub_total = item.total_after_discount;
  //                     item.total = item.total_after_discount;
  //                 }
  //             });
  //         }

  //         this.recalculateFooterTotals();

  //     } finally {
  //         this.isApplyingFooterDiscount = false;
  //     }
  // }
  distributeFooterDiscountToItems(): void {
    // isApplyingFooterDiscount is already set true by the caller
    // (onFooterDiscountChange) before this runs — do NOT re-check it here,
    // or this method silently no-ops and the discount never reaches the items.
    try {
      // Calculate Total MRP Price
      let totalMRP = this.model.items.reduce((sum: number, item: any) => {
        if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
        const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
        const quantity = parseFloat(item.quantity) || 0;
        return sum + (mrpPrice * quantity);
      }, 0);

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

          let itemDiscount = totalDiscountAmount * proportion;

          if (idx === itemsWithProducts.length - 1) {
            itemDiscount = totalDiscountAmount - distributedSum;
          }

          itemDiscount = Math.round(itemDiscount * 100) / 100;

          const soldPrice = quantity > 0 ? (itemMRPTotal - itemDiscount) / quantity : 0;

          item.discount = itemDiscount;
          item.discount_percent = discountPercent;
          item.discount_amount = itemDiscount;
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
            item.discount_amount = 0;
            item.sub_total = item.total_after_discount;
            item.total = item.total_after_discount;
          }
        });
      }

      this.recalculateFooterTotals();

    } finally {
      this.isApplyingFooterDiscount = false;
    }
  }
  /**
   * Handle footer tax change
   * Called when tax field is edited
   */
  // onFooterTaxChange(): void {
  //   if (this.isUpdatingTax) return;
  //   this.distributeFooterTaxToItems();
  // }

  /**
   * Handle footer discount change
   * Called when discount percent or amount is changed
   */
  // onFooterDiscountChange(type: string): void {
  //     if (this.isApplyingFooterDiscount) return;
  //     this.isApplyingFooterDiscount = true;

  //     try {
  //         // Calculate Total MRP Price
  //         let totalMRP = this.model.items.reduce((sum: number, item: any) => {
  //             if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //             const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //             const quantity = parseFloat(item.quantity) || 0;
  //             return sum + (mrpPrice * quantity);
  //         }, 0);

  //         let discountPercent = parseFloat(this.model.discount_percent) || 0;
  //         let discountAmount = parseFloat(this.model.discount) || 0;

  //         if (type === "discount_percent") {
  //             if (discountPercent < 0) discountPercent = 0;
  //             if (discountPercent > 100) {
  //                 discountPercent = 100;
  //                 this.model.discount_percent = 100;
  //                 this.preservedDiscountPercent = 100;
  //                 this.alertService.showAlert('Invalid Discount', 'Discount percent cannot exceed 100%', 'warning');
  //             }
  //             discountAmount = Math.round((totalMRP * discountPercent) / 100 * 100) / 100;
  //             this.model.discount = parseFloat(discountAmount.toFixed(2));
  //             this.preservedDiscountPercent = discountPercent;
  //         } else if (type === "discount_amount") {
  //             if (discountAmount < 0) discountAmount = 0;
  //             if (discountAmount > totalMRP) {
  //                 discountAmount = totalMRP;
  //                 this.model.discount = parseFloat(discountAmount.toFixed(2));
  //                 this.alertService.showAlert('Invalid Discount', 'Discount amount cannot exceed total MRP', 'warning');
  //             }
  //             discountPercent = totalMRP > 0 ? Math.round((discountAmount / totalMRP) * 100 * 100) / 100 : 0;
  //             this.model.discount_percent = parseFloat(discountPercent.toFixed(2));
  //             this.preservedDiscountPercent = discountPercent;
  //         }

  //         this.distributeFooterDiscountToItems();
  //         this.updateGrandTotal();

  //     } finally {
  //         this.isApplyingFooterDiscount = false;
  //     }
  // }
  onFooterDiscountChange(type: string): void {
    this._loadedInvoiceDiscount = null;
    this._isCopiedFromDelivery = false;
    if (this.isApplyingFooterDiscount) return;
    this.isApplyingFooterDiscount = true;

    try {
      let totalMRP = this.model.items.reduce((sum: number, item: any) => {
        if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
        const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
        const quantity = parseFloat(item.quantity) || 0;
        return sum + (mrpPrice * quantity);
      }, 0);

      let discountPercent = parseFloat(this.model.discount_percent) || 0;
      let discountAmount = parseFloat(this.model.discount) || 0;

      if (type === "discount_percent") {
        if (discountPercent < 0) discountPercent = 0;
        if (discountPercent > 100) {
          discountPercent = 100;
          this.model.discount_percent = 100;
          this.preservedDiscountPercent = 100;
          this.alertService.showAlert('Invalid Discount', 'Discount percent cannot exceed 100%', 'warning');
        }
        discountAmount = Math.round((totalMRP * discountPercent) / 100 * 100) / 100;
        this.model.discount = parseFloat(discountAmount.toFixed(2));
        this.preservedDiscountPercent = discountPercent;
      } else if (type === "discount_amount") {
        if (discountAmount < 0) discountAmount = 0;
        if (discountAmount > totalMRP) {
          discountAmount = totalMRP;
          this.model.discount = parseFloat(discountAmount.toFixed(2));
          this.alertService.showAlert('Invalid Discount', 'Discount amount cannot exceed total MRP', 'warning');
        }
        discountPercent = totalMRP > 0 ? Math.round((discountAmount / totalMRP) * 100 * 100) / 100 : 0;
        this.model.discount_percent = parseFloat(discountPercent.toFixed(2));
        this.preservedDiscountPercent = discountPercent;
      }

      this.distributeFooterDiscountToItems();
      this.updateGrandTotal();

    } finally {
      this.isApplyingFooterDiscount = false;
    }
  }

  /**
   * Handle freight charges including freight tax
   */
  onFreightChargesUpdate(freightChargesData: any): void {
    const newFreightAmount = parseFloat(freightChargesData.freight_amount) || 0;
    const newFreightTaxAmount = parseFloat(freightChargesData.freight_tax_amount) || 0;

    const freightAmountDifference = newFreightAmount - this.previousFreightAmount;
    const freightTaxDifference = newFreightTaxAmount - this.previousFreightTaxAmount;

    if (freightAmountDifference !== 0 || freightTaxDifference !== 0) {
      this.model.freight = this.formatNumber(newFreightAmount);
      this.model.freight_tax_amount = newFreightTaxAmount;
      this.model.freight_charges = freightChargesData.freight_charges;

      const currentTax = parseFloat(this.model.tax) || 0;
      const newTotalTax = currentTax + freightTaxDifference;
      this.model.tax = this.formatNumber(newTotalTax);

      this.previousFreightAmount = newFreightAmount;
      this.previousFreightTaxAmount = newFreightTaxAmount;

      this.distributeFooterTaxToItems();
      this.updateGrandTotal();
    } else {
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
    // Round off is already folded into the total inside recalculateFooterTotals()
    // on every call — no special-cased branch needed, same as AdddeliveryComponent.
    this.updateGrandTotal();
  }
  
  // onRoundOffChange(): void {
  //   // ✅ Always recalculate totals when round off changes
  //   // This should work for both copied and non-copied invoices
  //   if (this._isCopiedFromDelivery) {
  //     // For copied invoices, we still need to apply round off
  //     const roundOff = parseFloat(this.model.round_off) || 0;
  //     const total = parseFloat(this.model.total) || 0;
  //     const oldTotal = parseFloat(this.model.total_without_roundoff) || total;

  //     // Store the total without round off if not already stored
  //     if (!this.model.total_without_roundoff) {
  //       // Calculate total without round off
  //       const subTotal = parseFloat(this.model.sub_total) || 0;
  //       const discount = parseFloat(this.model.discount) || 0;
  //       const specialDiscount = parseFloat(this.model.special_discount) || 0;
  //       const freight = parseFloat(this.model.freight) || 0;
  //       const tax = parseFloat(this.model.tax) || 0;
  //       const downPayment = parseFloat(this.model.down_payment) || 0;
  //       this.model.total_without_roundoff = subTotal - discount - specialDiscount + freight + tax - downPayment;
  //     }

  //     // Apply round off
  //     const totalWithoutRoundOff = parseFloat(this.model.total_without_roundoff) || 0;
  //     this.model.total = parseFloat((totalWithoutRoundOff + roundOff).toFixed(2));

  //     // Update balance
  //     const paidAmount = parseFloat(this.model.paid_amount) || 0;
  //     this.model.balance_amount = parseFloat((this.model.total - paidAmount).toFixed(2));

  //     return;
  //   }

  //   // For non-copied invoices, use the normal recalculation
  //   this.recalculateFooterTotals();
  // }

  // ==================== CALCULATION METHODS ====================

  // updateGrandTotal(): void {
  //   this.recalculateFooterTotals();
  // }
  updateGrandTotal(): void {
    // Always recompute from the live items — matching AdddeliveryComponent,
    // which has no "frozen footer" branch at all. Freezing the footer after
    // Copy From is what caused line-item edits to never reach the footer;
    // the items are always the source of truth.
    this.recalculateFooterTotals();
  }

  // updateGrandTotal(): void {

  //   if (this._isCopiedFromDelivery) {
  //     this.model.sub_total = parseFloat((this.model.sub_total || 0).toFixed(2));
  //     this.model.discount = parseFloat((this.model.discount || 0).toFixed(2));
  //     this.model.discount_percent = parseFloat((this.model.discount_percent || 0).toFixed(2));
  //     this.model.gross_amount = parseFloat((this.model.gross_amount || 0).toFixed(2));
  //     this.model.freight = parseFloat((this.model.freight || 0).toFixed(2));
  //     this.model.tax = parseFloat((this.model.tax || 0).toFixed(2));
  //     this.model.special_discount = parseFloat((this.model.special_discount || 0).toFixed(2));
  //     this.model.special_discount_percent = parseFloat((this.model.special_discount_percent || 0).toFixed(2));

  //     return;
  //   }
  //   this.recalculateFooterTotals();
  // }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined && !isNaN(parseFloat(value))) {
      return parseFloat(value).toFixed(2);
    }
    return '0.00';
  }

  setNumberFormat(value: any, key: any): void {
    this.model[key] = this.formatNumber(value);
  }




  // private recalculateFooterTotals(): void {
  //     // ✅ If copied from delivery, preserve the exact values
  //     if (this._isCopiedFromDelivery) {
  //         console.log('Preserving footer values from delivery copy');
  //         this.model.sub_total = parseFloat((this.model.sub_total || 0).toFixed(2));
  //         this.model.discount = parseFloat((this.model.discount || 0).toFixed(2));
  //         this.model.discount_percent = parseFloat((this.model.discount_percent || 0).toFixed(2));
  //         this.model.gross_amount = parseFloat((this.model.gross_amount || 0).toFixed(2));
  //         this.model.freight = parseFloat((this.model.freight || 0).toFixed(2));
  //         this.model.tax = parseFloat((this.model.tax || 0).toFixed(2));
  //         this.model.special_discount = parseFloat((this.model.special_discount || 0).toFixed(2));
  //         this.model.special_discount_percent = parseFloat((this.model.special_discount_percent || 0).toFixed(2));
  //         this.model.round_off = parseFloat((this.model.round_off || 0).toFixed(2));
  //         this.model.total = parseFloat((this.model.total || 0).toFixed(2));
  //         return;
  //     }

  //     const validItems = this.model.items.filter(item => 
  //         item.item_id && item.item_id !== '' && !item.is_deleted
  //     );

  //     if (validItems.length === 0) {
  //         this.model.sub_total = 0;
  //         this.model.gross_amount = 0;
  //         this.model.tax = 0;
  //         this.model.discount = 0;
  //         this.model.special_discount = 0;
  //         this.model.special_discount_percent = 0;
  //         this.model.freight = 0;
  //         this.model.freight_tax_amount = 0;
  //         this.model.round_off = 0;
  //         this.model.total = 0;
  //         return;
  //     }

  //     // Total MRP
  //     let totalMRP = validItems.reduce((sum: number, item: any) => {
  //         const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //         const quantity = parseFloat(item.quantity) || 0;
  //         return sum + (mrpPrice * quantity);
  //     }, 0);

  //     this.model.sub_total = parseFloat(totalMRP.toFixed(2));

  //     // Use preserved discount percentage
  //     const discountPercent = parseFloat(this.model.discount_percent) || this.preservedDiscountPercent || 0;
  //     const totalDiscount = (totalMRP * discountPercent) / 100;
  //     this.model.discount = parseFloat(totalDiscount.toFixed(2));
  //     this.model.discount_percent = parseFloat(discountPercent.toFixed(2));

  //     // Gross amount
  //     const grossAmount = totalMRP - totalDiscount;
  //     this.model.gross_amount = parseFloat(grossAmount.toFixed(2));

  //     // ✅ TAX - recalculate based on tax rate percentage
  //     let taxAmount = 0;
  //     if (this.selectedTaxRate > 0 && grossAmount > 0) {
  //         taxAmount = (grossAmount * this.selectedTaxRate) / 100;
  //         this.model.tax = parseFloat(taxAmount.toFixed(2));
  //     } else if (this.selectedTaxRate === 0) {
  //         this.model.tax = 0;
  //         taxAmount = 0;
  //     } else {
  //         taxAmount = parseFloat(this.model.tax) || 0;
  //     }

  //     // Total
  //     const freight = parseFloat(this.model.freight) || 0;
  //     const specialDiscount = parseFloat(this.model.special_discount) || 0;
  //     const roundOff = parseFloat(this.model.round_off) || 0;
  //     const downPayment = parseFloat(this.model.down_payment) || 0;
  //     const total = grossAmount - specialDiscount + freight + taxAmount + roundOff - downPayment;
  //     this.model.total = parseFloat(total.toFixed(2));

  //     // Balance amount
  //     const paidAmount = parseFloat(this.model.paid_amount) || 0;
  //     this.model.balance_amount = parseFloat((total - paidAmount).toFixed(2));

  //     // Ensure all line items have tax_amount = 0
  //     this.model.items.forEach((item: any) => {
  //         if (item.item_id && item.item_id !== '' && !item.is_deleted) {
  //             const quantity = parseFloat(item.quantity) || 0;
  //             const soldPrice = parseFloat(item.sold_price) || 0;
  //             item.total_after_discount = parseFloat((quantity * soldPrice).toFixed(2));
  //             item.tax_amount = 0;
  //             item.total = item.total_after_discount;
  //             const nilTaxCodeId = this.getNilTaxCodeId();
  //             if (nilTaxCodeId) {
  //                 item.tax_code = nilTaxCodeId;
  //                 item.tax_rate = '0';
  //             }
  //         }
  //     });
  // }

  // private recalculateFooterTotals(): void {
  //   // ✅ If copied from delivery, preserve the exact values
  //   if (this._isCopiedFromDelivery) {
  //     console.log('Preserving footer values from delivery copy');
  //     this.model.sub_total = parseFloat((this.model.sub_total || 0).toFixed(2));
  //     this.model.discount = parseFloat((this.model.discount || 0).toFixed(2));
  //     this.model.discount_percent = parseFloat((this.model.discount_percent || 0).toFixed(2));
  //     this.model.gross_amount = parseFloat((this.model.gross_amount || 0).toFixed(2));
  //     this.model.freight = parseFloat((this.model.freight || 0).toFixed(2));
  //     this.model.tax = parseFloat((this.model.tax || 0).toFixed(2));
  //     this.model.special_discount = parseFloat((this.model.special_discount || 0).toFixed(2));
  //     this.model.special_discount_percent = parseFloat((this.model.special_discount_percent || 0).toFixed(2));
  //     this.model.round_off = parseFloat((this.model.round_off || 0).toFixed(2));
  //     this.model.total = parseFloat((this.model.total || 0).toFixed(2));
  //     return;
  //   }

  //   const validItems = this.model.items.filter(item =>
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

    // Derive the discount total from the line items — this is the same sum
    // shown in the table's TOTAL row.
    let totalDiscount = validItems.reduce((sum: number, item: any) => {
      return sum + (parseFloat(item.discount_amount ?? item.discount) || 0);
    }, 0);
    totalDiscount = parseFloat(totalDiscount.toFixed(2));

    if (totalDiscount === 0 && this._loadedInvoiceDiscount && this._loadedInvoiceDiscount.discount > 0) {
      // Items carry no discount at all (legacy/header-only discount invoice) —
      // keep showing the discount that was actually saved instead of zeroing it out.
      this.model.discount = this._loadedInvoiceDiscount.discount;
      this.model.discount_percent = this._loadedInvoiceDiscount.discount_percent;
    } else {
      this.model.discount = totalDiscount;
      this.model.discount_percent = totalMRP > 0
        ? parseFloat(((totalDiscount / totalMRP) * 100).toFixed(2))
        : 0;
      // Once items carry real discount data, stop falling back to the
      // loaded snapshot — the items are now the source of truth.
      this._loadedInvoiceDiscount = null;
    }

    // Gross amount
    const grossAmount = totalMRP - totalDiscount;
    this.model.gross_amount = parseFloat(grossAmount.toFixed(2));

    // ✅ TAX - Preserve manual tax if tax_rate_id is 0
    let taxAmount = 0;
    if (this.selectedTaxRate === 0 && this.model.tax > 0) {
      // Keep manual tax value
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
    const downPayment = parseFloat(this.model.down_payment) || 0;
    const total = grossAmount - specialDiscount + freight + taxAmount + roundOff - downPayment;
    this.model.total = parseFloat(total.toFixed(2));

    // Balance amount
    const paidAmount = parseFloat(this.model.paid_amount) || 0;
    this.model.balance_amount = parseFloat((total - paidAmount).toFixed(2));

    // Ensure all line items have tax_amount = 0
    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '' && !item.is_deleted) {
        const quantity = parseFloat(item.quantity) || 0;
        const soldPrice = parseFloat(item.sold_price) || 0;
        item.total_after_discount = parseFloat((quantity * soldPrice).toFixed(2));
        item.tax_amount = 0;
        item.total = item.total_after_discount;
        const nilTaxCodeId = this.getNilTaxCodeId();
        if (nilTaxCodeId) {
          item.tax_code = nilTaxCodeId;
          item.tax_rate = '0';
        }
      }
    });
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

  // ==================== SAVE METHODS ====================

  // async saveFormsubmit(f: NgForm) {
  //   if (!this.model.sales_emp_id && this.login_user?.id) {
  //     this.model.sales_emp_id = this.login_user.id;
  //     this.initializeDefaultSalesEmployee();
  //   }

  //   if (this.isProcessingSave) return;
  //   this.isProcessingSave = true;

  //   let dataModel = this.model;
  //   let itemId = dataModel.id;
  //   const itemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

  //   if (itemsData.length == 0) {
  //     this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
  //     this.isProcessingSave = false;
  //     return;
  //   }

  //   const invalidItems = this.model.items.filter(item => {
  //     return item.item_id !== '' && !item.quantity;
  //   });
  //   if (invalidItems.length > 0) {
  //     this.alertService.showAlert("Warning!", `Quantity is required.`, "warning");
  //     this.isProcessingSave = false;
  //     return;
  //   }

  //   const invalidItems1 = this.model.items.filter(item => {
  //     return item.item_id !== '' && item.quantity <= 0;
  //   });

  //   if (invalidItems1.length > 0) {
  //     this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning");
  //     this.isProcessingSave = false;
  //     return;
  //   }

  //   const invalidUPItems = this.model.items.filter(item => {
  //     return item.item_id !== '' && !item.sold_price && !item.unit_price;
  //   });
  //   if (invalidUPItems.length > 0) {
  //     this.alertService.showAlert("Warning!", `Sold Price is required.`, "warning");
  //     this.isProcessingSave = false;
  //     return;
  //   }

  //   // for (let i = 0; i < itemsData.length; i++) {
  //   //   if (!this.checkPrice(itemsData[i], i, 'unit_price')) {
  //   //     this.isProcessingSave = false;
  //   //     return;
  //   //   }
  //   // }

  //   if (!this.validateWarehouseSelection()) { 
  //     this.isProcessingSave = false; 
  //     return; 
  //   }

  //   // Validate stock
  //   const stockErrors = [];
  //   for (const item of this.model.items) {
  //     if (item.item_id && item.item_id !== '' && item.warehouse_id) {
  //       const requestedQty = parseFloat(item.quantity) || 0;
  //       const availableStock = parseFloat(item.selected_warehouse_stock) || 0;

  //       if (requestedQty > availableStock) {
  //         stockErrors.push(`${item.item_name}: Requested ${requestedQty}, Available ${availableStock}`);
  //       }
  //     }
  //   }

  //   if (stockErrors.length) {
  //     this.alertService.showAlert('Stock Validation Failed', stockErrors.join('\n'), 'error');
  //     this.isProcessingSave = false;
  //     return;
  //   }

  //   const invaliItemsWH = this.model.items.filter(item => {
  //     return item.item_id !== '' && !item.warehouse_id;
  //   });

  //   if (invaliItemsWH.length > 0) {
  //     this.alertService.showAlert("Warning!", `Warehouse is required.`, "warning");
  //     this.isProcessingSave = false;
  //     return;
  //   }

  //   const invaliItemsCA = this.model.items.filter(item => {
  //     return item.item_id !== '' && !item.inventory_account_id && item.item_type == 'Inventory';
  //   });

  //   if (invaliItemsCA.length > 0) {
  //     this.alertService.showAlert("Warning!", `G/L Account is required.`, "warning");
  //     this.isProcessingSave = false;
  //     return;
  //   }

  //   if (!this.model.total || this.model.total < 0) {
  //     this.alertService.showAlert("Warning!", "Total Amount must be greater than Zero.", "warning");
  //     this.isProcessingSave = false;
  //     return;
  //   }

  //   const invalidStock = this.model.items.filter(item => { 
  //     return item.item_id !== '' && !item.stock_available && item.base_type == '' && item.item_type == 'Inventory'; 
  //   });
  //   if (invalidStock.length > 0) {
  //     this.alertService.showAlert('Warning', 'Stock not available for selected Item. Please update the stock.', 'info');
  //     this.isProcessingSave = false;
  //     return;
  //   }

  //   const insufficientStockItems = this.model.items.filter(item => {
  //     return item.item_id !== '' && parseFloat(item.quantity) > parseFloat(item.stock_available) && item.base_type == '' && item.item_type == 'Inventory';
  //   });

  //   if (insufficientStockItems.length > 0) {
  //     this.alertService.showAlert('Warning', 'Some items exceed available stock. Please update quantities before proceeding.', 'warning');
  //     this.isProcessingSave = false;
  //     return;
  //   }

  //   try {
  //     const result = await this.alertService.showConfirm('Are you sure?', 'You cannot change this document after you have added it. Continue?');

  //     if (result.isConfirmed) {
  //       if (itemId == "" || itemId == undefined) {
  //         this.saveItem(dataModel);
  //       } else {
  //         this.updateItem(dataModel);
  //       }
  //     } else if (result.isDismissed) {
  //       console.log("Action dismissed by the user.");
  //       this.isProcessingSave = false;
  //     }
  //   } catch (error) {
  //     console.error("An error occurred during the save process:", error);
  //     this.isProcessingSave = false;
  //   }
  // }
  async saveFormsubmit(f: NgForm) {
    if (this.viewMode) return;
    // --- ACCOUNTS RECEIVABLE & SALES EMPLOYEE VALIDATION (always check fresh data) ---
    if (this.model.customer_id) {
      this.apiService.get(`businesspartner/${this.model.customer_id}`).subscribe({
        next: (response: any) => {
          const latestCustomer = response?.data;
          const latestArId = latestCustomer?.accounts_receivable_id;
          const latestSalesEmpId = latestCustomer?.sales_emp_id;

          // Keep local model.customer in sync with the fresh data
          if (latestCustomer) {
            this.model.customer = { ...this.model.customer, ...latestCustomer };
          }

          const arMissing = !latestArId;
          const salesEmpMissing = !latestSalesEmpId;

          if (arMissing || salesEmpMissing) {
            const canFillAr = !!this.customer_accounts_receivable_id;
            const canFillSalesEmp = !!this.model.sales_emp_id;

            // Missing and nothing to fill it with yet — block save with ONE combined alert
            if ((arMissing && !canFillAr) || (salesEmpMissing && !canFillSalesEmp)) {
              const missingParts: string[] = [];
              if (arMissing && !canFillAr) missingParts.push('Accounts Receivable account');
              if (salesEmpMissing && !canFillSalesEmp) missingParts.push('Sales Employee');
              this.alertService.showAlert(
                "Warning!",
                `${missingParts.join(' and ')} ${missingParts.length > 1 ? 'are' : 'is'} not set for "${this.model.customer?.name || this.model.name}". Please update ${missingParts.length > 1 ? 'them' : 'it'} in the Business Partner master before saving this invoice.`,
                "warning"
              );
              return;
            }

            // We have a value for whatever's missing — push it to the BP master, once
            const updatedCustomer: any = { ...this.model.customer, id: this.model.customer_id };
            if (arMissing && canFillAr) {
              updatedCustomer.accounts_receivable_id = this.customer_accounts_receivable_id;
            }
            if (salesEmpMissing && canFillSalesEmp) {
              updatedCustomer.sales_emp_id = this.model.sales_emp_id;
            }

            this.apiService.post('businesspartner/update/' + this.model.customer_id, updatedCustomer).subscribe({
              next: (data: any) => {
                if (data.status == "success") {
                  if (arMissing && canFillAr) {
                    this.model.customer.accounts_receivable_id = this.customer_accounts_receivable_id;
                    this.model.customer.accounts_receivable_no = this.customer_accounts_receivable_no;
                    this.model.customer.accounts_receivable_name = this.customer_accounts_receivable_name;
                  }
                  if (salesEmpMissing && canFillSalesEmp) {
                    this.model.customer.sales_emp_id = this.model.sales_emp_id;
                  }
                  this.proceedWithSave(f);
                } else {
                  this.toastr.error(data.message || 'Failed to update Business Partner master', 'Error');
                }
              },
              error: (error) => {
                console.error('Error updating customer AR/Sales Employee:', error);
                this.toastr.error('Failed to update Business Partner master', 'Error');
              }
            });
            return;
          }

          // AR and Sales Employee both exist on latest data — proceed
          this.proceedWithSave(f);
        },
        error: (err) => {
          console.error('Error verifying customer AR/Sales Employee status:', err);
          // fail-safe: proceed with save if the check itself errors out,
          // so a network hiccup doesn't block saving entirely
          this.proceedWithSave(f);
        }
      });
      return;
    }

    // No customer selected yet — let the existing "Customer is required" validation handle it
    this.proceedWithSave(f);
  }
  async proceedWithSave(f: NgForm) {
    if (!this.model.sales_emp_id && this.login_user?.id) {
      this.model.sales_emp_id = this.login_user.id;
      this.initializeDefaultSalesEmployee();
    }

    if (this.isProcessingSave) return;
    this.isProcessingSave = true;

    let dataModel = this.model;
    let itemId = dataModel.id;

    // Filter items that actually have an item selected
    const itemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
      this.isProcessingSave = false;
      return;
    }

    const invalidItems = this.model.items.filter(item => {
      return item.item_id !== '' && !item.quantity;
    });
    if (invalidItems.length > 0) {
      this.alertService.showAlert("Warning!", `Quantity is required.`, "warning");
      this.isProcessingSave = false;
      return;
    }

    const invalidItems1 = this.model.items.filter(item => {
      return item.item_id !== '' && item.quantity <= 0;
    });

    if (invalidItems1.length > 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning");
      this.isProcessingSave = false;
      return;
    }

    // In-warranty lines are not billed, so they carry no sold price
    const invalidUPItems = this.model.items.filter(item => {
      return item.item_id !== '' && String(item.warranty_type) !== '1' && !item.sold_price && !item.unit_price;
    });
    if (invalidUPItems.length > 0) {
      this.alertService.showAlert("Warning!", `Sold Price is required.`, "warning");
      this.isProcessingSave = false;
      return;
    }

    if (!this.validateWarehouseSelection()) {
      this.isProcessingSave = false;
      return;
    }

    // FIXED: Only validate stock for items that are NOT copied from delivery
    const stockErrors = [];
    for (const item of this.model.items) {
      // Skip stock validation for items copied from sales delivery
      if (item.base_type === 'sales_delivery' || item.base_type === 'sales_orders') {
        continue; // This item is from a source document, skip stock validation
      }

      // Only validate stock for new items (not copied)
      if (item.item_id && item.item_id !== '' && item.warehouse_id) {
        const requestedQty = parseFloat(item.quantity) || 0;
        const availableStock = parseFloat(item.selected_warehouse_stock) || parseFloat(item.stock_available) || 0;

        if (requestedQty > availableStock && availableStock > 0) {
          stockErrors.push(`${item.item_name || 'Item'}: Requested ${requestedQty}, Available ${availableStock}`);
        }
      }
    }

    if (stockErrors.length) {
      this.alertService.showAlert('Stock Validation Failed', stockErrors.join('\n'), 'error');
      this.isProcessingSave = false;
      return;
    }

    // FIXED: Only check inventory account for items not copied from delivery
    const invaliItemsCA = this.model.items.filter(item => {
      return item.item_id !== ''
        && !item.inventory_account_id
        && item.item_type == 'Inventory'
        && !item.base_type // Only check if NOT copied from delivery
        && item.base_type !== 'sales_delivery'
        && item.base_type !== 'sales_orders';
    });

    if (invaliItemsCA.length > 0) {
      this.alertService.showAlert("Warning!", `G/L Account is required.`, "warning");
      this.isProcessingSave = false;
      return;
    }

    // FIXED: Only check stock availability for items NOT copied from delivery
    const invalidStock = this.model.items.filter(item => {
      return item.item_id !== ''
        && !item.stock_available
        && item.base_type == ''
        && !item.base_type
        && item.item_type == 'Inventory';
    });

    if (invalidStock.length > 0) {
      this.alertService.showAlert('Warning', 'Stock not available for selected Item. Please update the stock.', 'info');
      this.isProcessingSave = false;
      return;
    }

    // FIXED: Only check insufficient stock for items NOT copied from delivery
    const insufficientStockItems = this.model.items.filter(item => {
      return item.item_id !== ''
        && parseFloat(item.quantity) > parseFloat(item.stock_available)
        && !item.base_type
        && item.base_type !== 'sales_delivery'
        && item.base_type !== 'sales_orders'
        && item.item_type == 'Inventory';
    });

    if (insufficientStockItems.length > 0) {
      this.alertService.showAlert('Warning', 'Some items exceed available stock. Please update quantities before proceeding.', 'warning');
      this.isProcessingSave = false;
      return;
    }

    // Continue with save...
    try {
      const result = await this.alertService.showConfirm('Are you sure?', 'You cannot change this document after you have added it. Continue?');

      if (result.isConfirmed) {
        if (itemId == "" || itemId == undefined) {
          this.saveItem(dataModel);
        } else {
          this.updateItem(dataModel);
        }
      } else if (result.isDismissed) {
        console.log("Action dismissed by the user.");
        this.isProcessingSave = false;
      }
    } catch (error) {
      console.error("An error occurred during the save process:", error);
      this.isProcessingSave = false;
    }
  }
  // getNextItem() {
  //   this.apiService.post('documentnumbering/getNextItem', { code_type: this.model.branch_id, menu_id: this.menuId })
  //     .subscribe(
  //       data => {
  //         if (data.data != '') {
  //           this.model.invoice_no = data.data;
  //         } else {
  //           this.model.invoice_no = '';
  //           this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
  //           return;
  //         }
  //       }
  //   );
  // }
onFooterTaxChange(event: any): void {
  const rateId = event?.target?.value;
  const rate = this.tax_rates_list.find((r: any) => String(r.id) === String(rateId));
  const ratePercent = rate ? Number(rate.rate) || 0 : 0;

  this.selectedTaxRate = ratePercent;
  this.model.tax_rate_id = rateId;

  const grossAmount = parseFloat(this.model.gross_amount) || 0;
  const taxAmount = ratePercent > 0 ? (grossAmount * ratePercent) / 100 : (parseFloat(this.model.tax) || 0);


  if (ratePercent > 0) {
    this.model.tax = parseFloat(taxAmount.toFixed(2));
  } else {
    this.model.tax = parseFloat((this.model.tax || 0).toString()) || 0;
  }

  this.recalculateFooterTotals();
  this.model = { ...this.model };
}

  onTaxChange(event: any): void {
    let rawValue = event.target.value;

    if (typeof rawValue === 'string') {
      rawValue = rawValue.replace(/,/g, '');
      rawValue = rawValue.replace(/^0+(?=\d)/, '');
    }
    const newTotalTax = parseFloat(rawValue) || 0;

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

  // Select text on focus
  selectInputText(event: any): void {
    const input = event.target as HTMLInputElement;
    input.select();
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
  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type:'', menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.invoice_no = data.data;
          } else {
            this.model.invoice_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
            return;
          }
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('spareinvoice/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;

          // Snapshot the header discount as loaded from the backend. Some
          // invoices only ever had a header-level discount with no per-item
          // discount distributed — preserve it so the footer summation
          // below doesn't zero it out on load.
          this._loadedInvoiceDiscount = {
            discount: parseFloat(this.model.discount) || 0,
            discount_percent: parseFloat(this.model.discount_percent) || 0
          };

          this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
          this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
          this.model.discount = this.formatNumber(this.model.discount || 0);
          this.model.tax = this.formatNumber(this.model.tax || 0);
          this.model.freight = this.formatNumber(this.model.freight || 0);
          this.model.round_off = this.formatNumber(this.model.round_off || 0);
          this.model.total = this.formatNumber(this.model.total || 0);
          this.model.special_discount = this.formatNumber(this.model.special_discount || 0);
          this.model.special_discount_percent = this.formatNumber(this.model.special_discount_percent || 0);
          this.model.freight_tax_amount = this.model.freight_tax_amount || 0;
          this.model.gst_5 = this.model.gst_5 || 0;
          this.model.gst_12 = this.model.gst_12 || 0;
          this.model.gst_18 = this.model.gst_18 || 0;

          // If tax exists but GST fields are empty, try to split tax or set to 0
          if (!this.model.gst_5 && !this.model.gst_12 && !this.model.gst_18) {
            this.model.gst_5 = 0;
            this.model.gst_12 = 0;
            this.model.gst_18 = 0;
          }
          this.previousFreightTaxAmount = this.model.freight_tax_amount || 0;
          this.previousFreightAmount = this.model.freight || 0;

          if (this.model.sales_emp_id && this.sales_emp_list) {
            const found = this.sales_emp_list.find((emp: any) => emp.id == this.model.sales_emp_id);
            if (found) {
              this.selectedSalesEmployee = found;
              this.sales_emp_display_name = found.name;
            }
          }

          //     this.model.items = this.model.items.map((item: any) => {
          //   // Calculate warranty end dates if not already set
          //   let motorWarrantyEndDate = item.motor_warranty_period_end_date;
          //   let otherPartsWarrantyEndDate = item.other_parts_warranty_period_end_date;

          //   // If motor warranty end date is missing but motor_warranty exists, calculate it
          //   if (!motorWarrantyEndDate && item.motor_warranty) {
          //     motorWarrantyEndDate = this.calculateWarrantyEndDate(item.motor_warranty);
          //   }

          //   // If other parts warranty end date is missing but other_parts_warranty exists, calculate it
          //   if (!otherPartsWarrantyEndDate && item.other_parts_warranty) {
          //     otherPartsWarrantyEndDate = this.calculateWarrantyEndDate(item.other_parts_warranty);
          //   }

          //   return {
          //     ...item,
          //     discount_percent: item.discount_percent || 0,
          //     sub_total: item.sub_total || 0,
          //     total_after_discount: item.total_after_discount || 0,
          //     tax_amount: item.tax_amount || 0,
          //     tax_rate: item.tax_rate || this.getTaxRate(item.tax_code),
          //     sold_price: item.sold_price || item.unit_price || 0,
          //     warehouse_stocks: item.warehouse_stocks || [],
          //     selected_warehouse_stock: item.selected_warehouse_stock || 0,
          //     selected_warehouse_name: item.selected_warehouse_name || '',
          //     motor_warranty_period_end_date: motorWarrantyEndDate,
          //     other_parts_warranty_period_end_date: otherPartsWarrantyEndDate
          //   };
          // });

          this.model.items = this.model.items.map((item: any) => {
            const soldPrice = item.sold_price || item.unit_price || 0;
            const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
            const quantity = parseFloat(item.quantity) || 0;

            // Backend doesn't persist a per-item discount for invoices —
            // only the header discount is saved. Derive the line discount
            // from MRP vs Sold Price so it matches what was actually saved
            // and so the footer sum (recalculateFooterTotals) stays correct.
            let discountAmount = parseFloat(item.discount_amount ?? item.discount);
            if (!discountAmount || isNaN(discountAmount)) {
              discountAmount = mrpPrice > 0 ? Math.max((mrpPrice - soldPrice) * quantity, 0) : 0;
              discountAmount = Math.round(discountAmount * 100) / 100;
            }
            const itemMRPTotal = mrpPrice * quantity;
            const discountPercent = itemMRPTotal > 0
              ? Math.round((discountAmount / itemMRPTotal) * 10000) / 100
              : (item.discount_percent || 0);

              const invoiceDate = this.model.invoice_date || null;

              const motorEnd = item.motor_warranty_period_end_date
    || (item.motor_warranty
        ? this.calculateWarrantyEndDateforedit(item.motor_warranty, invoiceDate)
        : '');

         const otherEnd = item.other_parts_warranty_period_end_date
    || (item.other_parts_warranty
        ? this.calculateWarrantyEndDateforedit(item.other_parts_warranty, invoiceDate)
        : '');


            return {
              ...item,
              discount_percent: discountPercent,
              discount_amount: discountAmount,
              discount: discountAmount,
              sub_total: item.sub_total || 0,
              total_after_discount: item.total_after_discount || 0,
              tax_amount: item.tax_amount || 0,
              tax_rate: item.tax_rate || this.getTaxRate(item.tax_code),
              sold_price: soldPrice,
              warehouse_stocks: item.warehouse_stocks || [],
              selected_warehouse_stock: item.selected_warehouse_stock || 0,
              selected_warehouse_name: item.selected_warehouse_name || '',
               motor_warranty_period_end_date: motorEnd,
              // otherPartsWarrantyEndDate : item.other_parts_warranty_period_end_date || (item.other_parts_warranty ? this.calculateWarrantyEndDate(item.other_parts_warranty): '')
               other_parts_warranty_period_end_date: otherEnd,
            };
          });

          this.initializeWarehouseStockForItems();
          this.addInput('');
          if (this.model.payment_term_id) {
            this.calculateDueDate();
          }
          this.setDefaultCurrencyIfNeeded();
          this.initializeContextMenus();
          this.model = { ...this.model };
        }

      );
  }

  private calculateWarrantyEndDateforedit(
  warrantyId: string | number,
  baseDate?: string
): string {
  if (!warrantyId) return '';
  const id = typeof warrantyId === 'string' ? parseInt(warrantyId) : warrantyId;
  if (id === 1) return 'N/A';

  let selectedPeriod =
    this.motor_warranty_period_list.find(p => p.id === id) ||
    this.other_parts_warranty_period_list.find(p => p.id === id) ||
    this.consumable_warranty_period_list.find(p => p.id === id);  // added as safety net

  if (!selectedPeriod) return '';

  const periodValue = parseInt(selectedPeriod.name);
  const periodType = selectedPeriod.name.includes('Year') ? 'years' : 'months';

  // ✅ Use the supplied anchor (invoice_date) if given, otherwise today
  const startDate = baseDate ? new Date(baseDate) : new Date();
  const endDate = new Date(startDate);

  if (periodType === 'years') {
    endDate.setFullYear(endDate.getFullYear() + periodValue);
  } else if (periodType === 'months') {
    endDate.setMonth(endDate.getMonth() + periodValue);
  }

  return this.formatDate(endDate);
}

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.sales_emp_list = dataList?.sales_emp_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.output_taxgroup_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.resolvePendingWarehouseNames();
          this.currency_list = dataList?.currency_list;
          this.userbranch_list = dataList?.userbranch_list;
          this.company_list = dataList?.company_list;
          this.cost_heads_list = dataList?.cost_heads_list;
          this.branchshowroom_list = dataList?.branchshowroom_list;
          this.setDefaultCurrencyIfNeeded();
          // this.initializeDefaultSalesEmployee();
          if (!this.model.sales_emp_id) {
            this.initializeDefaultSalesEmployee();
          } else if (this.sales_emp_list) {
            // Refresh the display name for an already-set sales_emp_id
            const found = this.sales_emp_list.find((emp: any) => emp.id == this.model.sales_emp_id);
            if (found) {
              this.selectedSalesEmployee = found;
              this.sales_emp_display_name = found.name;
            }
          }
        });
  }

  selectCountry(country_id: any) {
    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;
      }
    }
  }

  saveItem(model: any) {
    model.gst_5 = parseFloat(model.gst_5) || 0;
    model.gst_12 = parseFloat(model.gst_12) || 0;
    model.gst_18 = parseFloat(model.gst_18) || 0;
    model.tax = parseFloat(model.tax) || 0;
    this.apiService.post('spareinvoice/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setSinvoiceDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.isProcessingSave = false;
        },
        error => {
          console.error(error);
          this.toastr.error('Error saving record', 'Error');
          this.isProcessingSave = false;
        }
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

  private checkCustomerMasterFields(customer: any, customerName?: string): void {
    if (!customer) return;
    const missingParts: string[] = [];
    if (!customer.accounts_receivable_id) missingParts.push('Accounts Receivable account');
    if (!customer.sales_emp_id) missingParts.push('Sales Employee');
    if (missingParts.length) {
      this.alertService.showAlert(
        "Warning!",
        `${missingParts.join(' and ')} ${missingParts.length > 1 ? 'are' : 'is'} not set for "${customerName || customer.name || this.model.name}". Please update ${missingParts.length > 1 ? 'them' : 'it'} in the Business Partner master before saving this invoice.`,
        "warning"
      );
    }
  }

  private calculateWarrantyEndDate(warrantyId: string | number): string {
    if (!warrantyId) return '';
    const id = typeof warrantyId === 'string' ? parseInt(warrantyId) : warrantyId;
    if (id === 1) return 'N/A';
    let selectedPeriod = this.motor_warranty_period_list.find(p => p.id === id);
    console.log('selected warranty', selectedPeriod)
    if (!selectedPeriod) {
      selectedPeriod = this.other_parts_warranty_period_list.find(p => p.id === id);
    }

    if (!selectedPeriod) return '';


    const periodValue = parseInt(selectedPeriod.name);
    const periodType = selectedPeriod.name.includes('Year') ? 'years' : 'months';


    const startDate = new Date();
    let endDate = new Date(startDate);

    if (periodType === 'years') {
      endDate.setFullYear(endDate.getFullYear() + periodValue);
    } else if (periodType === 'months') {
      endDate.setMonth(endDate.getMonth() + periodValue);
    }

    return this.formatDate(endDate);
  }

  updateItem(model: any) {
    this.loadingService.show();
    let itemId = model.id;
    model.gst_5 = parseFloat(model.gst_5) || 0;
    model.gst_12 = parseFloat(model.gst_12) || 0;
    model.gst_18 = parseFloat(model.gst_18) || 0;
    model.tax = parseFloat(model.tax) || 0;
    const updateData = {
      ...model,
      items_to_delete: this.itemsToDelete
    };

    this.apiService.post('spareinvoice/update/' + itemId, updateData)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
            this.model.items = this.model.items.filter(item =>
              !item.is_deleted || !this.itemsToDelete.includes(item.id)
            );
            this.itemsToDelete = [];
            this.toastr.success(data.message, 'Success');
            this.masterService.setSinvoiceDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.isProcessingSave = false;
        },
        error: (error) => {
          console.error('Error updating sales invoice:', error);
          this.toastr.error('Error updating record', 'Error');
          this.isProcessingSave = false;
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked;
  }

  updateExistingItemsTaxCode(): void {
    console.log("Updating existing items tax code...");
    if (!this.model.items || this.model.items.length === 0) {
      return;
    }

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

    if (!newTaxCode) {
      console.warn("No tax code determined, skipping update");
      return;
    }

    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '') {
        item.tax_code = newTaxCode;
        item.tax_rate = this.getTaxRate(newTaxCode);
      }
    });
    this.updateGrandTotal();
  }

  changeSalesType() {
    this.modalService.withoutAlertResetItems(this);
  }

  // ==================== MODAL METHODS ====================

  // Shared by the "Copy From Spare Delivery" modal and the Copy To seed
  // consumed when this page is opened from a Spare Delivery's "Copy To" button.
  private applySpareDeliverySelection(deliveries: any[], modalRef: { close: () => void }): void {
    if (!deliveries?.length) {
      modalRef.close();
      return;
    }

    // One invoice has one customer — refuse a mixed-customer selection
    // rather than silently billing it all to whichever came first.
    const customerIds = new Set(deliveries.map((d: any) => d.customer_id));
    if (customerIds.size > 1) {
      this.alertService.showAlert(
        'Warning',
        'All selected spare deliveries must belong to the same customer.',
        'warning'
      );
      modalRef.close();
      return;
    }

    const delivery = deliveries[0]; // header fields — same customer on every delivery
    this.model.service_call_id = delivery.service_call_id;
    this.model.service_call_no = delivery.service_call_no;
    this.model.spare_delivery_id = delivery.id;
    this.model.customer_id = delivery.customer_id;
    this.model.customer = delivery.customer;
    this.model.name = delivery.name;
    this.model.branch_showroom_id = delivery.customer?.branch_showroom_id || this.model.branch_showroom_id;

    if (delivery.customer?.sales_emp_id) {
      this.model.sales_emp_id = delivery.customer.sales_emp_id;
      const found = this.sales_emp_list?.find((emp: any) => emp.id == delivery.customer.sales_emp_id);
      if (found) {
        this.selectedSalesEmployee = found;
        this.sales_emp_display_name = found.name;
      }
    }

    if (delivery.customer?.contactPersons?.length) {
      const defaultContact = delivery.customer.contactPersons.find((p: any) => p.is_default === 1);
      this.model.contact_person_id = defaultContact?.id || delivery.customer.contactPersons[0].id;
    }

    if (delivery.customer?.payment_terms_id) {
      this.model.payment_term_id = delivery.customer.payment_terms_id;
      this.calculateDueDate();
    }

    if (delivery.customer?.currency_id) {
      this.model.currency_id = delivery.customer.currency_id;
      this.bp_currency_id = delivery.customer.currency_id;
    }

    this.model.tax_applicable = delivery.customer?.tax_applicable || this.model.tax_applicable;
    this.model.remarks = `Based on Spare Delivery ${deliveries.map((d: any) => d.delivery_no).join(', ')}.\n`;

    // Flatten every delivery's items, tagging each with which delivery it came from.
    // In-warranty spares are still brought onto the invoice, but priced at 0 (not billed).
    const deliveryItems: any[] = [];
    deliveries.forEach((d: any) => {
      (d.items || [])
        .filter((i: any) => i.item_id)
        .forEach((i: any) => {
          deliveryItems.push({ ...i, _delivery_id: d.id });
        });
    });
    const nilTaxCodeId = this.getNilTaxCodeId();

    if (deliveryItems.length === 0) {
      this.alertService.showAlert('Warning', 'No items found on the selected spare deliveries.', 'warning');
      this.model = { ...this.model };
      modalRef.close();
      return;
    }

    const buildDeliveryLine = (deliveryItem: any, detail: any) => {
      const isInWarranty = String(deliveryItem.warranty_type) === '1';
      const quantity = parseFloat(deliveryItem.quantity) || 1;
      const mrpPrice = isInWarranty ? 0 : (parseFloat(detail?.mrp_unit_price) || parseFloat(detail?.unit_price) || 0);
      const soldPrice = mrpPrice;
      const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;

      let warehouseStocks = detail?.warehouse_stocks || [];
      if (warehouseStocks.length === 0 && this.warehouse_list?.length) {
        warehouseStocks = this.warehouse_list.map((wh: any) => ({
          warehouse_id: wh.id,
          warehouse_name: wh.name,
          warehouse_code: wh.code,
          stock_available: 0,
          is_default: wh.id === deliveryItem.warehouse_id ? 1 : 0
        }));
      }
      let selectedWarehouse = warehouseStocks.find((w: any) => w.warehouse_id == deliveryItem.warehouse_id);
      if (!selectedWarehouse) selectedWarehouse = warehouseStocks[0] || null;

      return {
        id: '',
        item_id: detail?.id || deliveryItem.item_id,
        item_no: detail?.item_no || deliveryItem.item_no,
        item_name: detail?.name || deliveryItem.item_name,
        quantity,
        mrp_unit_price: mrpPrice,
        unit_price: mrpPrice,
        sold_price: soldPrice,
        selling_price: detail?.selling_unit_price || null,
        discount: 0,
        discount_percent: 0,
        discount_amount: 0,
        total_after_discount: totalAfterDiscount,
        total: totalAfterDiscount,
        sub_total: totalAfterDiscount,
        tax_amount: 0,
        tax_code: nilTaxCodeId,
        tax_rate: '0',
        uom_code: deliveryItem.uom_code || detail?.uom_group_id || '',
        warehouse_id: selectedWarehouse?.warehouse_id || deliveryItem.warehouse_id || null,
        warehouse_stocks: warehouseStocks,
        selected_warehouse_stock: selectedWarehouse?.stock_available || 0,
        selected_warehouse_name: selectedWarehouse?.warehouse_name || deliveryItem.warehouse_name || '',
        stock_available: warehouseStocks.reduce(
          (sum: number, s: any) => sum + (parseFloat(s.stock_available) || 0), 0
        ),
        item_cost: deliveryItem.item_cost || detail?.item_cost || 0,
        inventory_account_id: detail?.inventory_account_id,
        revenue_account_id: detail?.revenue_account_id,
        costofgoods_account_id: detail?.costofgoods_account_id,
        warranty_type: deliveryItem.warranty_type ?? null,
        warranty_type_name: deliveryItem.warranty_type_name ?? null,
        cost_center_id: deliveryItem.cost_center_id,
        remarks: '',
        base_type: 'spare_delivery',
        base_id: deliveryItem._delivery_id,
        base_line_id: deliveryItem.id,
        is_copied_from_source: true,
        is_deleted: false
      };
    };

    const uniqueItemIds: any[] = Array.from(new Set(deliveryItems.map((i: any) => i.item_id)));
    const detailRequests = uniqueItemIds.map((uid: any) =>
      this.apiService.get(`items/${uid}`).toPromise().catch(() => null)
    );

    this.loadingService.show();
    Promise.all(detailRequests).then((responses: any[]) => {
      const detailMap = new Map<number, any>();
      responses.forEach((res, idx) => {
        if (res && res.status === 'success') detailMap.set(uniqueItemIds[idx], res.data);
      });

      this.model.items = deliveryItems.map((di: any) => buildDeliveryLine(di, detailMap.get(di.item_id)));
      this.addInput('');
      this.resumFooterDiscountFromItems();
      this.initializeWarehouseStockForItems();
      this.updateGrandTotal();
      this.checkCustomerMasterFields(this.model.customer, delivery.name);

      this.model = { ...this.model };
      this.toastr.success(
        `${deliveries.length} spare deliver${deliveries.length > 1 ? 'ies' : 'y'} linked — ${this.model.items.length - 1} item(s) loaded`
      );
      modalRef.close();
      this.loadingService.hide();
    }).catch((err: any) => {
      console.error('Error fetching item details:', err);
      this.loadingService.hide();
      this.toastr.error('Failed to load item details');
    });
  }

  // Spare Delivery -> Copy To -> Spare Invoice
  private consumeCopyToSeed(): void {
    const seed = this.copyToService.consume('sparedelivery_to_spareinvoice');
    if (!seed) return;

    this.apiService.get('sparedelivery/' + seed.sourceId).subscribe({
      next: (data: any) => {
        if (data?.data) this.applySpareDeliverySelection([data.data], { close: () => {} });
      },
      error: () => this.toastr.error('Failed to load Spare Delivery details', 'Error')
    });
  }

  openAddModal(type: string, index: any = ''): void {
    if (!this.canEdit) return;  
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
        const prevCurrency = this.model.currency_id;

        this.model.customer = item;
        this.model.customer_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.model.currency_id = item.currency_id;
        this.bp_currency_id = item.currency_id;
        this.model.sales_emp_id = item.sales_emp_id;
        this.model.tax_applicable = item.tax_applicable;
        this.selectedSalesEmployee = null;
        this.sales_emp_display_name = '';
        if (item.sales_emp_id && this.sales_emp_list?.length) {
          const foundSalesEmp = this.sales_emp_list.find((emp: any) => emp.id == item.sales_emp_id);
          if (foundSalesEmp) {
            this.selectedSalesEmployee = foundSalesEmp;
            this.sales_emp_display_name = foundSalesEmp.name;
          }
        }

        if (prevCurrency !== this.model.currency_id && this.model.invoice_date) {
          this.getExchangeRate();
        }

        if (previousTaxApplicable !== this.model.tax_applicable) {
          this.updateExistingItemsTaxCode();
        }

        this.setDefaultContactPerson();
        this.modalService.withoutAlertResetItems(this);
        this.checkCustomerMasterFields(item, item.name);
        modalRef.close();
      });
    }
    else if (type == "payment_terms") {
      const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    else if (type == "accounts_receivable") {
      const modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.customer_accounts_receivable_id = item.id;
        this.customer_accounts_receivable_no = item.account_no;
        this.customer_accounts_receivable_name = item.account_name;
        modalRef.close();
      });
    }
    else if (type == "owner" || type == "buyer") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (type == "owner") {
          this.model.owner = item;
          this.model.owner_id = item.id;
        }
        else if (type == "buyer") {
          this.model.buyer = item;
          this.model.sales_emp_id = item.id;
        }
        modalRef.close();
      });
    }
    else if (type == "sales_emp") {
      modalRef = this.mService.open(FindempComponent, { keyboard: false, size: 'xl' });
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (item?.id) {
          this.selectedSalesEmployee = item;
          this.model.sales_emp_id = item.id;
          this.sales_emp_display_name = item.name;
          if (this.ngForm?.controls['sales_emp_id']) {
            this.ngForm.controls['sales_emp_id'].updateValueAndValidity();
          }
        }
        modalRef.close();
      });
    }
    else if (type == "bp_project") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };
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
 else if (type == "service") {
  modalOptions = {
    keyboard: false,
    size: 'lg'
  };
  modalRef = this.mService.open(FindServiceCallComponent, modalOptions);
  modalRef.componentInstance.customer_id = this.model.customer_id;

  modalRef.componentInstance.selectedServiceCall.subscribe((serviceCall: any) => {
    // ---------- 1. HEADER FIELDS ----------
    this.model.service_call_id = serviceCall.id;
    this.model.service_call_no = serviceCall.service_call_num;
    this.model.customer_id = serviceCall.customer_id;
    this.model.customer = serviceCall.customer;
    this.model.name = serviceCall.customer_name;
    this.model.branch_showroom_id = serviceCall.customer?.branch_showroom_id || this.model.branch_showroom_id;

    // Sales employee
    if (serviceCall.customer?.sales_emp_id) {
      this.model.sales_emp_id = serviceCall.customer.sales_emp_id;
      const found = this.sales_emp_list?.find((emp: any) => emp.id == serviceCall.customer.sales_emp_id);
      if (found) {
        this.selectedSalesEmployee = found;
        this.sales_emp_display_name = found.name;
      }
    }

    // Contact person (prefer default from contactPersons)
    if (serviceCall.customer?.contactPersons?.length) {
      const defaultContact = serviceCall.customer.contactPersons.find((p: any) => p.is_default === 1);
      this.model.contact_person_id = defaultContact?.id || serviceCall.customer.contactPersons[0].id;
    }

    // Payment terms
    if (serviceCall.customer?.payment_terms_id) {
      this.model.payment_term_id = serviceCall.customer.payment_terms_id;
      this.calculateDueDate();
    }

    // Currency
    if (serviceCall.customer?.currency_id) {
      this.model.currency_id = serviceCall.customer.currency_id;
      this.bp_currency_id = serviceCall.customer.currency_id;
    }

    // Tax applicability
    this.model.tax_applicable = serviceCall.customer?.tax_applicable || this.model.tax_applicable;

    // Remarks
    this.model.remarks = `Based on Service Call ${serviceCall.service_call_num}.\n`;

    // ---------- 2. LINE ITEMS FROM spare_items ----------
    // In-warranty spares are still brought onto the invoice, but priced at 0 (not billed).
    const spareItems = (serviceCall.spare_items || []).filter((spare: any) => spare.item_id);
    const nilTaxCodeId = this.getNilTaxCodeId();

    if (spareItems.length === 0) {
      this.alertService.showAlert(
        'Warning',
        'No spare items found on this service call.',
        'warning'
      );
      this.model = { ...this.model };
      this.checkCustomerMasterFields(this.model.customer, serviceCall.customer_name);
      modalRef.close();
      return;
    }

    // Group spare items by item_id so duplicate spares across equipment lines
    // get merged into a single invoice line with accumulated qty.
    const groupedMap = new Map<string, any>();
    spareItems.forEach((spare: any) => {
      const key = `${spare.item_id}__${spare.warehouse_id}__${spare.warranty_type ?? ''}`;
      if (groupedMap.has(key)) {
        const existing = groupedMap.get(key);
        existing.qty += parseFloat(spare.qty) || 0;
        existing.service_call_lineids.push(spare.service_call_lineid);
      } else {
        groupedMap.set(key, {
          ...spare,
          qty: parseFloat(spare.qty) || 0,
          service_call_lineids: [spare.service_call_lineid]
        });
      }
    });

    const groupedSpares = Array.from(groupedMap.values());

    // Build line items — fetch full item detail (MRP, UOM, accounts) for each
    const buildLineItem = (spare: any, detail: any) => {
      const isInWarranty = String(spare.warranty_type) === '1';
      const quantity = spare.qty || 1;
      const mrpPrice = isInWarranty ? 0 : (parseFloat(detail?.mrp_unit_price) || parseFloat(detail?.unit_price) || 0);
      const soldPrice = mrpPrice; // no discount yet; footer discount applies later

      const itemMRP = quantity * mrpPrice;
      const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;

      // Build warehouse stocks list from item detail
      let warehouseStocks = detail?.warehouse_stocks || [];
      if (warehouseStocks.length === 0 && this.warehouse_list?.length) {
        warehouseStocks = this.warehouse_list.map((wh: any) => ({
          warehouse_id: wh.id,
          warehouse_name: wh.name,
          warehouse_code: wh.code,
          stock_available: 0,
          is_default: wh.id === spare.warehouse_id ? 1 : 0
        }));
      }

      // Force-select the warehouse that came from the service call spare row
      let selectedWarehouse = warehouseStocks.find(
        (w: any) => w.warehouse_id == spare.warehouse_id
      );
      if (!selectedWarehouse) {
        selectedWarehouse = warehouseStocks[0] || null;
      }

      return {
        id: '',
        item_id: detail?.id || spare.item_id,
        item_no: detail?.item_no || spare.item_no,
        item_name: detail?.name || spare.item_name,
        quantity: quantity,
        mrp_unit_price: mrpPrice,
        unit_price: mrpPrice,
        sold_price: soldPrice,
        selling_price: detail?.selling_unit_price || null,
        approval_price: detail?.approval_price || null,
        dealer_price: detail?.dealer_price || null,
        discount: 0,
        discount_percent: 0,
        discount_amount: 0,
        total_after_discount: totalAfterDiscount,
        total: totalAfterDiscount,
        sub_total: totalAfterDiscount,
        tax_amount: 0,
        tax_code: nilTaxCodeId,
        tax_rate: '0',
        uom_code: detail?.uom_group_id || detail?.uom_name || detail?.uom_id || detail?.uom_code || '',
        warehouse_id: selectedWarehouse?.warehouse_id || null,
        warehouse_stocks: warehouseStocks,
        selected_warehouse_stock: selectedWarehouse?.stock_available || 0,
        selected_warehouse_name: selectedWarehouse?.warehouse_name || '',
        stock_available: warehouseStocks.reduce(
          (sum: number, s: any) => sum + (parseFloat(s.stock_available) || 0),
          0
        ),
        item_cost: detail?.item_cost || spare.cost || 0,
        inventory_account_id: detail?.inventory_account_id,
        revenue_account_id: detail?.revenue_account_id,
        costofgoods_account_id: detail?.costofgoods_account_id,
        accounts: detail?.accounts,
        i_minimum: detail?.i_minimum,
        item_type: detail?.item_type,
        manage_itemby_id: detail?.manage_itemby_id,
        cost_center_id: detail?.cost_center_id,
        remarks: '',
        warranty_type: spare.warranty_type ?? null,
        warranty_type_name: spare.warranty_type_name ?? null,
        base_type: 'service_call',
        base_id: serviceCall.id,
        base_line_id: spare.service_call_lineids.join(','),
        is_copied_from_source: true,
        is_deleted: false
      };
    };

    // Fetch detail for each unique item in parallel
    const uniqueItemIds = groupedSpares.map((s: any) => s.item_id);
    const detailRequests = uniqueItemIds.map((id: number) =>
      this.apiService.get(`items/${id}`).toPromise().catch(() => null)
    );

    this.loadingService.show();

    Promise.all(detailRequests).then((responses: any[]) => {
      const detailMap = new Map<number, any>();
      responses.forEach((res, idx) => {
        if (res && res.status === 'success') {
          detailMap.set(uniqueItemIds[idx], res.data);
        }
      });

      this.model.items = groupedSpares.map((spare: any) =>
        buildLineItem(spare, detailMap.get(spare.item_id))
      );

      // Add empty trailing row for new entries
      this.addInput('');

      // Re-sum discount (currently 0, but keeps footer consistent)
      this.resumFooterDiscountFromItems();

      // Initialize warehouse selections
      this.initializeWarehouseStockForItems();

      // Recalculate footer from items
      this.updateGrandTotal();

      // Re-check customer master AR / Sales Employee
      this.checkCustomerMasterFields(this.model.customer, serviceCall.customer_name);

      this.model = { ...this.model };
      this.toastr.success(
        `Service Call ${serviceCall.service_call_num} linked — ${this.model.items.length - 1} spare item(s) loaded`
      );
      modalRef.close();
      this.loadingService.hide();
    }).catch((err) => {
      console.error('Error fetching spare item details:', err);
      this.loadingService.hide();
      this.toastr.error('Failed to load spare item details');
    });
  });
}
    else if (type == "spare_delivery") {
      modalOptions = { keyboard: false, size: 'lg' };
      modalRef = this.mService.open(FindSpareDeliveryComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;

      modalRef.componentInstance.selectedSpareDeliveries.subscribe((deliveries: any[]) => {
        this.applySpareDeliverySelection(deliveries, modalRef);
      });
    }
    else if (type == "items") {
      this.updateExistingItemsTaxCode();
      this.modalService.selectMultipleItems(this, 2, '', this.model.tax_applicable);
    }
    // else if (type == "orders") {
    //   modalRef = this.mService.open(FindorderComponent, modalOptions);
    //   modalRef.componentInstance.customer_id = this.model.customer_id;
    //   modalRef.componentInstance.sales_type = this.model.sales_type;
    //   modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    //     this.getFindItemData(item, 'orders')
    //   });
    // }
    // else if (type == "delivery") {
    //   modalRef = this.mService.open(FinddeliveryComponent, modalOptions);
    //   modalRef.componentInstance.customer_id = this.model.customer_id;
    //   modalRef.componentInstance.sales_type = this.model.sales_type;
    //   modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    //     this.getFindItemData(item, 'delivery')
    //   });
    // }
    else if (type == "freight_charges") {
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.module_type = 'sales';
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        this.onFreightChargesUpdate(item);
      });
    }
    else if (type == "down_payment") {
      if (this.model.customer_id == "") {
        this.alertService.showAlert("Warning!", `Please select Customer.`, "warning");
        return;
      }
      let document_id;
      if (this.base_type == 'sales_delivery') {
        if (this.sales_delivery_id == "" || this.sales_delivery_id == undefined) {
          this.alertService.showAlert("Warning!", `Please select Sales delivery Details.`, "warning");
          return;
        }
        document_id = this.sales_delivery_id;
      }
      else if (this.base_type == 'sales_orders') {
        if (this.sales_order_id == "" || this.sales_order_id == undefined) {
          this.alertService.showAlert("Warning!", `Please select Sales Order Details.`, "warning");
          return;
        }
        document_id = this.sales_order_id;
      }

      modalOptions = {
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(DownPaymentComponent, modalOptions);
      modalRef.componentInstance.advance_payment = this.model.advance_payment || [];
      modalRef.componentInstance.module_type = 'sales';
      modalRef.componentInstance.screen_type = this.model.sales_type;
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.document_id = document_id;
      modalRef.componentInstance.selectDocument.subscribe((item: any) => {
        this.model.advance_payment = item.advance_payment
        this.model.down_payment = this.formatNumber(item.down_payment);
        this.updateGrandTotal();
      });
    }
    else if (type == "payment_means") {
      modalRef = this.mService.open(PaymentMeansComponent, modalOptions);
      modalRef.componentInstance.overall_amount = this.model.total;
      modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.paymentMeans.subscribe((item: any) => {
        this.model.payment_means = item;
        this.model.applied_amount = item.paid_amount;
        this.updateGrandTotal();
      });
    }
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
    }
    else if (wasProjectMode && !this.isProjectMode) {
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
    this.model.bp_project = project;
    if (this.isProjectMode) {
      this.model.items.forEach(item => {
        if (item.item_no) {
          item.tax_code = project.sales_tax_id;
        }
      });
    }
  }

  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false
    };
    const modalRef = this.mService.open(LocationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }

  openAddStatesModal(country_id: any): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false
    };
    const modalRef = this.mService.open(StatesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.country_id = country_id;
  }

  setDefaultContactPerson(): void {
    const defaultContact = this.model?.customer?.contactPersons?.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }

  back() {
    // Opened as a modal from the list (view mode): close it and stay on the list
    if (this.modalRef) {
      this.modalRef.close();
      return;
    }
    this.tabService.back('service/spare-invoice', this.tabId);
  }

  // ==================== GET FIND ITEM DATA ====================

  // getFindItemData(item_id: any, type: any) {
  //     let url = "";
  //     let passParameter;
  //     if (type == "orders") {
  //         url = 'salesorder';
  //         passParameter = { orderId: item_id, type: 'invoice' };
  //     }
  //     else if (type == "delivery") {
  //         url = 'salesdelivery';
  //         passParameter = item_id;
  //     }

  //     this.apiService.post(url, passParameter).subscribe(data => {
  //         const parentData = data.parentData;
  //         const res = data.data;
  //         const document_no = type == "orders" ? parentData.order_no : parentData.delivery_no;

  //         // Set base type
  //         if (type == "orders") {
  //             this.base_type = "sales_orders";
  //             this.sales_order_id = parentData.id;
  //         } else if (type == "delivery") {
  //             this.base_type = "sales_delivery";
  //             this.sales_delivery_id = parentData.id;
  //         }

  //         // Set header fields
  //         this.model.location_id = parentData.location_id;
  //         this.model.contact_person_id = parentData.contact_person_id;
  //         this.model.customer_ref_no = parentData.customer_ref_no;
  //         this.model.customer_order_no = parentData.customer_order_no;
  //         this.model.payment_term_id = parentData.payment_term_id;
  //         this.model.due_date = parentData.due_date;
  //         this.model.branch_id = parentData.branch_id;
  //         this.model.branch_showroom_id = parentData.branch_showroom_id;
  //         this.model.narration = parentData.narration;
  //         this.model.sales_type = parentData.sales_type;
  //         this.model.project_name = parentData.project_name;
  //         this.model.bp_project_id = parentData.bp_project_id;
  //         this.model.bp_project = parentData.bp_project;
  //         this.model.sales_emp_id = parentData.sales_emp_id;

  //         // ========== ✅ PRESERVE PERCENTAGES ONLY ==========
  //         // Get discount percentage from source
  //         const discountPercent = parseFloat(parentData.discount_percent) || 0;
  //         this.model.discount_percent = parseFloat(discountPercent.toFixed(2));
  //         this.preservedDiscountPercent = discountPercent;

  //         // Get tax rate from source
  //         let taxRateFromSource = 0;
  //         if (parentData.tax_rate_id) {
  //             const matchingRate = this.tax_rates_list?.find(t => t.id == parentData.tax_rate_id);
  //             if (matchingRate) taxRateFromSource = matchingRate.rate;
  //         } else if (parentData.tax && parentData.gross_amount && parseFloat(parentData.gross_amount) > 0) {
  //             const calculatedRate = (parseFloat(parentData.tax) / parseFloat(parentData.gross_amount)) * 100;
  //             const matchingRate = this.tax_rates_list?.find(t => Math.abs(t.rate - calculatedRate) < 0.5);
  //             if (matchingRate) taxRateFromSource = matchingRate.rate;
  //         }
  //         this.selectedTaxRate = taxRateFromSource;

  //         // Set freight
  //         this.model.freight = parseFloat((parentData.freight || 0).toFixed(2));
  //         this.model.freight_tax_amount = parseFloat((parentData.freight_tax_amount || 0).toFixed(2));

  //         this.previousFreightTaxAmount = this.model.freight_tax_amount || 0;
  //         this.previousFreightAmount = this.model.freight || 0;

  //         // Set freight charges
  //         this.model.freight_charges = parentData.freight_charges;
  //         if (this.model.freight_charges) {
  //             this.model.freight_charges.forEach((item: any) => { item.id = ''; });
  //         }

  //         // Set advance payment
  //         this.model.advance_payment = parentData.advance_payment;
  //         this.model.down_payment = parentData.down_payment;

  //         if (res.length === 0) {
  //             this.alertService.showAlert('Warning', 'No open items available for selected document', 'warning');
  //         }

  //         const nilTaxCodeId = this.getNilTaxCodeId();

  //         // Calculate total MRP from items
  //         let totalMRP = 0;
  //         const itemsWithPrices = res.map((item: any) => {
  //             let quantity;
  //             if (type == "delivery") {
  //                 quantity = item.invoiced_remaining_qty || item.remaining_qty || item.quantity;
  //             } else {
  //                 quantity = item.remaining_qty || item.quantity;
  //             }
  //             quantity = parseFloat(quantity) || 1;
  //             const mrpPrice = parseFloat(item.mrp_unit_price) || parseFloat(item.unit_price) || 0;
  //             const itemMRP = mrpPrice * quantity;
  //             totalMRP += itemMRP;
  //             return { ...item, quantity, mrpPrice, itemMRP };
  //         });

  //         // Calculate total discount based on PERCENTAGE
  //         const totalDiscountAmount = (totalMRP * discountPercent) / 100;

  //         // ========== ✅ MAP ITEMS WITH RECALCULATED VALUES ==========
  //         this.model.items = itemsWithPrices.map((item: any) => {
  //             const quantity = item.quantity;
  //             const mrpPrice = item.mrpPrice;
  //             const itemMRP = item.itemMRP;

  //             // Calculate discount based on MRP and percentage
  //             let itemDiscountAmount = 0;
  //             let itemDiscountPercent = 0;
  //             if (totalMRP > 0 && itemMRP > 0) {
  //                 itemDiscountAmount = Math.round(((itemMRP / totalMRP) * totalDiscountAmount) * 100) / 100;
  //                 itemDiscountPercent = Math.round(((itemDiscountAmount / itemMRP) * 100) * 100) / 100;
  //             }

  //             // Calculate sold price = MRP - discount
  //             const soldPrice = Math.round(Math.max((mrpPrice - (itemDiscountAmount / quantity)), 0) * 1000) / 1000;
  //             const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;

  //             // Calculate overall stock
  //             let totalStock = 0;
  //             if (item.warehouse_stocks && Array.isArray(item.warehouse_stocks)) {
  //                 totalStock = item.warehouse_stocks.reduce((sum, stock) => sum + (parseFloat(stock.stock_available) || 0), 0);
  //             }

  //             let warehouseId = item.warehouse_id;
  //             if (!warehouseId && item.warehouse_stocks?.length > 0) {
  //                 warehouseId = item.warehouse_stocks[0].warehouse_id;
  //             }

  //             return {
  //                 ...item,
  //                 base_type: this.base_type,
  //                 base_id: type == "delivery" ? item.delivery_id : item.order_id,
  //                 base_line_id: item.id,
  //                 id: '',
  //                 quantity: quantity,
  //                 order_status: (item.invoiced_remaining_qty == item.quantity || item.remaining_qty == item.quantity) ? 2 : 1,
  //                 order_quantity: type == "delivery" ? (item.invoiced_remaining_qty || item.quantity) : (item.remaining_qty || item.quantity),
  //                 item_id: item.item_id,
  //                 unit_price: mrpPrice,
  //                 mrp_unit_price: mrpPrice,
  //                 selling_price: item.selling_price,
  //                 approval_price: item.approval_price,
  //                 dealer_price: item.dealer_price,
  //                 sold_price: soldPrice,
  //                 discount: itemDiscountAmount,
  //                 discount_percent: itemDiscountPercent,
  //                 discount_amount: itemDiscountAmount,
  //                 total_after_discount: totalAfterDiscount,
  //                 tax_code: nilTaxCodeId,
  //                 tax_rate: '0',
  //                 tax_amount: 0,
  //                 total: totalAfterDiscount,
  //                 sub_total: totalAfterDiscount,
  //                 warehouse_id: warehouseId,
  //                 selected_warehouse_stock: 0,
  //                 selected_warehouse_name: '',
  //                 stock_available: totalStock,
  //                 warehouse_stocks: item.warehouse_stocks || [],
  //                 manage_itemby_id: item.manage_itemby_id,
  //                 item_name: item.item_name,
  //                 item_no: item.item_no,
  //                 remarks: item.remarks || '',
  //                 cost_center_id: item.cost_center_id,
  //                 is_copied_from_source: true,
  //                 cost_head_1: item.cost_head_1,
  //                 cost_head_2: item.cost_head_2,
  //                 cost_head_3: item.cost_head_3,
  //                 cost_head_4: item.cost_head_4,
  //                 cost_head_5: item.cost_head_5,
  //                 cost_head_1_type: item.cost_head_1_type,
  //                 cost_head_2_type: item.cost_head_2_type,
  //                 cost_head_3_type: item.cost_head_3_type,
  //                 cost_head_4_type: item.cost_head_4_type,
  //                 cost_head_5_type: item.cost_head_5_type,
  //                 cost_head_1_code: item.cost_head_1_code,
  //                 cost_head_2_code: item.cost_head_2_code,
  //                 cost_head_3_code: item.cost_head_3_code,
  //                 cost_head_4_code: item.cost_head_4_code,
  //                 cost_head_5_code: item.cost_head_5_code
  //             };
  //         });

  //         // Adjust last item for rounding
  //         const validItems = this.model.items.filter((i: any) => i.item_id && i.item_id !== '');
  //         if (validItems.length > 0) {
  //             let actualTotalDiscount = validItems.reduce((sum: number, item: any) => sum + (parseFloat(item.discount) || 0), 0);
  //             const roundingDiff = totalDiscountAmount - actualTotalDiscount;
  //             if (Math.abs(roundingDiff) > 0.01) {
  //                 const lastItem = validItems[validItems.length - 1];
  //                 const adjustedDiscount = Math.round((parseFloat(lastItem.discount) + roundingDiff) * 100) / 100;
  //                 const mrpPrice = parseFloat(lastItem.mrp_unit_price) || 0;
  //                 const qty = parseFloat(lastItem.quantity) || 0;
  //                 const itemMRP = mrpPrice * qty;

  //                 lastItem.discount = adjustedDiscount;
  //                 lastItem.discount_amount = adjustedDiscount;
  //                 lastItem.discount_percent = itemMRP > 0 ? Math.round((adjustedDiscount / itemMRP) * 10000) / 100 : 0;
  //                 const soldPrice = Math.round(Math.max((mrpPrice - (adjustedDiscount / qty)), 0) * 1000) / 1000;
  //                 lastItem.sold_price = soldPrice;
  //                 lastItem.total_after_discount = Math.round((qty * soldPrice) * 100) / 100;
  //                 lastItem.sub_total = lastItem.total_after_discount;
  //                 lastItem.total = lastItem.total_after_discount;
  //             }
  //         }

  //         // ========== ✅ RECALCULATE FOOTER TOTALS ==========
  //         // Calculate sub_total (Total MRP)
  //         let calculatedSubTotal = this.model.items.reduce((sum: number, item: any) => {
  //             if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //             const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
  //             const quantity = parseFloat(item.quantity) || 0;
  //             return sum + (mrpPrice * quantity);
  //         }, 0);
  //         this.model.sub_total = parseFloat(calculatedSubTotal.toFixed(2));

  //         // Calculate discount from items
  //         let calculatedDiscount = this.model.items.reduce((sum: number, item: any) => {
  //             if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
  //             return sum + (parseFloat(item.discount) || 0);
  //         }, 0);
  //         this.model.discount = parseFloat(calculatedDiscount.toFixed(2));
  //         this.model.discount_percent = parseFloat(discountPercent.toFixed(2));

  //         // Calculate gross amount
  //         this.model.gross_amount = parseFloat((calculatedSubTotal - calculatedDiscount).toFixed(2));

  //         // Calculate tax based on tax rate
  //         let taxAmount = 0;
  //         if (taxRateFromSource > 0 && this.model.gross_amount > 0) {
  //             taxAmount = (this.model.gross_amount * taxRateFromSource) / 100;
  //         }
  //         this.model.tax = parseFloat(taxAmount.toFixed(2));

  //         // Calculate total
  //         const freight = parseFloat(this.model.freight) || 0;
  //         const specialDiscount = parseFloat(this.model.special_discount) || 0;
  //         const roundOff = parseFloat(this.model.round_off) || 0;
  //         const downPayment = parseFloat(this.model.down_payment) || 0;
  //         let total = this.model.gross_amount - specialDiscount + freight + taxAmount + roundOff - downPayment;
  //         this.model.total = parseFloat(total.toFixed(2));

  //         // Set flag to prevent recalculation
  //         this._isCopiedFromDelivery = true;

  //         // Initialize warehouse stock
  //         this.initializeWarehouseStockForItems();

  //         this.model.remarks = `Based on Sales ${type == "delivery" ? "Delivery" : "Order"} ${document_no}.\n`;

  //         // Update grand total
  //         this.model = { ...this.model };

  //         console.log('✅ Final Invoice Footer Values:', {
  //             sub_total: this.model.sub_total,
  //             discount_percent: this.model.discount_percent,
  //             discount: this.model.discount,
  //             gross_amount: this.model.gross_amount,
  //             tax_rate: taxRateFromSource,
  //             tax: this.model.tax,
  //             total: this.model.total
  //         });
  //     });
  // }

  applyHeaderWarrantyToItems(): void {
    if (!this.model.items || this.model.items.length === 0) return;

    const motorWarranty = this.model.motor_warranty;
    const otherPartsWarranty = this.model.other_parts_warranty;
    const consumableWarranty = this.model.consumable_warranty;

    this.model.items.forEach((item: any) => {

      if (item.item_id && item.item_id !== '') {
        if (motorWarranty !== undefined && motorWarranty !== null) {
          item.motor_warranty = motorWarranty;
          this.onWarrantyHeaderChange(this.model.motor_warranty, 'motor')
        }
        if (otherPartsWarranty !== undefined && otherPartsWarranty !== null) {
          item.other_parts_warranty = otherPartsWarranty;
          this.onWarrantyHeaderChange(this.model.other_parts_warranty, 'other_parts')

        }
        if (consumableWarranty !== undefined && consumableWarranty !== null) {
          item.consumable_warranty = consumableWarranty;
        }
      }
    });
  }

  onHeaderWarrantyChange(): void {
     if (!this.canEdit) return;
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

  getFindItemData(item_id: any, type: any) {
    let url = "";
    let passParameter;
    if (type == "orders") {
      url = 'salesorder';
      passParameter = { orderId: item_id, type: 'invoice' };
    }
    else if (type == "delivery") {
      url = 'salesdelivery';
      passParameter = item_id;
    }

    this.apiService.post(url, passParameter).subscribe(data => {
      const parentData = data.parentData;
      const res = data.data;
      const document_no = type == "orders" ? parentData.order_no : parentData.delivery_no;

      // Set base type
      if (type == "orders") {
        this.base_type = "sales_orders";
        this.sales_order_id = parentData.id;
      } else if (type == "delivery") {
        this.base_type = "sales_delivery";
        this.sales_delivery_id = parentData.id;
      }

      // Set header fields
      this.model.location_id = parentData.location_id;
      this.model.contact_person_id = parentData.contact_person_id;
      this.model.customer_ref_no = parentData.customer_ref_no;
      this.model.service_call_no = parentData.service_call_no;
      this.model.payment_term_id = parentData.payment_term_id;
      this.model.due_date = parentData.due_date;
      this.model.branch_id = parentData.branch_id;
      this.model.branch_showroom_id = parentData.branch_showroom_id;
      this.model.narration = parentData.narration;
      this.model.sales_type = parentData.sales_type;
      this.model.project_name = parentData.project_name;
      this.model.bp_project_id = parentData.bp_project_id;
      this.model.bp_project = parentData.bp_project;
      this.model.sales_emp_id = parentData.sales_emp_id;

      // ========== ✅ PRESERVE PERCENTAGES AND TAX ==========
      // Get discount percentage - USE FULL PRECISION (no rounding)
      const discountPercent = parseFloat(parentData.discount_percent) || 0;
      this.model.discount_percent = discountPercent; // Keep full precision
      this.preservedDiscountPercent = discountPercent;

      // Get EXACT discount amount from source
      const exactTotalDiscount = parseFloat(parentData.discount) || 0;
      this.model.discount = exactTotalDiscount;

      // Get tax rate and tax value
      let taxRateFromSource = 0;
      let taxValueFromSource = parseFloat(parentData.tax) || 0;

      if (parentData.tax_rate_id !== null && parentData.tax_rate_id !== undefined) {
        const matchingRate = this.tax_rates_list?.find(t => t.id == parentData.tax_rate_id);
        if (matchingRate) {
          taxRateFromSource = matchingRate.rate;
        }
      } else if (parentData.tax && parentData.gross_amount && parseFloat(parentData.gross_amount) > 0) {
        const calculatedRate = (parseFloat(parentData.tax) / parseFloat(parentData.gross_amount)) * 100;
        const matchingRate = this.tax_rates_list?.find(t => Math.abs(t.rate - calculatedRate) < 0.5);
        if (matchingRate) {
          taxRateFromSource = matchingRate.rate;
        }
      }

      // ✅ IMPORTANT: If tax_rate_id is 0, preserve manual tax value
      if (parentData.tax_rate_id === 0 || parentData.tax_rate_id === '0') {
        this.selectedTaxRate = 0;
        this.model.tax = taxValueFromSource;
      } else {
        this.selectedTaxRate = taxRateFromSource;
      }

      // Set freight
      this.model.freight = parseFloat((parentData.freight || 0).toFixed(2));
      this.model.freight_tax_amount = parseFloat((parentData.freight_tax_amount || 0).toFixed(2));

      this.previousFreightTaxAmount = this.model.freight_tax_amount || 0;
      this.previousFreightAmount = this.model.freight || 0;

      this.model.motor_warranty = parentData.motor_warranty;
      this.model.other_parts_warranty = parentData.other_parts_warranty;
      this.model.consumable_warranty = parentData.consumable_warranty;

      // Set freight charges
      this.model.freight_charges = parentData.freight_charges;
      if (this.model.freight_charges) {
        this.model.freight_charges.forEach((item: any) => { item.id = ''; });
      }

      // Set advance payment
      this.model.advance_payment = parentData.advance_payment;
      this.model.down_payment = parentData.down_payment;

      if (res.length === 0) {
        this.alertService.showAlert('Warning', 'No open items available for selected document', 'warning');
      }

      const nilTaxCodeId = this.getNilTaxCodeId();

      // Calculate total MRP from items
      let totalMRP = 0;
      const itemsWithPrices = res.map((item: any) => {
        let quantity;
        if (type == "delivery") {
          quantity = item.invoiced_remaining_qty || item.remaining_qty || item.quantity;
        } else {
          quantity = item.remaining_qty || item.quantity;
        }
        quantity = parseFloat(quantity) || 1;
        const mrpPrice = parseFloat(item.mrp_unit_price) || parseFloat(item.unit_price) || 0;
        const itemMRP = mrpPrice * quantity;
        totalMRP += itemMRP;
        return { ...item, quantity, mrpPrice, itemMRP };
      });

      // ========== ✅ DISTRIBUTE EXACT DISCOUNT AMOUNT ==========
      let distributedTotal = 0;
      const mappedItems = itemsWithPrices.map((item: any, mapIndex: number) => {
        const quantity = item.quantity;
        const mrpPrice = item.mrpPrice;
        const itemMRP = item.itemMRP;

        let itemDiscountAmount = 0;
        let itemDiscountPercent = 0;

        if (totalMRP > 0 && itemMRP > 0) {
          const rawDiscount = (itemMRP / totalMRP) * exactTotalDiscount;
          itemDiscountAmount = Math.round(rawDiscount * 100) / 100;
          itemDiscountPercent = (itemDiscountAmount / itemMRP) * 100;
          itemDiscountPercent = Math.round(itemDiscountPercent * 10000) / 10000;
        }

        const rawSoldPrice = mrpPrice - (itemDiscountAmount / quantity);
        const soldPrice = Math.round(Math.max(rawSoldPrice, 0) * 1000) / 1000;
        const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;

        distributedTotal += itemDiscountAmount;

        let warehouseId = item.warehouse_id;
        if (!warehouseId && item.warehouse_stocks?.length > 0) {
          warehouseId = item.warehouse_stocks[0].warehouse_id;
        }

        let motorWarrantyEndDate: string | null = null;
        let otherPartsWarrantyEndDate: string | null = null;


        if (item.motor_warranty) {
          motorWarrantyEndDate = this.calculateWarrantyEndDate(item.motor_warranty);
        }


        if (item.other_parts_warranty) {
          otherPartsWarrantyEndDate = this.calculateWarrantyEndDate(item.other_parts_warranty);
        }

        return {
          ...item,
          base_type: this.base_type,
          base_id: type == "delivery" ? item.delivery_id : item.order_id,
          base_line_id: item.id,
          id: '',
          quantity: quantity,
          order_status: (item.invoiced_remaining_qty == item.quantity || item.remaining_qty == item.quantity) ? 2 : 1,
          order_quantity: type == "delivery" ? (item.invoiced_remaining_qty || item.quantity) : (item.remaining_qty || item.quantity),
          item_id: item.item_id,
          unit_price: mrpPrice,
          mrp_unit_price: mrpPrice,
          selling_price: item.selling_price,
          approval_price: item.approval_price,
          dealer_price: item.dealer_price,
          sold_price: soldPrice,
          discount: itemDiscountAmount,
          discount_percent: itemDiscountPercent,
          discount_amount: itemDiscountAmount,
          total_after_discount: totalAfterDiscount,
          tax_code: nilTaxCodeId,
          tax_rate: '0',
          tax_amount: 0,
          total: totalAfterDiscount,
          sub_total: totalAfterDiscount,
          warehouse_id: warehouseId,
          selected_warehouse_stock: 0,
          selected_warehouse_name: '',
          stock_available: item.stock_available || 0,
          warehouse_stocks: item.warehouse_stocks || [],
          manage_itemby_id: item.manage_itemby_id,
          item_name: item.item_name,
          item_no: item.item_no,
          remarks: item.remarks || '',
          cost_center_id: item.cost_center_id,
          is_copied_from_source: true,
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
          motor_warranty_period_end_date: motorWarrantyEndDate,
          other_parts_warranty_period_end_date: otherPartsWarrantyEndDate
        };
      });

      // ✅ Adjust last item for rounding
      if (mappedItems.length > 0) {
        let actualTotalDiscount = mappedItems.reduce((sum, item) => sum + (parseFloat(item.discount) || 0), 0);
        const roundingDiff = exactTotalDiscount - actualTotalDiscount;
        if (Math.abs(roundingDiff) > 0.01) {
          const lastItem = mappedItems[mappedItems.length - 1];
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

      this.model.items = mappedItems;

      // ========== ✅ RECALCULATE FOOTER TOTALS ==========
      // Calculate sub_total (Total MRP)
      let calculatedSubTotal = this.model.items.reduce((sum: number, item: any) => {
        if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
        const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
        const quantity = parseFloat(item.quantity) || 0;
        return sum + (mrpPrice * quantity);
      }, 0);
      this.model.sub_total = parseFloat(calculatedSubTotal.toFixed(2));

      // Calculate discount from items
      let calculatedDiscount = this.model.items.reduce((sum: number, item: any) => {
        if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
        return sum + (parseFloat(item.discount) || 0);
      }, 0);
      this.model.discount = parseFloat(calculatedDiscount.toFixed(2));

      // Derive the percent from the SAME items sum used for the amount above,
      // instead of trusting the source document's header percent directly —
      // the two must never be allowed to disagree, or the footer will show
      // a % that doesn't match what's actually distributed across the grid.
      this.model.discount_percent = calculatedSubTotal > 0
        ? parseFloat(((calculatedDiscount / calculatedSubTotal) * 100).toFixed(4))
        : 0;
      this.preservedDiscountPercent = this.model.discount_percent;

      // Calculate gross amount
      this.model.gross_amount = parseFloat((calculatedSubTotal - calculatedDiscount).toFixed(2));

      // ✅ TAX - Preserve manual tax if tax_rate_id is 0
      let taxAmount = 0;
      if (this.selectedTaxRate === 0 && taxValueFromSource > 0) {
        taxAmount = taxValueFromSource;
        this.model.tax = parseFloat(taxAmount.toFixed(2));
      } else if (this.selectedTaxRate > 0 && this.model.gross_amount > 0) {
        taxAmount = (this.model.gross_amount * this.selectedTaxRate) / 100;
        this.model.tax = parseFloat(taxAmount.toFixed(2));
      } else {
        taxAmount = parseFloat(this.model.tax) || 0;
      }

      // Calculate total
      const freight = parseFloat(this.model.freight) || 0;
      const specialDiscount = parseFloat(this.model.special_discount) || 0;
      const roundOff = parseFloat(this.model.round_off) || 0;
      const downPayment = parseFloat(this.model.down_payment) || 0;
      let total = this.model.gross_amount - specialDiscount + freight + taxAmount + roundOff - downPayment;
      this.model.total = parseFloat(total.toFixed(2));

      // Set flag to prevent recalculation
      this._isCopiedFromDelivery = true;

      // Initialize warehouse stock
      this.initializeWarehouseStockForItems();

      this.model.remarks = `Based on Sales ${type == "delivery" ? "Delivery" : "Order"} ${document_no}.\n`;

      // Update grand total
      this.model = { ...this.model };

      // Re-check the copied-in customer for a missing AR account / Sales Employee
      this.checkCustomerMasterFields(this.model.customer, this.model.customer?.name || this.model.name);

      console.log('✅ Final Invoice Footer Values:', {
        sub_total: this.model.sub_total,
        discount_percent: this.model.discount_percent,
        discount: this.model.discount,
        gross_amount: this.model.gross_amount,
        tax_rate: this.selectedTaxRate,
        tax: this.model.tax,
        total: this.model.total
      });
    });
  }
  // ==================== UTILITY METHODS ====================

 getUOMName(uom_code: any, item?: any): string {
  const uom = this.uom_group_list?.find((u: any) => u.id == uom_code);
  if (uom) return uom.name;
  if (uom_code && isNaN(Number(uom_code))) return uom_code.toString();
  if (item?.uom_name) return item.uom_name;
  return '';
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
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_invoice', this.model);
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    if (this.viewMode) return; 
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
      case 'edit':
        break;
      case 'delete':
        break;
      case 'cancel':
        if (this.model.id) {
          this.modalService.cancelEntryWithReason(this, "spareinvoice", this.model.id, (updatedList) => {
            this.masterService.setSinvoiceDataList(updatedList);
            this.getItemData(this.model.id);
          });
        }
        break;
      case 'close':
        if (this.model.id) {
          this.modalService.closeEntry(this, "spareinvoice", this.model.id, (updatedList) => {
            this.masterService.setSinvoiceDataList(updatedList);
          });
        }
        break;
      case 'viewReport':
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("spare_invoice", this.model.id, "service");
        break;
      case 'batch_serialno':
        let parent_id = this.model.invoice_no;
        if (item.manage_itemby_id == 1) {
        }
        else if (item.manage_itemby_id == 2) {
          const serialnoSetupItems = this.model.items
            .filter(item => item.manage_itemby_id == 2)
            .map(item => item.serialno_setup);
          if (serialnoSetupItems.length > 0) {
            const updatedItems = serialnoSetupItems.map(item => ({
              ...item,
              doc_no: parent_id,
              is_selected: false
            }));
            const findindex = updatedItems.findIndex(rowitem => rowitem.remaining_created !== 0);
            if (findindex !== -1) {
              updatedItems[findindex].is_selected = true;
            }
            const totalRemainingCreated = updatedItems.reduce(
              (sum, item) => sum + (item.remaining_created || 0),
              0
            );
            if (totalRemainingCreated > 0) {
              this.openSerialNoSetupModal(updatedItems, parent_id);
            }
          }
        }
        else if (item.manage_itemby_id == 3) {
          const batchesSetupItems = this.model.items
            .filter(item => item.manage_itemby_id == 3)
            .map(item => item.batches_setup);
          if (batchesSetupItems.length > 0) {
            const updatedBatchItems = batchesSetupItems.map(item => ({
              ...item,
              doc_no: parent_id,
              is_selected: false
            }));
            updatedBatchItems[0].is_selected = true;
            const totalRemainingCreated = updatedBatchItems.reduce((sum, item) => sum + item.remaining_created, 0);
            if (totalRemainingCreated > 0) {
              this.openBatchesSetupModal(updatedBatchItems, parent_id);
            }
          }
        }
        break;
    }
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("spare_invoice", this.model.id, "service");
  }

  viewLogs(): void {
    this.modalService.viewDocumentLog('spareinvoice', this.model.id);
  }

  delete(item: any): void {
    console.log('Delete action for item:', item);
  }

  // ==================== CRUD OPERATIONS ====================

  findRecord() {
    this.title = "View Sales Invoice";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'spareinvoice');
  }

  addNewRecord() {
    this.title = "Add Sales Invoice";
    this.iconButtonService.addNewRecord('spareinvoice', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Sales Invoice";
    this.iconButtonService.previousRecord(this.model.id, 'spareinvoice');
  }

  nextRecord() {
    this.title = "View Sales Invoice";
    this.iconButtonService.nextRecord(this.model.id, 'spareinvoice');
  }

  firstRecord() {
    this.title = "View Sales Invoice";
    this.iconButtonService.firstRecord('spareinvoice', this.model.id);
  }

  async lastRecord() {
    this.title = "View Sales Invoice";
    await this.iconButtonService.lastRecord(this.model.id, 'spareinvoice');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'spareinvoice');
  }

  async duplicateRecord() {
    this.title = "Add Sales Invoice";
    await this.iconButtonService.duplicateRecord('spareinvoice', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordSalesInvoice(this.model, 'spareinvoice');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'sales_invoice');
  }

  onEnterKeyPressed(event: Event) {
    if (this.viewMode) return;
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'spareinvoice');
    this.model.sub_total = this.formatNumber(this.model.sub_total);
    this.model.discount = this.formatNumber(this.model.discount);
    this.model.tax = this.formatNumber(this.model.tax);
    this.model.round_off = this.formatNumber(this.model.round_off);
    this.model.total = this.formatNumber(this.model.total);
    this.model.items.push({
      id: '',
      item_id: '',
      item_no: '',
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
      warehouse_stocks: [],
      selected_warehouse_stock: 0,
      selected_warehouse_name: '',
      sold_price: 0,
      total_after_discount: 0,
      tax_amount: 0,
      discount_percent: 0
    });
    this.isReadOnly = true;
  }

  ngOnDestroy() {
    this.model = null;
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  // onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
  //   const inputElement = event.target as HTMLInputElement;
  //   if (event.key === 'Tab' && inputElement.value.trim() === '') {
  //     event.preventDefault();
  //     this.openAddModal(modelType, index)
  //   }
  // }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    // ✅ added: dropdown navigation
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

    // existing logic — unchanged
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index)
    }
  }

  checkQuantity(item: any, index: number, quantityInput: any) {
    this._loadedInvoiceDiscount = null;
    this._isCopiedFromDelivery = false;
    const enteredQuantity = parseFloat(quantityInput.value) || 0;

    if (enteredQuantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => {
          quantityInput.focus();
        });
      quantityInput.value = 1;
      item.quantity = 1;
      this.calculateLineTotals(index);
      return;
    }

    const currentStock = parseFloat(item.stock_available) || 0;
    const minimumStock = parseFloat(item.i_minimum) || 0;
    const remainingStock = currentStock - enteredQuantity;

    if (remainingStock <= minimumStock && remainingStock >= 0) {
      this.showStockAlert(item, currentStock, enteredQuantity, remainingStock, minimumStock);
    }

    item.quantity = enteredQuantity;
    this.calculateLineTotals(index);
  }

  async showOutOfStockAlert(item: any, currentStock: number, enteredQuantity: number) {
    const alertMessage =
      `Insufficient Stock for ${item.item_name} (${item.item_no})!\n\n` +
      `• Available Stock: ${currentStock}\n` +
      `• Order Quantity: ${enteredQuantity}\n` +
      `• Shortage: ${enteredQuantity - currentStock}\n\n` +
      `Please reduce the quantity or restock the item.`;
    await this.alertService.showAlert('Insufficient Stock', alertMessage, 'error');
    item.total = this.calculateTotal(item);
    this.updateGrandTotal();
  }

  async showStockAlert(item: any, currentStock: number, enteredQuantity: number, remainingStock: number, minimumStock: number) {
    let alertType: 'warning' | 'error' = 'warning';
    let alertTitle = 'Stock Alert';
    let alertMessage = '';

    if (remainingStock <= 0) {
      alertType = 'error';
      alertTitle = 'Stock Depletion Alert';
      alertMessage =
        `CRITICAL: ${item.item_name} (${item.item_no}) will be OUT OF STOCK!\n\n` +
        `• Current Stock: ${currentStock}\n` +
        `• Order Quantity: ${enteredQuantity}\n` +
        `• Remaining Stock: ${remainingStock}\n` +
        `• Minimum Level: ${minimumStock}`;
    } else if (remainingStock <= minimumStock * 0.5) {
      alertType = 'error';
      alertTitle = 'Critical Stock Alert';
      alertMessage =
        `CRITICAL: ${item.item_name} (${item.item_no}) stock will be very low!\n\n` +
        `• Current Stock: ${currentStock}\n` +
        `• Order Quantity: ${enteredQuantity}\n` +
        `• Remaining Stock: ${remainingStock}\n` +
        `• Minimum Level: ${minimumStock}`;
    } else {
      alertMessage =
        `Stock Alert for ${item.item_name} (${item.item_no})\n\n` +
        `• Current Stock: ${currentStock}\n` +
        `• Order Quantity: ${enteredQuantity}\n` +
        `• Remaining Stock: ${remainingStock}\n` +
        `• Minimum Level: ${minimumStock}\n\n` +
        `Stock will be near minimum level after this order.`;
    }
    await this.alertService.showAlert(alertTitle, alertMessage, alertType);
  }

  isLowStock(item: any): boolean {
    if (!item || !item.stock_available || !item.i_minimum) return false;
    const currentStock = parseFloat(item.stock_available) || 0;
    const minimumStock = parseFloat(item.i_minimum) || 0;
    const enteredQuantity = parseFloat(item.quantity) || 0;
    const remainingStock = currentStock - enteredQuantity;
    return remainingStock <= minimumStock && remainingStock > 0;
  }

  isOutOfStock(item: any): boolean {
    if (!item || !item.stock_available) return false;
    const currentStock = parseFloat(item.stock_available) || 0;
    const enteredQuantity = parseFloat(item.quantity) || 0;
    return enteredQuantity > currentStock;
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
    }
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

    const discountPercent = parseFloat(this.model.discount_percent) || this.preservedDiscountPercent || 0;

    let totalMRP = validItems.reduce((sum: number, item: any) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);

    const totalDiscount = (totalMRP * discountPercent) / 100;
    this.model.discount = parseFloat(totalDiscount.toFixed(2));

    let distributedTotal = 0;
    let lastIndex = -1;

    validItems.forEach((item: any, index: number) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      const itemMRP = mrpPrice * quantity;

      if (itemMRP > 0) {
        lastIndex = index;
        let itemDiscount = (itemMRP / totalMRP) * totalDiscount;
        itemDiscount = Math.round(itemDiscount * 100) / 100;

        const soldPrice = Math.round(Math.max((mrpPrice - (itemDiscount / quantity)), 0) * 1000) / 1000;
        const totalAfterDiscount = Math.round((quantity * soldPrice) * 100) / 100;

        item.discount = itemDiscount;
        item.discount_amount = itemDiscount;
        item.discount_percent = itemMRP > 0 ? Math.round(((itemDiscount / itemMRP) * 100) * 100) / 100 : 0;
        item.sold_price = soldPrice;
        item.total_after_discount = totalAfterDiscount;
        item.sub_total = totalAfterDiscount;
        item.total = totalAfterDiscount;
        item.tax_amount = 0;

        distributedTotal += itemDiscount;
      }
    });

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
   * Used whenever an item-level discount edit, delete, or restore happens,
   * so manually-adjusted per-line discounts are never redistributed to
   * other rows.
   */
  private resumFooterDiscountFromItems(): void {
    const validItems = this.model.items.filter((item: any) =>
      item.item_id && item.item_id !== '' && !item.is_deleted
    );

    if (validItems.length === 0) {
      this.model.discount = 0;
      this.model.discount_percent = 0;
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

    this.model.discount = parseFloat(totalDiscount.toFixed(2));
    this.model.discount_percent = totalMRP > 0
      ? parseFloat(((totalDiscount / totalMRP) * 100).toFixed(4))
      : 0;
    this.preservedDiscountPercent = this.model.discount_percent;
  }
  deleteItem(item: any, index: number): void {
    if (!this.canEdit) return;
    this.modalService.deleteItem(this, 'spareinvoice', item.id, index);
  }



  viewDocument(journal_id: any) {
    this.modalService.viewDocument('Journal Entry', journal_id);
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
  }

  formatNumberOnBlur(event: FocusEvent, field: string) {
    const input = event.target as HTMLInputElement;
    const rawValue = input.value.replace(/[^0-9.]/g, '');
    this[field] = rawValue;
    input.value = this.numberFormatPipe.transform(rawValue);
  }

  unformatNumberOnFocus(event: FocusEvent) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9.]/g, '');
  }

  calculateDiscountAmount(item: any) {
    const sub_total = parseFloat(item.sub_total) || 0;
    const discount_percent = parseFloat(item.discount_percent) || 0;
    let discount_amount = 0;
    if (sub_total > 0 && discount_percent > 0) {
      discount_amount = (sub_total * discount_percent) / 100;
    }
    return discount_amount;
  }

  calculateDiscountPercent(item: any) {
    const sub_total = parseFloat(item.sub_total) || 0;
    const dicount_amount = parseFloat(item.discount) || 0;
    let discount_percent = 0;
    if (sub_total > 0) {
      item.discount_percent = (dicount_amount / sub_total) * 100;
    }
    return discount_percent;
  }

  changeDiscount(type: any) {
    if (this.isApplyingFooterDiscount) return;
    // Use the new footer discount distribution
    this.onFooterDiscountChange(type);
  }

  get activeItems() {
    const active = this.model.items?.filter(i => !i.is_deleted) || [];
    const hasEmptyRow = active.some(item => !item.item_id || item.item_id === '');
    if (!hasEmptyRow) {
      active.push({
        id: '',
        item_id: '',
        item_no: '',
        quantity: '',
        unit_price: '',
        cog_distr_rule: '',
        discount: 0.00,
        distr_rule: '',
        tax_code: this.default_tax_code,
        total: '',
        uom_code: '',
        remarks: '',
        cost_center_id: '',
        quotation_quantity: '',
        is_deleted: false,
        base_type: '',
        warehouse_stocks: [],
        selected_warehouse_stock: 0,
        selected_warehouse_name: '',
        sold_price: 0,
        total_after_discount: 0,
        tax_amount: 0,
        discount_percent: 0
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

  // getExchangeRate() {
  //   this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.invoice_date)
  //     .subscribe(exchange_rate => {
  //       this.model.exchange_rate = exchange_rate;
  //     });
  // }
  private exchangeRateInFlightKey: string | null = null;

  getExchangeRate() {
    const requestKey = `${this.model.currency_id}_${this.model.invoice_date}`;
    if (this.exchangeRateInFlightKey === requestKey) return; // a lookup for this exact currency+date is already running — don't fire a second one
    this.exchangeRateInFlightKey = requestKey;

    const requestId = ++this.exchangeRateRequestId;
    this.exchangeRateService.getConvertRate(
      this.model.currency_id,
      this.model.invoice_date,
      () => {
        this.exchangeRateInFlightKey = null;
        this.getExchangeRate(); // re-fetch once a new rate is saved via the modal
      }
    ).subscribe({
      next: (rate) => {
        this.exchangeRateInFlightKey = null;
        if (requestId !== this.exchangeRateRequestId) return;
        this.model.exchange_rate = rate;
      },
      error: () => {
        this.exchangeRateInFlightKey = null;
      }
    });
  }

  changeCurrencyType(currency_type: any) {
    let currency_id = 0;
    if (currency_type == "BP Currency") {
      currency_id = this.bp_currency_id;
    }
    else if (currency_type == "Local Currency") {
      let local_currency = this.userService.getLocalCurrency();
      currency_id = local_currency.id;
    }
    this.model.currency_id = currency_id;
  }

  openCostProfitModal(type: string, cost_head_id: any, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "cost_profit_center") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindCostProfitCenterComponent, modalOptions);
      modalRef.componentInstance.cost_head_id = cost_head_id;
      modalRef.componentInstance.method_type = 'costprofit_distribution';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.items[index][this.getCostHeadKey(cost_head_id)] = item.id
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
    if (!this.model.payment_term_id) {
      return;
    }

    const selectedPaymentTerm = this.payment_terms_list.find(term => term.id == this.model.payment_term_id);
    if (!selectedPaymentTerm || selectedPaymentTerm.no_of_days === undefined) {
      return;
    }

    let baseDate;

    switch (selectedPaymentTerm.due_date_based_on) {
      case 'Document Date':
        if (!this.model.invoice_date) {
          return;
        }
        baseDate = new Date(this.model.invoice_date);
        break;
      case 'Posting Date':
        if (!this.model.posting_date) {
          baseDate = this.model.invoice_date ? new Date(this.model.invoice_date) : new Date();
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
    } else {
      dueDate.setDate(baseDate.getDate() + selectedPaymentTerm.no_of_days);
    }

    this.model.due_date = dueDate.toISOString().split('T')[0];
  }

  onDocumentDateChange() {
    if (this.model.payment_term_id) {
      this.calculateDueDate();
    }

    const localCurrencyId = this.getDefaultCurrencyId();
    if (this.model.currency_id && localCurrencyId && +this.model.currency_id === +localCurrencyId) {
      this.model.exchange_rate = 1;
      return;
    }
    if (this.model.currency_id && this.model.invoice_date) this.getExchangeRate();
  }

  // ==================== BATCH/SERIAL MODALS ====================

  openSerialNoSetupModal(ids: any[], parent_id: string) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: "xl"
    };
    const modalRef = this.mService.open(SerialnoSelectionComponent, modalOptions);
    modalRef.componentInstance.itemId = ids;
    modalRef.componentInstance.parent_id = parent_id;
    modalRef.componentInstance.updateItemBatchesSerialNo.subscribe((serialnoitem: any) => {
      serialnoitem.forEach((rowitem: any) => {
        const index = this.model.items.findIndex((row: any) => row.unique_id === rowitem.unique_id);
        if (index !== -1) {
          this.model.items[index].serialno_setup = { ...rowitem };
        }
      });
    });
  }

  openBatchesSetupModal(ids: any[], parent_id: string) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: "xl"
    };
    const modalRef = this.mService.open(BatchesSelectionComponent, modalOptions);
    modalRef.componentInstance.itemId = ids;
    modalRef.componentInstance.parent_id = parent_id;
    modalRef.componentInstance.updateItemBatchesSerialNo.subscribe((batchitem: any) => {
      batchitem.forEach((rowitem: any) => {
        const index = this.model.items.findIndex((row: any) => row.unique_id === rowitem.unique_id);
        if (index !== -1) {
          this.model.items[index].batches_setup = { ...rowitem };
        }
      });
    });
  }

  private consumeCopyFromDeliveryQueryParam(): void {
    this.route.queryParams.subscribe(params => {
      const storageKey = params['copyFromDelivery'];
      if (storageKey) {
        const storedData = sessionStorage.getItem(storageKey);
        if (storedData) {
          try {
            const copyData = JSON.parse(storedData);
            if (copyData.data && copyData.source === 'sales_delivery') {
              setTimeout(() => {
                this.processCopiedDeliveryData(copyData.data);
              }, 500);
            }
            // Clean up
            sessionStorage.removeItem(storageKey);
          } catch (e) {
            console.error('Error parsing copy data:', e);
            this.alertService.showAlert('Error', 'Failed to copy data. Please try again.', 'error');
          }
        }
      }
    });
  }


  // private processCopiedDeliveryData(deliveryData: any): void {
  //     console.log('Processing copied delivery data:', deliveryData);
  //     this.model = {
  //         ...this.model,
  //         ...deliveryData,
  //         id: '',
  //         invoice_no: '',
  //         status: 'Open'
  //     };

  //     // ✅ PRESERVE EXACT VALUES FROM DELIVERY - DO NOT RECALCULATE
  //     // Keep the values as they were in the delivery
  //     // Just ensure proper formatting for display

  //     // ✅ Keep tax values exactly as from delivery
  //     if (this.model.tax) {
  //         this.model.tax = parseFloat(this.model.tax.toFixed(2));
  //     }
  //     if (this.model.gst_5 !== undefined && this.model.gst_5 !== null) {
  //         this.model.gst_5 = parseFloat(this.model.gst_5.toFixed(2));
  //     }
  //     if (this.model.gst_12 !== undefined && this.model.gst_12 !== null) {
  //         this.model.gst_12 = parseFloat(this.model.gst_12.toFixed(2));
  //     }
  //     if (this.model.gst_18 !== undefined && this.model.gst_18 !== null) {
  //         this.model.gst_18 = parseFloat(this.model.gst_18.toFixed(2));
  //     }

  //     // ✅ Keep all footer values exact
  //     this.model.sub_total = parseFloat((this.model.sub_total || 0).toFixed(2));
  //     this.model.discount = parseFloat((this.model.discount || 0).toFixed(2));
  //     this.model.discount_percent = parseFloat((this.model.discount_percent || 0).toFixed(2));
  //     this.model.freight = parseFloat((this.model.freight || 0).toFixed(2));
  //     this.model.freight_tax_amount = parseFloat((this.model.freight_tax_amount || 0).toFixed(2));
  //     this.model.special_discount = parseFloat((this.model.special_discount || 0).toFixed(2));
  //     this.model.special_discount_percent = parseFloat((this.model.special_discount_percent || 0).toFixed(2));
  //     this.model.round_off = parseFloat((this.model.round_off || 0).toFixed(2));
  //     this.model.total = parseFloat((this.model.total || 0).toFixed(2));
  //     this.model.gross_amount = parseFloat((this.model.gross_amount || 0).toFixed(2));

  //     // ✅ IMPORTANT: Set the flag to prevent recalculation
  //     this._isCopiedFromDelivery = true;

  //     if (!this.menuId || this.menuId === 0) {
  //         this.menuId = 40;
  //         console.log('Menu ID set to 40 in processCopiedDeliveryData');
  //     }

  //     this.model.items.forEach((item: any) => {
  //         if (item.base_type === 'sales_delivery' || item.base_type === 'sales_orders') {
  //             item.is_copied_from_source = true;
  //         }
  //         // ✅ Preserve item values exactly
  //         if (item.sold_price) {
  //             item.sold_price = parseFloat(item.sold_price.toFixed(3));
  //         }
  //         if (item.total_after_discount) {
  //             item.total_after_discount = parseFloat(item.total_after_discount.toFixed(2));
  //         }
  //         if (item.total) {
  //             item.total = parseFloat(item.total.toFixed(2));
  //         }
  //     });

  //     if (this.model.sales_emp_id && this.sales_emp_list) {
  //         const found = this.sales_emp_list.find((emp: any) => emp.id == this.model.sales_emp_id);
  //         if (found) {
  //             this.selectedSalesEmployee = found;
  //             this.sales_emp_display_name = found.name;
  //         }
  //     }

  //     if (this.model.customer_id && !this.model.customer) {
  //         this.loadCustomerDetails(this.model.customer_id);
  //     }

  //     this.initializeWarehouseStockForItems();
  //     this.getNextItem();

  //     // ✅ DO NOT recalculate totals - preserve from delivery
  //     // this.distributeFooterTaxToItems(); // ← REMOVE THIS LINE
  //     // this.updateGrandTotal(); // ← REMOVE OR MODIFY THIS

  //     // Instead, just update the display without recalculating
  //     this.model = { ...this.model };

  //     this.toastr.success(`Copied from Sales Delivery #${this.model.order_no || 'N/A'}`, 'Data Copied Successfully');
  // }

  private processCopiedDeliveryData(deliveryData: any): void {
    console.log('Processing copied delivery data:', deliveryData);
    this.model = {
      ...this.model,
      ...deliveryData,
      id: '',
      invoice_no: '',
      status: 'Open'
    };

    // ✅ PRESERVE EXACT VALUES FROM DELIVERY - DO NOT RECALCULATE
    // Keep the values as they were in the delivery
    // Just ensure proper formatting for display

    // ✅ Keep tax values exactly as from delivery
    if (this.model.tax) {
      this.model.tax = parseFloat(this.model.tax.toFixed(2));
    }
    if (this.model.gst_5 !== undefined && this.model.gst_5 !== null) {
      this.model.gst_5 = parseFloat(this.model.gst_5.toFixed(2));
    }
    if (this.model.gst_12 !== undefined && this.model.gst_12 !== null) {
      this.model.gst_12 = parseFloat(this.model.gst_12.toFixed(2));
    }
    if (this.model.gst_18 !== undefined && this.model.gst_18 !== null) {
      this.model.gst_18 = parseFloat(this.model.gst_18.toFixed(2));
    }

    // ✅ Keep all footer values exact
    this.model.sub_total = parseFloat((this.model.sub_total || 0).toFixed(2));
    this.model.discount = parseFloat((this.model.discount || 0).toFixed(2));
    this.model.discount_percent = parseFloat((this.model.discount_percent || 0).toFixed(2));
    this.model.freight = parseFloat((this.model.freight || 0).toFixed(2));
    this.model.freight_tax_amount = parseFloat((this.model.freight_tax_amount || 0).toFixed(2));
    this.model.special_discount = parseFloat((this.model.special_discount || 0).toFixed(2));
    this.model.special_discount_percent = parseFloat((this.model.special_discount_percent || 0).toFixed(2));
    this.model.round_off = parseFloat((this.model.round_off || 0).toFixed(2));
    this.model.total = parseFloat((this.model.total || 0).toFixed(2));
    this.model.gross_amount = parseFloat((this.model.gross_amount || 0).toFixed(2));

    // ✅ Store total without round off for later round off adjustments
    this.model.total_without_roundoff = parseFloat((this.model.total - this.model.round_off).toFixed(2));

    // ✅ IMPORTANT: Set the flag to prevent recalculation
    this._isCopiedFromDelivery = true;

    if (!this.menuId || this.menuId === 0) {
      this.menuId = 40;
      console.log('Menu ID set to 40 in processCopiedDeliveryData');
    }

    this.model.items.forEach((item: any) => {
      if (item.base_type === 'sales_delivery' || item.base_type === 'sales_orders') {
        item.is_copied_from_source = true;
      }
      // ✅ Preserve item values exactly
      if (item.sold_price) {
        item.sold_price = parseFloat(item.sold_price.toFixed(3));
      }
      if (item.total_after_discount) {
        item.total_after_discount = parseFloat(item.total_after_discount.toFixed(2));
      }
      if (item.total) {
        item.total = parseFloat(item.total.toFixed(2));
      }
    });

    if (this.model.sales_emp_id && this.sales_emp_list) {
      const found = this.sales_emp_list.find((emp: any) => emp.id == this.model.sales_emp_id);
      if (found) {
        this.selectedSalesEmployee = found;
        this.sales_emp_display_name = found.name;
      }
    }

    if (this.model.customer_id && !this.model.customer) {
      this.loadCustomerDetails(this.model.customer_id);
    } else if (this.model.customer) {
      // Customer data already came in with the copied delivery — check it now
      this.checkCustomerMasterFields(this.model.customer, this.model.customer?.name || this.model.name);
    }

    this.initializeWarehouseStockForItems();
    // this.getNextItem();

    // ✅ Calculate balance amount
    const paidAmount = parseFloat(this.model.paid_amount) || 0;
    this.model.balance_amount = parseFloat((this.model.total - paidAmount).toFixed(2));

    // Instead, just update the display without recalculating
    this.model = { ...this.model };

    this.toastr.success(`Copied from Sales Delivery #${this.model.order_no || 'N/A'}`, 'Data Copied Successfully');
  }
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
          this.model = { ...this.model };
          // Check the freshly-loaded customer for a missing AR account / Sales Employee
          this.checkCustomerMasterFields(this.model.customer, response.data.name);
        }
      },
      error: (error) => {
        console.error('Error loading customer details:', error);
      }
    });
  }

  private consumeCopyToInvoiceSeedIfAny(): void {
    const seed = this.masterService.getCopyToInvoiceSeed();
    if (seed && seed.sourceDeliveryId) {
      this.masterService.clearCopyToInvoiceSeed();
      this.loadDeliveryData(seed.sourceDeliveryId, seed.sourceDeliveryNo);
      return;
    }
    this.route.queryParams.subscribe(params => {
      const storageKey = params['copyFromDelivery'];
      if (storageKey) {
        const storedData = sessionStorage.getItem(storageKey);
        if (storedData) {
          try {
            const copyData = JSON.parse(storedData);
            if (copyData.data && copyData.source === 'sales_delivery') {
              setTimeout(() => {
                this.processCopiedDeliveryData(copyData.data);
                this.toastr.success(`Copied from Sales Delivery #${copyData.sourceDeliveryNo || 'N/A'}`, 'Data Copied');
              }, 500);
            }
            sessionStorage.removeItem(storageKey);
          } catch (e) {
            console.error('Error parsing copy data:', e);
          }
        }
      }
    });
  }

  // private loadDeliveryData(deliveryId: number, deliveryNo: string): void {
  //     this.apiService.post('salesdelivery', [deliveryId]).subscribe({
  //         next: (data: any) => {
  //             const parentData = data.parentData;
  //             const items = data.data;

  //             if (items && items.length > 0) {
  //                 const mappedItems = items.map((item: any) => {
  //                     const quantity = parseFloat(item.remaining_qty) || parseFloat(item.quantity) || 1;
  //                     const soldPrice = parseFloat(item.sold_price) || 
  //                                      parseFloat(item.total_after_discount) / quantity || 0;
  //                     const totalAfterDiscount = quantity * soldPrice;
  //                     const taxRate = parseFloat(this.getTaxRate(item.tax_code || this.default_tax_code)) || 0;
  //                     const taxAmount = (totalAfterDiscount * taxRate) / 100;

  //                     return {
  //                         ...item,
  //                         id: '',
  //                         quantity: quantity,
  //                         sold_price: soldPrice,
  //                         total_after_discount: totalAfterDiscount,
  //                         tax_amount: taxAmount,
  //                         total: totalAfterDiscount + taxAmount,
  //                         sub_total: totalAfterDiscount,
  //                         base_type: "sales_delivery",
  //                         base_id: parentData.id,
  //                         base_line_id: item.id
  //                     };
  //                 });

  //                 const deliveryData = {
  //                     customer_id: parentData.customer_id,
  //                     name: parentData.name,
  //                     customer: parentData.customer,
  //                     customer_order_no: parentData.customer_order_no || '',
  //                     customer_ref_no: parentData.customer_ref_no || '',
  //                     contact_person_id: parentData.contact_person_id,
  //                     delivery_id: parentData.id,
  //                     order_no: parentData.delivery_no,
  //                     invoice_date: parentData.delivery_date || new Date().toISOString().slice(0, 10),
  //                     posting_date: new Date().toISOString().slice(0, 10),
  //                     payment_term_id: parentData.payment_term_id,
  //                     due_date: parentData.due_date,
  //                     bp_project_id: parentData.bp_project_id,
  //                     bp_project: parentData.bp_project,
  //                     project_name: parentData.project_name || '',
  //                     sales_type: parentData.sales_type || 'Sales',
  //                     sales_emp_id: parentData.sales_emp_id,
  //                     branch_id: parentData.branch_id,
  //                     branch_showroom_id: parentData.branch_showroom_id,
  //                     narration: parentData.narration || '',
  //                     remarks: `Based on Sales Delivery ${parentData.delivery_no}.\n${parentData.remarks || ''}`,
  //                     sub_total: this.formatNumber(parentData.sub_total || 0),
  //                     discount_percent: parentData.discount_percent || 0,
  //                     discount: parentData.discount || 0,
  //                     gross_amount: this.formatNumber(parentData.gross_amount || 0),
  //                     freight: parentData.freight || 0,
  //                     freight_tax_amount: parentData.freight_tax_amount || 0,
  //                     freight_charges: parentData.freight_charges || [],
  //                     tax: parentData.tax || 0,
  //                     special_discount_percent: parentData.special_discount_percent || 0,
  //                     special_discount: parentData.special_discount || 0,
  //                     round_off: parentData.round_off || 0,
  //                     total: this.formatNumber(parentData.total || 0),
  //                     currency_id: parentData.currency_id,
  //                     currency_type: parentData.currency_type || 'Local Currency',
  //                     exchange_rate: parentData.exchange_rate || 1,
  //                     status: 'Open',
  //                     items: mappedItems,
  //                     attachments_list: parentData.attachments_list || [],
  //                     _copiedFromDelivery: true,
  //                     _sourceDeliveryId: parentData.id,
  //                     _sourceDeliveryNo: parentData.delivery_no
  //                 };

  //                 this.processCopiedDeliveryData(deliveryData);
  //                 this.toastr.success(`Copied from Sales Delivery #${deliveryNo}`, 'Data Copied');
  //             } else {
  //                 this.alertService.showAlert('Warning', 'No open items available for this delivery.', 'warning');
  //             }
  //         },
  //         error: (error) => {
  //             console.error('Error fetching delivery data:', error);
  //             this.alertService.showAlert('Error', 'Failed to load sales delivery data.', 'error');
  //         }
  //     });
  // }
  private loadDeliveryData(deliveryId: number, deliveryNo: string): void {
    this.apiService.post('salesdelivery', [deliveryId]).subscribe({
      next: (data: any) => {
        const parentData = data.parentData;
        const items = data.data;

        if (items && items.length > 0) {
          const mappedItems = items.map((item: any) => {
            const quantity = parseFloat(item.remaining_qty) || parseFloat(item.quantity) || 1;
            const soldPrice = parseFloat(item.sold_price) ||
              parseFloat(item.total_after_discount) / quantity || 0;
            const totalAfterDiscount = quantity * soldPrice;

            let motorWarrantyEndDate: string | null = null;
            let otherPartsWarrantyEndDate: string | null = null;

            if (item.motor_warranty) {
              motorWarrantyEndDate = this.calculateWarrantyEndDate(item.motor_warranty);
            }

            if (item.other_parts_warranty) {
              otherPartsWarrantyEndDate = this.calculateWarrantyEndDate(item.other_parts_warranty);
            }


            return {
              ...item,
              id: '',
              quantity: quantity,
              sold_price: parseFloat(soldPrice.toFixed(3)),
              total_after_discount: parseFloat(totalAfterDiscount.toFixed(2)),
              tax_amount: 0, // ✅ Tax is at footer level
              total: parseFloat(totalAfterDiscount.toFixed(2)),
              sub_total: parseFloat(totalAfterDiscount.toFixed(2)),
              base_type: "sales_delivery",
              base_id: parentData.id,
              base_line_id: item.id,
              // ✅ Ensure NIL tax code
              tax_code: this.getNilTaxCodeId(),
              tax_rate: '0',
              motor_warranty_period_end_date: motorWarrantyEndDate,
              other_parts_warranty_period_end_date: otherPartsWarrantyEndDate
            };
          });

          // ✅ PRESERVE EXACT FOOTER VALUES
          const deliveryData = {
            customer_id: parentData.customer_id,
            name: parentData.name,
            customer: parentData.customer,
            service_call_no: parentData.customer_order_no || '',
            customer_ref_no: parentData.customer_ref_no || '',
            contact_person_id: parentData.contact_person_id,
            delivery_id: parentData.id,
            order_no: parentData.delivery_no,
            invoice_date: parentData.delivery_date || new Date().toISOString().slice(0, 10),
            posting_date: new Date().toISOString().slice(0, 10),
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
            remarks: `Based on Sales Delivery ${parentData.delivery_no}.\n${parentData.remarks || ''}`,
            // ✅ PRESERVE EXACT VALUES - DON'T RECALCULATE
            sub_total: parseFloat((parentData.sub_total || 0).toFixed(2)),
            discount_percent: parseFloat((parentData.discount_percent || 0).toFixed(2)),
            discount: parseFloat((parentData.discount || 0).toFixed(2)),
            gross_amount: parseFloat((parentData.gross_amount || 0).toFixed(2)),
            freight: parseFloat((parentData.freight || 0).toFixed(2)),
            freight_tax_amount: parseFloat((parentData.freight_tax_amount || 0).toFixed(2)),
            freight_charges: parentData.freight_charges || [],
            tax: parseFloat((parentData.tax || 0).toFixed(2)),
            special_discount_percent: parseFloat((parentData.special_discount_percent || 0).toFixed(2)),
            special_discount: parseFloat((parentData.special_discount || 0).toFixed(2)),
            round_off: parseFloat((parentData.round_off || 0).toFixed(2)),
            total: parseFloat((parentData.total || 0).toFixed(2)),
            currency_id: parentData.currency_id,
            currency_type: parentData.currency_type || 'Local Currency',
            exchange_rate: parentData.exchange_rate || 1,
            motor_warranty: parentData.motor_warranty,
            other_parts_warranty: parentData.other_parts_warranty,
            consumable_warranty: parentData.consumable_warranty,
            status: 'Open',
            items: mappedItems,
            attachments_list: parentData.attachments_list || [],
            _copiedFromDelivery: true,
            _sourceDeliveryId: parentData.id,
            _sourceDeliveryNo: parentData.delivery_no
          };

          // ✅ Set the flag BEFORE processing
          this._isCopiedFromDelivery = true;
          this.processCopiedDeliveryData(deliveryData);
          this.toastr.success(`Copied from Sales Delivery #${deliveryNo}`, 'Data Copied');
        } else {
          this.alertService.showAlert('Warning', 'No open items available for this delivery.', 'warning');
        }
      },
      error: (error) => {
        console.error('Error fetching delivery data:', error);
        this.alertService.showAlert('Error', 'Failed to load sales delivery data.', 'error');
      }
    });
  }

  get totalMRP(): number {
    return this.activeItems
      .filter(item => item.item_id && !item.is_deleted)
      .reduce((sum, item) => sum + ((Number(item.mrp_unit_price) || 0) * (Number(item.quantity) || 0)), 0);
  }

  get totalDiscount(): number {
    return this.activeItems
      .filter(item => item.item_id && !item.is_deleted)
      .reduce((sum, item) => sum + (Number(item.discount) || 0), 0);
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

  // ==================== ITEM SEARCH DROPDOWN METHODS (added) ====================

  onItemSearch(event: any, index: number): void {
    const activeItems = this.activeItems;
    if (index >= activeItems.length) return;
    const activeItem = activeItems[index];
    if (!activeItem) return;

    const originalIndex = this.model.items.indexOf(activeItem);
    if (originalIndex === -1) return;

    const query = event.target.value?.trim().toLowerCase();
    const currentItem = this.model.items[originalIndex];

    if (currentItem.is_deleted) {
      this.resetItemData(currentItem);
      currentItem.is_deleted = false;
      this.model.items = [...this.model.items];
    }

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
      const uomTh = headerCells.find(th => th.textContent?.trim().startsWith('UoM'));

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

  private scrollHighlightedItemIntoView(): void {
    setTimeout(() => {
      const el = document.getElementById(`dropdown-item-${this.activeDropdownHighlightIndex}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }, 50);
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
    item.remarks = '';
    item.cost_center_id = null;
  }

  /**
   * Selects an item from the live search dropdown (Enter/click), fetches full
   * detail, and seeds discount from the preserved footer discount % — same
   * pattern as sales order / delivery. Does NOT replace openAddModal('items'),
   * which remains available via the search-icon button.
   */
  selectItemFromSearch(selectedItem: any, index: number): void {
    this.itemSearchResults[index] = [];
    this.activeDropdownIndex = -1;
    this.stopDropdownTracking();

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

          const nilTaxCodeId = this.getNilTaxCodeId();

          let uom_code_id = itemDetail.uom_group_id || itemDetail.uom_code || itemDetail.uom_id || '';
          if (uom_code_id === '' || uom_code_id === null || uom_code_id === 'null') {
            uom_code_id = itemDetail.uom_group_id?.toString() || '';
          }

          const totalStock = itemDetail.warehouse_stocks?.reduce((sum: number, stock: any) => {
            return sum + (parseFloat(stock.stock_available) || 0);
          }, 0) || 0;

          const quantity = 1;
          const mrpPrice = itemDetail.mrp_unit_price || itemDetail.unit_price || 0;

          // Preserve the footer discount % onto the new line (same as delivery/sales order)
          const discountPercent = parseFloat(this.model.discount_percent) || this.preservedDiscountPercent || 0;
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

          let defaultWarehouse = warehouseStocks.find((w: any) => w.is_default === 1) || warehouseStocks[0] || null;
          const selectedWarehouseId = defaultWarehouse ? defaultWarehouse.warehouse_id : null;
          const selectedStock = defaultWarehouse ? defaultWarehouse.stock_available || 0 : 0;
          const selectedName = defaultWarehouse ? defaultWarehouse.warehouse_name || '' : '';

          const item_new = {
            item_no: itemDetail.item_no || selectedItem.item_no || selectedItem.code,
            item_id: itemDetail.id,
            item_name: itemDetail.name,
            quantity: quantity,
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
            sub_total: totalAfterDiscount,
            tax_amount: 0,
            uom_code: uom_code_id,
            tax_code: nilTaxCodeId,
            tax_rate: '0',
            warehouse_id: selectedWarehouseId,
            warehouse_stocks: warehouseStocks,
            stock_available: totalStock,
            item_cost: itemDetail.item_cost || null,
            inventory_account_id: itemDetail?.inventory_account_id,
            revenue_account_id: itemDetail?.revenue_account_id,
            costofgoods_account_id: itemDetail?.costofgoods_account_id,
            accounts: itemDetail?.accounts,
            i_minimum: itemDetail?.i_minimum,
            remarks: '',
            base_type: '',
            item_type: itemDetail?.item_type,
            project_details: '',
            mailestone: '',
            cost_center_id: itemDetail?.cost_center_id,
            manage_itemby_id: itemDetail?.manage_itemby_id,
            selected_warehouse_stock: selectedStock,
            selected_warehouse_name: selectedName,
            is_deleted: false,
            id: this.model.items[originalIndex].id || ''
          };

          this.model.items[originalIndex] = item_new;

          this.resumFooterDiscountFromItems();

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

  trackByIndex(index: number, item: any): number {
    return index;
  }
}