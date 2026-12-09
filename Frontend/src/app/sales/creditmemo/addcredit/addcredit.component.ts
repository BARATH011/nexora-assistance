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
import { FindenquiryComponent } from '../../enquiry/findenquiry/findenquiry.component';
import { FindorderComponent } from '../../orders/findorder/findorder.component';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { Subscription, forkJoin } from 'rxjs';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { FindInvoiceComponent } from '../../ar-invoice/find-invoice/find-invoice.component';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { FindreturnComponent } from '../../returnrequest/findreturn/findreturn.component';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddreasonComponent } from 'src/app/masters/reasons/addreason/addreason.component';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
import { SelectSourceItemsComponent } from 'src/app/theme/shared/components/select-source-items/select-source-items/select-source-items.component';
@Component({
  selector: 'sales-addcredit',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './addcredit.component.html',
  styleUrl: './addcredit.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddcreditComponent {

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
    // {
    //   name: 'Word',
    //   onclickevent: () => void()
    // },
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
  fileUrl = DattaConfig.fileUrl;
  types = "sales_credit";
  reason_list: any = [];
  tax_rates_list: any[] = [
    { id: '0', name: 'GST', rate: 0 },
    { id: '5', name: 'GST 5%', rate: 5 },
    { id: '9', name: 'GST 9%', rate: 9 },
    { id: '12', name: 'GST 12%', rate: 12 },
    { id: '18', name: 'GST 18%', rate: 18 },
    { id: '28', name: 'GST 28%', rate: 28 }
  ];
  selectedTaxRate: number = 0;
  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '9', total: '', uom_code: '',
      sold_price: 0, discount_amount: 0, discount_percent: 0, mrp_unit_price: 0,
      warehouse_id: null, warehouse_stocks: [], selected_warehouse_stock: 0,
      selected_warehouse_name: '', stock_available: 0
    }]
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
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
  item_service_type_list: any = [{ id: 'Item', name: 'Item' }, { id: 'Service', name: 'Service' },]
    ;
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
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
  item_list: any;
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  is_disabled: boolean = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: string;
  enable_branch: any = false;
  //private menuId = 41; // The ID for this menu
  public userPermissions: any = {};
  default_tax_code: string;
  login_user: any;
  cost_heads_list: any = [];
  itemsToDelete: any[] = [];
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
  branchshowroom_list: any;
  private isLoadingStock: boolean = false;
  private stockCache: Map<string, number> = new Map();
  private isApplyingFooterDiscount: boolean = false;
  private exchangeRateRequestId = 0;
  private exchangeRateInFlightKey: string | null = null;
  itemSearchResults: any[][] = [];
  dropdownPosition = { top: 0, left: 0, width: 0 };
  activeDropdownIndex: number = -1;
  activeDropdownHighlightIndex: number = -1;
  private dropdownScrollHandler: (() => void) | null = null;
  _activeSearchInput: HTMLInputElement | null = null;
  private dropdownRafId: number | null = null;
  company_list: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: WarehousesComponent,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private loadingService: LoadingService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private exchangeRateService: ExchangeRateService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
  }

  ngOnInit() {

    this.initializeSubscription();
    //this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
    this.getReasonList();
  }


  ngOnChanges(changes: SimpleChanges) {
    // if (changes['model']) {
    //   this.formChanged = true;
    //   console.log('Model changed:', changes['model'].currentValue);
    // }
    if (changes['itemId'] || changes['itemId'] == undefined) {
      //this.handleItemIdChange()
      if (this.itemId != 0) this.setupEditMode(this.itemId)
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

  initializeRouteParams() {
    this.route.params.subscribe((params) => {
      this.itemId = params['id'] || '';
      this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
    });
  }


  handleItemIdChange() {
    this.itemId != 0 ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  setupAddMode() {

    this.is_disabled = false;
    //this.title = "Add Sales Credit Memo";
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;


    this.model = {
      id: '',
      status: 'Open',
      branch_id: this.default_branch_id,
      currency_type: 'BP Currency',
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '9', total: '', uom_code: '', remarks: '', base_type: '',
        sold_price: 0, discount_amount: 0, discount_percent: 0, mrp_unit_price: 0,
        warehouse_id: null, warehouse_stocks: [], selected_warehouse_stock: 0,
        selected_warehouse_name: '', stock_available: 0
      }]
    };
    this.selectedTaxRate = 0;
    let credit_date = this.current_date.toISOString().slice(0, 10);
    this.model.credit_date = credit_date;
    // this.model.posting_date = this.addOneMonth(this.current_date);
    this.model.posting_date = credit_date;
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    //this.title = "Edit Sales Credit Memo";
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

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_id != '');
    if (allItemsHaveIds) {
      const currentDiscountPercent = parseFloat(this.model.discount_percent) || 0;
      this.model.items.push({
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: '',
        discount: '', distr_rule: '', tax_code: '9', total: '', uom_code: '', remarks: '',
        cost_center_id: '', order_quantity: '',
        sold_price: 0, discount_amount: 0, discount_percent: currentDiscountPercent, mrp_unit_price: 0,
        warehouse_id: null, warehouse_stocks: [], selected_warehouse_stock: 0,
        selected_warehouse_name: '', stock_available: 0
      });
      if (currentDiscountPercent > 0) this.updateGrandTotal();
    }
  }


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
      let order_quantity = this.model.items[originalIndex]['order_quantity'];
      if (val >= order_quantity) {
        this.model.items[originalIndex]['order_status'] = 2;
      } else if (val < order_quantity) {
        this.model.items[originalIndex]['order_status'] = 1;
      }
      this.recalculateItemTotals(originalIndex);
      this.checkStockAvailability(originalIndex);
    } else if (field === 'warehouse_id') {
      if (val && this.model.items[originalIndex].item_id) {
        this.onWarehouseChange(event, originalIndex);
      }
    } else if (field === 'total_after_discount') {
      this.handleTotalAfterDiscountChange(originalIndex, val);
    }
    // 'remarks' and 'item_cost' just fall through — value already stored above
  }




  checkPrice(item: any, index: number, field: string): boolean {
    // Condition: Unit Price < Selling Price (not allowed)
    if (item.total < item.selling_price) {
      this.alertService.showAlert(
        'Unit Price',
        `Customer Price after discount (${item.total}) cannot be less than Selling Price (${item.selling_price})`,
        'warning'
      );
      return false; // Validation failed
    }
    return true; // Validation passed
  }

  handleDiscountPercentChange(index: number, discountPercent: any): void {
    const item = this.model.items[index];
    const discountPercentValue = parseFloat(discountPercent) || 0;

    console.log('Handling discount percent change:', discountPercentValue);

    // Validate discount percentage
    if (discountPercentValue < 0) {
      item.discount_percent = 0;
    } else if (discountPercentValue > 100) {
      item.discount_percent = 100;
    } else {
      item.discount_percent = discountPercentValue;
    }

    // Calculate discount amount based on percentage
    const subTotal = parseFloat(item.sub_total) || 0;
    if (subTotal > 0 && item.discount_percent > 0) {
      item.discount = (subTotal * item.discount_percent) / 100;
    } else {
      item.discount = 0;
    }

    console.log('After discount percent change - Discount:', item.discount, 'Subtotal:', subTotal);

    // Recalculate all line totals
    this.calculateLineTotals(index, false);
  }

  // New method to handle discount amount changes
  handleDiscountAmountChange(index: number, discountAmount: any): void {
    const item = this.model.items[index];
    const discountAmountValue = parseFloat(discountAmount) || 0;

    console.log('Handling discount amount change:', discountAmountValue);

    // Validate discount amount
    const subTotal = parseFloat(item.sub_total) || 0;
    if (discountAmountValue < 0) {
      item.discount = 0;
    } else if (discountAmountValue > subTotal) {
      item.discount = subTotal;
    } else {
      item.discount = discountAmountValue;
    }

    // Calculate discount percentage based on amount
    if (subTotal > 0 && item.discount > 0) {
      item.discount_percent = (item.discount / subTotal) * 100;
    } else {
      item.discount_percent = 0;
    }

    console.log('After discount amount change - Discount %:', item.discount_percent, 'Subtotal:', subTotal);

    // Recalculate all line totals
    this.calculateLineTotals(index, false);
  }

  // New comprehensive calculateLineTotals method
  // calculateLineTotals(index: number, preserveDiscountPercent: boolean = false): void {
  //   const item = this.model.items[index];

  //   // Calculate sub-total (quantity × unit_price)
  //   const quantity = parseFloat(item.quantity) || 0;
  //   const unitPrice = parseFloat(item.unit_price) || 0;
  //   item.sub_total = quantity * unitPrice;

  //   console.log('Calculating line totals - preserveDiscountPercent:', preserveDiscountPercent);
  //   console.log('Subtotal:', item.sub_total, 'Quantity:', quantity, 'Unit Price:', unitPrice);
  //   console.log('Current discount percent:', item.discount_percent, 'Current discount amount:', item.discount);

  //   // Handle discount calculations
  //   if (preserveDiscountPercent && item.discount_percent !== undefined && item.discount_percent !== null) {
  //     // Preserve the discount percentage and recalculate discount amount based on new sub-total
  //     const discountPercent = parseFloat(item.discount_percent) || 0;

  //     if (discountPercent > 0 && item.sub_total > 0) {
  //       // Recalculate discount amount based on preserved percentage and new sub-total
  //       item.discount = (item.sub_total * discountPercent) / 100;
  //       console.log('Preserved discount percent, recalculated discount amount:', item.discount);
  //     } else {
  //       item.discount = 0;
  //     }
  //   } else {
  //     // Normal discount synchronization (for when discount fields are directly changed)
  //     this.synchronizeDiscounts(item);
  //   }

  //   // Calculate total after discount
  //   item.total_after_discount = item.sub_total - (item.discount || 0);

  //   // Apply footer discount if any
  //   let finalTotal = item.total_after_discount;
  //   if (item.footer_discount) {
  //     finalTotal -= parseFloat(item.footer_discount) || 0;
  //   }

  //   // Calculate tax if applicable
  //   const taxRate = parseFloat(item.tax_rate) || 0;
  //   if (item.tax_code && taxRate > 0) {
  //     item.tax_amount = (finalTotal * taxRate) / 100;
  //     finalTotal += item.tax_amount;
  //   } else {
  //     item.tax_amount = 0;
  //   }

  //   // Set final total
  //   item.total = finalTotal;

  //   console.log(`Line totals for item ${index}:`, {
  //     sub_total: item.sub_total,
  //     discount_percent: item.discount_percent,
  //     discount: item.discount,
  //     total_after_discount: item.total_after_discount,
  //     footer_discount: item.footer_discount,
  //     tax_amount: item.tax_amount,
  //     final_total: item.total
  //   });

  //   // Update footer totals
  //   this.updateGrandTotal();
  // }

  // New method to synchronize discount percentage and amount
  synchronizeDiscounts(item: any): void {
    const subTotal = parseFloat(item.sub_total) || 0;
    const discountPercent = parseFloat(item.discount_percent) || 0;
    const discountAmount = parseFloat(item.discount) || 0;

    // If both are zero, no action needed
    if (discountPercent === 0 && discountAmount === 0) {
      return;
    }

    // If discount percentage is set but amount doesn't match, recalculate amount
    if (discountPercent > 0 && subTotal > 0) {
      const calculatedAmount = (subTotal * discountPercent) / 100;
      if (Math.abs(calculatedAmount - discountAmount) > 0.01) { // Allow for floating point precision
        item.discount = calculatedAmount;
        console.log('Synchronized discount amount from percentage:', calculatedAmount);
      }
    }

    // If discount amount is set but percentage doesn't match, recalculate percentage
    if (discountAmount > 0 && subTotal > 0) {
      const calculatedPercent = (discountAmount / subTotal) * 100;
      if (Math.abs(calculatedPercent - discountPercent) > 0.01) { // Allow for floating point precision
        item.discount_percent = calculatedPercent;
        console.log('Synchronized discount percent from amount:', calculatedPercent);
      }
    }
  }

  // Update your onchangeTaxcode method
  onchangeTaxcode(value: any, index: number, field: string) {
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);
    this.calculateLineTotals(index, true);
  }

  // Remove the old calculateTotal method and replace with this
  calculateTotal(item: any): number {
    // This is now handled by calculateLineTotals
    return item.total || 0;
  }
  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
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



  // onchangeTaxcode(value: any, index: number, field: string) {
  //   console.log('items:', value);
  //   this.model.items[index]['tax_rate'] = this.getTaxRate(value);

  //   console.log('items:', value);
  //   this.model.items[index].total = this.calculateTotal(this.model.items[index]);
  //   this.updateGrandTotal();
  // }

  // calculateTotal(item: any): number {
  //   const quantity = parseFloat(item.quantity) || 0;
  //   const unit_price = parseFloat(item.unit_price) || 0;
  //   const discount = parseFloat(item.discount) || 0;
  //   const tax_rate = parseFloat(item.tax_rate) || 0;
  //   let sub_total_amount = (quantity * unit_price);
  //   const tax_amount = sub_total_amount * tax_rate / 100;
  //   item.tax_amount = tax_amount;
  //   let total_amount = sub_total_amount - discount;
  //   return total_amount;
  // }

  updateGrandTotal(): void {
    if (this.isApplyingFooterDiscount) return;
    this.recalculateFooterTotals();
  }

  setNumberFormat(value: any, key: any): void {
    this.model[key] = this.formatNumber(value);
  }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(2);
      // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
    }
    return '';
  }

  addOneMonth(date: Date): string {
    const d = new Date(date);
    d.setMonth(d.getMonth() + 1);

    // Handle year increment if month addition crosses year boundary
    if (d.getMonth() !== (date.getMonth() + 1) % 12) {
      d.setDate(0);
    }

    return d.toISOString().slice(0, 10);
  }
  // checkboxChanged(){
  //   var it = this.getSelectedItems()
  //   console.log(it);
  // }

  // isAtLeastOneSelected(): boolean {
  //   return Object.values(this.model.item_listed).some(value => value === true);
  // }

  // // To get all selected items in an array
  // getSelectedItems(): string[] {
  //   return Object.keys(this.model.item_listed).filter(key => this.model.item_listed[key] === true);
  // }
  send() { this.ngForm.onSubmit(undefined); }
  saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;
    const itemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
      return;
    }


    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: this.model.branch_id, menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.credit_no = data.data;
          }
          else {
            this.model.credit_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('salescredit/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.credit_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('salescredit/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
          this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
          this.model.discount = this.formatNumber(this.model.discount || 0);
          this.model.tax = this.formatNumber(this.model.tax || 0);
          this.model.freight = this.formatNumber(this.model.freight || 0);
          this.model.round_off = this.formatNumber(this.model.round_off || 0);
          this.model.total = this.formatNumber(this.model.total || 0);
          this.addInput('');
          if (this.model.payment_term_id) {
            this.calculateDueDate();
          }
          this.initializeContextMenus()
        }
      );
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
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
          this.company_list = dataList?.company_list;
          this.userbranch_list = dataList?.userbranch_list;
          this.cost_heads_list = dataList?.cost_heads_list;
          this.branchshowroom_list = dataList?.branchshowroom_list;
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

    this.apiService.post('salescredit/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setScreditDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  // updateItem(model: any) {

  //   let itemId = model.id;
  //   this.apiService.post('salescredit/update/' + itemId, model)
  //     .subscribe(
  //       data => {
  //         if (data.status == "success") {
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setScreditDataList(data.data);
  //           this.back();
  //           //this.modalService.close();
  //           // this.activeModal.close();
  //         } else {
  //           this.toastr.error(data.message, 'Error');
  //         }
  //       });
  // }

  updateItem(model: any) {
    this.loadingService.show();
    let itemId = model.id;

    const updateData = {
      ...model,
      items_to_delete: this.itemsToDelete
    };

    this.apiService.post('salescredit/update/' + itemId, updateData)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {

            this.model.items = this.model.items.filter(item =>
              !item.is_deleted || !this.itemsToDelete.includes(item.id)
            );


            this.itemsToDelete = [];

            this.toastr.success(data.message, 'Success');
            this.masterService.setScreditDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating sales credit:', error);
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
    item = event.target.checked; // Update item.is_locked with the new checkbox value
  }
  updateExistingItemsTaxCode(): void {
    console.log("🔄 Updating existing items tax code...");
    console.log("Current tax_applicable:", this.model.tax_applicable);

    if (!this.model.items || this.model.items.length === 0) {
      console.log("No items to update");
      return;
    }

    // Determine the new tax code based on tax_applicable
    let newTaxCode = '';

    if (this.model.tax_applicable === 'No' || this.model.tax_applicable === false || this.model.tax_applicable === 'no') {
      // Find NIL/zero tax code
      const nilTax = this.tax_group_list?.find(t => {
        const rate = parseFloat(t.rate_percentage);
        return rate === 0;
      });
      newTaxCode = nilTax ? nilTax.id : '';
      console.log("✅ Setting NIL tax code:", newTaxCode);
    } else {
      // Use default sales tax code
      newTaxCode = this.default_tax_code || localStorage.getItem('default_tax_code') || '';
      console.log("✅ Setting default tax code:", newTaxCode);
    }

    if (!newTaxCode) {
      console.warn("⚠️ No tax code determined, skipping update");
      return;
    }

    // Update only items that have item_id (real items, not empty rows)
    let updatedCount = 0;
    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '') {
        const oldTaxCode = item.tax_code;
        item.tax_code = newTaxCode;
        item.tax_rate = this.getTaxRate(newTaxCode);

        // Recalculate the item totals
        // this.calculateTotal(item);

        updatedCount++;
        console.log(`📝 Updated item ${item.item_name}: ${oldTaxCode} → ${newTaxCode}`);
      }
    });

    console.log(`✅ Updated ${updatedCount} items`);

    // Update the grand total
    this.updateGrandTotal();
  }
  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "customer") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Customer";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        console.log("🔄 Customer selected:", item.name);
        console.log("Customer tax_applicable:", item.tax_applicable);

        // Store previous tax_applicable
        const previousTaxApplicable = this.model.tax_applicable;

        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.customer = item;
        this.model.customer_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.model.currency_id = item.currency_id;
        this.bp_currency_id = item.currency_id;
        this.model.sales_emp_id = item.sales_emp_id;
        this.model.tax_applicable = item.tax_applicable;

        console.log("Previous tax_applicable:", previousTaxApplicable);
        console.log("New tax_applicable:", this.model.tax_applicable);

        // ✅ Update existing items if tax_applicable changed
        if (previousTaxApplicable !== this.model.tax_applicable) {
          console.log("🔄 Tax applicability changed, updating existing items...");
          this.updateExistingItemsTaxCode();
        } else {
          console.log("ℹ️ Tax applicability unchanged, no update needed");
        }

        // this.getExchangeRate();
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "payment_terms") {
      const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    else if (type == "owner") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.owner = item;
        this.model.owner_id = item.id;
        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    }
    else if (type == "bp_project") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.bp_project = item;
        this.model.bp_project_id = item.id;

        modalRef.close();
      });
    }
    else if (type == "sales_emp") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(SalesempComponent, modalOptions);
    }
    else if (type == "items") {

      console.log("Opening items modal with current tax_applicable:", this.model.tax_applicable);

      // ✅ First, make sure existing items are updated with current tax_applicable
      this.updateExistingItemsTaxCode();

      // Then open modal for new items
      this.updateExistingItemsTaxCode();
      this.modalService.selectMultipleItems(this, 2, '', this.model.tax_applicable, {
        checkDuplicate: (itemId: number) => this.model.items.some(
          (item: any) => item.item_id === itemId && item.item_name && item.item_name !== ''
        ),
        showWarning: (message: string) => { this.toastr.warning(message, 'Warning'); }
      });

      // this.modalService.selectMultipleItems(this, 2);
      // modalOptions = {
      //   // backdrop: 'static',
      //   keyboard: false,
      //   size: 'lg'
      // };
      // modalRef = this.mService.open(FinditemComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 2; //sales item
      // modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      //   // Check if warehouse with the same id already exists in selected_whse
      //   //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      //   this.model.items[index].item_no = item.item_no;
      //   this.model.items[index].item_id = item.id;
      //   this.model.items[index].name = item.name;
      //   this.model.items[index].quantity = 1;
      //   this.model.items[index].unit_price = item.unit_price;
      //   this.model.items[index].tax_code = item.s_tax_group_id;
      //   this.model.items[index].discount = 0.00;
      //   this.model.items[index].item_no = item.item_no;
      //   this.model.items[index].total = this.calculateTotal(this.model.items[index]);

      //   this.updateGrandTotal();

      //   this.addInput('');

      //   modalRef.close();
      // });
    }
    else if (type == "orders") {
      modalRef = this.mService.open(FindorderComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.getFindItemData(item, 'orders')
      });
    }
    else if (type == "return") {
      modalRef = this.mService.open(FindreturnComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'return')
      });
    }
    else if (type == "invoice") {
      modalRef = this.mService.open(FindInvoiceComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'invoice')
      });
    }
    else if (type == "freight_charges") {
      console.log("this.model.freight_charges:", this.model.freight_charges)
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.module_type = 'sales';
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        console.log('freight charges:', item);
        // this.model.freight_charges = item;

        // let freight_amount = this.model.freight_charges.reduce((sum, item) => {
        //   const itemTotal = parseFloat(item.net_amount) || 0;
        //   console.log(`Item total: ${itemTotal}`);
        //   return sum + itemTotal;
        // }, 0);

        // this.model.freight = freight_amount;
        // this.updateGrandTotal();
        this.model.freight_charges = item.freight_charges;
        let freight_tax_amount = item.freight_tax_amount;
        let freight_amount = item.freight_amount;
        this.model.freight_tax_amount = freight_tax_amount;
        this.model.freight = this.formatNumber(freight_amount);
        this.updateGrandTotal();
      });
    }
    else if (type == "reason") {
      const modalRef = this.mService.open(AddreasonComponent, modalOptions); // Create AddReasonComponent
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.result.then(
        (result) => {

          this.getReasonList();
        },
        (reason) => {

          this.getReasonList();
        }
      );
    }
    // else if(type =="emp_status")
    // {
    //   modalRef = this.mService.open(EmpstatusComponent, modalOptions);
    // }

    //  modalRef.componentInstance.modalRef = modalRef;
  }

  getReasonList() {

    this.apiService.get('reason').subscribe(
      data => {
        this.reason_list = data.data;
        console.log("this.reason_list", this.reason_list);

      }
    );
  }


  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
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
    const defaultContact = this.model.customer.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }
  back() {
    //this.router.navigateByUrl('sales/credit');
    this.tabService.back('sales/credit', this.tabId);
  }

  // getFindItemData(item_id: any, type: any) {
  //   let url = "";
  //   if (type == "enquiry") {
  //     url = 'salesenquiry';
  //   }
  //   else if (type == "quotation") {
  //     url = 'salesquotation';
  //   }
  //   else if (type == "orders") {
  //     url = 'salesorder';
  //   }
  //   else if (type == "return") {
  //     url = 'salesreturnrequest';
  //   }
  //   else if (type == "invoice") {
  //     url = 'salesinvoice';
  //   }

  //   this.apiService.post(url, item_id)
  //     .subscribe(
  //       data => {
  //         let parentData = data.parentData;
  //         let res = data.data;
  //         let id = res.id;
  //         console.log("res:", res);
  //         delete res.id;
  //         let document_no;
  //         if (type == "enquiry") {
  //           delete res.enquiry_no;
  //           delete res.enquiry_date;
  //         }
  //         else if (type == "quotation") {
  //           delete res.quotaion_no;
  //           delete res.quotaion_date;
  //         }
  //         else if (type == "return") {
  //           document_no = parentData.return_no;
  //         }
  //         else if (type == "invoice") {
  //           document_no = parentData.invoice_no;
  //         }
  //         this.model.location_id = parentData.location_id;
  //         this.model.contact_person_id = parentData.contact_person_id;
  //         this.model.customer_ref_no = parentData.customer_ref_no;
  //         this.model.payment_term_id = parentData.payment_term_id;
  //         this.model.branch_id = parentData.branch_id;
  //         this.model.narration = parentData.narration;

  //         this.model.discount_percent = parentData.discount_percent;
  //         this.model.discount = parentData.discount;
  //         this.model.round_off = parentData.round_off;
  //         this.model.freight = parentData.freight;
  //         this.model.tax = parentData.tax;
  //         this.model.total = parentData.total;
  //         this.model.freight_charges = parentData.freight_charges;

  //         this.model.freight_tax_amount = parentData.freight_tax_amount;
  //         //   this.model = { ...this.model, ...res };
  //         this.model.items = res;
  //         this.model.items.forEach(item => {
  //           if (type == "return") {
  //             item.base_type = "Return";
  //             item.base_id = item.return_id;
  //           }
  //           else if (type == "invoice") {
  //             item.base_type = "Invoice";
  //             item.base_id = item.invoice_id;
  //           }

  //           item.base_line_id = item.id;
  //           item.id = '';
  //           item.quantity = 1;
  //           item.item_id = item.item_id;
  //           item.unit_price = item.unit_price;
  //           item.tax_code = item.tax_code || this.default_tax_code;
  //           item.tax_rate = this.getTaxRate(item.tax_code || this.default_tax_code);
  //           item.tax_amount = this.modalService.calculateTaxTotal(item);
  //           // item.quantity = 1;
  //           item.total = this.calculateTotal(item);
  //         });
  //         //this.model.items.forEach(item =>  item.quantity = 1);
  //         this.model.remarks = "Based on Sales " + type + " " + document_no + ".\n";
  //         // this.model.items.push({
  //         //   id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
  //         //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', order_quantity: ''
  //         // });
  //         console.log("Final items:", this.model);
  //         this.updateGrandTotal();
  //       }
  //     );
  // }
  private applyCopiedItems(items: any[], type: string): void {
    this.model.items = items;

    this.model.items.forEach((item, index) => {
      if (type == "return") {
        item.base_type = "Return";
        item.base_id = item.return_id;
      }
      else if (type == "invoice") {
        item.base_type = "Invoice";
        item.base_id = item.invoice_id;
      }

      item.base_line_id = item.id;
      item.id = '';
      item.quantity = item.remaining_qty;
      item.item_id = item.item_id;
      item.unit_price = item.unit_price;
      item.tax_code = item.tax_code || this.default_tax_code;
      item.tax_rate = this.getTaxRate(item.tax_code || this.default_tax_code);
      item.discount_percent = item.discount_percent || 0;
      item.discount_amount = item.discount || 0;
      item.warehouse_id = item.warehouse_id;

      item.mrp_unit_price = item.mrp_unit_price || item.unit_price;
      item.sold_price = item.sold_price || item.unit_price;

      this.calculateLineTotals(index, true);

      if (item.item_id) {
        this.apiService.get(`items/${item.item_id}`).subscribe({
          next: (itemResp: any) => {
            if (itemResp && itemResp.status === 'success') {
              const itemDetail = itemResp.data;
              item.inventory_account_id = itemDetail.inventory_account_id;
              item.costofgoods_account_id = itemDetail.costofgoods_account_id;
              item.revenue_account_id = itemDetail.revenue_account_id;
              item.return_account_id = itemDetail.return_account_id;
              item.expense_account_id = itemDetail.expense_account_id;
              item.purchase_offset_account_id = itemDetail.purchase_offset_account_id;
            }
          },
          error: (err) => console.error('Failed to resolve accounts for item', item.item_id, err)
        });
      }
    });

    this.updateGrandTotal();
  }


  getFindItemData(item_id: any, type: any) {
    let url = "";
    if (type == "enquiry") {
      url = 'salesenquiry';
    }
    else if (type == "quotation") {
      url = 'salesquotation';
    }
    else if (type == "orders") {
      url = 'salesorder';
    }
    else if (type == "return") {
      url = 'salesreturnrequest';
    }
    else if (type == "invoice") {
      url = 'salesinvoice';
    }
    console.log("Fetching data for item_id:", item_id[0].id, "type:", type, "url:", url);
    this.apiService.get('salesinvoice/' + item_id[0].id)
      .subscribe(
        data => {
          let parentData = data.data;
          let res = data.data;
          let id = res.id;
          console.log("res:", res);
          delete res.id;
          let document_no;
          if (type == "enquiry") {
            delete res.enquiry_no;
            delete res.enquiry_date;
          }
          else if (type == "quotation") {
            delete res.quotaion_no;
            delete res.quotaion_date;
          }
          else if (type == "return") {
            document_no = parentData.return_no;
          }
          else if (type == "invoice") {
            document_no = parentData.invoice_no;
          }
          this.model.location_id = parentData.location_id;
          this.model.contact_person_id = parentData.contact_person_id;
          this.model.customer_ref_no = parentData.customer_ref_no;
          this.model.customer_order_no = parentData.customer_order_no;
          this.model.payment_term_id = parentData.payment_term_id;
          this.model.branch_id = parentData.branch_id;
          this.model.branch_showroom_id = parentData.branch_showroom_id;
          this.model.narration = parentData.narration;
          this.model.sales_emp_id = parentData.sales_emp_id;

          this.model.discount_percent = parentData.discount_percent;
          this.model.discount = parentData.discount;
          this.model.round_off = parentData.round_off;
          this.model.freight = parentData.freight;
          this.model.tax = parentData.tax;
          this.model.total = parentData.total;
          this.model.freight_charges = parentData.freight_charges;
          this.model.freight_tax_amount = parentData.freight_tax_amount;

          this.model.remarks = "Based on Sales " + type + " " + document_no + ".\n";

          if (type == "invoice") {
            // Show the item-selection screen so the user can pick which
            // invoice lines to bring into the Credit Memo
            const itemsForSelection = (res.items || []).map((it: any) => ({
              ...it,
              available_for_credit_qty: it.remaining_qty
            }));

            const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
            const selectModalRef = this.mService.open(SelectSourceItemsComponent, modalOptions);
            selectModalRef.componentInstance.displayMode = 'full';
            selectModalRef.componentInstance.items = itemsForSelection;
            selectModalRef.componentInstance.title = 'Select Items for Credit Memo';
            selectModalRef.componentInstance.usedLabel = 'Already Credited';
            selectModalRef.componentInstance.availableLabel = 'Available';
            selectModalRef.componentInstance.documentNo = document_no;

            selectModalRef.componentInstance.itemsSelected.subscribe((selected: any[]) => {
              this.applyCopiedItems(selected, type);
            });
          } else {
            // Existing behaviour unchanged for return / enquiry / quotation
            this.applyCopiedItems(res.items, type);
          }

          console.log("Final items:", this.model);
        }
      );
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

  initializeContextMenus() {

    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_creditmemo', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_creditmemo', this.model);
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

  private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
    delete: (item) => this.delete(item),

    cancel: (item) => this.cancelAdvance(item),
    close: (item) => this.closeAdvance(item)
    // Add more actions here
  };

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;
    console.log('Option selected item:', item);

    const action = this.actionMap[option.action];
    if (action) {
      action(item);
    } else {
      console.error(`Action '${option.action}' is not defined in the action map`);
    }
  }


  cancelAdvance(item: any) {

    const item_id = this.model.id;

    //alert(this.model.invoice_no)

    if (!item_id) {
      alert('Document number not found');
      return;
    }

    if (!confirm('Are you sure you want to cancel this Advance?')) {
      return;
    }

    this.apiService.get('salescredit/cancel/' + item_id)
      .subscribe({
        next: () => {
          alert('cancelled successfully');
          item.status = 'Cancelled';
        },
        error: err => {
          console.error(err);
          alert('Cancel failed');
        }
      });
  }

  closeAdvance(item: any) {
    const item_id = this.model.id;
    if (!item_id) {
      alert('Document number not found');
      return;
    }

    if (!confirm('Are you sure you want to close this Advance?')) {
      return;
    }

    this.apiService.get('salescredit/close/' + item_id)
      .subscribe({
        next: () => {
          alert('closed successfully');
          item.status = 'Closed';
        },
        error: err => {
          console.error('Close failed', err);
          alert('Failed to close advance');
        }
      });
  }



  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("sales_creditmemo", this.model.id, "sales");
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
  }

  findRecord() {
    this.title = "View Sales Credit Memo";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'salescredit');
  }

  addNewRecord() {
    this.title = "View Sales Credit Memo";
    this.title = "Add Sales Credit Memo";
    this.iconButtonService.addNewRecord('salescredit', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Sales Credit Memo";
    this.iconButtonService.previousRecord(this.model.id, 'salescredit');
  }

  nextRecord() {
    this.title = "View Sales Credit Memo";
    this.iconButtonService.nextRecord(this.model.id, 'salescredit');
  }

  firstRecord() {
    this.title = "View Sales Credit Memo";
    this.iconButtonService.firstRecord('salescredit', this.model.id);
  }

  async lastRecord() {
    this.title = "View Sales Credit Memo";
    await this.iconButtonService.lastRecord(this.model.id, 'salescredit');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'salescredit');
  }

  async duplicateRecord() {
    this.title = "Add Sales Credit Memo";
    await this.iconButtonService.duplicateRecord('salescredit', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordSalesCredit(this.model, 'salescredit');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'sales_credit');

    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'salescredit');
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
    });
    this.isReadOnly = true;
  }

  ngOnDestroy() {
    this.model = null;
    // Unsubscribe to avoid memory leaks
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }


  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    if (modelType === 'items' && this.activeDropdownIndex === index && this.itemSearchResults[index]?.length > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.activeDropdownHighlightIndex = Math.min(this.activeDropdownHighlightIndex + 1, this.itemSearchResults[index].length - 1);
        this.scrollHighlightedItemIntoView();
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.activeDropdownHighlightIndex = Math.max(this.activeDropdownHighlightIndex - 1, 0);
        this.scrollHighlightedItemIntoView();
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        if (this.activeDropdownHighlightIndex >= 0 && this.itemSearchResults[index][this.activeDropdownHighlightIndex]) {
          this.selectItemFromSearch(this.itemSearchResults[index][this.activeDropdownHighlightIndex], index);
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

  // checkQuantity(item: any, index: number, input: HTMLInputElement): void {
  //   // If an alert is already visible, return early to avoid recursion
  //   if (item.quantity <= 0) {
  //     this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
  //       .then(() => {
  //         input.focus(); // Focus the input element after dismissing the alert
  //       });
  //   }
  // }

  checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    const enteredQuantity = parseFloat(input.value) || 0;

    if (enteredQuantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => {
          input.focus();
        });
      input.value = '1';
      item.quantity = 1;
      // Use the new calculation method
      this.calculateLineTotals(index, true);
      return;
    }

    item.quantity = enteredQuantity;
    // Use the new calculation method
    this.calculateLineTotals(index, true);
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }


  markForDeletion(item: any, index: number): void {
    if (item.id && item.id !== '') {
      item.is_deleted = true;
      if (!this.itemsToDelete.includes(item.id)) this.itemsToDelete.push(item.id);
      this.resetItemData(item);
    } else {
      this.model.items.splice(index, 1);
    }
    this.model.items = [...this.model.items];
    const remainingItems = this.model.items.filter(i => !i.is_deleted && i.item_id && i.item_id !== '');
    if (remainingItems.length === 0) this.resetFooterFields();
    else this.updateGrandTotal();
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
    item.remarks = '';
    item.cost_center_id = null;
    item.order_quantity = '';
    item.order_status = null;
  }


  deleteItem(item: any, index: number): void {
    this.modalService.deleteItem(this, 'salescredit', item.id, index);
  }


  restoreItem(item: any): void {
    item.is_deleted = false;
    const index = this.itemsToDelete.indexOf(item.id);
    if (index > -1) {
      this.itemsToDelete.splice(index, 1);
    }
  }


  viewDocument(journal_id: any) {
    this.modalService.viewDocument('Journal Entry', journal_id);

  }
  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }


  calculateDiscountAmount(item: any) {
    const sub_total = parseFloat(item.sub_total) || 0;
    const discount_percent = parseFloat(item.discount_percent) || 0;

    let discount_amount = 0;

    if (sub_total > 0 && discount_percent > 0) { // Prevent division by zero
      discount_amount = (sub_total * discount_percent) / 100;
    }

    return discount_amount; // Round to 2 decimal places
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

  get activeItems() {
    const active = this.model.items?.filter(i => !i.is_deleted) || [];
    const hasEmptyRow = active.some(item => !item.item_id || item.item_id === '');
    if (!hasEmptyRow && active.length > 0) {
      active.push({
        id: '', item_id: '', item_no: '', quantity: 1, unit_price: '', cog_distr_rule: '',
        discount: 0.00, distr_rule: '', tax_code: '9', total: '', uom_code: '', remarks: '',
        cost_center_id: '', order_quantity: '', is_deleted: false,
        sold_price: 0, discount_amount: 0, discount_percent: 0, mrp_unit_price: 0,
        warehouse_id: null, warehouse_stocks: [], selected_warehouse_stock: 0,
        selected_warehouse_name: '', stock_available: 0
      });
    }
    return active;
  }

  changeDiscount(type: string): void {
    if (this.isApplyingFooterDiscount) return;
    this.isApplyingFooterDiscount = true;
    try {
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
    } finally {
      this.isApplyingFooterDiscount = false;
    }
  }

  private applyUniformDiscountToItems(discountPercent: number): void {
    this.model.items.forEach((item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return;
      const soldPrice = Math.round(mrpPrice * (1 - discountPercent / 100) * 1000) / 1000;
      item.sold_price = Math.max(soldPrice, 0);
    });
  }



  // changeDiscount(type: any) {
  //   let total_after_discount = this.model.items.reduce((sum, item) => {
  //     return sum + (parseFloat(item.total_after_discount) || 0);
  //   }, 0);

  //   this.model.sub_total = this.formatNumber(total_after_discount);

  //   let discount_percent = parseFloat(this.model.discount_percent) || 0;
  //   let discount_amount = parseFloat(this.model.discount) || 0;

  //   if (type == "discount_percent") {
  //     if (discount_percent == 0 || !discount_percent) {
  //       this.model.discount_percent = 0;
  //       this.model.discount = 0;
  //     }

  //     if (discount_percent > 0) {
  //       // If discount percentage is entered, calculate discount amount
  //       discount_amount = total_after_discount * (discount_percent / 100);
  //       this.model.discount_percent = this.formatNumber(discount_percent);
  //       this.model.discount = this.formatNumber(discount_amount); // Round to 2 decimal places
  //     }
  //   }
  //   else if (type == "discount") {
  //     if (discount_amount == 0 || !discount_amount) {
  //       this.model.discount_percent = 0;
  //       this.model.discount = 0;
  //     }

  //     if (discount_amount > 0) {
  //       // If discount amount is entered, calculate discount percentage
  //       discount_percent = (discount_amount / total_after_discount) * 100;
  //       this.model.discount = this.formatNumber(discount_amount);
  //       this.model.discount_percent = this.formatNumber(discount_percent);
  //     }
  //   }


  //   // Apply discount to each item proportionally
  //   this.model.items.forEach(item => {
  //     const item_total_after_discount = parseFloat(item.total_after_discount) || 0;
  //     discount_percent = this.model.discount_percent;
  //     discount_amount = this.model.discount;
  //     let footer_discount = 0;
  //     if (discount_percent == 0 && discount_amount == 0) {
  //       footer_discount = 0;
  //     }
  //     else if (discount_percent > 0) {
  //       // Calculate discount for each item based on percentage
  //       footer_discount = item_total_after_discount * (discount_percent / 100);
  //     } else if (discount_amount > 0) {
  //       // Distribute discount proportionally based on item total
  //       footer_discount = (item_total_after_discount / total_after_discount) * discount_amount;
  //     }
  //     item.footer_discount = this.formatNumber(footer_discount);

  //     item.total = this.formatNumber(item_total_after_discount - footer_discount);
  //   });
  //   this.updateGrandTotal();
  // }

  getCostHeadKey(costHeadId: number): string {
    return `cost_head_${costHeadId}`;
  }

  getCostHeadCode(costHeadId: number): string {
    return `cost_head_${costHeadId}_code`;
  }

  getCostHeadType(costHeadId: number): string {
    return `cost_head_${costHeadId}_type`;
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
  // getExchangeRate() {

  //   this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.credit_date)
  //     .subscribe(exchange_rate => {
  //       this.model.exchange_rate = exchange_rate;
  //     });
  // }
  getExchangeRate() {
    const requestKey = `${this.model.currency_id}_${this.model.credit_date}`;
    if (this.exchangeRateInFlightKey === requestKey) return; // a lookup for this exact currency+date is already running

    const localCurrencyId = this.getDefaultCurrencyId();
    if (this.model.currency_id && localCurrencyId && +this.model.currency_id === +localCurrencyId) {
      this.model.exchange_rate = 1;
      return;
    }

    this.exchangeRateInFlightKey = requestKey;
    const requestId = ++this.exchangeRateRequestId;

    this.exchangeRateService.getConvertRate(
      this.model.currency_id,
      this.model.credit_date,
      () => {
        this.exchangeRateInFlightKey = null;
        this.getExchangeRate(); // re-fetch once a new rate is saved via the "Add Exchange Rate" modal
      }
    ).subscribe({
      next: (exchange_rate) => {
        this.exchangeRateInFlightKey = null;
        if (requestId !== this.exchangeRateRequestId) return;
        this.model.exchange_rate = exchange_rate;
      },
      error: () => {
        this.exchangeRateInFlightKey = null;
      }
    });
  }
  onCurrencyChange(currencyId: number) {
    if (currencyId && this.model.credit_date) {
      this.getExchangeRate();
    }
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
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "cost_profit_center") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindCostProfitCenterComponent, modalOptions);
      modalRef.componentInstance.cost_head_id = cost_head_id;
      modalRef.componentInstance.method_type = 'costprofit_distribution';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index][this.getCostHeadKey(cost_head_id)] = item.id
        this.model.items[index][this.getCostHeadCode(cost_head_id)] = item.code;
        this.model.items[index][this.getCostHeadType(cost_head_id)] = item.type;
        // this.model.items[index][this.getCostHeadKey(cost_head_id)].name = item.name;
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
    console.log("selectedPaymentTerm", selectedPaymentTerm);


    if (!selectedPaymentTerm || selectedPaymentTerm.no_of_days === undefined) {
      return;
    }

    let baseDate;

    switch (selectedPaymentTerm.due_date_based_on) {
      case 'Document Date':
        if (!this.model.credit_date) {
          console.warn('Document Date is not set');
          return;
        }
        baseDate = new Date(this.model.credit_date);
        break;

      case 'Posting Date':
        if (!this.model.posting_date) {
          console.warn('Posting Date is not set');
          baseDate = this.model.credit_date ? new Date(this.model.credit_date) : new Date();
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
    if (this.model.currency_id && this.model.credit_date) this.getExchangeRate();
  }

  trackByIndex(index: number, item: any): number { return index; }

  getWarehouseStock(item: any, warehouseId: number): string {
    if (!warehouseId || !item.warehouse_stocks || item.warehouse_stocks.length === 0) return '0';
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
        this.alertService.showAlert('Stock Alert',
          `Insufficient stock for ${item.item_name} at ${item.selected_warehouse_name}. Available: ${warehouseStock}, Requested: ${currentQty}`, 'warning');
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
      this.alertService.showAlert('Insufficient Stock',
        `Insufficient stock for ${item.item_name} at ${item.selected_warehouse_name || 'selected warehouse'}. Available: ${availableStock}, Requested: ${requestedQty}`, 'warning');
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
      item.discount_percent = totalMRP > 0 ? (item.discount_amount / totalMRP) * 100 : 0;
      item.discount = item.discount_amount;
    } else {
      item.discount_amount = 0;
      item.discount_percent = 0;
      item.discount = 0;
    }
  }

  validateSoldPrice(item: any): boolean {
    const mrp = parseFloat(item.mrp_unit_price) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;
    if (soldPrice > mrp) {
      this.alertService.showAlert('Price Validation', `Sold Price (${soldPrice}) cannot be greater than MRP Price (${mrp})`, 'warning');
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
    item.tax_amount = 0;
    item.total = subTotal;
    this.updateGrandTotal();
  }

  recalculateItemTotals(index: number): void {
    const item = this.model.items[index];
    const quantity = parseFloat(item.quantity) || 0;
    const soldPrice = parseFloat(item.sold_price) || 0;
    const customerPrice = quantity * soldPrice;
    item.total_after_discount = customerPrice;
    item.tax_amount = 0;
    item.total = customerPrice;
    const mrp = parseFloat(item.mrp_unit_price) || 0;
    item.sub_total = quantity * mrp;
    this.updateGrandTotal();
  }

  handleTotalAfterDiscountChange(index: number, totalAfterDiscount: any): void {
    const item = this.model.items[index];
    const totalAfterDiscountValue = parseFloat(totalAfterDiscount) || 0;
    const quantity = parseFloat(item.quantity) || 1;
    const soldPrice = totalAfterDiscountValue / quantity;
    item.sold_price = soldPrice;
    if (!this.validateSoldPrice(item)) {
      const mrp = parseFloat(item.mrp_unit_price) || 0;
      item.sold_price = mrp;
      item.total_after_discount = quantity * mrp;
      return;
    }
    this.calculateLineTotals(index, false);
  }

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
    item.tax_code = '9';
    item.tax_rate = '0';

    this.updateGrandTotal();
  }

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
    const discountPercent = itemMRPTotal > 0 ? Math.round(((discountAmount / itemMRPTotal) * 100) * 100) / 100 : 0;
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

    this.updateGrandTotal();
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
        if (uomRect.right > rect.left) width = uomRect.right - rect.left;
      }
    }
    this.dropdownPosition = { top: rect.bottom, left: rect.left, width: width };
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
      if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 50);
  }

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

    if (currentItem.item_id && (!query || currentItem.item_no !== event.target.value)) {
      this.resetItemData(currentItem);
      this.model.items = [...this.model.items];
      if (!query) {
        this.itemSearchResults[index] = [];
        this.activeDropdownIndex = -1;
        return;
      }
    }

    if (!query || query.length < 1) {
      this.itemSearchResults[index] = [];
      this.activeDropdownIndex = -1;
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

    this.itemSearchResults[index] = results.filter((item: any) => !selectedItemIds.includes(item.id)).slice(0, 50);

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
          const tax_code = '9';
          const tax_rate = '0';

          let uom_code_id = itemDetail.s_uom_name || itemDetail.uom_code || itemDetail.uom_id || '';
          if (uom_code_id === '' || uom_code_id === null || uom_code_id === 'null') {
            uom_code_id = itemDetail.uom_group_id?.toString() || '';
          }

          const totalStock = itemDetail.warehouse_stocks?.reduce((sum: number, stock: any) => sum + (parseFloat(stock.stock_available) || 0), 0) || 0;
          const quantity = 1;
          const mrpPrice = itemDetail.mrp_unit_price || itemDetail.unit_price || 0;

          let warehouseStocks = itemDetail.warehouse_stocks || [];
          if (warehouseStocks.length === 0 && this.warehouse_list && this.warehouse_list.length > 0) {
            warehouseStocks = this.warehouse_list.map((wh: any) => ({
              warehouse_id: wh.id, warehouse_name: wh.name, warehouse_code: wh.code,
              stock_available: 0, is_default: wh.id === 8 ? 1 : 0
            }));
          }
          if (warehouseStocks.length === 0) {
            warehouseStocks = [{ warehouse_id: 8, warehouse_name: 'Peedampalli', warehouse_code: 'WHS008', stock_available: 0, is_default: 1 }];
          }

          let defaultWarehouse = warehouseStocks.find((w: any) => w.warehouse_id === 8)
            || warehouseStocks.find((w: any) => w.is_default === 1)
            || warehouseStocks[0];

          const selectedWarehouseId = defaultWarehouse ? defaultWarehouse.warehouse_id : 8;
          const selectedStock = defaultWarehouse ? defaultWarehouse.stock_available || 0 : 0;
          const selectedName = defaultWarehouse ? defaultWarehouse.warehouse_name || '' : 'Peedampalli';

          const item_new = {
            item_no: itemDetail.item_no || selectedItem.item_no || selectedItem.code,
            item_id: itemDetail.id,
            item_name: itemDetail.name,
            quantity: quantity,
            mrp_unit_price: mrpPrice,
            unit_price: itemDetail.unit_price || mrpPrice,
            sold_price: mrpPrice,
            discount: 0,
            discount_percent: 0,
            discount_amount: 0,
            total_after_discount: quantity * mrpPrice,
            total: quantity * mrpPrice,
            tax_amount: 0,
            uom_code: uom_code_id,
            tax_code: tax_code,
            tax_rate: tax_rate,
            warehouse_id: selectedWarehouseId,
            warehouse_stocks: warehouseStocks,
            stock_available: totalStock,
            item_cost: itemDetail.item_cost || 0,
            remarks: '',
            base_type: '',
            cost_center_id: itemDetail?.cost_center_id,
            selected_warehouse_stock: selectedStock,
            selected_warehouse_name: selectedName,
            is_deleted: false,
            id: this.model.items[originalIndex].id || '',


            inventory_account_id: itemDetail.inventory_account_id,
            costofgoods_account_id: itemDetail.costofgoods_account_id,
            revenue_account_id: itemDetail.revenue_account_id,
            return_account_id: itemDetail.return_account_id,
            expense_account_id: itemDetail.expense_account_id,
            purchase_offset_account_id: itemDetail.purchase_offset_account_id
          };

          this.model.items[originalIndex] = item_new;

          const activeItemsCount = this.model.items.filter(item => item.item_id && item.item_id !== '' && !item.is_deleted).length;
          const hasEmptyRow = this.model.items.some(item => !item.item_id || item.item_id === '');
          if (activeItemsCount > 0 && !hasEmptyRow) this.addInput(item_new);

          this.updateGrandTotal();
          this.model.items = [...this.model.items];
          if (this._activeSearchInput) this._activeSearchInput.value = item_new.item_no;
        } else {
          this.toastr.error('Failed to fetch item details');
        }
      },
      error: (error) => {
        console.error('Error fetching item details:', error);
        this.toastr.error('Error loading item details. Please try again.');
      },
      complete: () => this.loadingService.hide()
    });
  }

  onFooterTaxChange(event: any): void {
    const selectedRate = parseFloat(event.target.value) || 0;
    this.selectedTaxRate = selectedRate;
    const grossAmount = parseFloat(this.model.gross_amount) || 0;
    if (selectedRate === 0) {
      if (!this.model.tax || this.model.tax === 0) this.model.tax = 0;
    } else {
      this.model.tax = parseFloat(((grossAmount * selectedRate) / 100).toFixed(2));
    }
    this.recalculateFooterTotals();
  }

  onTaxChange(event: any): void {
    let rawValue = event.target.value;
    if (typeof rawValue === 'string') {
      rawValue = rawValue.replace(/,/g, '').replace(/^0+(?=\d)/, '');
    }
    this.model.tax = parseFloat(rawValue) || 0;
    this.recalculateFooterTotals();
  }

  selectInputText(event: any): void {
    (event.target as HTMLInputElement).select();
  }

  private resetFooterFields(): void {
    this.model.sub_total = null;
    this.model.gross_amount = null;
    this.model.tax = null;
    this.model.discount = null;
    this.model.discount_percent = null;
    this.model.freight = null;
    this.model.freight_tax_amount = null;
    this.model.round_off = null;
    this.model.total = null;
  }
  private recalculateFooterTotals(): void {
    const validItems = this.model.items.filter(item =>
      item.item_id && item.item_id !== '' && !item.is_deleted
    );

    if (validItems.length === 0) {
      this.resetFooterFields();
      return;
    }

    // SUB_TOTAL = sum of MRP × Quantity
    let subTotalMRP = validItems.reduce((sum: number, item: any) => {
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      if (mrpPrice === 0) return sum;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (mrpPrice * quantity);
    }, 0);
    this.model.sub_total = Math.round(subTotalMRP * 100) / 100;

    // GROSS_AMOUNT = sum of Sold Price × Quantity
    let grossAmount = validItems.reduce((sum: number, item: any) => {
      const soldPrice = parseFloat(item.sold_price) || 0;
      const quantity = parseFloat(item.quantity) || 0;
      return sum + (soldPrice * quantity);
    }, 0);
    this.model.gross_amount = Math.round(grossAmount * 100) / 100;

    // Discount = Total MRP Price - Gross Amount (same method as Sales Invoice)
    // This avoids the rounding drift that came from summing per-item discount values
    let totalDiscountAmount = subTotalMRP - grossAmount;

    this.model.discount_percent = subTotalMRP > 0
      ? Math.round((totalDiscountAmount / subTotalMRP) * 10000) / 100
      : 0;
    this.model.discount = Math.round(totalDiscountAmount * 100) / 100;

    // Tax
    let taxAmount = parseFloat(this.model.tax) || 0;
    if (this.selectedTaxRate > 0 && grossAmount > 0) {
      taxAmount = (grossAmount * this.selectedTaxRate) / 100;
      this.model.tax = Math.round(taxAmount * 100) / 100;
    }

    const freight = parseFloat(this.model.freight) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;

    let total = grossAmount + freight + taxAmount + roundOff;
    this.model.total = Math.round(total * 100) / 100;

    validItems.forEach((item: any) => {
      const qty = parseFloat(item.quantity) || 0;
      const soldPrice = parseFloat(item.sold_price) || 0;
      const mrpPrice = parseFloat(item.mrp_unit_price) || 0;
      const itemTotal = Math.round((qty * soldPrice) * 100) / 100;
      const itemMrpTotal = Math.round((qty * mrpPrice) * 100) / 100;

      // Line Discount = (MRP x Qty) - (Sold Price x Qty), same method as footer/invoice
      const itemDiscount = itemMrpTotal - itemTotal;
      item.discount = Math.round(itemDiscount * 100) / 100;
      item.discount_percent = itemMrpTotal > 0
        ? Math.round((itemDiscount / itemMrpTotal) * 10000) / 100
        : 0;

      item.total = itemTotal;
      item.sub_total = itemTotal;
      item.total_after_discount = itemTotal;
      item.tax_amount = 0;
      item.tax_rate = '0';
      item.tax_code = '9';
    });
  }
  get totalQuantity(): number {
    return this.model.items.reduce((sum, item) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      return sum + (parseFloat(item.quantity) || 0);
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
      const discount = item.discount || item.discount_amount || 0;
      return sum + discount;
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

            let uom_code_id = itemDetail.s_uom_name || itemDetail.uom_code || itemDetail.uom_id || '';
            if (uom_code_id === '' || uom_code_id === null || uom_code_id === 'null') {
              uom_code_id = itemDetail.uom_group_id?.toString() || '';
            }

            const totalStock = itemDetail.warehouse_stocks?.reduce((sum: number, stock: any) => sum + (parseFloat(stock.stock_available) || 0), 0) || 0;
            const quantity = 1;
            const mrpPrice = itemDetail.mrp_unit_price || itemDetail.unit_price || 0;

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
              warehouseStocks = [{ warehouse_id: 8, warehouse_name: 'Peedampalli', warehouse_code: 'WHS008', stock_available: 0, is_default: 1 }];
            }

            let defaultWarehouse = warehouseStocks.find((w: any) => w.warehouse_id === 8)
              || warehouseStocks.find((w: any) => w.is_default === 1)
              || warehouseStocks[0];

            const selectedWarehouseId = defaultWarehouse ? defaultWarehouse.warehouse_id : 8;
            const selectedStock = defaultWarehouse ? defaultWarehouse.stock_available || 0 : 0;
            const selectedName = defaultWarehouse ? defaultWarehouse.warehouse_name || '' : 'Peedampalli';

            const item_new = {
              item_no: itemDetail.item_no || matched.item_no,
              item_id: itemDetail.id,
              item_name: itemDetail.name,
              quantity: quantity,
              mrp_unit_price: mrpPrice,
              unit_price: itemDetail.unit_price || mrpPrice,
              sold_price: mrpPrice,
              discount: 0,
              discount_percent: 0,
              discount_amount: 0,
              total_after_discount: quantity * mrpPrice,
              total: quantity * mrpPrice,
              tax_amount: 0,
              uom_code: uom_code_id,
              tax_code: tax_code,
              tax_rate: tax_rate,
              warehouse_id: selectedWarehouseId,
              warehouse_stocks: warehouseStocks,
              stock_available: totalStock,
              item_cost: itemDetail.item_cost || 0,
              remarks: '',
              base_type: '',
              cost_center_id: itemDetail?.cost_center_id,
              selected_warehouse_stock: selectedStock,
              selected_warehouse_name: selectedName,
              is_deleted: false,
              id: '',
              inventory_account_id: itemDetail.inventory_account_id,
              costofgoods_account_id: itemDetail.costofgoods_account_id,
              revenue_account_id: itemDetail.revenue_account_id,
              return_account_id: itemDetail.return_account_id,
              expense_account_id: itemDetail.expense_account_id,
              purchase_offset_account_id: itemDetail.purchase_offset_account_id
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

}