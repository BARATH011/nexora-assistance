import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnChanges, OnInit, Output, QueryList, SimpleChanges, TemplateRef, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { v4 as uuidv4 } from 'uuid';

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
import { BatchesSetupComponent } from 'src/app/masters/items/batches-setup/batches-setup.component';
import { AlertService } from 'src/app/_services/alert.service';
import { SerialnoSetupComponent } from 'src/app/masters/items/serialno-setup/serialno-setup.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { RelationshipMapComponent } from 'src/app/reports/relationship-map/relationship-map.component';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { Subscription, forkJoin } from 'rxjs';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { FindcostcenterComponent } from 'src/app/masters/costcenter/findcostcenter/findcostcenter.component';
import { UsersService } from 'src/app/_services/users.service';
import { UomConversionService } from 'src/app/_services/uom-conversion.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
@Component({
  selector: 'purchase-addreceipt',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './addreceipt.component.html',
  styleUrl: './addreceipt.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddreceiptComponent implements OnInit, OnChanges {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions = [
  ];

  contextMainMenuOptions = [
  ];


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
  types = "purchase_receipt";
  //title: any = "Add Goods Receipt PO";
  model: any = {
    id: '',
    status: 'Open',
    buyer: { last_name: '', first_name: '' },
    owner: { last_name: '', first_name: '' },
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', base_type: ''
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
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  grandTotal: any;
  uom_group_list: any;
  item_list: any;
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  cost_center_list: any;
  tax_group_list: any;
  chartaccount_list: any;
  warehouse_list: any;
  modalRef: any;
  dateError: string = '';
  is_disabled: boolean = false;
  currency_list: any;
  default_tax_code: any;
  userbranch_list: any;
  default_branch_id: any;
  login_user: any;
  itemsToDelete: any[] = [];
  cost_heads_list: any = [];
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
  // For Search dropdown 
  itemSearchResults: any[] = [];
  activeDropdownIndex: number = -1;
  activeDropdownHighlightIndex: number = -1;
  _activeSearchInput: HTMLInputElement | null = null;
  dropdownPosition: { top: number; left: number; width: number; };
  dropdownScrollHandler: any;
  company_list: any;
  branchshowroom_list: any;
  private dropdownRafId: number | null = null;
  private exchangeRateRequestId = 0;
  private exchangeRateInFlightKey: string | null = null;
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
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private uomService: UomConversionService,
    private contextMenuService: ContextmenuService,
    private exchangeRateService: ExchangeRateService,
    private loadingService: LoadingService,
    private cdr: ChangeDetectorRef,
  ) {
    // this.default_tax_code = this.tabService.getDefaultTaxCode('purchase') || '';
    this.default_tax_code = '9';
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
    this.uomService.initialize();
  }

  ngOnInit() {

    this.initializeSubscription();
    //this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
  }


  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      //this.handleItemIdChange()
      if (this.itemId != 0) this.setupEditMode(this.itemId)
    }

  }

  initializeSubscription() {

    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        //this.is_disabled = this.model.status !== "Open";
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

  setupAddMode() {
    this.title = "Add Goods Receipt PO";
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    this.is_disabled = false;
    this.model = {
      id: '',
      location_id: 1,
      status: 'Open',
      purchase_type: 'Trading',
      project_name: '',
      currency_type: 'BP Currency',
      sales_emp_id: this.login_user.id,
      buyer: this.login_user || { last_name: '', first_name: '' },
      owner: { last_name: '', first_name: '' },
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '9', total: '', uom_code: '', remarks: '', base_type: '', is_deleted: 0
      }],
      branch_id: this.default_branch_id,
    };
    let receipt_date = this.current_date.toISOString().slice(0, 10);
    this.model.receipt_date = receipt_date;
    this.model.valid_until = receipt_date;
    this.model.posting_date = receipt_date;
    //this.model.valid_until = this.addOneMonth(this.current_date);

    this.contextMenuOptions = [
      // { label: 'Edit', action: 'edit' },
      // { label: 'Relationship-Map', action: "openRelationshipMap" },
      { label: 'Batch / Serial Number', action: 'batch_serialno' },

      { label: 'Delete', action: 'delete' }
    ];

    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    this.title = "Edit Goods Receipt PO";
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(this.itemId);
    this.contextMenuOptions = [
      // { label: 'Edit', action: 'edit' },
      { label: 'Relationship-Map', action: "openRelationshipMap" },
      { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
      { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },

      { label: 'Delete', action: 'delete' }
    ];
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
        cost_center_id: '',
        cost_center_name: '',
        base_type: '',
        is_deleted: 0
      });

      // Update the grand total
      this.updateGrandTotal();
    }
  }


  initializeContextMenus() {
    // this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_receipt', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_receipt', this.model);
  }

  validateDates() {
    // this.modalService.validateDates(this);
    const document_date = new Date(this.model.receipt_date);
    const validUntilDate = new Date(this.model.valid_until);
    const today = new Date();

    // Clear previous error
    this.dateError = '';

    // Check if the enquiry_date is in the future
    if (validUntilDate < document_date) {
      this.dateError = 'Delivery Date must be in the Document Date.';
      return;
    }

    // Check if the enquiry_date >= valid_until
    if (this.model.valid_until && validUntilDate < document_date) {
      this.dateError =
        'Delivery Date must be greater than or equal to the Document date.';
    }
  }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value;
    this.model.items[index][field] = val;

    console.log('Input changed:', field, 'value:', val, 'index:', index);

    // Immediately update calculations
    if (field === 'quantity' || field === 'unit_price' || field === 'discount_percent' || field === 'discount' || field === 'uom_code') {
      let order_quantity = this.model.items[index]['order_quantity'];
      if (val >= order_quantity) {
        this.model.items[index]['order_status'] = 2;
      }
      else if (val < order_quantity) {
        this.model.items[index]['order_status'] = 1;
      }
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
      if (field === 'discount') {
        const qty = parseFloat(this.model.items[index].quantity) || 0;
        const price = parseFloat(this.model.items[index].unit_price) || 0;
        const itemBase = qty * price;
        const enteredAmount = parseFloat(val) || 0;
        this.model.items[index].discount_percent = itemBase > 0 ? (enteredAmount / itemBase) * 100 : 0;
      }
      // Recalculate item totals
      this.updateItemTotals(index);
      this.updateGrandTotal();
    }
  }

  updateItemTotals(index: number) {
    const item = this.model.items[index];

    if (!item.item_id) return;

    const quantity = parseFloat(item.quantity) || 0;
    const unitPrice = parseFloat(item.unit_price) || 0;
    const discountPercent = parseFloat(item.discount_percent) || 0;

    // Calculate line subtotal
    const subTotal = quantity * unitPrice;
    item.sub_total = this.formatNumber(subTotal);

    // Calculate discount amount if percentage is set
    if (discountPercent > 0) {
      const discountAmount = (subTotal * discountPercent) / 100;
      item.discount = this.formatNumber(discountAmount);
    }

    // Calculate total after discount
    const discountAmount = parseFloat(item.discount) || 0;
    const totalAfterDiscount = subTotal - discountAmount;
    item.total = this.formatNumber(totalAfterDiscount);

    // Calculate tax
    // const taxRate = parseFloat(item.tax_rate) || 0;
    // const taxAmount = (totalAfterDiscount * taxRate) / 100;
    // item.tax_amount = this.formatNumber(taxAmount);
    item.tax_amount = 0;
    item.tax_rate = '0';
  }


  convertQty(val: number, items: any[], index: number) {
    let base_uom_id = items[index]['uom_code'];
    let converted_uom_id = items[index]['converted_uom_id'];
    let converted_qty = val;
    if (base_uom_id != converted_uom_id) {
      converted_qty = this.uomService.convertToBase(val, base_uom_id, converted_uom_id);
    }

    items[index]['converted_qty'] = converted_qty;
  }

  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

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

    else if (discount > sub_total) {
      this.alertService.showAlert('Warning', `Discount cannot exceed the Total (${sub_total}).`, 'warning');
      item.discount = 0; // Set max allowed value
      item.discount_percent = 0; // Set discount percent to 100%
      return;
    }

  }

  discountValidate() {
    const sub_total = parseFloat(this.model.sub_total) || 0;
    const discount_percent = parseFloat(this.model.discount_percent) || 0;
    const discount = parseFloat(this.model.discount) || 0;
    if (discount_percent > 100) {
      this.alertService.showAlert('Warning', `Discount % cannot exceed the 100%.`, 'warning');
      this.model.discount = 0; // Clear the error if discount is valid
      this.model.discount_percent = 0;
      return;
    }
    else if (discount > sub_total) {
      this.alertService.showAlert('Warning', `Discount cannot exceed the Total (${sub_total}).`, 'warning');
      this.model.discount = 0; // Clear the error if discount is valid
      this.model.discount_percent = 0;
      return;
    }
    // Intentionally no recompute here — recalculating on every keystroke was
    // resetting model.discount_percent from the (still old) line items before
    // changeDiscount() on blur ever got a chance to apply the new % typed in.
    // changeDiscount('discount_percent') on blur now owns the full recalculation.
  }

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
    // Same formula as the Purchase Order screen: one discount % applied uniformly
    // to every active item's own base (qty * unit price), no second footer layer.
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

  updateGrandTotal(): void {
    let sub_total = 0;
    let total_after_discount = 0;
    let total_discount = 0;
    let grand_total = 0;

    // Calculate line item totals — discount_percent is now the single source of
    // truth for every item (same formula as the Purchase Order screen), so it is
    // never deducted a second time at the footer level below.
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

        sub_total += Math.round(lineSubtotal * 100) / 100;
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

    // Distribute the footer tax across active items proportional to each item's
    // net (post-discount) value, mirroring the Purchase Order screen, so the
    // per-item Tax column stays consistent with the footer total on load/reload.
    const activeTaxItems = this.model.items.filter(
      (item: any) => item.item_id && item.item_id !== '' && !item.is_deleted
    );
    let distributedTax = 0;
    activeTaxItems.forEach((item: any, idx: number) => {
      if (idx === activeTaxItems.length - 1) {
        item.tax_amount = Math.round((tax - distributedTax) * 100) / 100;
      } else {
        const share = total_after_discount > 0
          ? ((parseFloat(item.total) || 0) / total_after_discount) * tax
          : 0;
        item.tax_amount = Math.round(share * 100) / 100;
        distributedTax += item.tax_amount;
      }
    });

    const freight = parseFloat(this.model.freight) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;

    // Final total: Gross Amount + Tax + Freight - Round Off
    // grand_total = grossAmount + tax + freight - roundOff;

    grand_total = grossAmount + tax + freight + roundOff;

    this.model.sub_total = this.formatNumber(sub_total);
    this.model.gross_amount = this.formatNumber(grossAmount);
    this.model.total = this.formatNumber(grand_total);
  }

  onFooterTaxChange(): void {
    const taxValue = parseFloat(this.model.tax) || 0;
    this.model.tax = this.formatNumber(taxValue);
    this.updateGrandTotal();
  }


  setNumberFormat(value: any, key: any): void {
    this.model[key] = this.formatNumber(value || 0);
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

  send() { this.ngForm.onSubmit(undefined); }

  onFormSubmit(f: NgForm) {
    if (!f.valid) {
      this.alertService.showAlert("Warning!", "Please fill all the mandatory fields.", "warning");
      return;
    }
    this.saveFormsubmit(f);
  }

  //   async saveFormsubmit(f: NgForm) {
  //     let dataModel = this.model;

  //     const purchaseAccountEnabled = localStorage.getItem('purchase_account_enabled') || '0';
  //     dataModel.purchase_account_enabled = parseInt(purchaseAccountEnabled);

  //     console.log("dataModel:", dataModel);
  //     let itemId = dataModel.id;
  //     let parent_id = " " + this.model.receipt_no;

  //     // Get active items (not deleted)
  //     const activeItems = this.model.items.filter(item => !item.is_deleted);
  //     const itemsData = activeItems.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

  //     // Validation: Check if any items exist
  //     if (itemsData.length == 0) {
  //         this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
  //         return;
  //     }

  //     // Validation: Check if quantity is provided
  //     const invalidItems = this.model.items.filter(item => {
  //         return item.item_id !== '' && !item.quantity;
  //     });
  //     if (invalidItems.length > 0) {
  //         this.alertService.showAlert("Warning!", `Quantity is required.`, "warning");
  //         return;
  //     }

  //     // Validation: Check if quantity is greater than 0
  //     const invalidItems1 = this.model.items.filter(item => {
  //         return item.item_id !== '' && item.quantity <= 0;
  //     });
  //     if (invalidItems1.length > 0) {
  //         this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning");
  //         return;
  //     }

  //     // Validation: Check if warehouse is selected
  //     const invaliItemsWH = this.model.items.filter(item => {
  //         return item.item_id !== '' && !item.warehouse_id;
  //     });
  //     if (invaliItemsWH.length > 0) {
  //         this.alertService.showAlert("Warning!", `Warehouse is required.`, "warning");
  //         return;
  //     }

  //     // Validation: Check if G/L Account is selected
  //     const invaliItemsCA = this.model.items.filter(item => {
  //         return item.item_id !== '' && !item.inventory_account_id;
  //     });
  //     if (invaliItemsCA.length > 0) {
  //         this.alertService.showAlert("Warning!", `G/L Account is required.`, "warning");
  //         return;
  //     }

  //     // ========== CREATE BATCHES FOR BATCH-MANAGED ITEMS ==========
  //     this.model.items.forEach((item: any) => {
  //         // Check if item is managed by batches (manage_itemby_id == 3)
  //         if (item.manage_itemby_id == 3) {
  //             // Get warehouse details
  //             const warehouse = this.warehouse_list?.find((w: any) => w.id == item.warehouse_id);

  //             // IMPORTANT: Use quantity as total_needed, NOT unit_price
  //             const quantity = parseFloat(item.quantity) || 1;

  //             // Create or update batches_setup
  //             if (!item.batches_setup) {
  //                 item.batches_setup = {
  //                     id: '',
  //                     unique_id: '',
  //                     doc_no: this.model.receipt_no || '',
  //                     item_id: item.item_id,
  //                     item_no: item.item_no,
  //                     item_name: item.item_name,
  //                     warehouse_code: warehouse?.code || item.warehouse_code || '',
  //                     warehouse_name: warehouse?.name || item.warehouse_name || '',
  //                     total_needed: quantity,  // Use quantity, NOT unit_price
  //                     total_created: 0,
  //                     remaining_created: quantity,
  //                     is_selected: false,
  //                     unit_price: parseFloat(item.unit_price) || 0,
  //                     createdBatches: [{
  //                         batch: '',
  //                         qty: quantity,  // Use quantity, NOT unit_price
  //                         attribute1: '',
  //                         attribute2: '',
  //                         expiration_date: '',
  //                         mfr_date: '',
  //                         admission_date: '',
  //                         location: '',
  //                         details: '',
  //                         unit_cost: parseFloat(item.unit_price) || 0  // Use unit_price as unit_cost
  //                     }]
  //                 };
  //                 console.log(`Created batches_setup for ${item.item_no} with qty: ${quantity}`);
  //             } else {
  //                 // Update existing batches_setup with warehouse info
  //                 if (item.batches_setup) {
  //                     item.batches_setup.warehouse_code = warehouse?.code || item.warehouse_code || '';
  //                     item.batches_setup.warehouse_name = warehouse?.name || item.warehouse_name || '';
  //                     item.batches_setup.total_needed = quantity;
  //                     item.batches_setup.unit_price = parseFloat(item.unit_price) || 0;

  //                     if (item.batches_setup.createdBatches && item.batches_setup.createdBatches.length > 0) {
  //                         item.batches_setup.createdBatches[0].qty = quantity;
  //                         item.batches_setup.createdBatches[0].unit_cost = parseFloat(item.unit_price) || 0;
  //                     }
  //                 }
  //             }
  //         }
  //     });

  //     // Separate arrays for serialno_setup and batches_setup
  //     const serialnoSetupItems = this.model.items
  //         .filter(item => item.serialno_setup)
  //         .map(item => item.serialno_setup);

  //     const batchesSetupItems = this.model.items
  //         .filter(item => item.batches_setup)
  //         .map(item => item.batches_setup);

  //     console.log("batchesSetupItems:", batchesSetupItems);
  //     console.log("serialnoSetupItems:", serialnoSetupItems);
  //     console.log("ITEMS BEING SAVED:", JSON.stringify(this.model.items.map(i => ({ id: i.id, item_no: i.item_no, item_id: i.item_id }))));
  //     try {
  //         const result = await this.alertService.showConfirm(
  //             'Are you sure?',
  //             'You cannot change this document after you have added it. Continue?'
  //         );

  //         if (result.isConfirmed) {
  //             // Mark the first remaining serial number as selected
  //             serialnoSetupItems.forEach(rowItem => rowItem.is_selected = false);
  //             const serialIndex = serialnoSetupItems.findIndex(rowItem => rowItem.remaining_created != 0);
  //             if (serialIndex !== -1) {
  //                 serialnoSetupItems[serialIndex].is_selected = true;
  //             }

  //             // Mark the first batch as selected
  //             batchesSetupItems.forEach(rowItem => rowItem.is_selected = false);
  //             if (batchesSetupItems.length > 0) {
  //                 batchesSetupItems[0].is_selected = true;
  //             }

  //             const totalSerialRemainingCreated = serialnoSetupItems.reduce((sum, item) => sum + (item.remaining_created || 0), 0);
  //             const totalBatchRemainingCreated = batchesSetupItems.reduce((sum, item) => sum + (item.remaining_created || 0), 0);

  //             console.log("totalSerialRemainingCreated:", totalSerialRemainingCreated);
  //             console.log("totalBatchRemainingCreated:", totalBatchRemainingCreated);

  //             // Open appropriate modal or save directly
  //             if (totalSerialRemainingCreated > 0) {
  //                 this.openSerialNoSetupModal(serialnoSetupItems, parent_id);
  //             } else if (totalBatchRemainingCreated > 0) {
  //                 this.openBatchesSetupModal(batchesSetupItems, parent_id);
  //             } else {
  //                 if (!itemId) {
  //                     await this.saveItem(dataModel);
  //                 } else {
  //                     await this.updateItem(dataModel);
  //                 }
  //             }
  //         } else if (result.isDismissed) {
  //             console.log("Action dismissed by the user.");
  //         }
  //     } catch (error) {
  //         console.error("An error occurred during the save process:", error);
  //     }
  // }
  async saveFormsubmit(f: NgForm) {
    let dataModel = this.model;

    const purchaseAccountEnabled = localStorage.getItem('purchase_account_enabled') || '0';
    dataModel.purchase_account_enabled = parseInt(purchaseAccountEnabled);

    console.log("dataModel:", dataModel);
    let itemId = dataModel.id;
    let parent_id = " " + this.model.receipt_no;

    // Get active items (not deleted)
    const activeItems = this.model.items.filter(item => !item.is_deleted);
    const itemsData = activeItems.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

    // Validation: Check if any items exist
    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
      return;
    }

    // Validation: Check if quantity is provided
    const invalidItems = this.model.items.filter(item => {
      return item.item_id !== '' && !item.quantity;
    });
    if (invalidItems.length > 0) {
      this.alertService.showAlert("Warning!", `Quantity is required.`, "warning");
      return;
    }

    // Validation: Check if quantity is greater than 0
    const invalidItems1 = this.model.items.filter(item => {
      return item.item_id !== '' && item.quantity <= 0;
    });
    if (invalidItems1.length > 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning");
      return;
    }

    // Validation: Check if warehouse is selected
    const invaliItemsWH = this.model.items.filter(item => {
      return item.item_id !== '' && !item.warehouse_id;
    });
    if (invaliItemsWH.length > 0) {
      this.alertService.showAlert("Warning!", `Warehouse is required.`, "warning");
      return;
    }

    // Validation: Check if G/L Account is selected
    const invaliItemsCA = this.model.items.filter(item => {
      return item.item_id !== '' && !item.inventory_account_id;
    });
    if (invaliItemsCA.length > 0) {
      this.alertService.showAlert("Warning!", `G/L Account is required.`, "warning");
      return;
    }

    // Block save (Add mode) if any item copied from PO has no "Manage Item By" in Items master
    if (!itemId) {
      const missingManageBy = this.getCopiedItemsWithoutManageBy();
      if (missingManageBy.length > 0) {
        const names = missingManageBy.map((i: any) => i.item_no || i.item_name).join(', ');
        this.alertService.showAlert(
          "Warning!",
          `"Manage Item By" is not set in Items master for: ${names}. Please set it and copy from the Purchase Order again.`,
          "warning"
        );
        return;
      }
    }

    const isUpdate = !!itemId;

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
    // ========== CREATE BATCHES FOR BATCH-MANAGED ITEMS ==========
    this.model.items.forEach((item: any) => {
      // Check if item is managed by batches (manage_itemby_id == 3)
      if (item.manage_itemby_id == 3) {
        // Get warehouse details
        const warehouse = this.warehouse_list?.find((w: any) => w.id == item.warehouse_id);

        // IMPORTANT: Use quantity as total_needed, NOT unit_price
        const quantity = parseFloat(item.quantity) || 1;

        // Create or update batches_setup
        if (!item.batches_setup) {
          item.batches_setup = {
            id: '',
            unique_id: '',
            doc_no: this.model.receipt_no || '',
            item_id: item.item_id,
            item_no: item.item_no,
            item_name: item.item_name,
            warehouse_code: warehouse?.code || item.warehouse_code || '',
            warehouse_name: warehouse?.name || item.warehouse_name || '',
            total_needed: quantity,  // Use quantity, NOT unit_price
            total_created: 0,
            remaining_created: quantity,
            is_selected: false,
            unit_price: parseFloat(item.unit_price) || 0,
            createdBatches: [{
              batch: '',
              qty: quantity,  // Use quantity, NOT unit_price
              attribute1: '',
              attribute2: '',
              expiration_date: '',
              mfr_date: '',
              admission_date: '',
              location: '',
              details: '',
              unit_cost: parseFloat(item.unit_price) || 0  // Use unit_price as unit_cost
            }]
          };
          console.log(`Created batches_setup for ${item.item_no} with qty: ${quantity}`);
        } else {
          // Update existing batches_setup with warehouse info
          if (item.batches_setup) {
            item.batches_setup.warehouse_code = warehouse?.code || item.warehouse_code || '';
            item.batches_setup.warehouse_name = warehouse?.name || item.warehouse_name || '';
            item.batches_setup.total_needed = quantity;
            item.batches_setup.unit_price = parseFloat(item.unit_price) || 0;

            if (item.batches_setup.createdBatches && item.batches_setup.createdBatches.length > 0) {
              item.batches_setup.createdBatches[0].qty = quantity;
              item.batches_setup.createdBatches[0].unit_cost = parseFloat(item.unit_price) || 0;
            }
          }
        }
      }
    });

    // Separate arrays for serialno_setup and batches_setup
    const serialnoSetupItems = this.model.items
      .filter(item => item.serialno_setup)
      .map(item => item.serialno_setup);

    const batchesSetupItems = this.model.items
      .filter(item => item.batches_setup)
      .map(item => item.batches_setup);

    console.log("batchesSetupItems:", batchesSetupItems);
    console.log("serialnoSetupItems:", serialnoSetupItems);
    console.log("ITEMS BEING SAVED:", JSON.stringify(this.model.items.map(i => ({ id: i.id, item_no: i.item_no, item_id: i.item_id }))));

    try {
      // Mark the first remaining serial number as selected
      serialnoSetupItems.forEach(rowItem => rowItem.is_selected = false);
      const serialIndex = serialnoSetupItems.findIndex(rowItem => rowItem.remaining_created != 0);
      if (serialIndex !== -1) {
        serialnoSetupItems[serialIndex].is_selected = true;
      }

      // Mark the first batch as selected
      batchesSetupItems.forEach(rowItem => rowItem.is_selected = false);
      if (batchesSetupItems.length > 0) {
        batchesSetupItems[0].is_selected = true;
      }

      const totalSerialRemainingCreated = serialnoSetupItems.reduce((sum, item) => sum + (item.remaining_created || 0), 0);
      const totalBatchRemainingCreated = batchesSetupItems.reduce((sum, item) => sum + (item.remaining_created || 0), 0);

      console.log("totalSerialRemainingCreated:", totalSerialRemainingCreated);
      console.log("totalBatchRemainingCreated:", totalBatchRemainingCreated);

      // Open appropriate modal or save directly
      if (totalSerialRemainingCreated > 0) {
        this.openSerialNoSetupModal(serialnoSetupItems, parent_id);
      } else if (totalBatchRemainingCreated > 0) {
        this.openBatchesSetupModal(batchesSetupItems, parent_id);
      } else {
        if (!itemId) {
          await this.saveItem(dataModel);
        } else {
          await this.updateItem(dataModel);
        }
      }
    } catch (error) {
      console.error("An error occurred during the save process:", error);
    }
  }


  // Add this method to initialize batches_setup for all batch-managed items
  initializeBatchesForItems() {
    console.log("========== INITIALIZING BATCHES ==========");

    this.model.items.forEach((item: any) => {
      // Check if item is managed by batches (manage_itemby_id == 3)
      if (item.manage_itemby_id == 3) {
        console.log(`Item ${item.item_no} is batch-managed`);

        // Check if batches_setup exists
        if (!item.batches_setup) {
          console.log(`Creating batches_setup for ${item.item_no}`);

          const totalNeeded = parseFloat(item.quantity) || 1;

          // Create batches_setup with one batch
          item.batches_setup = {
            id: '',
            unique_id: '',
            doc_no: this.model.receipt_no || '',
            item_no: item.item_no,
            item_name: item.item_name,
            warehouse_code: item.warehouse_code || '',
            warehouse_name: item.warehouse_name || '',
            total_needed: totalNeeded,
            total_created: 0,
            remaining_created: totalNeeded,
            is_selected: false,
            unit_price: parseFloat(item.unit_price) || 0,
            createdBatches: [{
              batch: '',
              qty: totalNeeded,
              attribute1: '',
              attribute2: '',
              expiration_date: '',
              mfr_date: '',
              admission_date: '',
              location: '',
              details: '',
              unit_cost: parseFloat(item.unit_price) || 0
            }]
          };

          console.log(`batches_setup created for ${item.item_no}`);
        } else {
          console.log(`batches_setup already exists for ${item.item_no}`);
        }
      }
    });
  }

  private getCopiedItemsWithoutManageBy(): any[] {
    // Valid "Manage Item by" values: 2 = Serial, 3 = Batch.
    // Anything else (None = 1, empty, null, 0) counts as "not set".
    return (this.model.items || []).filter((i: any) =>
      i.item_id && i.item_id !== '' && !i.is_deleted &&
      i.base_type === 'Orders' &&
      ![2, 3].includes(+i.manage_itemby_id)
    );
  }


  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.receipt_no = data.data;
          }
          else {
            this.model.receipt_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('purchasereceipt/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.receipt_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('purchasereceipt/' + item_id)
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
          });
          this.model.items.forEach((item: any, index: number) => {
            this.updateItemTotals(index);
          });
          this.addInput('');
          this.updateGrandTotal();
          this.is_disabled = false;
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
          this.location_list = dataList?.location_list;
          this.chartaccount_list = dataList?.chartaccount_list;
          this.warehouse_list = dataList?.warehouse_list;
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
    return new Promise((resolve, reject) => {
      this.apiService.post('purchasereceipt/add', model)
        .subscribe(
          data => {
            if (data.status == "success") {
              this.toastr.success(data.message, 'Success');
              this.masterService.setPrecepitDataList(data.data);
              this.back();
              resolve(data);
            }
            else {
              this.alertService.showAlert("Error!", data.message, "error");
              resolve(data);
            }
          }, error => {
            const errorMessage = error?.error?.message || error?.message || "An unexpected error occurred.";
            this.alertService.showAlert("Error!", errorMessage, "error");
            reject(error);
          }
        );
    });
  }

  updateItem(model: any) {
    let itemId = model.id;
    const updateData = {
      ...model,
      items_to_delete: this.itemsToDelete
    };
    this.apiService.post('purchasereceipt/update/' + itemId, updateData)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.model.items = this.model.items.filter(item =>
              !item.is_deleted || !this.itemsToDelete.includes(item.id)
            );
            this.itemsToDelete = [];
            this.toastr.success(data.message, 'Success');
            this.masterService.setPrecepitDataList(data.data);
            this.back();
          } else {
            this.alertService.showAlert("Error!", data.message, "error");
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
        this.model.project_name = item.name;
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

      if (this.model.purchase_type == 'Project' && this.model.bp_project_id == "") {
        this.alertService.showAlert("Warning!", `Please select the Project.`, "warning");
        return
      }


      console.log("Opening items modal with current tax_applicable:", this.model.tax_applicable);

      // ✅ First, make sure existing items are updated with current tax_applicable
      this.updateExistingItemsTaxCode();
      this.model.docNo = this.model.receipt_no;
      // Then open modal for new items
      this.modalService.selectMultipleItems(this, 3, '', this.model.tax_applicable);


    }
    else if (type == "accounts") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.items[index].inventory_account_id = item.id;
        this.model.items[index].accounts = item;


        modalRef.close();
      });
    }
    else if (type == "cost_center") {
      modalRef = this.mService.open(FindcostcenterComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //this.model.accounts[index].account_id = this.model.accounts[index].id;
        this.model.items[index].cost_center_id = item.id;
        this.model.items[index].cost_center = item;
        modalRef.close();
      });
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
    const contactPersons = this.model.vendor?.contactPersons || [];
    const defaultContact = contactPersons.find((person: any) => person.is_default === 1);
    this.model.contact_person_id = defaultContact ? defaultContact.id : contactPersons[0]?.id;
  }
  back() {
    //this.router.navigateByUrl('purchase/receipt');
    this.tabService.back('purchase/receipt', this.tabId);
  }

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

    this.apiService.post(url, item_id)
      .subscribe(
        data => {
          let parentData = data.parentData;
          let res = data.data;
          let id = res.id;
          console.log("res:", res);
          delete res.id;
          if (type == "enquiry") {
            delete res.enquiry_no;
            delete res.enquiry_date;
          }
          else if (type == "quotation") {
            delete res.quotaion_no;
            delete res.quotaion_date;
          }

          // Set basic model properties
          this.model.purchase_type = parentData.purchase_type;
          this.model.location_id = parentData.location_id;
          this.model.contact_person_id = parentData.contact_person_id;
          this.model.vendor_ref_no = parentData.vendor_ref_no;
          this.model.payment_term_id = parentData.payment_term_id;
          this.model.discount_percent = parentData.discount_percent;
          this.model.discount = parentData.discount;
          this.model.valid_until = parentData.valid_until;
          this.model.branch_id = parentData.branch_id;
          if (parentData.branch_showroom_id) {
            this.model.branch_showroom_id = parentData.branch_showroom_id;
          }
          this.model.narration = parentData.narration;
          this.model.mrs_no = parentData.mrs_no;
          this.model.mrs_date = parentData.mrs_date;
          this.model.delivery_date = parentData.delivery_date;
          this.model.due_date = parentData.due_date;
          this.model.round_off = parentData.round_off;
          this.model.freight = parentData.freight;
          // Tax is prorated further down, once we know how many of the order's
          // items were actually copied into this receipt — a partial pick
          // should not inherit the full PO tax.
          this.model.total = parentData.total;
          this.model.freight_charges = parentData.freight_charges;
          this.model.freight_charges.forEach(item => {
            item.id = '';
          });
          this.model.freight_tax_amount = parentData.freight_tax_amount;
          this.model.purchase_type = parentData.purchase_type;
          this.model.project_name = parentData.project_name;
          this.model.bp_project_id = parentData.bp_project_id;
          this.model.bp_project = parentData.bp_project;

          // Set bill information and dates from response
          this.model.bill_no = parentData.bill_no; // "2"
          this.model.bill_date = parentData.bill_date; // "2025-11-15"
          this.model.delivery_date = parentData.delivery_date; // "2025-11-16"

          // Set other date fields
          this.model.invoice_date = parentData.order_date; // "2025-11-11" - using order_date as document date
          // this.model.posting_date = parentData.posting_date; // "2025-11-11"
          this.model.due_date = parentData.due_date; // "2025-11-14"
          this.model.valid_until = parentData.valid_until; // "2025-11-11"

          // Set vendor information
          this.model.vendor_id = parentData.vendor_id;
          this.model.name = parentData.name; // "Abdullah Bin Ali Al-Nazwani Trading Co. L.L.C"

          // Set currency information
          this.model.currency_type = parentData.currency_type;
          this.model.currency_id = parentData.currency_id;

          // ✅ Refresh exchange rate since programmatic currency_id change doesn't trigger (change) on the select
          if (this.model.currency_id && this.model.receipt_date) {
            this.getExchangeRate();
          }

          // Set status
          this.model.status = parentData.status;

          // Set other fields from response
          this.model.terms_condition = parentData.terms_condition;
          this.model.destination = parentData.destination;
          this.model.gross_amount = parentData.gross_amount;

          this.model.items = res;
          this.model.items.forEach(item => {
            item.base_type = "Orders";
            item.base_id = item.order_id;
            item.base_line_id = item.id;
            item.id = '';
            item.order_quantity = item.remaining_qty;  // preserve the open qty to compare against
            item.quantity = item.remaining_qty;        // default: receive the full open qty
            item.order_status = (item.quantity >= item.order_quantity) ? 2 : 1; // correct on load
            item.converted_uom_id = item.converted_uom_id || item.uom_code,
              item.converted_qty = item.converted_qty || item.remaining_qty,
              //   item.tax_code = item.tax_code || this.default_tax_code;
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
            // item.serialno_setup = { doc_no: "PD " + this.model.receipt_no };
          });
          // Prorate the order's tax to only the items actually copied into this
          // document — selecting fewer than all the order's lines should carry
          // over a matching fraction of the tax, not the full order tax.
          const orderDiscountPercent = parseFloat(parentData.discount_percent) || 0;
          const selectedItemsNetValue = this.model.items.reduce((sum: number, itm: any) => {
            const qty = parseFloat(itm.quantity) || 0;
            const price = parseFloat(itm.unit_price) || 0;
            const gross = qty * price;
            return sum + (gross - (gross * orderDiscountPercent / 100));
          }, 0);
          const fullOrderNetValue = parseFloat(parentData.gross_amount) || 0;
          const orderTax = parseFloat(parentData.tax) || 0;
          this.model.tax = fullOrderNetValue > 0
            ? this.formatNumber((selectedItemsNetValue / fullOrderNetValue) * orderTax)
            : this.formatNumber(orderTax);

          this.addInput('');
          this.model.remarks = "Against Purchase " + type + " " + parentData.order_no + ".\n";

          console.log("Final items:", this.model);
          this.updateGrandTotal();

          // Warn if any copied item has no "Manage Item By" set in Items master
          if (type == "orders") {
            const missing = this.getCopiedItemsWithoutManageBy();
            if (missing.length > 0) {
              const names = missing.map((i: any) => i.item_no || i.item_name).join(', ');
              this.alertService.showAlert(
                'Warning!',
                `"Manage Item By" is not set in Items master for: ${names}. Please set it in the Items master and copy from the Purchase Order again. You will not be able to save until then.`,
                'warning'
              );
            }
          }
        }
      );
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
  deleteItem(item: any, index: number): void {
    const item_id = item.id;

    // Reduce footer Tax and Discount by this item's own share before removing it,
    // so the totals shrink instead of staying pinned to the pre-deletion value.
    this.model.tax = this.formatNumber((parseFloat(this.model.tax) || 0) - (parseFloat(item.tax_amount) || 0));
    if (item.footer_discount) {
      this.model.discount = this.formatNumber((parseFloat(this.model.discount) || 0) - (parseFloat(item.footer_discount) || 0));
    }

    if (item_id === "" || item_id === null || item_id === undefined) {
      // Remove the item from the array using splice
      this.model.items.splice(index, 1);
      // Ensure change detection picks up the change
      this.model.items = [...this.model.items];
      this.updateGrandTotal();
    } else {
      this.apiService.get('purchasereceipt/deleteItem/' + item_id)
        .subscribe(
          data => {
            // Optionally handle successful deletion here
            console.log('Item successfully deleted:', data);
            // Remove the item from the array
            this.model.items.splice(index, 1);
            // Ensure change detection picks up the change
            this.model.items = [...this.model.items];
            this.updateGrandTotal();
          },
          error => {
            // Handle error scenario
            console.error('Error deleting item:', error);
          }
        );
    }

  }


  get activeItems() {
    const active = this.model.items?.filter(i => i.is_deleted === false) || [];

    const lastItem = active[active.length - 1];
    if (!lastItem || lastItem.item_no !== '') {
      active.push({
        id: '',
        item_id: '',
        item_no: '',
        quantity: '',
        unit_price: '',
        cog_distr_rule: '',
        discount: 0.00,
        distr_rule: '',
        tax_code: '',
        total: '',
        uom_code: '',
        remarks: '',
        base_type: '',
        is_deleted: 0
      });
    }

    return active;
  }

  batchItem(item: any) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(BatchesSetupComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.itemId = item;
  }

  groupItemsByManageItemById(items: any[], parent_id: any): { [key: number]: number[] } {
    let uniqueIdCounter = 1;
    return items.reduce((acc, item) => {

      if (item.item_no != "") {
        if (!acc[item.manage_itemby_id]) {
          acc[item.manage_itemby_id] = [];
        }
        const item1: any = {};
        if (uniqueIdCounter == 1) {
          item1.is_selected = true;
        }
        item1.unique_id = item.unique_id;
        item1.doc_no = parent_id;
        item1.item_no = item.item_no;
        item1.item_name = item.item.name;
        item1.unit_price = item.unit_price;
        item1.warehouse_code = item.item?.warehouse?.warehouse_code;
        item1.warehouse_name = item.item?.warehouse?.warehouse_name;
        item1.total_needed = item.quantity;
        item1.total_created = '';
        item1.remaining_created = item.quantity;
        item1.createdBatches = []
        uniqueIdCounter++;
        acc[item.manage_itemby_id].push(item1);
      }

      return acc;
    }, {});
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

  openBatchesSetupModal(ids: any[], parent_id: any) {
    console.log("Opening Batches Setup Modal with IDs:", ids);

    if (!ids || ids.length === 0) {
      console.error("No batch items to process");
      this.alertService.showAlert("Error!", "No batch items to process.", "error");
      return;
    }

    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: "xl"
    };

    // Ensure all items have proper data
    const batchItems = ids.map((item) => {
      // Get warehouse info from the original item
      const originalItem = this.model.items.find((i: any) => i.item_no === item.item_no);

      return {
        ...item,
        doc_no: parent_id,
        is_selected: item.is_selected || false,
        createdBatches: item.createdBatches || [],
        warehouse_code: originalItem?.warehouse_code || item.warehouse_code || '',
        warehouse_name: originalItem?.warehouse_name || item.warehouse_name || '',
        quantity: originalItem?.quantity || item.quantity || 1
      };
    });

    console.log("Sending to modal:", batchItems);

    const modalRef = this.mService.open(BatchesSetupComponent, modalOptions);
    modalRef.componentInstance.itemId = batchItems;
    modalRef.componentInstance.parent_id = parent_id;

    modalRef.componentInstance.updateItemBatchesSerialNo.subscribe((batchitem: any) => {
      console.log('Batch items updated:', batchitem);
      batchitem.forEach(rowitem => {
        const index = this.model.items.findIndex(row => row.item_no === rowitem.item_no);
        if (index !== -1) {
          this.model.items[index].batches_setup = { ...rowitem };
        }
      });

      // Save after modal closes
      const dataModel = this.model;
      const itemId = dataModel.id;
      if (!itemId) {
        this.saveItem(dataModel);
      } else {
        this.updateItem(dataModel);
      }
    });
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
        console.log("item.manage_itemby_id :", item.manage_itemby_id)
        console.log(this.model.receipt_no);
        //handle batch/serial no
        let parent_id = this.model.receipt_no;
        if (item.manage_itemby_id == 1) {

        }
        else if (item.manage_itemby_id == 2) {
          // Separate arrays for serialno_setup and batches_setup
          const serialnoSetupItems = this.model.items
            .filter(item => item.manage_itemby_id == 2)
            .map(item => item.serialno_setup);

          console.log("serialnoSetupItems:", serialnoSetupItems)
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
              (sum, item) => sum + (item.remaining_created || 0), // Handle undefined values
              0
            );

            console.log("totalRemainingCreated:", totalRemainingCreated);

            //if (totalRemainingCreated > 0) {
            this.openSerialNoSetupModal(updatedItems, parent_id);
            //}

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
            //if (totalRemainingCreated > 0) {
            this.openBatchesSetupModal(updatedBatchItems, parent_id);
            //}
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

  findRecord() {
    this.title = "View Purchase Receipt";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchasereceipt');
  }

  addNewRecord() {
    this.title = "View Purchase Receipt";
    this.title = "Add Purchase Receipt";
    this.is_disabled = false;
    this.iconButtonService.addNewRecord('purchasereceipt', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Purchase Receipt";
    this.iconButtonService.previousRecord(this.model.id, 'purchasereceipt');
  }

  nextRecord() {
    this.title = "View Purchase Receipt";
    this.iconButtonService.nextRecord(this.model.id, 'purchasereceipt');
  }

  firstRecord() {
    this.title = "View Purchase Receipt";
    this.iconButtonService.firstRecord('purchasereceipt', this.model.id);
  }

  async lastRecord() {
    this.title = "View Purchase Receipt";
    await this.iconButtonService.lastRecord(this.model.id, 'purchasereceipt');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchasereceipt');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Receipt";
    await this.iconButtonService.duplicateRecord('purchasereceipt', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordPurchaseReceipt(this.model, 'purchasereceipt');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
    this.iconButtonService.downloadPdf(this.model, 'purchase_receipt');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchasereceipt');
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
        this.removeDropdownScrollListener();
        return;
      }
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Enter') {
      this.activeDropdownHighlightIndex = -1;
    }

    // Existing Tab-to-modal behavior
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index)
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

  calculateUnitPrice(item: any) {
    const quantity = parseFloat(item.quantity) || 1;
    const total = parseFloat(item.total) || 0;

    if (quantity > 0) {
      const unitPrice = total / quantity;
      item.unit_price = this.formatNumber(unitPrice);
      item.sub_total = this.formatNumber(quantity * unitPrice);
    }

    this.updateGrandTotal();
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

  // getExchangeRate() {

  //   this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.receipt_date)
  //     .subscribe(exchange_rate => {
  //       this.model.exchange_rate = exchange_rate;
  //     });
  // }
  getCurrencyName(item_id: any): string {
    const uom = this.currency_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }

  get isForeignCurrency(): boolean {
    const currencyCode = this.getCurrencyName(this.model.currency_id);
    return !!currencyCode && currencyCode.toUpperCase() !== 'INR';
  }

  getCurrencySymbol(): string {
    const code = this.getCurrencyName(this.model.currency_id);
    switch ((code || '').toUpperCase()) {
      case 'US DOLLAR': return '$';
      case 'EURO': return '€';
      default: return '';
    }
  }
  getUnitPriceHeader(): string {
    const code = this.getCurrencyName(this.model.currency_id);
    switch ((code || '').toUpperCase()) {
      case 'US DOLLAR': return 'Unit Price in Dollar';
      case 'EURO': return 'Unit Price in Euro';
      default: return 'Unit Price';
    }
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

  getINRValue(item: any): number {
    const total = parseFloat(item.total) || 0;
    const exchangeRate = parseFloat(this.model.exchange_rate) || 0;
    return total * exchangeRate;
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


  getExchangeRate() {
    const requestKey = `${this.model.currency_id}_${this.model.receipt_date}`;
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
      this.model.receipt_date,
      () => {
        this.exchangeRateInFlightKey = null;
        this.getExchangeRate(); // re-fetch once a new rate is saved via the "Add Exchange Rate" modal
      }
    ).subscribe({
      next: (exchange_rate) => {
        this.exchangeRateInFlightKey = null;
        if (requestId !== this.exchangeRateRequestId) return;
        setTimeout(() => {
          this.model.exchange_rate = exchange_rate;
        }, 0);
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
        if (!this.model.receipt_date) {
          console.warn('Document Date is not set');
          return;
        }
        baseDate = new Date(this.model.receipt_date);
        break;

      case 'Posting Date':
        if (!this.model.posting_date) {
          console.warn('Posting Date is not set');
          baseDate = this.model.receipt_date ? new Date(this.model.receipt_date) : new Date();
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
    if (this.model.currency_id && this.model.receipt_date) this.getExchangeRate();
  }


  openAddBusinessPartnerModal(): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.mService.open(AddpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.modelType = 'Model';

    // Match FindpartnerComponent.openAddBusinessPartner() exactly,
    // so the Auto-Customer/Supplier numbering picks the correct format.
    modalRef.componentInstance.partner_type = "supplier_vendor";
    modalRef.componentInstance.menuId = 18;

    modalRef.result.then(
      (result) => {
        let newPartner = Array.isArray(result) ? result[result.length - 1] : result;

        if (newPartner && newPartner.id) {
          this.handleNewBusinessPartner(newPartner, modalRef);
        }
      },
      (reason) => {
        console.log("Modal dismissed:", reason);
      }
    );
  }

  private handleNewBusinessPartner(newPartner: any, modalRef: any): void {
    console.log("New Business Partner created:", newPartner);

    this.model.vendor = newPartner;
    this.model.vendor_id = newPartner.id;
    this.model.name = newPartner.name;
    this.model.payment_term_id = newPartner.payment_terms_id;
    this.model.currency_id = newPartner.currency_id;
    this.bp_currency_id = newPartner.currency_id;

    const previousTaxApplicable = this.model.tax_applicable;
    this.model.tax_applicable = newPartner.tax_applicable;

    if (previousTaxApplicable !== this.model.tax_applicable) {
      this.updateExistingItemsTaxCode();
    }

    this.getExchangeRate();
    this.setDefaultContactPerson();

    if (modalRef) {
      modalRef.close();
    }
  }

  onItemSearch(event: any, index: number): void {
    const query = event.target.value?.trim().toLowerCase();
    const currentItem = this.model.items[index];

    // If item already selected but user is clearing/changing it, reset the item
    if (currentItem.item_id) {
      if (!query || query !== currentItem.item_no?.toLowerCase()) {
        currentItem.item_id = '';
        currentItem.item_no = '';
        currentItem.item_name = '';
        this.model.items = [...this.model.items];
      }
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

    const selectedItemIds = this.model.items
      .filter((_: any, i: number) => i !== index && _.item_id)
      .map((item: any) => item.item_id)
      .filter((id: any) => id);

    const results = this.item_list?.filter((item: any) => {
      const itemNo = (item.item_no || '').toString().toLowerCase();
      const itemName = (item.name || '').toString().toLowerCase();
      return itemNo.includes(query) || itemName.includes(query);
    }) || [];

    const duplicate = results.find((item: any) => {
      if (!selectedItemIds.includes(item.id)) return false;
      const itemNo = (item.item_no || '').toString().toLowerCase();
      const itemName = (item.name || '').toString().toLowerCase();
      return itemNo === query || itemName === query;
    });

    if (duplicate) {
      this.toastr.warning(`"${duplicate.name}" is already added in another line item.`);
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
      this.removeDropdownScrollListener();
    }
  }

  updateDropdownPosition(inputEl: HTMLInputElement): void {
    const rect = inputEl.getBoundingClientRect();
    let width = rect.width + 38; // fallback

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

  hideDropdown(index: number): void {
    setTimeout(() => {
      this.itemSearchResults[index] = [];
      this.activeDropdownIndex = -1;
      this.activeDropdownHighlightIndex = -1;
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

  private scrollHighlightedItemIntoView(): void {
    setTimeout(() => {
      const el = document.getElementById(`dropdown-item-${this.activeDropdownHighlightIndex}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }, 50);
  }

  selectItemFromSearch(selectedItem: any, index: number): void {
    this.itemSearchResults[index] = [];
    this.activeDropdownIndex = -1;
    this.removeDropdownScrollListener();


    let tax_code = '9';
    let tax_rate = '0';


    let uom_code_id = selectedItem.uom_code || selectedItem.uom_group_id || '';

    const item_new: any = {
      id: '',
      item_id: selectedItem.id,
      item_no: selectedItem.item_no,
      msdc: selectedItem.msdc || '',
      item_name: selectedItem.name,
      quantity: '',
      unit_price: selectedItem.unit_price || 0,
      cog_distr_rule: '',
      discount: 0,
      discount_percent: 0,
      distr_rule: '',
      tax_code: tax_code,
      tax_rate: tax_rate,
      total: '',
      uom_code: uom_code_id,
      remarks: '',
      cost_center_id: '',
      cost_center_name: '',
      warehouse_id: '',
      inventory_account_id: '',
      base_type: '',
      is_deleted: 0
    };

    // Direct assignment by index — preserves row order, avoids index drift
    this.model.items[index] = item_new;

    // Ensure a trailing empty row exists for the next entry
    const hasEmptyRow = this.model.items.some(
      (i: any) => !i.is_deleted && (!i.item_id || i.item_id === '')
    );
    if (!hasEmptyRow) {
      this.model.items.push({
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '',
        cog_distr_rule: '', discount: 0, distr_rule: '', tax_code: '9',
        total: '', uom_code: '', remarks: '', cost_center_id: '',
        base_type: '', is_deleted: 0
      });
    }

    this.model.items = [...this.model.items];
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

  private normalize(val: any): string {
    return (val || '').toString().trim().toLowerCase();
  }

  onItemsMultiPaste(data: SapMultiPasteData): void {
    if (!data.items || data.items.length === 0) return;

    this.itemSearchResults = [];
    this.activeDropdownIndex = -1;
    this.stopDropdownTracking();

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

            const quantity = 1;
            const unitPrice = parseFloat(itemDetail.unit_price) || 0;
            const itemTotal = quantity * unitPrice;

            let uom_code_id = itemDetail.s_uom_name || itemDetail.uom_code || itemDetail.uom_id || '';
            if (uom_code_id === '' || uom_code_id === null || uom_code_id === 'null') {
              uom_code_id = itemDetail.uom_group_id?.toString() || '';
            }

            const totalStock = itemDetail.warehouse_stocks?.reduce((sum: number, stock: any) =>
              sum + (parseFloat(stock.stock_available) || 0), 0) || 0;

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
              tax_code: '9',
              tax_rate: '0',
              warehouse_id: null,
              warehouse_stocks: itemDetail.warehouse_stocks || [],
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
              selected_warehouse_stock: 0,
              selected_warehouse_name: '',
              is_deleted: false
            };

            if (itemDetail.warehouse_stocks && itemDetail.warehouse_stocks.length > 0) {
              const defaultWarehouse = itemDetail.warehouse_stocks.find((w: any) => w.is_default === 1)
                || itemDetail.warehouse_stocks.find((w: any) => w.stock_available > 0) || itemDetail.warehouse_stocks[0];
              item_new.warehouse_id = defaultWarehouse.warehouse_id;
              item_new.selected_warehouse_stock = defaultWarehouse.stock_available;
              item_new.selected_warehouse_name = defaultWarehouse.warehouse_name;
              item_new.item_cost = defaultWarehouse.item_cost;
            }

            this.model.items.push(item_new);
          }
        });

        this.model.items = this.model.items.filter((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);
        this.model.items.push({
          id: '', item_id: '', item_no: '', quantity: '', unit_price: '',
          cog_distr_rule: '', discount: 0, distr_rule: '', tax_code: '9',
          total: '', uom_code: '', remarks: '', cost_center_id: '',
          quotation_quantity: '', is_deleted: false, base_type: ''
        });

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
          this.updateItemTotals(originalIndex);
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
          this.model.items[originalIndex].unit_price = numVal;
          this.updateItemTotals(originalIndex);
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