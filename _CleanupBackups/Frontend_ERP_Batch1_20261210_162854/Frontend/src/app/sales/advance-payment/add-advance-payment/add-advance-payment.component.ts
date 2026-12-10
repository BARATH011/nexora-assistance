import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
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
import { FinddeliveryComponent } from '../../delivery/finddelivery/finddelivery.component';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { Subscription } from 'rxjs';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { RoundingService } from 'src/app/_services/rounding.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';
@Component({
  selector: 'app-add-advance-payment',
  // standalone: true,
  // imports: [],
  templateUrl: './add-advance-payment.component.html',
  styleUrl: './add-advance-payment.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddAdvancePaymentComponent {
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
  types = "sales_advancepayment";
  //title: any = "Add Advance Payment";
  model: any = {
    status: 'Open',  print_type: { id: 1, name: 'Proforma Invoice' },
    owner: { last_name: '', first_name: '' },sales_type:'Trading',
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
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
  type_list: any = [{ id: 'Purchase', value: 'Trading' },
  { id: 'Project', value: 'Service' },]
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

  print_type_list = [
    { id: 1, value: 'Proforma Invoice', name: 'Proforma Invoice' },
    { id: 2, value: 'Advance Payment', name: 'Advance Payment' }
];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  //iconButtonConfig: { name: string; action: string }[];
  is_disabled: boolean = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: string;
  enable_branch: any = false;
  //private menuId = 4170;
  public userPermissions: any = {};
  login_user: any;
  default_tax_code: string;
  isProjectType: boolean = false;
  isProjectMode = false;
  private originalTaxCodes: { [key: number]: string } = {};
  private exchangeRateRequestId = 0;
  private exchangeRateInFlightKey: string | null = null;
  cost_heads_list: any = [];
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
   itemsToDelete: any[] = [];
  branchshowroom_list: any;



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
    private numberFormatPipe: NumberFormatPipe,
    private roundingService: RoundingService,
    private userAccessService: UserAccessService,
    private exchangeRateService: ExchangeRateService,
    private http: HttpClient
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales');
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
  }


  ngOnInit() {
    // this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('sales_invoice');
    // this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('sales_invoice');
    this.initializeSubscription();
    //this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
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
cancelAdvance(item: any) {

  const item_id = this.model.invoice_no;

  //alert(this.model.invoice_no)

  if (!item_id) {
    alert('Document number not found');
    return;
  }

  if (!confirm('Are you sure you want to cancel this Advance?')) {
    return;
  }

this.apiService.get('advancepayment/cancel/' + item_id)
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
  const item_id = this.model.invoice_no;

  if (!item_id) {
    alert('Document number not found');
    return;
  }

  if (!confirm('Are you sure you want to close this Advance?')) {
    return;
  }

  this.apiService.get('advancepayment/close/' + item_id)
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
    //this.title = "Add " + this.userPermissions.title;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;

    this.model = {
      id: '',
      status: 'Open',
      customer_id: '',
      //sales_emp_id: this.login_user.id,
      branch_id: this.default_branch_id,
      sales_type: 'Sales',
      project_name: '',
      currency_type: 'BP Currency',
      // buyer: this.login_user || { last_name: '', first_name: '' },
      // owner: { last_name: '', first_name: '' },
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', base_type: '', project_details: '', mailestone: ''
      }],
      freight: 0
    };
    let invoice_date = this.current_date.toISOString().slice(0, 10);
    this.model.invoice_date = invoice_date;
    // this.model.posting_date = this.addOneMonth(this.current_date);
    this.model.posting_date = invoice_date;
  }

  setupEditMode(itemId) {
    //this.title = "Edit " + this.userPermissions.title;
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
        mailestone: ''
      });

      // Update the grand total
      this.updateGrandTotal();
    }
  }

  comparePrintTypes(obj1: any, obj2: any): boolean {
    return obj1 && obj2 ? obj1.id === obj2.id : obj1 === obj2;
}

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
    if (field == "quantity") {
      let order_quantity = this.model.items[index]['order_quantity'];
      if (val >= order_quantity) {
        this.model.items[index]['order_status'] = 2;
      }
      else if (val < order_quantity) {
        this.model.items[index]['order_status'] = 1;
      }
    }   else if (field == "discount_percent") {
    console.log('Discount percent changed to:', val);
    this.handleDiscountPercentChange(index, val);
  }
  else if (field == "discount") {
    console.log('Discount amount changed to:', val);
    this.handleDiscountAmountChange(index, val);
  }
  else if (field === "unit_price") {
    this.calculateLineTotals(index, true);
  }
  else {
    // For other fields, recalculate totals preserving discount percent
    this.calculateLineTotals(index, true);
  }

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
calculateLineTotals(index: number, preserveDiscountPercent: boolean = false): void {
  const item = this.model.items[index];

  // Calculate sub-total (quantity × unit_price)
  const quantity = parseFloat(item.quantity) || 0;
  const unitPrice = parseFloat(item.unit_price) || 0;
  item.sub_total = quantity * unitPrice;

  console.log('Calculating line totals - preserveDiscountPercent:', preserveDiscountPercent);
  console.log('Subtotal:', item.sub_total, 'Quantity:', quantity, 'Unit Price:', unitPrice);
  console.log('Current discount percent:', item.discount_percent, 'Current discount amount:', item.discount);

  // Handle discount calculations
  if (preserveDiscountPercent && item.discount_percent !== undefined && item.discount_percent !== null) {
    // Preserve the discount percentage and recalculate discount amount based on new sub-total
    const discountPercent = parseFloat(item.discount_percent) || 0;

    if (discountPercent > 0 && item.sub_total > 0) {
      // Recalculate discount amount based on preserved percentage and new sub-total
      item.discount = (item.sub_total * discountPercent) / 100;
      console.log('Preserved discount percent, recalculated discount amount:', item.discount);
    } else {
      item.discount = 0;
    }
  } else {
    // Normal discount synchronization (for when discount fields are directly changed)
    this.synchronizeDiscounts(item);
  }

  // Calculate total after discount
  item.total_after_discount = item.sub_total - (item.discount || 0);

  // Apply footer discount if any
  let finalTotal = item.total_after_discount;
  if (item.footer_discount) {
    finalTotal -= parseFloat(item.footer_discount) || 0;
  }

  // Calculate tax if applicable
  const taxRate = parseFloat(item.tax_rate) || 0;
  if (item.tax_code && taxRate > 0) {
    item.tax_amount = (finalTotal * taxRate) / 100;
    finalTotal += item.tax_amount;
  } else {
    item.tax_amount = 0;
  }

  // Set final total
  item.total = finalTotal;

  console.log(`Line totals for item ${index}:`, {
    sub_total: item.sub_total,
    discount_percent: item.discount_percent,
    discount: item.discount,
    total_after_discount: item.total_after_discount,
    footer_discount: item.footer_discount,
    tax_amount: item.tax_amount,
    final_total: item.total
  });

  // Update footer totals
  this.updateGrandTotal();
}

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
  console.log('Tax code changed to:', value);
  this.model.items[index]['tax_rate'] = this.getTaxRate(value);

  // Recalculate line totals preserving discount percentage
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

  // updateGrandTotal(): void {
  //   //this.modalService.updateGrandTotal(this);
  //   this.modalService.updatePurchaseGrandTotal(this);
  // }

  updateGrandTotal(): void {
    //this.modalService.updatePurchaseGrandTotal(this);
    let sub_total = 0;
    let tax_amount = 0;
    let total_footer_discount = 0;
    let freight_charges = parseFloat(this.model.freight) || 0;
    let freight_tax_amount = parseFloat(this.model.freight_tax_amount) || 0;
    let round_off = parseFloat(this.model.round_off) || 0;
    let discount_percent = parseFloat(this.model.discount_percent) || 0;
    let discount_amount = parseFloat(this.model.discount) || 0;

    let dbm_percent = parseFloat(this.model.dbm_percent) || 0;
    let dbm_amount = parseFloat(this.model.dbm_amount) || 0;
    let gross_amount = 0;

    // First pass: Calculate unit price or total based on what's provided
    this.model.items.forEach(item => {
      const quantity = parseFloat(item.quantity) || 0;
      const unit_price = parseFloat(item.unit_price) || 0;
      const item_total = parseFloat(item.total_after_discount) || 0;
      const entry_flg = item.entry_flg;
      if (unit_price > 0 && quantity > 0 && entry_flg != 'total') {
        // Calculate total from unit price and quantity
        item.unit_price = (unit_price);
        item.sub_total = (quantity * unit_price);
        item.total_after_discount = item.sub_total;
        item.total = item.sub_total; // Initialize total with sub_total
      } else if (item_total > 0 && quantity > 0 && entry_flg == 'total') {
        // Calculate unit price from total and quantity
        item.unit_price = (item_total / quantity);
        item.sub_total = (item_total);
        item.total_after_discount = (item_total);
        item.total = (item_total);
      } else {
        item.sub_total = 0;
        item.total = 0;
      }
    });

    // Second pass: Calculate discounts and taxes
    this.model.items.forEach(item => {
      const item_sub_total = parseFloat(item.sub_total) || 0;
      let item_discount_percent = parseFloat(item.discount_percent) || 0;
      let item_discount = parseFloat(item.discount) || 0;

      // Calculate item-level discounts
      if (item_sub_total > 0) {
        if (item_discount_percent > 0) {
          item.discount = ((item_sub_total * (item_discount_percent / 100)));
        } else if (item_discount > 0) {
          item.discount_percent = (((item_discount / item_sub_total) * 100));
        } else {
          item.discount = 0;
          item.discount_percent = 0;
        }
      } else {
        item.discount = 0;
        item.discount_percent = 0;
      }

      let total_after_discount = parseFloat(item.sub_total) - parseFloat(item.discount);
      item.total_after_discount = (total_after_discount);
      sub_total += total_after_discount;
    });

    // Calculate footer discount
    if (discount_amount > 0) {
      discount_percent = ((discount_amount / sub_total) * 100);
    }


    // Third pass: Apply footer discount and calculate taxes
    this.model.items.forEach(item => {
      let footer_discount = 0;
      // if (sub_total > 0) {
      //   if (discount_percent > 0) {
      //     footer_discount = (item.total_after_discount * (discount_percent / 100));
      //   } else if (discount_amount > 0) {
      //     footer_discount = (((item.total_after_discount / sub_total) * discount_amount));
      //   }
      // }

      // item.footer_discount = footer_discount;
      // total_footer_discount += footer_discount;

      // // Update final total for the item
      const item_total = (item.total_after_discount);
      item.total = (item_total);

      // Calculate tax
      const tax_rate = parseFloat(item.tax_rate) || 0;
      const tax_amount1 = ((item_total * tax_rate / 100));
      item.tax_amount = parseFloat(this.formatNumber(tax_amount1));
      tax_amount += tax_amount1;

      // gross_amount += item_total;
    });

    // Calculate final grand total
    //let grandTotal = ((sub_total - total_footer_discount + tax_amount + round_off + freight_charges + freight_tax_amount));
    //let grandTotal = parseFloat((sub_total  + tax_amount - round_off + freight_charges + freight_tax_amount).toFixed(3));

    if (this.model.dbm_flg == "dbm_amount") {
      let dbm_percent1 = 0;
      if (dbm_amount > 0) {
        dbm_percent1 = ((dbm_amount / sub_total) * 100);
      }
      this.model.dbm_percent = this.formatNumber(dbm_percent1);
    }
    else if (this.model.dbm_flg == "dbm_percent") {
      let dbm_amount1 = 0;
      if (dbm_percent > 0) {
        dbm_amount1 = ((sub_total * dbm_percent) / 100);
      }
      this.model.dbm_amount = this.formatNumber(dbm_amount1);
    }
     let total_tax_amount = this.model.items.reduce((sum, item) => {
      return sum + (parseFloat(item.tax_amount) || 0);
    }, 0);

    tax_amount = total_tax_amount * (parseFloat(this.model.dbm_percent || 0) / 100)

    gross_amount = parseFloat(this.model.dbm_amount || 0);
    let grandTotal = gross_amount + tax_amount + freight_tax_amount + freight_charges + round_off;
    // Assign formatted values to model
    this.model.sub_total = this.formatNumber(sub_total);





    // this.model.discount_percent = (discount_percent);
    // this.model.discount = this.formatNumber(total_footer_discount);
    this.model.gross_amount = this.formatNumber(gross_amount);
    this.model.tax = this.formatNumber(tax_amount + freight_tax_amount);
    this.model.total = this.formatNumber(grandTotal);
    this.model.round_off = this.formatNumber(round_off);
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
  async saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;
    const itemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
      return;
    }

    const invalidItems = this.model.items.filter(item => {

      return item.item_id !== '' && !item.quantity;
    });
    if (invalidItems.length > 0) {

      this.alertService.showAlert("Warning!", `Quantity is required.`, "warning");
      return;
    }

    const invalidItems1 = this.model.items.filter(item => {

      return item.item_id !== '' && item.quantity <= 0;
    });


    if (invalidItems1.length > 0) {

      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning");
      return;
    }

    const invalidUPItems = this.model.items.filter(item => {

      return item.item_id !== '' && !item.unit_price;
    });
    if (invalidUPItems.length > 0) {

      this.alertService.showAlert("Warning!", `Unit Price is required.`, "warning");
      return;
    }

    const invaliItemsWH = this.model.items.filter(item => {

      return item.item_id !== '' && !item.warehouse_id;
    });

    if (invaliItemsWH.length > 0) {

      this.alertService.showAlert("Warning!", `Warehouse is required.`, "warning");
      return;
    }

    const invaliItemsCA = this.model.items.filter(item => {

      return item.item_id !== '' && !item.inventory_account_id && item.item_type == 'Inventory';
    });

    if (invaliItemsCA.length > 0) {

      this.alertService.showAlert("Warning!", `G/L Account is required.`, "warning");
      return;
    }

    const invalidStock = this.model.items.filter(item => { return item.item_id !== '' && !item.stock_available && item.base_type == '' && item.item_type == 'Inventory'; });
    if (invalidStock.length > 0) {
      this.alertService.showAlert('Warning', 'Stock not available for selected Item. Please update the stock.', 'info');
      return;
    }

    const insufficientStockItems = this.model.items.filter(item => {
      return item.item_id !== '' &&

        parseFloat(item.quantity) > parseFloat(item.stock_available) && item.base_type == '' && item.item_type == 'Inventory';
    });

    if (insufficientStockItems.length > 0) {
      this.alertService.showAlert(
        'Warning',
        'Some items exceed available stock. Please update quantities before proceeding.',
        'warning'  // changed from 'info' to 'warning'
      );
      return;
    }
    try {
      const result = await this.alertService.showConfirm(
        'Are you sure?',
        'You cannot change this document after you have added it. Continue?'
      );

      if (result.isConfirmed) {

        if (itemId == "" || itemId == undefined) {
          this.saveItem(dataModel);
        }
        else {

          this.updateItem(dataModel);
        }
      } else if (result.isDismissed) {
        console.log("Action dismissed by the user.");
      }
    } catch (error) {
      console.error("An error occurred during the save process:", error);
    }

  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.invoice_no = data.data;
          }
          else {
            this.model.invoice_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('advancepayment/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.invoice_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('advancepayment/' + item_id)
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

    this.apiService.post('advancepayment/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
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
  //   this.apiService.post('advancepayment/update/' + itemId, model)
  //     .subscribe(
  //       data => {
  //         if (data.status == "success") {
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setDataList(data.data);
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

    this.apiService.post('advancepayment/update/' + itemId, updateData)
        .subscribe({
            next: (data) => {
                if (data.status == "success") {

                    this.model.items = this.model.items.filter(item =>
                        !item.is_deleted || !this.itemsToDelete.includes(item.id)
                    );


                    this.itemsToDelete = [];

                    this.toastr.success(data.message, 'Success');
                    this.masterService.setDataList(data.data);
                    this.back();
                } else {
                    this.toastr.error(data.message, 'Error');
                }
            },
            error: (error) => {
                console.error('Error updating advance payment:', error);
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
  changeSalesType() {
    this.modalService.withoutAlertResetItems(this);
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
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);

         console.log("🔄 Customer selected:", item.name);
        console.log("Customer tax_applicable:", item.tax_applicable);

        // Store previous tax_applicable
        const previousTaxApplicable = this.model.tax_applicable;

        console.log("item:", item)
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
        this.getExchangeRate();
        this.setDefaultContactPerson();
        this.modalService.withoutAlertResetItems(this);

        modalRef.close();
      });
    }
    else if (type == "payment_terms") {
      const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    else if (type == "owner" || type == "buyer") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        if (type == "owner") {
          this.model.owner = item;
          this.model.owner_id = item.id;
        }
        else if (type == "buyer") {
          this.model.buyer = item;
          this.model.sales_emp_id = item.id;
        }

        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    }
    // else if (type == "bp_project") {
    //   modalOptions = {
    //     // backdrop: 'static',
    //     keyboard: false,
    //     size: 'lg'
    //   };
    //   modalRef = this.mService.open(FindbppComponent, modalOptions);
    //   modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    //     // Check if warehouse with the same id already exists in selected_whse
    //     //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
    //     this.model.bp_project = item;
    //     this.model.bp_project_id = item.id;
    //     this.model.project_name = item.name;
    //     modalRef.close();
    //   });
    // }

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

        // Auto-fill taxes only if in Project mode
        if (this.isProjectType) {
          this.updateTaxCodesFromProject(project);
        }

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
      // this.modalService.selectMultipleItems(this, 2);

      console.log("Opening items modal with current tax_applicable:", this.model.tax_applicable);

    // ✅ First, make sure existing items are updated with current tax_applicable
    this.updateExistingItemsTaxCode();

    // Then open modal for new items
    this.modalService.selectMultipleItems(this, 2, '', this.model.tax_applicable);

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
      modalRef.componentInstance.sales_type = this.model.sales_type;
      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        // let selectedItemsIds = selecteditem.map((item: any) => item.id);
        // console.log('item:', selectedItemsIds);

        // this.getFindItemData(selectedItemsIds, 'orders')
        this.getFindItemData(selecteditem, 'orders')
      });
    }
    else if (type == "delivery") {
      modalRef = this.mService.open(FinddeliveryComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.sales_type = this.model.sales_type;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'delivery')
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
    else if (type == "payment_means") {
      modalRef = this.mService.open(PaymentMeansComponent, modalOptions);
      modalRef.componentInstance.overall_amount = this.model.total;
      modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.paymentMeans.subscribe((item: any) => {
        console.log('paymentMeans:', item);
        this.model.payment_means = item;
        this.model.applied_amount = item.paid_amount;
        this.updateGrandTotal();
      });
    }
    // else if(type =="emp_status")
    // {
    //   modalRef = this.mService.open(EmpstatusComponent, modalOptions);
    // }

    //  modalRef.componentInstance.modalRef = modalRef;
  }

  updateTaxCodesFromProject(project: any) {
    if (!project) return;

    // Only auto-fill tax codes if type is "Project"
    if (this.isProjectType && project.sales_tax_id) {
      this.model.items.forEach(item => {
        if (item.item_no) { // Only for items with selected products
          item.tax_code = project.sales_tax_id;
          item.tax_rate = this.getTaxRate(project.sales_tax_id);
          item.total = this.calculateTotal(item);
        }
      });
      this.updateGrandTotal();
    }
    // For "Sales" type, do nothing (keep manual selections)
  }

  onSalesTypeChange() {
    const wasProjectMode = this.isProjectMode;
    this.isProjectMode = this.model.sales_type === 'Project';

    if (this.isProjectMode && this.model.bp_project) {
      // Store original tax codes before changing to Project mode
      this.model.items.forEach((item, index) => {
        if (item.item_no) {
          this.originalTaxCodes[index] = item.tax_code;
          item.tax_code = this.model.bp_project.sales_tax_id;
        }
      });
    }
    else if (wasProjectMode && !this.isProjectMode) {
      // Restore original tax codes when switching back to Sales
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
    //this.router.navigateByUrl('sales/invoice');
    this.tabService.back('sales/invoice', this.tabId);
  }

  // getFindItemData(item_id: any, type: any) {
  //   let url = "";
  //   let passParameter;
  //   if (type == "orders") {
  //     url = 'salesorder';
  //     passParameter = { orderId: item_id, type: 'invoice' };
  //   }
  //   else if (type == "delivery") {
  //     url = 'salesdelivery';

  //     passParameter = item_id;
  //   }

  //   this.apiService.post(url, passParameter)
  //     .subscribe(
  //       data => {
  //         let parentData = data.parentData;
  //         let res = data.data;
  //         let id = res.id;
  //         console.log("res:", res);
  //         delete res.id;
  //         let document_no;
  //         let base_type;
  //         if (type == "orders") {
  //           document_no = parentData.order_no;
  //           base_type = "sales_orders";
  //         }

  //         else if (type == "delivery") {
  //           document_no = parentData.delivery_no;
  //           base_type = "sales_delivery";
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
  //         this.model.freight_charges.forEach(item => {
  //           item.id = '';
  //         });
  //         this.model.freight_tax_amount = parentData.freight_tax_amount;
  //         this.model.sales_type = parentData.sales_type;
  //         this.model.project_name = parentData.project_name;
  //         this.model.bp_project_id = parentData.bp_project_id;
  //         this.model.bp_project = parentData.bp_project;

  //         if (res.length == 0) {
  //           this.alertService.showAlert('Warning', `Open Items data not available for selected Orders`, 'warning');

  //         }

  //         //   this.model = { ...this.model, ...res };
  //         this.model.items = res;
  //         this.model.items.forEach(item => {
  //           item.base_type = base_type;
  //           item.base_id = item.delivery_id;
  //           item.base_line_id = item.id;
  //           item.id = '';
  //           //item.quantity = item.quantity;
  //           item.quantity = item.remaining_qty || item.quantity;
  //           item.order_status = item.remaining_qty == item.quantity ? 2 : 1;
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

  this.apiService.post(url, passParameter)
    .subscribe(
      data => {
        let parentData = data.parentData;
        let res = data.data;
        let id = res.id;
        console.log("res:", res);
        delete res.id;
        let document_no;
        let base_type;
        if (type == "orders") {
          document_no = parentData.order_no;
          base_type = "sales_orders";
        }
        else if (type == "delivery") {
          document_no = parentData.delivery_no;
          base_type = "sales_delivery";
        }

        this.model.location_id = parentData.location_id;
        this.model.contact_person_id = parentData.contact_person_id;
        this.model.customer_ref_no = parentData.customer_ref_no;
        this.model.payment_term_id = parentData.payment_term_id;
        this.model.branch_id = parentData.branch_id;
        this.model.narration = parentData.narration;
        this.model.discount_percent = parentData.discount_percent;
        this.model.discount = parentData.discount;
        this.model.round_off = parentData.round_off;
        this.model.freight = parentData.freight;
        this.model.tax = parentData.tax;
        this.model.total = parentData.total;
        this.model.freight_charges = parentData.freight_charges;
        this.model.freight_charges.forEach(item => {
          item.id = '';
        });
        this.model.freight_tax_amount = parentData.freight_tax_amount;
        this.model.sales_type = parentData.sales_type;
        this.model.project_name = parentData.project_name;
        this.model.bp_project_id = parentData.bp_project_id;
        this.model.bp_project = parentData.bp_project;

        if (res.length == 0) {
          this.alertService.showAlert('Warning', `Open Items data not available for selected Orders`, 'warning');
        }

        this.model.items = res;

        // Use forEach with index parameter
        this.model.items.forEach((item, index) => {
          item.base_type = base_type;
          item.base_id = item.delivery_id;
          item.base_line_id = item.id;
          item.id = '';
          item.quantity = item.remaining_qty || item.quantity;
          item.order_status = item.remaining_qty == item.quantity ? 2 : 1;
          item.item_id = item.item_id;
          item.unit_price = item.unit_price;
          item.tax_code = item.tax_code || this.default_tax_code;
          item.tax_rate = this.getTaxRate(item.tax_code || this.default_tax_code);

          // Use the new calculation method instead of old calculateTotal
          this.calculateLineTotals(index, true);
        });

        this.model.remarks = "Based on Sales " + type + " " + document_no + ".\n";
        console.log("Final items:", this.model);
        this.updateGrandTotal();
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

    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_advance', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_advance', this.model);
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    // console.log("right click")
    this.contextMenu.show(event, item, this.contextMenuOptions);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    //console.log("right click")
    this.contextMenu.show(event, '', this.contextMainMenuOptions);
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
  //alert('Action clicked: ' + option.action); // ✅ DEBUG (remove later)

  const action = this.actionMap[option.action];

  if (action) {
    action(item);
  } else {
    console.error(`Action '${option.action}' is not defined in the action map`);
  }
}


  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("sales_advance", this.model.id, "sales");
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
  }



  findRecord() {
    this.title = "View Advance Payment";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'advancepayment');
  }

  addNewRecord() {

    this.title = "Add Advance Payment";
    this.iconButtonService.addNewRecord('advancepayment', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Advance Payment";
    this.iconButtonService.previousRecord(this.model.id, 'advancepayment');
  }

  nextRecord() {
    this.title = "View Advance Payment";
    this.iconButtonService.nextRecord(this.model.id, 'advancepayment');
  }

  firstRecord() {
    this.title = "View Advance Payment";
    this.iconButtonService.firstRecord('advancepayment', this.model.id);
  }

  async lastRecord() {
    this.title = "View Advance Payment";
    await this.iconButtonService.lastRecord(this.model.id, 'advancepayment');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'advancepayment');
  }

  async duplicateRecord() {
    this.title = "Add Advance Payment";
    await this.iconButtonService.duplicateRecord('advancepayment', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordSalesAdvPay(this.model, 'advancepayment');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/sales-invoice');
    this.iconButtonService.downloadPdf(this.model, 'sales_advancepayment');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'advancepayment');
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

    // Check if the Tab key is pressed and the input field is empty
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();  // Prevent the default tab behavior if needed
      this.openAddModal(modelType, index)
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

      if (!this.itemsToDelete.includes(item.id)) {
        this.itemsToDelete.push(item.id);
      }
    } else {

      this.model.items.splice(index, 1);
    }


    this.model.items = [...this.model.items];
    this.updateGrandTotal();
  }





  deleteItem(item: any, index: number): void {
    this.modalService.deleteItem(this, 'advancepayment', item.id, index);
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

  // In your component
  formatNumberOnBlur(event: FocusEvent, field: string) {
    const input = event.target as HTMLInputElement;
    const rawValue = input.value.replace(/[^0-9.]/g, '');
    this[field] = rawValue; // Update the model with raw value
    input.value = this.numberFormatPipe.transform(rawValue); // Display formatted
  }

  unformatNumberOnFocus(event: FocusEvent) {
    const input = event.target as HTMLInputElement;
    input.value = input.value.replace(/[^0-9.]/g, '');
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

  changeDiscount(type: any) {
    let total_after_discount = this.model.items.reduce((sum, item) => {
      return sum + (parseFloat(item.total_after_discount) || 0);
    }, 0);

    this.model.sub_total = this.formatNumber(total_after_discount);

    let discount_percent = parseFloat(this.model.discount_percent) || 0;
    let discount_amount = parseFloat(this.model.discount) || 0;

    if (type == "discount_percent") {
      if (discount_percent == 0 || !discount_percent) {
        this.model.discount_percent = 0;
        this.model.discount = 0;
      }

      if (discount_percent > 0) {
        // If discount percentage is entered, calculate discount amount
        discount_amount = total_after_discount * (discount_percent / 100);
        this.model.discount_percent = this.formatNumber(discount_percent);
        this.model.discount = this.formatNumber(discount_amount); // Round to 2 decimal places
      }
    }
    else if (type == "discount") {
      if (discount_amount == 0 || !discount_amount) {
        this.model.discount_percent = 0;
        this.model.discount = 0;
      }

      if (discount_amount > 0) {
        // If discount amount is entered, calculate discount percentage
        discount_percent = (discount_amount / total_after_discount) * 100;
        this.model.discount = this.formatNumber(discount_amount);
        this.model.discount_percent = this.formatNumber(discount_percent);
      }
    }


    // Apply discount to each item proportionally
    this.model.items.forEach(item => {
      const item_total_after_discount = parseFloat(item.total_after_discount) || 0;
      discount_percent = this.model.discount_percent;
      discount_amount = this.model.discount;
      let footer_discount = 0;
      if (discount_percent == 0 && discount_amount == 0) {
        footer_discount = 0;
      }
      else if (discount_percent > 0) {
        // Calculate discount for each item based on percentage
        footer_discount = item_total_after_discount * (discount_percent / 100);
      } else if (discount_amount > 0) {
        // Distribute discount proportionally based on item total
        footer_discount = (item_total_after_discount / total_after_discount) * discount_amount;
      }
      item.footer_discount = this.formatNumber(footer_discount);

      item.total = this.formatNumber(item_total_after_discount - footer_discount);
    });
    this.updateGrandTotal();
  }


  // discountValidate(dbm_type) {
  //   const sub_total = parseFloat(this.model.sub_total) || 0;
  //   const dbm_percent = parseFloat(this.model.dbm_percent) || 0;
  //   const dbm_amount = parseFloat(this.model.dbm_amount) || 0;
  //   if (dbm_percent > 100) {
  //     this.alertService.showAlert('Warning', `DBM % cannot exceed the 100%.`, 'warning');
  //     this.model.discount = 0; // Clear the error if discount is valid
  //     this.model.discount_percent = 0;
  //     this.model.dbm_amount = 0; // Clear the error if discount is valid
  //     this.model.dbm_percent = 0;
  //     return;
  //   }
  //   else if (dbm_amount > sub_total) {
  //     this.alertService.showAlert('Warning', `DBM cannot exceed the Total (${sub_total}).`, 'warning');
  //     this.model.discount = 0; // Clear the error if discount is valid
  //     this.model.discount_percent = 0;
  //     this.model.dbm_amount = 0; // Clear the error if discount is valid
  //     this.model.dbm_percent = 0;
  //     return;
  //   }

  //   let total_tax_amount = this.model.items.reduce((sum, item) => {
  //     return sum + (parseFloat(item.tax_amount) || 0);
  //   }, 0);

  //   let dbm_amount1 = 0;
  //   let dbm_percent1 = 0
  //   if (dbm_type == "dbm_percent") {
  //     if (dbm_percent > 0) {
  //       dbm_amount1 = ((sub_total * dbm_percent) / 100);

  //     }
  //     this.model.dbm_amount = this.formatNumber(dbm_amount1);
  //     this.model.dbm_flg = 'dbm_percent';
  //   }
  //   else if (dbm_type == "dbm_amount") {

  //     if (dbm_amount > 0) {
  //       dbm_percent1 = ((dbm_amount / sub_total) * 100);

  //     }
  //     this.model.dbm_percent = this.formatNumber(dbm_percent1);
  //     this.model.dbm_flg = 'dbm_amount';
  //   }
  //   this.model.items.forEach(item => {
  //     const item_total_after_discount = parseFloat(item.total_after_discount) || 0;
  //     let footer_discount = 0;

  //     if (dbm_percent > 0) {
  //       footer_discount = item_total_after_discount * (dbm_percent / 100);
  //     } else if (dbm_amount > 0 && sub_total > 0) {
  //       footer_discount = (item_total_after_discount / sub_total) * dbm_amount;
  //     }

  //     item.footer_discount = this.formatNumber(footer_discount);
  //     item.total = this.formatNumber(item_total_after_discount - footer_discount);
  //   });


  //   let tax_amount = total_tax_amount * (this.model.dbm_percent / 100)

  //   this.model.gross_amount = this.formatNumber(this.model.dbm_amount)
  //   this.model.tax = this.formatNumber(tax_amount)
  //   this.updateGrandTotal();

  // }

  discountValidate(dbm_type) {
  const sub_total = parseFloat(this.model.sub_total) || 0;
  const dbm_percent = parseFloat(this.model.dbm_percent) || 0;
  const dbm_amount = parseFloat(this.model.dbm_amount) || 0;

  if (dbm_percent > 100) {
    this.alertService.showAlert('Warning', `DBM % cannot exceed the 100%.`, 'warning');
    this.model.discount = 0;
    this.model.discount_percent = 0;
    this.model.dbm_amount = 0;
    this.model.dbm_percent = 0;
    return;
  }
  else if (dbm_amount > sub_total) {
    this.alertService.showAlert('Warning', `DBM cannot exceed the Total (${sub_total}).`, 'warning');
    this.model.discount = 0;
    this.model.discount_percent = 0;
    this.model.dbm_amount = 0;
    this.model.dbm_percent = 0;
    return;
  }

  let total_tax_amount = this.model.items.reduce((sum, item) => {
    return sum + (parseFloat(item.tax_amount) || 0);
  }, 0);

  let dbm_amount1 = 0;
  let dbm_percent1 = 0;

  if (dbm_type == "dbm_percent") {
    if (dbm_percent > 0) {
      dbm_amount1 = ((sub_total * dbm_percent) / 100);
    }
    this.model.dbm_amount = this.formatNumber(dbm_amount1);
    this.model.dbm_flg = 'dbm_percent';
  }
  else if (dbm_type == "dbm_amount") {
    if (dbm_amount > 0) {
      dbm_percent1 = ((dbm_amount / sub_total) * 100);
    }
    this.model.dbm_percent = this.formatNumber(dbm_percent1);
    this.model.dbm_flg = 'dbm_amount';
  }

  // Recalculate all line items with the new DBM values
  this.model.items.forEach((item, index) => {
    this.calculateLineTotals(index, true);
  });

  let tax_amount = total_tax_amount * (parseFloat(this.model.dbm_percent) / 100);

  this.model.gross_amount = this.formatNumber(this.model.dbm_amount);
  this.model.tax = this.formatNumber(tax_amount);
  this.updateGrandTotal();
}

  get activeItems() {

    const active = this.model.items?.filter(i => !i.is_deleted) || [];

    console.log('Active items debug:', {
      totalItems: this.model.items?.length,
      activeItems: active.length,
      items: active.map(item => ({
        item_id: item.item_id,
        item_no: item.item_no,
        is_deleted: item.is_deleted
      }))
    });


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
        base_type: ''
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

  //   this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.invoice_date)
  //     .subscribe(exchange_rate => {
  //       this.model.exchange_rate = exchange_rate;
  //     });
  // }
  getExchangeRate() {
    const requestKey = `${this.model.currency_id}_${this.model.invoice_date}`;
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
      this.model.invoice_date,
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
    if (currencyId && this.model.invoice_date) {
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
      if (!this.model.invoice_date) {
        console.warn('Document Date is not set');
        return;
      }
      baseDate = new Date(this.model.invoice_date);
      break;

    case 'Posting Date':
      if (!this.model.posting_date) {
        console.warn('Posting Date is not set');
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
  if (this.model.currency_id && this.model.invoice_date) this.getExchangeRate();
}
  
}