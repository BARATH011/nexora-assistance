import { ChangeDetectorRef, Component, DoCheck, ElementRef, EventEmitter, Input, OnChanges, Output, QueryList, SimpleChanges, TemplateRef, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';

import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';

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
import { FindquoteComponent } from '../../quotation/findquote/findquote.component';
import { FindorderComponent } from '../../orders/findorder/findorder.component';
import Swal from 'sweetalert2';
import { AlertService } from 'src/app/_services/alert.service';
import { CanComponentDeactivate } from 'src/app/_guard/unsaved-changes.guard';
import { Observable, Subscription, forkJoin } from 'rxjs';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FindreceiptComponent } from '../../goodsreceipt/findreceipt/findreceipt.component';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { DownPaymentComponent } from 'src/app/masters/down-payment/down-payment.component';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { BatchesSetupComponent } from 'src/app/masters/items/batches-setup/batches-setup.component';
import { SerialnoSetupComponent } from 'src/app/masters/items/serialno-setup/serialno-setup.component';


@Component({
  selector: 'purchase-addinvoice',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './addinvoice.component.html',
  styleUrl: './addinvoice.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddinvoiceComponent implements CanComponentDeactivate, OnChanges, DoCheck {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  // contextMenuOptions = [
  //   // { label: 'Edit', action: 'edit' },
  //   { label: 'Relationship-Map', action: "openRelationshipMap" },
  //   //  { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
  //   //  { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },
  //   { label: 'Delete', action: 'delete' }
  // ];
  contextMenuOptions = [];
  contextMainMenuOptions = [];
  // contextMainMenuOptions = [
  //   { label: 'Relationship-Map', action: "openRelationshipMap" },
  //   //{ label: 'Cancel', action: 'cancel' }
  //   //  { label: 'Delete', action: 'delete' }
  // ];

  // contextMenuOptions: Array<{ label: string; action: string }>;
  // contextMainMenuOptions: Array<{ label: string; action: string }>;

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
  ]
  fileUrl = DattaConfig.fileUrl;
  types = "purchase_invoice";
  //title: any = "Add Purchase Invoice";
  model: any = {
    id: '',
    status: 'Open',
    buyer: { last_name: '', first_name: '' },
    owner: { last_name: '', first_name: '' },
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
  private oldModel: any;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChild('confirmUpdateModal') confirmUpdateModal!: TemplateRef<any>;
  country_list: any;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  state_list: any = [];
  errors: Array<string> = [];
  item_service_type_list: any = [{ id: 'Item', name: 'Item' }, { id: 'Service', name: 'Service' },]
    ;
  type_list = [
    { id: 'Purchase', value: 'Trading' },
    { id: 'Project', value: 'Service' },
    { id: 'Internal Purchase', value: 'Internal Purchase' }
  ];
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  editMode: boolean = false;
  accountData: any;
  sales_emp_list: any;
  location_list: any = [];
  items_list: any = [];
  transaction_type_list: any = [
    { id: 'Bill of Supply', name: 'Bill of Supply' },
  ]
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  grandTotal: any;
  uom_group_list: any;
  item_list: any;
  itemsToDelete: any[] = [];
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  formChanged: any = false;
  chartaccount_list: any;

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;
  private exchangeRateRequestId = 0;
  private exchangeRateInFlightKey: string | null = null;
  dateError: string = '';
  is_disabled: boolean = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: string;
  login_user: any;
  default_tax_code: string;
  purchase_order_id: any = '';
  purchase_receipt_id: any = '';
  screen_type: any = '';
  cost_heads_list: any = [];
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
  company_list: any;
  branchshowroom_list: any;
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
    private alertService: AlertService,
    private loadingService: LoadingService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private contextMenuService: ContextmenuService,
    private exchangeRateService: ExchangeRateService,
    private cdr: ChangeDetectorRef
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    // this.default_tax_code = this.tabService.getDefaultTaxCode('purchase') || '';
    this.default_tax_code = '9';
    this.login_user = this.userService.getEmpDetails();
  }


  ngOnInit() {
    // this.initializeContextMenus();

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
        // this.is_disabled = this.model.status !== "Open";
        this.is_disabled = this.model.id != '';
        this.model.sub_total = this.formatNumber(this.model.sub_total);
        this.model.discount = this.formatNumber(this.model.discount);
        this.model.tax = this.formatNumber(this.model.tax);
        this.model.gross_amount = this.formatNumber(this.model.gross_amount);
        this.model.freight = this.formatNumber(this.model.freight);
        this.model.round_off = this.formatNumber(this.model.round_off);
        this.model.total = this.formatNumber(this.model.total);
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
  initializeContextMenus() {
    // this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_invoice', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_invoice', this.model);
  }
  setupAddMode() {

    this.is_disabled = false;
    //this.title = "Add Purchase Invoice";
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    this.model = {
      id: '',
      status: 'Open',
      purchase_type: 'Trading',
      project_name: '',
      currency_type: 'BP Currency',
      sales_emp_id: this.login_user.id,
      buyer: this.login_user || { last_name: '', first_name: '' },
      owner: { last_name: '', first_name: '' },
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '9', total: '', uom_code: '', remarks: '', base_type: ''
      }],
      branch_id: this.default_branch_id,
      location_id: 1,
      transaction_type: '',
      vendor_id: '', invoice_no: '', invoice_date: '', posting_date: '', name: '', contact_person_id: '',
      payment_term_id: '', bp_project_id: '', owner_id: '', sub_total: '', discount_percent: '',
      discount: '', tax: '', round_off: '', total: '', remarks: '', freight: '', applied_amount: '', paid_amount: '',
      balance_amount: '', currency_id: '',
      gross_amount: '', freight_tax_amount: '', narration: ''
    };
    let invoice_date = this.current_date.toISOString().slice(0, 10);
    this.model.invoice_date = invoice_date;
    // this.model.valid_until = this.addOneMonth(this.current_date);
    this.model.posting_date = invoice_date;
    // this.contextMenuOptions = [];
    this.contextMenuOptions = [
      // { label: 'Edit', action: 'edit' },
      // { label: 'Relationship-Map', action: "openRelationshipMap" },
      { label: 'Batch / Serial Number', action: 'batch_serialno' },

      { label: 'Delete', action: 'delete' }
    ];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    //this.title = "Edit Purchase Invoice";
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(this.itemId);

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
        tax_code: '9',
        total: '',
        uom_code: '',
        remarks: '',
        base_type: ''
      });

      // Update the grand total
      this.updateGrandTotal();
    }
  }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);

    if (field === "unit_price") {
      // No additional logic for unit_price, but kept here for future updates

    }
    else if (field === "discount_percent") {
      this.validateDiscount(this.model.items[index]);
      this.model.items[index].discount = this.calculateDiscountAmount(this.model.items[index]); // Ensure both values are updated
    }
    else if (field === "discount") {
      this.validateDiscount(this.model.items[index]);
      this.model.items[index].discount_percent = this.calculateDiscountPercent(this.model.items[index]); // Ensure both values are updated
    }
    else if (field === "quantity") {
      let value = parseFloat(event.target.value) || 0; // Convert input to number, default to 0
      this.model.items[index][field] = value;
      let quotation_quantity = parseFloat(this.model.items[index]['order_quantity']) || 0;
      this.model.items[index]['order_status'] = value >= quotation_quantity ? 2 : 1;
      let manage_itemby_id = this.model.items[index].manage_itemby_id;
      if (manage_itemby_id == 2) {
        this.model.items[index].serialno_setup.total_needed = val;
        let total_created = this.model.items[index].serialno_setup.total_created;
        this.model.items[index].serialno_setup.remaining_created = val - total_created;
      }
      else if (manage_itemby_id == 3) {
        this.model.items[index].batches_setup.total_needed = val;
        let total_created = this.model.items[index].batches_setup.total_created;
        this.model.items[index].batches_setup.remaining_created = val - total_created;
      }
    }

    // Ensure total values are recalculated once at the end
    this.updateGrandTotal();
  }


  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  // validateDiscount(item: any) {
  //   this.modalService.validateDiscount(this, item);

  // }
  validateDiscount(item: any) {
    const sub_total = parseFloat(item.sub_total) || 0;
    let discount_percent = parseFloat(item.discount_percent) || 0;
    let discount = parseFloat(item.discount) || 0;

    // **Validate Discount Percentage (Max 100%)**
    if (discount_percent > 100) {
      this.alertService.showAlert('Warning', `Discount % cannot exceed 100%.`, 'warning');
      item.discount_percent = 0; // Set max allowed value
      item.discount = 0; // Recalculate discount amount
      return;
    }

    // **Validate Discount Amount (Cannot exceed subtotal)**
    else if (discount > sub_total) {
      this.alertService.showAlert('Warning', `Discount cannot exceed the Total (${sub_total}).`, 'warning');
      item.discount = 0; // Set max allowed value
      item.discount_percent = 0; // Set discount percent to 100%
      return;
    }

    // // **Recalculate Discount if Only One Value is Provided**
    // if (discount_percent > 0) {
    //   item.discount = parseFloat((sub_total * (discount_percent / 100)).toFixed(2));
    // } else if (discount > 0) {
    //   item.discount_percent = parseFloat(((discount / sub_total) * 100).toFixed(2));
    // } else {
    //   item.discount = 0;
    //   item.discount_percent = 0;
    // }

    // **Call Grand Total Calculation if Valid**
    //this.updateGrandTotal();
  }


  discountValidate() {
    const sub_total = parseFloat(this.model.sub_total) || 0;
    const discount_percent = parseFloat(this.model.discount_percent) || 0;
    const discount_amount = parseFloat(this.model.discount) || 0;

    if (discount_percent > 100) {
      this.alertService.showAlert('Warning', `Discount % cannot exceed the 100%.`, 'warning');
      this.model.discount = 0;
      this.model.discount_percent = 0;
      return;
    }
    else if (discount_amount > sub_total) {
      this.alertService.showAlert('Warning', `Discount cannot exceed the Total (${sub_total}).`, 'warning');
      this.model.discount = 0;
      this.model.discount_percent = 0;
      return;
    }
    // Intentionally no recompute here — recalculating on every keystroke was
    // resetting model.discount_percent from the (still old) line items before
    // changeDiscount() on blur ever got a chance to apply the new % typed in.
    // changeDiscount() on blur now owns the full recalculation.
  }

  // discountValidate() {
  //   const sub_total = parseFloat(this.model.sub_total) || 0;
  //   const discount_percent = parseFloat(this.model.discount_percent) || 0;
  //   const discount = parseFloat(this.model.discount) || 0;
  //   if (discount_percent > 100) {
  //     this.alertService.showAlert('Warning', `Discount % cannot exceed the 100%.`, 'warning');
  //     this.model.discount = 0; // Clear the error if discount is valid
  //     this.model.discount_percent = 0;
  //     return;
  //   }
  //   else if (discount > sub_total) {
  //     this.alertService.showAlert('Warning', `Discount cannot exceed the Total (${sub_total}).`, 'warning');
  //     this.model.discount = 0; // Clear the error if discount is valid
  //     this.model.discount_percent = 0;
  //     return;
  //   } else {
  //     // item.total = this.calculateTotal(item);

  //     this.updateGrandTotal();
  //   }
  // }


  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }




  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    console.log('items:', value);
    //this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
  }

  calculateTotal(item: any): number {
    const total_after_discount = parseFloat(item.total_after_discount) || 0;
    const footer_discount = parseFloat(item.footer_discount) || 0;
    const total = total_after_discount - footer_discount;
    const tax_rate = parseFloat(item.tax_rate) || 0;
    const tax_amount = total * tax_rate / 100;
    item.tax_amount = tax_amount;

    return total;

  }

  calculateDiscountAmount(item: any) {
    const sub_total = parseFloat(item.sub_total) || 0;
    const discount_percent = parseFloat(item.discount_percent) || 0;

    let discount_amount = 0;

    if (sub_total > 0 && discount_percent > 0) { // Prevent division by zero
      discount_amount = (sub_total * discount_percent) / 100;
    }

    return discount_amount.toFixed(2); // Round to 2 decimal places
  }


  calculateDiscountPercent(item: any) {
    const sub_total = parseFloat(item.sub_total) || 0;
    const dicount_amount = parseFloat(item.discount) || 0;
    let discount_percent = 0;
    if (sub_total > 0) {
      item.discount_percent = (dicount_amount / sub_total) * 100;

    }
    return discount_percent.toFixed(2);
  }

  changeDiscount(type: any) {
    // Same formula as the Goods Receipt / Purchase Order screens: one discount %
    // applied uniformly to every active item's own base (qty * unit price).
    let totalBase = this.model.items.reduce((sum, item) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const quantity = parseFloat(item.quantity) || 0;
      const unitPrice = parseFloat(item.unit_price) || 0;
      return sum + (quantity * unitPrice);
    }, 0);

    if (totalBase === 0) {
      this.model.discount = 0;
      this.model.discount_percent = 0;
      this.updateGrandTotal();
      return;
    }

    let discountPercent = parseFloat(this.model.discount_percent) || 0;
    let discountAmount = parseFloat(this.model.discount) || 0;

    if (type == "discount_percent") {
      if (discountPercent < 0) discountPercent = 0;
      if (discountPercent > 100) {
        discountPercent = 100;
        this.alertService.showAlert('Warning', `Discount % cannot exceed 100%.`, 'warning');
      }
    } else if (type == "discount_amount") {
      if (discountAmount < 0) discountAmount = 0;
      if (discountAmount > totalBase) {
        discountAmount = totalBase;
        this.alertService.showAlert('Warning', `Discount cannot exceed the Total (${totalBase}).`, 'warning');
      }
      discountPercent = totalBase > 0 ? (discountAmount / totalBase) * 100 : 0;
    }

    this.model.items.forEach((item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;
      item.discount_percent = discountPercent;
    });

    this.updateGrandTotal();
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
        base_type: ''
      });
    }

    return active;
  }



  // updateGrandTotal(): void {
  //   let sub_total = 0;
  //   let tax_amount = 0;
  //   let total_footer_discount = 0;
  //   let freight_charges = parseFloat(this.model.freight) || 0;
  //   let freight_tax_amount = parseFloat(this.model.freight_tax_amount) || 0;
  //   let round_off = parseFloat(this.model.round_off) || 0;
  //   let discount_percent = parseFloat(this.model.discount_percent) || 0;
  //   let discount_amount = parseFloat(this.model.discount) || 0;
  //   let gross_amount = 0;

  //   // **Step 1: First, Calculate Subtotal and Individual Discounts**
  //   this.model.items.forEach(item => {
  //     // Calculate sub total for each item
  //     const quantity = parseFloat(item.quantity) || 0;
  //     const unit_price = parseFloat(item.unit_price) || 0;
  //     item.sub_total = quantity * unit_price;

  //     const item_sub_total = parseFloat(item.sub_total) || 0;
  //     let item_discount_percent = parseFloat(item.discount_percent) || 0;
  //     let item_discount = parseFloat(item.discount) || 0;

  //     // **Ensure discount calculations only happen when sub_total > 0**
  //     if (item_sub_total > 0) {
  //       if (item_discount_percent > 0) {
  //         item.discount = parseFloat((item_sub_total * (item_discount_percent / 100)).toFixed(2));
  //       } else if (item_discount > 0) {
  //         item.discount_percent = parseFloat(((item_discount / item_sub_total) * 100).toFixed(2));
  //       } else {
  //         item.discount = 0;
  //         item.discount_percent = 0;
  //       }
  //     } else {
  //       item.discount = 0;
  //       item.discount_percent = 0;
  //     }

  //     // Calculate total after discount for the item
  //     item.total_after_discount = parseFloat((item.sub_total - item.discount).toFixed(2));
  //     sub_total += item.total_after_discount;
  //   });

  //   // **Step 2: Compute Footer Discount Correctly**
  //   if (discount_percent > 0) {
  //     discount_amount = parseFloat((sub_total * (discount_percent / 100)).toFixed(2));
  //   }

  //   // **Step 3: Distribute Footer Discount Proportionally**
  //   this.model.items.forEach(item => {
  //     let footer_discount = 0;
  //     if (sub_total > 0) {
  //       if (discount_percent > 0) {
  //         footer_discount = parseFloat((item.total_after_discount * (discount_percent / 100)).toFixed(2));
  //       } else if (discount_amount > 0) {
  //         footer_discount = parseFloat(((item.total_after_discount / sub_total) * discount_amount).toFixed(2));
  //       }
  //     }

  //     item.footer_discount = footer_discount;
  //     total_footer_discount += footer_discount;

  //     // Update final total for the item
  //     const item_total = parseFloat((item.total_after_discount - footer_discount).toFixed(2));
  //     item.total = item_total;

  //     // **Step 4: Calculate Tax**
  //     const tax_rate = parseFloat(item.tax_rate) || 0;
  //     const tax_amount1 = parseFloat((item_total * tax_rate / 100).toFixed(2));
  //     item.tax_amount = tax_amount1;
  //     tax_amount += tax_amount1;

  //     // **Step 5: Update Gross Amount**
  //     gross_amount += item_total;
  //   });

  //   // **Step 6: Calculate Final Grand Total**
  //   let grandTotal = parseFloat((sub_total - total_footer_discount + tax_amount - round_off + freight_charges + freight_tax_amount).toFixed(2));

  //   // **Step 7: Assign Formatted Values to Model**
  //   this.model.sub_total = this.formatNumber(sub_total);
  //   this.model.gross_amount = this.formatNumber(gross_amount);
  //   this.model.tax = this.formatNumber(tax_amount + freight_tax_amount);
  //   //this.model.discount = this.formatNumber(total_footer_discount);
  //   this.model.total = this.formatNumber(grandTotal);
  // }

  updateGrandTotal(): void {
    let sub_total = 0;
    let total_after_discount = 0;
    let total_discount = 0;
    let grand_total = 0;

    // Calculate line item totals — discount_percent is now the single source of
    // truth for every item (same formula as the Goods Receipt / Purchase Order
    // screens), so it is never deducted a second time at the footer level below.
    this.model.items.forEach((item: any) => {
      if (item.item_id && !item.is_deleted) {
        const quantity = parseFloat(item.quantity) || 0;
        const unitPrice = parseFloat(item.unit_price) || 0;
        const lineSubtotal = quantity * unitPrice;
        item.sub_total = this.formatNumber(lineSubtotal);

        let discountPercent = parseFloat(item.discount_percent) || 0;
        if (discountPercent < 0) discountPercent = 0;
        if (discountPercent > 100) discountPercent = 100;

        const actualDiscount = lineSubtotal > 0
          ? Math.round(((lineSubtotal * discountPercent) / 100) * 100) / 100
          : 0;

        item.discount_percent = discountPercent;
        item.discount = this.formatNumber(actualDiscount);

        const lineTotalAfterDiscount = Math.round((lineSubtotal - actualDiscount) * 100) / 100;
        item.total = this.formatNumber(lineTotalAfterDiscount);

        // ✅ Tax is 0 at item level
        item.tax_amount = 0;

        sub_total += item.base_type === 'purchase_receipt'
          ? Math.round(lineSubtotal * 100) / 100
          : lineSubtotal;
        total_discount += actualDiscount;
        total_after_discount += lineTotalAfterDiscount;
      }
    });

    // Footer Discount/Discount% simply reflect the sum of the per-item discounts
    // computed above — no second deduction against the already-discounted total.
    this.model.discount = this.formatNumber(total_discount);
    this.model.discount_percent = this.formatNumber(sub_total > 0 ? (total_discount / sub_total) * 100 : 0);

    const grossAmount = total_after_discount;

    // ✅ Preserve manually entered tax (do not recalculate from items)
    const tax = parseFloat(this.model.tax) || 0;
    this.model.tax = this.formatNumber(tax);

    const freight = parseFloat(this.model.freight) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;
    const downPayment = parseFloat(this.model.down_payment) || 0;

    // Final total: Gross Amount + Tax + Freight - Round Off - Down Payment
    // grand_total = grossAmount + tax + freight - roundOff - downPayment;
    // Fixed
    grand_total = grossAmount + tax + freight + roundOff - downPayment;

    this.model.sub_total = this.formatNumber(sub_total);
    this.model.gross_amount = this.formatNumber(grossAmount);
    this.model.total = this.formatNumber(grand_total);
  }

  onFooterTaxChange(): void {
    const taxValue = parseFloat(this.model.tax) || 0;
    this.model.tax = this.formatNumber(taxValue);
    this.updateGrandTotal();
  }

  get totalQuantity(): number {
    return this.model.items.reduce((sum, item) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);
  }

  get totalSoldPrice(): number {
    let total = 0;
    this.model.items.forEach((item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;
      const quantity = parseFloat(item.quantity) || 0;
      const unitPrice = parseFloat(item.unit_price) || 0;
      total += quantity * unitPrice;
    });
    return total;
  }
  get totalINRValue(): number {
    let total = 0;
    this.model.items.forEach((item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;
      total += this.getINRValue(item);
    });
    return total;
  }
  // updateGrandTotal(): void {
  //   this.modalService.updatePurchaseGrandTotal(this);
  // }

  setNumberFormat(value: any, key: any): void {
    this.model[key] = this.formatNumber(value || 0);
  }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(2);
    }
    return '';
  }
  private toDateInputFormat(dateValue: any): string {
    if (!dateValue) return '';

    if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return dateValue;
    }

    if (typeof dateValue === 'string' && dateValue.includes('T')) {
      return dateValue.split('T')[0];
    }

    const parsed = new Date(dateValue);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().slice(0, 10);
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
    let parent_id = this.model.invoice_no;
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

      this.alertService.showAlert("Warning!", `Quantity should be minimum 0.5.`, "warning");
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

      return item.item_id !== '' && !item.inventory_account_id;
    });

    if (invaliItemsCA.length > 0) {

      this.alertService.showAlert("Warning!", `G/L Account is required.`, "warning");
      return;
    }

    if (!this.model.total || this.model.total < 0) {
      this.alertService.showAlert("Warning!", "Total Amount Due must be greater than Zero.", "warning");
      return;
    }



    const isUpdate = !(itemId == "" || itemId == undefined);

    if (isUpdate) {
      // EDIT MODE (Update button): show the custom Confirm Update warning modal
      this.mService.open(this.confirmUpdateModal, { centered: true, size: 'md' })
        .result.then(
          async (confirmed) => {
            if (confirmed === true) {
              await this.processSaveOrUpdate(dataModel, parent_id, itemId);
            }
          },
          () => {
            console.log("Update cancelled by the user.");
          }
        );
    } else {
      // ADD MODE (Save button): no confirmation popup, save directly
      await this.processSaveOrUpdate(dataModel, parent_id, itemId);
    }
  }

  private async processSaveOrUpdate(dataModel: any, parent_id: any, itemId: any) {
    try {
      let basetypeDirect = this.model.items.filter(item => item.base_type == "")
      let basetypeOrders = this.model.items.filter(item => item.base_type == "Orders")
      if (basetypeDirect.length > 0 || basetypeOrders.length > 0) {

        // Separate arrays for serialno_setup and batches_setup
        const serialnoSetupItems = this.model.items
          .filter(item => item.serialno_setup)
          .map(item => item.serialno_setup);

        const batchesSetupItems = this.model.items
          .filter(item => item.batches_setup)
          .map(item => item.batches_setup);

        console.log("batchesSetupItems:", batchesSetupItems);
        console.log("serialnoSetupItems:", serialnoSetupItems);
        // Mark the first remaining serial number and batch as selected
        serialnoSetupItems.forEach(rowItem => rowItem.is_selected = false);
        const serialIndex = serialnoSetupItems.findIndex(rowItem => rowItem.remaining_created != 0);
        if (serialIndex !== -1) {
          serialnoSetupItems[serialIndex].is_selected = true;
        }

        batchesSetupItems.forEach(rowItem => rowItem.is_selected = false);
        if (batchesSetupItems.length > 0) {
          batchesSetupItems[0].is_selected = true;
        }

        const totalSerialRemainingCreated = serialnoSetupItems.reduce((sum, item) => sum + item.remaining_created, 0);
        const totalBatchRemainingCreated = batchesSetupItems.reduce((sum, item) => sum + item.remaining_created, 0);

        console.log("totalSerialRemainingCreated:", totalSerialRemainingCreated);
        console.log("totalBatchRemainingCreated:", totalBatchRemainingCreated);
        if (totalSerialRemainingCreated > 0) {
          this.openSerialNoSetupModal(serialnoSetupItems, parent_id);
          return;
        } else if (totalBatchRemainingCreated > 0) {
          this.openBatchesSetupModal(batchesSetupItems, parent_id);
          return;
        }
      }

      if (itemId == "" || itemId == undefined) {
        this.saveItem(dataModel);
      } else {
        this.updateItem(dataModel);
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
    // this.apiService.get('purchaseinvoice/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.invoice_no = data.data;

    //       let invoice_date = this.current_date.toISOString().slice(0, 10);
    //       this.model.invoice_date = invoice_date;
    //       this.model.valid_until = this.addOneMonth(this.current_date);
    //       this.model.status = 'Open';
    //       this.addInput('');
    //     }
    //   );
  }



  getItemData(item_id: any) {
    this.apiService.get('purchaseinvoice/' + item_id)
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
          this.model.items.forEach((item: any) => {
            item.tax_code = '9';
            item.tax_rate = '0';
            item.tax_amount = 0;
          });
          this.addInput('');
          if (this.model.payment_term_id) {
            this.calculateDueDate();
          }
          this.initializeContextMenus();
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
          this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.chartaccount_list = dataList?.chartaccount_list;
          this.currency_list = dataList?.currency_list;
          this.userbranch_list = dataList?.userbranch_list;
          this.company_list = dataList?.company_list;
          this.branchshowroom_list = dataList?.branchshowroom_list;
          this.cost_heads_list = dataList?.cost_heads_list;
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

    this.apiService.post('purchaseinvoice/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPinvoiveDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
            this.formChanged = false;
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  // updateItem(model: any) {

  //   let itemId = model.id;
  //   this.apiService.post('purchaseinvoice/update/' + itemId, model)
  //     .subscribe(
  //       data => {
  //         if (data.status == "success") {
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setPinvoiveDataList(data.data);
  //           this.back();
  //           this.formChanged = false;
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

    this.apiService.post('purchaseinvoice/update/' + itemId, updateData)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {

            this.model.items = this.model.items.filter(item =>
              !item.is_deleted || !this.itemsToDelete.includes(item.id)
            );


            this.itemsToDelete = [];

            this.toastr.success(data.message, 'Success');
            this.masterService.setPinvoiveDataList(data.data);
            this.back();
            this.formChanged = false;
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating purchase invoice:', error);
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
    if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "supplier_vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);

        console.log("🔄 Vendor selected:", item.name);
        console.log("Vendor tax_applicable:", item.tax_applicable);

        // Store previous tax_applicable
        const previousTaxApplicable = this.model.tax_applicable;

        this.model.vendor = item;
        this.model.vendor_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.model.currency_id = item.currency_id;
        this.bp_currency_id = item.currency_id;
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
        // this.lead_time = item.lead_time;
        this.modalService.resetItems(this);
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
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
      // this.modalService.selectMultipleItems(this);

      console.log("Opening items modal with current tax_applicable:", this.model.tax_applicable);

      // ✅ First, make sure existing items are updated with current tax_applicable
      this.updateExistingItemsTaxCode();

      // Then open modal for new items
      this.modalService.selectMultipleItems(this, 3, '', this.model.tax_applicable);


      // modalOptions = {
      //   // backdrop: 'static',
      //   keyboard: false,
      //   size: 'lg'
      // };
      // modalRef = this.mService.open(FinditemComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 3; //purchase item
      // modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      //   // Check if warehouse with the same id already exists in selected_whse
      //   //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      //   this.model.items[index].item_no = item.item_no;
      //   this.model.items[index].item_id = item.id;
      //   this.model.items[index].quantity = 1;
      //   this.model.items[index].unit_price = item.unit_price;
      //   this.model.items[index].uom_code = item.uom_group_id;
      //   this.model.items[index].tax_code = item.p_tax_group_id;
      //   this.model.items[index].discount = 0.00;
      //   this.model.items[index].item_no = item.item_no;
      //   this.model.items[index].total = this.calculateTotal(this.model.items[index]);

      //   this.updateGrandTotal();

      //   this.addInput('');

      //   modalRef.close();
      // });
    }
    else if (type == "enquiry") {
      modalRef = this.mService.open('', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'enquiry')
      });
    }
    else if (type == "quotation") {
      modalRef = this.mService.open(FindquoteComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        this.getFindItemData(item, 'quotation')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "orders") {
      modalRef = this.mService.open(FindorderComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        console.log('item:', selecteditem);
        this.model.location_id = selecteditem.location_id;
        let selectedItemsIds = selecteditem.map((item: any) => item.id);
        console.log('item:', selectedItemsIds);

        this.getFindItemData(selectedItemsIds, 'orders')
        //this.getFindItemData(selecteditem, 'orders')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }

    else if (type == "receipt") {
      modalRef = this.mService.open(FindreceiptComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        console.log('item:', selecteditem);
        this.model.location_id = selecteditem.location_id;
        this.getFindItemData([selecteditem.id], 'receipt')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "freight_charges") {
      console.log("this.model.freight_charges:", this.model.freight_charges)
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        console.log('freight charges:', item);
        this.model.freight_charges = item.freight_charges;
        let freight_tax_amount = item.freight_tax_amount;
        let freight_amount = item.freight_amount;
        this.model.freight_tax_amount = freight_tax_amount;
        this.model.freight = this.formatNumber(freight_amount);
        this.updateGrandTotal();
      });
    }
    else if (type == "down_payment") {
      if (this.model.vendor_id == "") {

        this.alertService.showAlert("Warning!", `Please select Supplier.`, "warning");
        return;
      }
      let document_id;
      if (this.screen_type == 'purchase_order') {
        if (this.purchase_order_id == "" || this.purchase_order_id == undefined) {

          this.alertService.showAlert("Warning!", `Please select Purchase Order Details.`, "warning");
          return;
        }

        document_id = this.purchase_order_id;

      }
      else if (this.screen_type == 'purchase_receipt') {
        if (this.purchase_receipt_id == "" || this.purchase_receipt_id == undefined) {

          this.alertService.showAlert("Warning!", `Please select Sales Order Details.`, "warning");
          return;
        }

        document_id = this.purchase_receipt_id;

      }

      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      console.log("this.model.down_payment:", this.model.down_payment)
      modalRef = this.mService.open(DownPaymentComponent, modalOptions);
      modalRef.componentInstance.advance_payment = this.model.advance_payment || [];
      modalRef.componentInstance.module_type = 'purchase';
      modalRef.componentInstance.screen_type = this.screen_type;
      modalRef.componentInstance.customer_id = this.model.vendor_id;
      modalRef.componentInstance.document_id = document_id;
      modalRef.componentInstance.selectDocument.subscribe((item: any) => {
        console.log('down_payment:', item);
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
        console.log('paymentMeans:', item);
        this.model.payment_means = item;


        this.model.applied_amount = item.paid_amount;
        this.updateGrandTotal();
      });
    }
    else if (type == "accounts") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //this.model.accounts[index].account_id = this.model.accounts[index].id;
        this.model.items[index].inventory_account_id = item.id;
        this.model.items[index].accounts = item;


        modalRef.close();
      });
    }

    //  modalRef.componentInstance.modalRef = modalRef;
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
    const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
    else {
      this.model.contact_person_id = this.model.vendor?.contactPersons[0]?.id
    }
  }
  back() {
    //this.router.navigateByUrl('purchase/invoice');
    this.tabService.back('purchase/invoice', this.tabId);
  }

  // getFindItemData(item_id: any, type: any) {
  //   let url = "";
  //   if (type == "enquiry") {
  //     // url = 'purchaseenquiry/'+item_id;
  //     url = 'purchaseenquiry';
  //   }
  //   else if (type == "quotation") {
  //     url = 'purchasequotation';
  //   }
  //   else if (type == "orders") {
  //     url = 'purchaseorder';
  //   }
  //   else if (type == "receipt") {
  //     url = 'purchasereceipt';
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
  //           document_no = parentData.enquiry_no;
  //         }
  //         if (type == "orders") {
  //           delete res.order_no;
  //           delete res.order_date;
  //           document_no = parentData.order_no;
  //           this.purchase_order_id = parentData.id;
  //           this.purchase_receipt_id = '';
  //           this.screen_type = "purchase_order";
  //         }

  //         else if (type == "quotation") {
  //           delete res.quotaion_no;
  //           delete res.quotaion_date;
  //           document_no = parentData.quotaion_no;
  //         }
  //         else if (type == "receipt") {
  //           document_no = parentData.receipt_no;
  //           this.purchase_order_id = '';
  //           this.purchase_receipt_id = parentData.id;
  //           this.screen_type = "purchase_receipt"
  //         }

  //         this.model.location_id = parentData.location_id;
  //         this.model.contact_person_id = parentData.contact_person_id;
  //         this.model.vendor_ref_no = parentData.vendor_ref_no;
  //         this.model.payment_term_id = parentData.payment_term_id;
  //         this.model.branch_id = parentData.branch_id;
  //         this.model.narration = parentData.narration;
  //         this.model.mrs_no = parentData.mrs_no;
  //         this.model.mrs_date = parentData.mrs_date;
  //         this.model.discount_percent = parentData.discount_percent;
  //         this.model.discount = parentData.discount;
  //         this.model.round_off = parentData.round_off;
  //         this.model.freight = parentData.freight;
  //         this.model.freight_tax_amount = parentData.freight_tax_amount;
  //         this.model.tax = parentData.tax;
  //         this.model.total = parentData.total;
  //         this.model.freight_charges = parentData.freight_charges;
  //         this.model.freight_charges.forEach(item => {
  //           item.id = '';
  //         });
  //         this.model.purchase_type = parentData.purchase_type;
  //         this.model.project_name = parentData.project_name;
  //         this.model.bp_project_id = parentData.bp_project_id;
  //         this.model.bp_project = parentData.bp_project;
  //         this.model.advance_payment = parentData.advance_payment;
  //         this.model.down_payment = parentData.down_payment;
  //         //   this.model = { ...this.model, ...res };
  //         this.model.items = res;
  //         this.model.items.forEach(item => {
  //           if (type == "orders") {
  //             item.base_type = "Orders";
  //             item.base_id = item.order_id;
  //           }

  //           else if (type == "receipt") {
  //             item.base_type = "purchase_receipt";
  //             item.base_id = item.receipt_id;
  //           }

  //           item.base_line_id = item.id;
  //           item.id = '';
  //           item.order_status = 2;
  //           item.quantity = item.remaining_qty;
  //           item.converted_uom_id = item.converted_uom_id || item.uom_code;
  //           item.converted_qty = item.converted_qty || item.remaining_qty;
  //           item.tax_code = item.tax_code || this.default_tax_code;
  //           item.tax_rate = this.getTaxRate(item.tax_code);
  //           item.tax_amount = this.modalService.calculateTaxTotal(item);
  //           item.inventory_account_id = item?.inventory_account_id;
  //           item.revenue_account_id = item?.revenue_account_id;
  //           item.costofgoods_account_id = item?.costofgoods_account_id;
  //           item.return_account_id = item?.return_account_id;
  //           item.accounts = item?.accounts;
  //         });
  //         //this.model.items.forEach(item =>  item.quantity = 1);
  //         this.model.remarks = "Against Purchase " + type + " " + document_no + ".\n";
  //         //this.addInput('')
  //         console.log("Final items:", this.model);
  //         this.updateGrandTotal();
  //       }
  //     );
  // }

  getFindItemData(item_id: any, type: any) {
    let url = "";
    if (type == "enquiry") {
      url = 'purchaseenquiry';
    }
    else if (type == "quotation") {
      url = 'purchasequotation';
    }
    else if (type == "orders") {
      url = 'purchaseorder';
    }
    else if (type == "receipt") {
      url = 'purchasereceipt';
    }

    this.apiService.post(url, item_id)
      .subscribe(
        data => {
          let parentData = data.parentData;
          let res = data.data;
          let id = res.id;
          console.log("res:", res);
          delete res.id;
          let document_no;
          if (type == "enquiry") {
            delete res.enquiry_no;
            delete res.enquiry_date;
            document_no = parentData.enquiry_no;
          }
          if (type == "orders") {
            delete res.order_no;
            delete res.order_date;
            document_no = parentData.order_no;
            this.purchase_order_id = parentData.id;
            this.purchase_receipt_id = '';
            this.screen_type = "purchase_order";
          }
          else if (type == "quotation") {
            delete res.quotaion_no;
            delete res.quotaion_date;
            document_no = parentData.quotaion_no;
          }
          else if (type == "receipt") {
            document_no = parentData.receipt_no;
            this.purchase_order_id = '';
            this.purchase_receipt_id = parentData.id;
            this.screen_type = "purchase_receipt"
          }

          // Set basic model properties
          this.model.purchase_type = parentData.purchase_type;
          this.model.location_id = parentData.location_id;
          this.model.contact_person_id = parentData.contact_person_id;
          this.model.vendor_ref_no = parentData.vendor_ref_no;
          this.model.payment_term_id = parentData.payment_term_id;
          this.model.branch_id = parentData.branch_id;
          if (parentData.branch_showroom_id) {
            this.model.branch_showroom_id = parentData.branch_showroom_id;
          }
          this.model.narration = parentData.narration;
          this.model.mrs_no = parentData.mrs_no;
          this.model.mrs_date = parentData.mrs_date;
          this.model.delivery_date = parentData.delivery_date;
          this.model.due_date = parentData.due_date;
          this.model.discount_percent = parentData.discount_percent;
          this.model.discount = parentData.discount;
          this.model.round_off = parentData.round_off;
          this.model.freight = parentData.freight;
          this.model.freight_tax_amount = parentData.freight_tax_amount;
          this.model.tax = parentData.tax;
          this.model.total = parentData.total;
          this.model.freight_charges = parentData.freight_charges;
          this.model.freight_charges.forEach(item => {
            item.id = '';
          });
          this.model.purchase_type = parentData.purchase_type;
          this.model.project_name = parentData.project_name;
          this.model.bp_project_id = parentData.bp_project_id;
          this.model.bp_project = parentData.bp_project;
          this.model.advance_payment = parentData.advance_payment;
          this.model.down_payment = parentData.down_payment;

          // Set bill no, bill date, and delivery date from response
          this.model.bill_no = parentData.bill_no; // "1" from your response
          this.model.bill_date = parentData.bill_date; // "2025-11-15" from your response
          this.model.delivery_date = parentData.delivery_date; // "2025-11-16" from your response

          // Set dates that are missing in your current implementation
          this.model.posting_date = parentData.posting_date; // "2025-11-11"
          this.model.due_date = parentData.due_date; // "2025-11-12"
          console.log('RAW document_date:', parentData.receipt_date);
          this.model.invoice_date = this.toDateInputFormat(parentData.receipt_date);

          // Set vendor information
          this.model.vendor_id = parentData.vendor_id;
          this.model.name = parentData.name; // Supplier name

          // Set currency information
          this.model.currency_type = parentData.currency_type;
          this.model.currency_id = parentData.currency_id;

          // Use the exchange rate actually stored on the source document
          // (e.g. Goods Receipt) instead of re-fetching the current master rate,
          // since the source document's rate may have been manually overridden.
          if (parentData.exchange_rate) {
            this.model.exchange_rate = parentData.exchange_rate;
          } else if (this.model.currency_id && this.model.invoice_date) {
            this.getExchangeRate();
          }

          // Set status
          this.model.status = parentData.status;

          this.model.items = res;
          this.model.items.forEach(item => {
            if (type == "orders") {
              item.base_type = "Orders";
              item.base_id = item.order_id;
            }
            else if (type == "receipt") {
              item.base_type = "purchase_receipt";
              item.base_id = item.receipt_id;
            }

            item.base_line_id = item.id;
            item.id = '';
            item.order_status = 2;
            // item.quantity = item.remaining_qty || item.quantity;
            // item.quantity = this.formatNumber(item.quantity);
            const quantity = parseFloat(item.quantity) || 0;
            const unitPrice = parseFloat(item.unit_price) || 0;
            item.total = quantity * unitPrice;
            item.sub_total = item.total;

            item.converted_uom_id = item.converted_uom_id || item.uom_code;
            item.converted_qty = item.converted_qty || item.remaining_qty;
            // item.tax_code = item.tax_code || this.default_tax_code;
            // item.tax_rate = this.getTaxRate(item.tax_code);
            // item.tax_amount = this.modalService.calculateTaxTotal(item);
            item.tax_code = '9';
            item.tax_rate = '0';
            item.tax_amount = 0;
            item.inventory_account_id = item?.inventory_account_id;
            item.revenue_account_id = item?.revenue_account_id;
            item.costofgoods_account_id = item?.costofgoods_account_id;
            item.return_account_id = item?.return_account_id;
            item.accounts = item?.accounts;
          });

          this.model.remarks = "Against Purchase " + type + " " + document_no + ".\n";
          console.log("Final items:", this.model);
          this.updateGrandTotal();
        }
      );
  }

  getUOMName(uom_code: any): string {
    if (uom_code != '' && this.uom_group_list) {
      const uom = this.uom_group_list?.find(uom => uom.id == uom_code);
      return uom ? uom.name : '';
    }
    else return '';
  }

  getItemName(item_id: any): string {
    if (item_id != '' && this.item_list) {
      const uom = this.item_list?.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else return '';
  }
  getStatus(status: any): string {

    const uom = this.status_list?.find(item => item.id == status);
    return uom ? uom.name : '';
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
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this record?')
      .then((result) => {
        if (result.isConfirmed) {
          const item_id = item.id;
          this.model.items.splice(index, 1);
          // Ensure change detection picks up the change
          this.model.items = [...this.model.items];
          this.updateGrandTotal();
          this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });




  }

  restoreItem(item: any): void {
    item.is_deleted = false;
    const index = this.itemsToDelete.indexOf(item.id);
    if (index > -1) {
      this.itemsToDelete.splice(index, 1);
    }
  }


  canDeactivate(): Observable<boolean> | Promise<boolean> | boolean {
    console.log(" this.formChangeddeactivate:", this.formChanged)

    if (this.formChanged) {
      return this.alertService.showConfirm('Unsaved Changes', 'You have unsaved changes. Do you really want to leave?')
        .then((result) => { return result.isConfirmed; });

      //return returnValue;
    }
    return true;
  }

  // onFormChange() {
  //   alert();
  //   console.log(" this.formChanged:", this.formChanged)
  //   this.formChanged = true;
  //   console.log(" this.formChanged:", this.formChanged)
  // }


  onModelChange(value: string): void {
    console.log('Model changed:', value);
    this.formChanged = true;
  }

  ngDoCheck(): void {
    // console.log('Modelold  changed:', this.model);
    // console.log('Model oldModel:', this.oldModel);
    // if (this.model !== this.oldModel) {

    //   this.formChanged = true;
    //   console.log('Model formChanged:', this.formChanged);
    //   this.oldModel = { ...this.model };
    // }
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
    console.log('Option selected item:', item);
    // Handle the option action (edit/delete/etc.)
    switch (option.action) {
      case 'edit':
        // Handle edit action
        break;
      case 'delete':
        // Handle delete action
        break;
      case 'close':
        this.modalService.closeEntry(this, "purchasereceipt", this.model.id, (updatedList) => {
          this.masterService.setPrecepitDataList(updatedList);
        });
        break;
      case 'cancel':
        // Handle delete action
        this.modalService.cancelEntry(this, "purchasereceipt", this.model.id, (updatedList) => {
          console.log("updatedList:", updatedList);
          this.masterService.setPrecepitDataList(updatedList);
        });
        break;
      case 'batch_serialno':
        console.log("item.manage_itemby_id :", item.base_type)
        console.log(this.model.invoice_no);
        //handle batch/serial no
        if (item.base_type == "" || item.base_type == "Orders") {
          let parent_id = this.model.invoice_no;
          if (item.manage_itemby_id == 1) {

          }
          else if (item.manage_itemby_id == 2) {
            // Separate arrays for serialno_setup and batches_setup
            const serialnoSetupItems = this.model.items
              .filter(item => item.manage_itemby_id == 2)
              .map(item => item.serialno_setup);

            console.log("serialnoSetupItems:", serialnoSetupItems)
            if (serialnoSetupItems.length > 0) {
              // serialnoSetupItems.forEach(rowitem => rowitem.is_selected = false);
              // let findindex = serialnoSetupItems.findIndex(rowitem => rowitem.remaining_created != 0);
              // if (findindex !== -1) {
              //   serialnoSetupItems[findindex].is_selected = true;
              // }
              // const totalRemainingCreated = serialnoSetupItems.reduce((sum, item) => sum + item.remaining_created, 0);
              //  console.log("totalRemainingCreated:", totalRemainingCreated)
              // if (totalRemainingCreated > 0) {
              //   this.openSerialNoSetupModal(serialnoSetupItems, parent_id);
              // }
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
                (sum, item) => sum + (item.remaining_created || 0), // Handle undefined values
                0
              );

              console.log("totalRemainingCreated:", totalRemainingCreated);

              if (totalRemainingCreated > 0) {
                this.openSerialNoSetupModal(updatedItems, parent_id);
              }

            }
          }
          else if (item.manage_itemby_id == 3) {
            const batchesSetupItems = this.model.items
              .filter(item => item.manage_itemby_id == 3)
              .map(item => item.batches_setup);
            console.log("batchesSetupItems:", batchesSetupItems)
            if (batchesSetupItems.length > 0) {
              // batchesSetupItems.forEach(rowitem => rowitem.is_selected = false);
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

        }

        break;
      case 'serialno_transcation':
        // handle serialno_transcation action
        this.modalService.openSerialNoReportModal('purchase_receipt', this.id);
        break;
      case 'batchno_transcation':
        // handle batchno_transcation action
        this.modalService.openBatchNoReportModal('purchase_receipt', this.id);
        break;
      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap("purchase_receipt", this.model.id, 'purchase');
        break;
      // Add more cases as needed
    }
  }

  // onOptionSelected(data: any): void {
  //   const option = data.option;
  //   const item = data.item;
  //   console.log('Option selected item:', item);

  //   const action = this.actionMap[option.action];
  //   if (action) {
  //     action(item);
  //   } else {
  //     console.error(`Action '${option.action}' is not defined in the action map`);
  //   }
  // }

  private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
    delete: (item) => this.delete(item),
    cancel: (item) => this.cancelEntry(),
    close: (item) => this.closeEntry(),
    batch_serialno: item => this.batch_serialno(item)
    // Add more actions here
  };

  batch_serialno(item: any) {

    console.log("item.manage_itemby_id :", item.manage_itemby_id)
    console.log(this.model.invoice_no);
    //handle batch/serial no
    let parent_id = this.model.invoice_no;
    if (item.manage_itemby_id == 1) {

    }
    else if (item.manage_itemby_id == 2) {
      // Separate arrays for serialno_setup and batches_setup
      const serialnoSetupItems = this.model.items
        .filter(item => item.manage_itemby_id == 2)
        .map(item => item.serialno_setup);

      console.log("serialnoSetupItems:", serialnoSetupItems)
      if (serialnoSetupItems.length > 0) {
        // serialnoSetupItems.forEach(rowitem => rowitem.is_selected = false);
        // let findindex = serialnoSetupItems.findIndex(rowitem => rowitem.remaining_created != 0);
        // if (findindex !== -1) {
        //   serialnoSetupItems[findindex].is_selected = true;
        // }
        // const totalRemainingCreated = serialnoSetupItems.reduce((sum, item) => sum + item.remaining_created, 0);
        //  console.log("totalRemainingCreated:", totalRemainingCreated)
        // if (totalRemainingCreated > 0) {
        //   this.openSerialNoSetupModal(serialnoSetupItems, parent_id);
        // }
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
          (sum, item) => sum + (item.remaining_created || 0), // Handle undefined values
          0
        );

        console.log("totalRemainingCreated:", totalRemainingCreated);

        if (totalRemainingCreated > 0) {
          this.openSerialNoSetupModal(updatedItems, parent_id);
        }

      }
    }
    else if (item.manage_itemby_id == 3) {
      const batchesSetupItems = this.model.items
        .filter(item => item.manage_itemby_id == 3)
        .map(item => item.batches_setup);
      console.log("batchesSetupItems:", batchesSetupItems)
      if (batchesSetupItems.length > 0) {
        // batchesSetupItems.forEach(rowitem => rowitem.is_selected = false);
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



  }

  cancelEntry() {
    this.modalService.cancelEntry(this, "purchaseinvoice", this.model.id, (updatedList) => {
      console.log("updatedList:", updatedList);
      this.masterService.setPinvoiveDataList(updatedList);
    });
  }

  closeEntry() {
    this.modalService.closeEntry(this, "purchaseinvoice", this.model.id, (updatedList) => {
      this.masterService.setPinvoiveDataList(updatedList);
    });
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("purchase_invoice", this.model.id, "purchase");
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
  }

  // onOptionSelected(data: any): void {
  //   const option = data.option;
  //   const item = data.item;
  //   console.log('Option selected item:', item);
  //   // Handle the option action (edit/delete/etc.)
  //   switch (option.action) {
  //     case 'edit':
  //       // Handle edit action
  //       break;
  //     case 'delete':
  //       // Handle delete action
  //       break;
  //     case 'cancel':
  //       // Handle delete action
  //       this.modalService.cancelEntry(this, "purchaseinvoice", this.model.id);

  //       break;
  //     case 'close':

  //       this.modalService.closeEntry(this, "purchaseinvoice", this.model.id);
  //       break;
  //     case 'viewReport':
  //       // Handle delete action
  //       this.viewReport();
  //       break;
  //     case 'openRelationshipMap':
  //       // Handle openRelationshipMap action
  //       this.modalService.openRelationshipMap("purchase_invoice", this.model.id, "purchase");
  //       break;
  //     // Add more cases as needed
  //   }
  // }


  // onOptionSelected(data: any): void {
  //   const option = data.option;
  //   const item = data.item;
  //   console.log('Option selected item:', item);
  //   // Handle the option action (edit/delete/etc.)
  //   switch (option.action) {
  //     case 'edit':
  //       // Handle edit action
  //       break;
  //     case 'delete':
  //       // Handle delete action
  //       break;
  //     case 'cancel':
  //       // Handle delete action
  //       this.modalService.cancelEntry(this, "purchaseenquiry", this.model.id);
  //       break;
  //     case 'openRelationshipMap':
  //       // Handle openRelationshipMap action
  //       this.modalService.openRelationshipMap("purchase_invoice", this.model.id, "purchase");
  //       break;
  //     // Add more cases as needed
  //   }
  // }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    // Check if the Tab key is pressed and the input field is empty
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();  // Prevent the default tab behavior if needed
      this.openAddModal(modelType, index)
    }

  }

  // tabPressed() {
  //   console.log('Tab key pressed! Function called.');
  //   // Add your logic here
  //   this.openAddModal('vendor')
  // }

  // findRecord(){
  //   this.isReadOnly = false;
  //   this.findNo.nativeElement.focus();
  //   this.findNo.nativeElement.value = '';
  //   this.model = {items: [{
  //     id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
  //     discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
  //   }]};
  // }

  // addNewRecord(){
  //   this.isReadOnly = true;
  //   this.model = {
  //     status: 'Open',
  //     owner: { last_name: '', first_name: '' },
  //     items: [{
  //       id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
  //       discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
  //     }]
  //   };
  //   this.getNextItem();
  // }

  // previousRecord()
  // {

  //   let document_no = this.findNo.nativeElement.value;
  //   document_no = parseInt(document_no) - 1;
  //   this.onSearchDocumentNo(document_no);
  // }

  // nextRecord()
  // {
  //   let document_no = this.findNo.nativeElement.value;
  //   document_no = parseInt(document_no) + 1;
  //   this.onSearchDocumentNo(document_no);
  // }

  // firstRecord()
  // {
  //   //let document_no = this.findNo.nativeElement.value;
  //   let document_no =  1;
  //   this.onSearchDocumentNo(document_no);
  // }
  // async lastRecord(){
  //   this.getNextItem();
  //   let document_no = this.findNo.nativeElement.value;
  //   document_no = parseInt(document_no) - 1;
  //   this.onSearchDocumentNo(document_no);
  // }

  // printRecord() {
  //     this.print_flg=true;
  //      const printContents = this.printContent.nativeElement.innerHTML;
  //      const originalContents = document.body.innerHTML;
  //      document.body.innerHTML = printContents;
  //      window.print();
  //      document.body.innerHTML = originalContents;
  //      window.location.reload();
  // }

  // async duplicateRecord() {
  //   let documentNo = await this.getNextDocumentNo(); // Await the document number
  //   const previousModel = { ...this.model }; // Clone the model
  //   previousModel.id = "";
  //   previousModel.invoice_no = documentNo;
  //   previousModel.status = "Open";
  //   previousModel.vendor_id = "";
  //   previousModel.vendor = "";
  //   previousModel.location_id = "";
  //   previousModel.contact_person_id = "";
  //   previousModel.vendor_ref_no = "";

  //   this.model = previousModel;
  //   console.log(this.model );
  // }

  // async getNextDocumentNo(): Promise<string> {
  //   return this.apiService.get('purchaseinvoice/getNextItem').toPromise().then(data => {
  //     return data.data; // Assuming data.data contains the document number
  //   });
  // }

  // excelRecord(): void {
  //   const exportData = [this.model];
  //     const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportData);
  //     const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
  //     const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  //    // this.saveAsExcelFile(excelBuffer, 'PurchaseOrderRegister');
  //    const data: Blob = new Blob([excelBuffer], {type: 'application/octet-stream'});
  //    FileSaver.saveAs(data, `${'Purchaseinvoice'}_${new Date().getTime()}.xlsx`);
  //   }

  //   viewReport(){
  //     let document_id =  this.model.id || '';
  //     const url = this.router.serializeUrl(
  //       this.router.createUrlTree(['/reports/tax-invoice', document_id])
  //     );
  //     window.open(url, '_blank');
  //   }

  // onEnterKeyPressed(event: Event) {
  //   const keyboardEvent = event as KeyboardEvent;
  //   const inputElement = event.target as HTMLInputElement;
  //   const document_no = inputElement.value.trim();
  //   if (keyboardEvent.key === 'Enter' && document_no != '') {
  //     this.onSearchDocumentNo(document_no);
  //   }

  //   keyboardEvent.preventDefault();
  // }

  onSearchDocumentNo(document_no) {

    this.apiService.post('purchaseinvoice/searchDocumentNo', { document_no: document_no })
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
          this.model.items.push({
            id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
            discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', quotation_quantity: ''
          });
        }
      );
  }


  findRecord() {
    this.title = "View Purchase Invoice";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchaseinvoice');
  }

  addNewRecord() {
    this.title = "View Purchase Invoice";
    this.title = "Add Purchase Invoice";
    this.iconButtonService.addNewRecord('purchaseinvoice', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.previousRecord(this.model.id, 'purchaseinvoice');
  }

  nextRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.nextRecord(this.model.id, 'purchaseinvoice');
  }

  firstRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.firstRecord('purchaseinvoice', this.model.id);
  }

  async lastRecord() {
    this.title = "View Purchase Invoice";
    await this.iconButtonService.lastRecord(this.model.id, 'purchaseinvoice');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchaseinvoice');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Invoice";
    await this.iconButtonService.duplicateRecord('purchaseinvoice', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordPurchaseInvoice(this.model, 'purchaseinvoice');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/purchase-invoice');
    this.iconButtonService.downloadPdf(this.model, 'purchase_invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchaseinvoice');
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
    // Unsubscribe to avoid memory leaks
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }

  changeLocation(location_id: any) {
    this.warehouseService.getWarehousesByLocationId(this, location_id);
  }

  checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    // If an alert is already visible, return early to avoid recursion
    if (item.quantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => {
          input.focus(); // Focus the input element after dismissing the alert
        });
    }
    else {

      if (item.quantity > item.order_quantity) {
        this.alertService.showAlert('Warning', 'Quantity should not greater than open Quantity.', 'info')
          .then(() => {
            input.focus(); // Focus the input element after dismissing the alert
          });
        return;
      }
    }
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }

  viewItem(item: any): void {
    if (!item?.item_id) { return; }
    this.modalService.viewDocument('Items', item.item_id);
  }

  viewDocument(journal_id: any) {
    this.modalService.viewDocument('Journal Entry', journal_id);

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
  getCurrencyName(item_id: any): string {
    const uom = this.currency_list?.find(item => item.id == item_id);
    return uom ? uom.code : '';
  }

  get isForeignCurrency(): boolean {
    const currencyCode = this.getCurrencyName(this.model.currency_id);
    return !!currencyCode && currencyCode.toUpperCase() !== 'INR';
  }

  getUnitPriceHeader(): string {
    const code = this.getCurrencyName(this.model.currency_id);
    switch ((code || '').toUpperCase()) {
      case 'USD': return 'Unit Price in Dollar';
      case 'EUR': return 'Unit Price in Euro';
      case 'GBP': return 'Unit Price in Pound';
      default: return 'Unit Price';
    }
  }

  getCurrencySymbol(): string {
    const code = this.getCurrencyName(this.model.currency_id);
    switch ((code || '').toUpperCase()) {
      case 'USD': return '$';
      case 'EUR': return '€';
      case 'GBP': return '£';
      default: return '';
    }
  }

  getINRValue(item: any): number {
    const total = parseFloat(item.total) || 0;
    const exchangeRate = parseFloat(this.model.exchange_rate) || 0;
    return total * exchangeRate;
  }

  getUnitPriceINR(item: any): number {
    const unitPrice = parseFloat(item.unit_price) || 0;
    const exchangeRate = parseFloat(this.model.exchange_rate) || 0;
    return unitPrice * exchangeRate;
  }

  get totalUnitPriceINR(): number {
    let total = 0;
    this.model.items.forEach((item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;
      total += this.getUnitPriceINR(item);
    });
    return total;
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
        this.getExchangeRate();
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


  openSerialNoSetupModal(ids: number[], parent_id: any) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: "xl"
    };

    const modalRef = this.mService.open(SerialnoSetupComponent, modalOptions);
    modalRef.componentInstance.itemId = ids; // Pass IDs to the modal
    modalRef.componentInstance.parent_id = parent_id;
    modalRef.componentInstance.updateItemBatchesSerialNo.subscribe((serialnoitem: any) => {

      console.log('serialnoitem:', serialnoitem);
      serialnoitem.forEach(rowitem => {
        console.log("rowitem:", rowitem);
        const index = this.model.items.findIndex(row => row.item_id === rowitem.item_id);

        if (index !== -1) {
          console.log("rowitem:", rowitem);
          this.model.items[index].serialno_setup = { ...rowitem };
        }
      });

      console.log("after serial Update:", this.model.items)
    });
  }

  openBatchesSetupModal(ids: number[], parent_id: any) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: "xl"
    };

    const modalRef = this.mService.open(BatchesSetupComponent, modalOptions);
    modalRef.componentInstance.itemId = ids; // Pass IDs to the modal
    modalRef.componentInstance.parent_id = parent_id;
    modalRef.componentInstance.updateItemBatchesSerialNo.subscribe((batchitem: any) => {
      console.log('batchitem:', batchitem);
      batchitem.forEach(rowitem => {
        const index = this.model.items.findIndex(row => row.item_id === rowitem.item_id);
        if (index !== -1) {
          this.model.items[index].batches_setup = { ...rowitem };
        }
      });


      console.log("after batch Update:", this.model.items)
    });
  }

  onQuantityMultiPaste(data: SapMultiPasteData): void {
    const startIndex = data.startIndex;
    const values = data.items;
    if (!this.model?.items || startIndex < 0) return;

    values.forEach((rawVal, offset) => {
      const targetIdx = startIndex + offset;
      if (targetIdx < this.model.items.length) {
        const item = this.model.items[targetIdx];
        if (!item || !item.item_id) return;

        const cleanVal = String(rawVal).replace(/,/g, '').trim();
        const numVal = parseFloat(cleanVal);
        if (!isNaN(numVal) && numVal >= 0) {
          item.quantity = numVal;
          let quotation_quantity = parseFloat(item.order_quantity) || 0;
          item.order_status = numVal >= quotation_quantity ? 2 : 1;
          let manage_itemby_id = item.manage_itemby_id;
          if (manage_itemby_id == 2 && item.serialno_setup) {
            item.serialno_setup.total_needed = numVal;
            let total_created = item.serialno_setup.total_created || 0;
            item.serialno_setup.remaining_created = numVal - total_created;
          } else if (manage_itemby_id == 3 && item.batches_setup) {
            item.batches_setup.total_needed = numVal;
            let total_created = item.batches_setup.total_created || 0;
            item.batches_setup.remaining_created = numVal - total_created;
          }
        }
      }
    });

    this.updateGrandTotal();
    this.cdr.detectChanges();
  }

  onPriceMultiPaste(data: SapMultiPasteData): void {
    const startIndex = data.startIndex;
    const values = data.items;
    if (!this.model?.items || startIndex < 0) return;

    values.forEach((rawVal, offset) => {
      const targetIdx = startIndex + offset;
      if (targetIdx < this.model.items.length) {
        const item = this.model.items[targetIdx];
        if (!item || !item.item_id) return;

        const cleanVal = String(rawVal).replace(/,/g, '').trim();
        const numVal = parseFloat(cleanVal);
        if (!isNaN(numVal) && numVal >= 0) {
          item.unit_price = numVal;
        }
      }
    });

    this.updateGrandTotal();
    this.cdr.detectChanges();
  }

  private normalize(val: any): string {
    return (val || '').toString().trim().toLowerCase();
  }

  onItemsMultiPaste(data: SapMultiPasteData): void {
    if (!data.items || data.items.length === 0) return;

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
            if (this.model.tax_applicable === 'No' || this.model.tax_applicable === false || this.model.tax_applicable === 'no' || this.model.tax_applicable === 0) {
              const nilTax = this.tax_group_list?.find((t: any) => t.rate_percentage == 0 || t.name?.toLowerCase().includes('nil'));
              if (nilTax) {
                tax_code = nilTax.id;
              }
            }

            let uom_code_id = itemDetail.p_uom_name || itemDetail.s_uom_name || itemDetail.uom_code || itemDetail.uom_id || '';
            if (uom_code_id === '' || uom_code_id === null || uom_code_id === 'null') {
              uom_code_id = itemDetail.uom_group_id?.toString() || '';
            }

            const totalStock = itemDetail.warehouse_stocks?.reduce((sum: number, stock: any) =>
              sum + (parseFloat(stock.stock_available) || 0), 0) || 0;

            const quantity = 1;
            const unitPrice = parseFloat(itemDetail.unit_price) || 0;
            const itemTotal = quantity * unitPrice;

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

            let defaultWarehouse = warehouseStocks.find((w: any) => w.is_default === 1) || warehouseStocks[0] || null;
            const selectedWarehouseId = defaultWarehouse ? defaultWarehouse.warehouse_id : null;
            const selectedStock = defaultWarehouse ? defaultWarehouse.stock_available || 0 : 0;
            const selectedName = defaultWarehouse ? defaultWarehouse.warehouse_name || '' : '';

            const item_new: any = {
              product_image: itemDetail?.product_image,
              technical_specification: itemDetail.specification,
              item_no: itemDetail.item_no || matched.item_no,
              item_id: itemDetail.id,
              item_name: itemDetail.name,
              msdc: itemDetail.msdc || matched.msdc || '',
              quantity: quantity,
              standard_price: itemDetail.item_cost,
              mrp_unit_price: itemDetail.mrp_unit_price || unitPrice,
              unit_price: unitPrice,
              selling_price: itemDetail.selling_unit_price || 0,
              approval_price: itemDetail.approval_price || 0,
              dealer_price: itemDetail.dealer_price || 0,
              sold_price: 0,
              discount: 0,
              discount_percent: 0,
              discount_amount: 0,
              total_after_discount: itemTotal,
              total: itemTotal,
              tax_amount: 0,
              uom_code: uom_code_id,
              tax_code: tax_code,
              tax_rate: tax_rate,
              warehouse_id: selectedWarehouseId,
              warehouse_stocks: warehouseStocks,
              stock_available: totalStock,
              item_cost: itemDetail.item_cost || 0,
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
              cost_center_id: itemDetail?.cost_center_id || '',
              cost_center_name: itemDetail?.cost_center_name || '',
              cost_center_code: itemDetail?.cost_center_code || '',
              profit_percent: itemDetail?.profit_percent,
              revision_flg: 1,
              manage_itemby_id: itemDetail?.manage_itemby_id,
              selected_warehouse_stock: selectedStock,
              selected_warehouse_name: selectedName,
              is_deleted: false
            };

            this.model.items.push(item_new);
          }
        });

        this.model.items = this.model.items.filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);
        this.addInput('');
        this.model.items = [...this.model.items];
        this.updateGrandTotal();
        this.loadingService.hide();

        this.toastr.success(`${matchedList.length} item(s) pasted and added successfully!`);
        if (notFoundList.length > 0) {
          this.toastr.warning(`${notFoundList.length} item(s) were not found in Item Master.`);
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


