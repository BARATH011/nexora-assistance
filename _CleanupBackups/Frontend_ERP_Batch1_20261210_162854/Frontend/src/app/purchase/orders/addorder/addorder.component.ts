import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnChanges, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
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
import { FindquoteComponent } from '../../quotation/findquote/findquote.component';
import { FindindentComponent } from '../../indent/findindent/findindent.component';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { ViewAuthorizationComponent } from 'src/app/approval/view-authorization/view-authorization.component';
import { QuillEditorComponent } from 'ngx-quill';
import { UsersService } from 'src/app/_services/users.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { UomConversionService } from 'src/app/_services/uom-conversion.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';
import { FindcostcenterComponent } from 'src/app/masters/costcenter/findcostcenter/findcostcenter.component';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { FindorderComponent } from 'src/app/sales/orders/findorder/findorder.component';
import * as XLSX from 'xlsx';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { forkJoin } from 'rxjs';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import Swal from 'sweetalert2';

@Component({
  selector: 'purchase-addorder',
  templateUrl: './addorder.component.html',
  styleUrl: './addorder.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddorderComponent implements OnInit, OnChanges {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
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

  fileUrl = DattaConfig.fileUrl;
  types = "purchase_order";
  default_tax_code: any;
  type_list = [
    { id: 'Purchase', value: 'Trading' },
  ];
  model: any = {
    id: '',
    status: 'Open',
    buyer: { last_name: '', first_name: '' },
    owner: { last_name: '', first_name: '' },
    approvedBy: [],
    bp_project_id: '',
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', base_type: ''
    }],
    terms_condition: ''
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
  @ViewChild('containerInspectionBay') containerInspectionBay?: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  state_list: any = [];
  errors: Array<string> = [];
  item_service_type_list: any = [{ id: 'Item', name: 'Item' }, { id: 'Service', name: 'Service' },]
    ;
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5;
  editMode: boolean = false;
  isApprovedVendorLoaded: boolean = false;
  accountData: any;
  sales_emp_list: any;
  location_list: any = [];
  items_list: any = [];
  btnName: any;
  company_list: any;
  branchshowroom_list: any;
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
  warehouse_list: any;
  dateError: string = '';
  is_disabled: boolean = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: any;
  itemsToDelete: any[] = [];
  login_user: any;
  disableCompany: boolean;
  cost_heads_list: any = [];
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
  local_currency: any;
  total_omr: number;
  dropdownScrollHandler: any;
  itemSearchResults: any[] = [];
  activeDropdownIndex: number = -1;
  activeDropdownHighlightIndex: number = -1;
  _activeSearchInput: HTMLInputElement | null = null;
  dropdownPosition: { top: number; left: number; width: number; };
  modelDropdownScrollHandler: any;
  modelSearchResults: any[] = [];
  activeModelDropdownIndex: number = -1;
  activeModelDropdownHighlightIndex: number = -1;
  _activeModelSearchInput: HTMLInputElement | null = null;
  modelDropdownPosition: { top: number; left: number; width: number; };
  currentContainer: {
    container_no: string;
    arrival_date: string;
    selected_item_index: number | null;
    sailing_qty: number | null;
    remarks: string;
  } = {
      container_no: '',
      arrival_date: '',
      selected_item_index: null,
      sailing_qty: null,
      remarks: ''
    };
  editingAllocationIndex: number = -1;
  showAddItemForm: boolean = false;
  modalMode: 'add' | 'edit' | 'view' = 'view';
  modalActiveTab: 'containers' | 'tracking' = 'containers';
  hoveredContainerNo: string | null = null;
  isContainerBayOpen: boolean = false;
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
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private loadingService: LoadingService,
    private uomService: UomConversionService,
    private exchangeRateService: ExchangeRateService,
    private cdr: ChangeDetectorRef,
  ) {
    this.default_tax_code = '9';
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
    this.local_currency = this.userService.getLocalCurrency();
    this.uomService.initialize();
  }

  ngOnInit() {
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.fetchDropdownData();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      if (this.itemId != 0) this.setupEditMode(this.itemId)
    }

  }

  handleItemIdChange() {
    this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_order', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_order', this.model);
  }

  initializeSubscription() {

    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.creditOption = '';
        if (this.model?.items) {
          this.model.items.forEach((item: any) => {
            if (item.sailing_qty_1 == null && item.sailing_qty_2 == null && item.sailing_qty) {
              item.sailing_qty_1 = item.sailing_qty;
            }
          });
        }
        this.disableCompany = false;
        this.is_disabled = this.model.status == "Closed";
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

  setupAddMode() {
    this.btnName = "Save";
    this.editMode = true;
    this.disableCompany = false;
    this.initializeNewModel();
    this.getNextItem();
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
    this.isApprovedVendorLoaded = false;
  }

  setupEditMode(id: any) {
    this.editMode = true;
    this.disableCompany = true;
    this.btnName = "Update";
    this.getItemData(id);
  }

  initializeNewModel() {
    this.model = {
      id: '',
      location_id: 1,
      status: 'Open',
      purchase_type: 'Purchase',
      bp_project_id: '',
      currency_type: 'BP Currency',
      sales_emp_id: this.login_user.id,
      buyer: this.login_user || { last_name: '', first_name: '' },
      owner: { last_name: '', first_name: '' },
      approvedBy: [],
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', base_type: '', cost_center_id: '',
        cost_center_name: '', cost_center_flg: '',
        ready_stock: null, sailing_qty_1: null, sailing_qty_2: null, sailing_qty: 0
      }],
      branch_id: this.default_branch_id,
      container_dispatch_date_1: '',
      container_arrival_date_1: '',
      container_dispatch_date_2: '',
      container_arrival_date_2: '',
      sailing_items: []
    };
    this.is_disabled = false;
    this.creditOption = '';
    const order_date = this.current_date.toISOString().slice(0, 10);
    this.model.order_date = order_date;
    this.model.valid_until = order_date;
    this.model.posting_date = order_date;
    this.isApprovedVendorLoaded = false;
    if (this.branchshowroom_list?.length) {
      const headOffice = this.branchshowroom_list.find((b: any) =>
        (b.name || '').toString().toLowerCase().replace(/[\s\-_]+/g, '').includes('headoffice')
      );
      if (headOffice) {
        this.model.branch_showroom_id = headOffice.id;
      }
    }
  }

  fetchDropdownData() {
    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe(dataList => this.location_list = dataList);
    this.warehouseService.getStateList().subscribe(dataList => this.state_list = dataList);
    this.warehouseService.getSalesempList().subscribe(dataList => this.sales_emp_list = dataList);
  }


  addInput(item: any) {
    if (this.isApprovedVendorLoaded) {
      return;
    }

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
        base_type: '',
        cost_center_id: '',
        cost_center_name: '',
        cost_center_code: '',
        cost_center_flg: '',
        remarks: '',
        discount_percent: parseFloat(this.model.discount_percent) || 0
      });

      this.updateGrandTotal();
    }
  }

  validateDates() {
    const document_date = new Date(this.model.order_date);
    const validUntilDate = new Date(this.model.valid_until);
    const today = new Date();

    this.dateError = '';

    if (validUntilDate < document_date) {
      this.dateError = 'Delivery Date must be in the Document Date.';
      return;
    }

    if (this.model.valid_until && validUntilDate < document_date) {
      this.dateError =
        'Delivery Date must be greater than or equal to the Document date.';
    }
  }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value;
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);

    if (field == "uom_code") {
      this.convertQty(this.model.items[index]['quantity'], this.model.items, index);
    }
    else if (field === "unit_price") {
      this.model.items[index].entry_flg = 'unit_price';

      const item = this.model.items[index];
      if (item.base_type === "sales_order" && item.unit_price > item.so_unit_price) {
        this.alertService.showAlert(
          "Warning!",
          `Item ${item.item_code || ''}: Unit price (${item.unit_price}) should be less than Sales Order unit price (${item.so_unit_price}).`,
          "warning"
        );
      }
      this.model.items[index].revision_rate = this.formatNumber(this.model.items[index].unit_price * this.model.exchange_rate);

      this.calculateItemTotal(index);
    }
    else if (field == "quantity") {
      let quotation_quantity = this.model.items[index]['quotation_quantity'];
      if (val >= quotation_quantity) {
        this.model.items[index]['quotation_status'] = 2;
      }
      else if (val < quotation_quantity) {
        this.model.items[index]['quotation_status'] = 1;
      }
      this.convertQty(val, this.model.items, index);

      this.calculateItemTotal(index);
    }
    // else if (field == "discount_percent") {
    //     this.validateDiscount(this.model.items[index]);
    //     let discount_amount = this.calculateDiscountAmount(this.model.items[index]);
    //     this.model.items[index].discount = discount_amount;
    // }
    // else if (field == "discount") {
    //     this.validateDiscount(this.model.items[index]);
    //     let discount_percent = this.calculateDiscountPercent(this.model.items[index]);
    //     this.model.items[index].discount_percent = discount_percent;
    // }

    this.recalculateFooterTotals();
    this.cdr.detectChanges();
  }

  getDisplayTotal(item: any): number {
    if (!item || !item.item_id || item.item_id === '') return 0;
    const quantity = parseFloat(item.quantity) || 0;
    const unitPrice = parseFloat(item.unit_price) || 0;
    return quantity * unitPrice;
  }
  calculateItemTotal(index: number): void {
    const item = this.model.items[index];
    if (!item.item_id || item.item_id === '') return;
    const quantity = parseFloat(item.quantity) || 0;
    const unitPrice = parseFloat(item.unit_price) || 0;
    const itemTotal = quantity * unitPrice;
    item.total = itemTotal;
    item.total_after_discount = itemTotal;

    item.tax_amount = 0;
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
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  validateDiscount(item: any) {
    const sub_total = parseFloat(item.sub_total) || 0;
    let discount_percent = parseFloat(item.discount_percent) || 0;
    let discount = parseFloat(item.discount) || 0;

    if (discount_percent > 100) {
      this.alertService.showAlert('Warning', `Discount % cannot exceed 100%.`, 'warning');
      item.discount_percent = 0;
      item.discount = 0;
      return;
    }

    else if (discount > sub_total) {
      this.alertService.showAlert('Warning', `Discount cannot exceed the Total (${sub_total}).`, 'warning');
      item.discount = 0;
      item.discount_percent = 0;
      return;
    }

  }
  discountValidate() {
    const sub_total = parseFloat(this.model.sub_total) || 0;
    const discount_percent = parseFloat(this.model.discount_percent) || 0;
    const discount = parseFloat(this.model.discount) || 0;
    if (discount_percent > 100) {
      this.alertService.showAlert('Warning', `Discount % cannot exceed the 100%.`, 'warning');
      this.model.discount = 0;
      this.model.discount_percent = 0;
      return;
    }
    else if (discount > sub_total) {
      this.alertService.showAlert('Warning', `Discount cannot exceed the Total (${sub_total}).`, 'warning');
      this.model.discount = 0;
      this.model.discount_percent = 0;
      return;
    } else {
    }
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }



  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    console.log('items:', value);
    this.updateGrandTotal();
  }



  changeDiscount(type: any) {
    let totalBase = this.model.items.reduce((sum, item) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      const quantity = parseFloat(item.quantity) || 0;
      const unitPrice = parseFloat(item.unit_price) || 0;
      return sum + (quantity * unitPrice);
    }, 0);

    if (totalBase === 0) {
      this.model.discount = 0;
      this.model.discount_percent = 0;
      this.recalculateFooterTotals();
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

    this.recalculateFooterTotals();
  }

  onItemDiscountPercentChange(event: any, index: number): void {
    const item = this.model.items[index];
    if (!item || !item.item_id || item.item_id === '' || item.is_deleted) return;

    const quantity = parseFloat(item.quantity) || 0;
    const unitPrice = parseFloat(item.unit_price) || 0;
    const itemBase = quantity * unitPrice;

    if (itemBase <= 0) {
      event.target.value = this.formatNumber(item.discount_percent || 0);
      return;
    }

    let enteredPercent = parseFloat(event.target.value);
    if (isNaN(enteredPercent)) enteredPercent = 0;
    if (enteredPercent < 0) enteredPercent = 0;
    if (enteredPercent > 100) {
      enteredPercent = 100;
      this.alertService.showAlert('Warning', `Discount % cannot exceed 100%.`, 'warning');
    }

    item.discount_percent = enteredPercent;
    this.recalculateFooterTotals();
  }

  onItemDiscountAmountChange(event: any, index: number): void {
    const item = this.model.items[index];
    if (!item || !item.item_id || item.item_id === '' || item.is_deleted) return;

    const quantity = parseFloat(item.quantity) || 0;
    const unitPrice = parseFloat(item.unit_price) || 0;
    const itemBase = quantity * unitPrice;

    if (itemBase <= 0) {
      event.target.value = this.formatNumber(item.discount || 0);
      return;
    }

    let enteredAmount = parseFloat(event.target.value);
    if (isNaN(enteredAmount)) enteredAmount = 0;
    if (enteredAmount < 0) enteredAmount = 0;
    if (enteredAmount > itemBase) {
      enteredAmount = itemBase;
      this.alertService.showAlert('Warning', `Discount cannot exceed this item's Total (${itemBase}).`, 'warning');
    }

    item.discount_percent = (enteredAmount / itemBase) * 100;
    this.recalculateFooterTotals();
  }


  updateGrandTotal(): void {
    this.recalculateFooterTotals();

  }


  recalculateFooterTotals(): void {
    let subTotal = 0;
    let totalDiscount = 0;

    this.model.items.forEach((item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;

      const quantity = parseFloat(item.quantity) || 0;
      const unitPrice = parseFloat(item.unit_price) || 0;
      const itemBase = quantity * unitPrice;

      let discountPercent = parseFloat(item.discount_percent) || 0;
      if (discountPercent < 0) discountPercent = 0;
      if (discountPercent > 100) discountPercent = 100;

      const discountAmount = itemBase > 0
        ? Math.round(((itemBase * discountPercent) / 100) * 100) / 100
        : 0;

      item.total_after_discount = itemBase;
      item.discount_percent = discountPercent;
      item.discount = discountAmount;
      item.total = Math.round((itemBase - discountAmount) * 100) / 100;

      subTotal += itemBase;
      totalDiscount += discountAmount;
    });

    this.model.sub_total = this.formatNumber(subTotal);
    this.model.discount = this.formatNumber(totalDiscount);
    this.model.discount_percent = this.formatNumber(subTotal > 0 ? (totalDiscount / subTotal) * 100 : 0);

    let grossAmount = subTotal - totalDiscount;
    this.model.gross_amount = this.formatNumber(grossAmount);

    let tax = parseFloat(this.model.tax) || 0;
    this.model.tax = this.formatNumber(tax);

    // Distribute the footer-level tax across items proportional to each item's
    // net (post-discount) value, so item.tax_amount reflects that item's real
    // share of the total tax. Downstream documents (Goods Receipt, etc.) can then
    // re-sum tax_amount over whatever items remain, instead of carrying the
    // original PO-level tax total unchanged after items are removed.
    const activeTaxItems = this.model.items.filter(
      (item: any) => item.item_id && item.item_id !== '' && !item.is_deleted
    );
    let distributedTax = 0;
    activeTaxItems.forEach((item: any, idx: number) => {
      if (idx === activeTaxItems.length - 1) {
        // last item absorbs the rounding remainder so the sum always equals the entered tax exactly
        item.tax_amount = Math.round((tax - distributedTax) * 100) / 100;
      } else {
        const share = grossAmount > 0 ? (item.total / grossAmount) * tax : 0;
        item.tax_amount = Math.round(share * 100) / 100;
        distributedTax += item.tax_amount;
      }
    });

    const freight = parseFloat(this.model.freight) || 0;
    const specialDiscount = parseFloat(this.model.special_discount) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;

    let total = grossAmount - specialDiscount + freight + tax + roundOff;
    this.model.total = this.formatNumber(total);
  }

  calculateSubTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.unit_price) || 0;
    let sub_total_amount = (quantity * unit_price);
    return sub_total_amount;
  }

  calculateDiscountAmount(item: any) {
    const sub_total = parseFloat(item.sub_total) || 0;
    const discount_percent = parseFloat(item.discount_percent) || 0;

    let discount_amount = 0;

    if (sub_total > 0 && discount_percent > 0) {
      discount_amount = (sub_total * discount_percent) / 100;
    }

    return discount_amount.toFixed(2);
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

  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unitPrice = parseFloat(item.unit_price) || 0;
    const total = quantity * unitPrice;
    return total;
  }

  setNumberFormat(value: any, key: any): void {

    this.model[key] = this.formatNumber(value || 0);
  }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(2);
    }
    return '';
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

  validateProjectTotal = () => {
    const projectValue = Number(this.model.project_value) || 0;
    const existingTotal = Number(this.model.total_purchase_value) || 0;
    const currentTotal = Number(this.total_omr) || 0;

    console.log("Validation Check:", { projectValue, existingTotal, currentTotal });

    if ((existingTotal + currentTotal) > projectValue) {
      this.alertService.showAlert(
        "Warning!",
        `Total amount (${(existingTotal + currentTotal).toFixed(2)}) exceeds the project limit (${projectValue.toFixed(2)}).`,
        "warning"
      );
      return false;
    }

    return true;
  };



  saveFormsubmit(f: NgForm) {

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

    const invaliItemsWH = this.model.items.filter(item => {

      return item.item_id !== '' && !item.warehouse_id;
    });

    if (invaliItemsWH.length > 0) {

      this.alertService.showAlert("Warning!", `Warehouse is required.`, "warning");
      return;
    }




    if (this.model.purchase_type == "Project") {
      const invalidItemsCC = this.model.items.filter(item => {

        return item.item_id !== '' && !item.cost_center_id;
      });

      if (!this.validateProjectTotal()) {
        return;
      }

    }
    this.syncSailingQuantities();
    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  onFormSubmit(f: NgForm) {
    if (!f.valid) {
      this.alertService.showAlert("Warning!", "Please fill all the mandatory fields.", "warning");
      return;
    }
    this.saveFormsubmit(f);
  }

  getNextItem() {

    this.apiService.post('documentnumbering/getNextItem', { code_type: this.model.branch_id, menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.order_no = data.data;
          }
          else {
            this.model.order_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
  }
  getItemData(item_id: any) {
    this.apiService.get('purchaseorder/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.creditOption = '';
          if (this.model?.items) {
            this.model.items.forEach((item: any) => {
              if (item.sailing_qty_1 == null && item.sailing_qty_2 == null && item.sailing_qty) {
                item.sailing_qty_1 = item.sailing_qty;
              }
            });
          }
          this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
          this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
          this.model.discount = this.formatNumber(this.model.discount || 0);
          this.model.gross_amount = this.formatNumber(this.model.gross_amount || 0);
          this.model.tax = this.formatNumber(this.model.tax || 0);
          this.model.freight = this.formatNumber(this.model.freight || 0);
          this.model.round_off = this.formatNumber(this.model.round_off || 0);
          this.model.total = this.formatNumber(this.model.total || 0);

          this.model.items.forEach(item => {
            item.tax_code = '9';
            item.tax_rate = '0';
            item.tax_amount = 0;
          });


          if (this.model.payment_term_id) {
            this.calculateDueDate();
          }
          this.isApprovedVendorLoaded = false;
          this.model.items.push({
            id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
            discount: 0.00, distr_rule: '', tax_code: '9', total: '', uom_code: '', remarks: '', cost_center_id: '', quotation_quantity: ''
          });
          this.model.sailing_items = this.model.sailing_items || [];
          this.syncSailingQuantities();
          this.is_disabled = this.model.status == "Closed";
          this.recalculateFooterTotals();
          this.initializeContextMenus()
        }
      );
  }
  get totalQuantity(): number {
    return this.model.items.reduce((sum, item) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      return sum + (parseFloat(item.quantity) || 0);
    }, 0);
  }

  get totalReadyStock(): number {
    return (this.model?.items || []).reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      return sum + (parseFloat(item.ready_stock) || 0);
    }, 0);
  }

  get totalSailingQty1(): number {
    return (this.model?.items || []).reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      return sum + (parseFloat(item.sailing_qty_1) || 0);
    }, 0);
  }

  get totalSailingQty2(): number {
    return (this.model?.items || []).reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      return sum + (parseFloat(item.sailing_qty_2) || 0);
    }, 0);
  }

  get totalRemainingQty(): number {
    return (this.model?.items || []).reduce((sum: number, item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return sum;
      return sum + this.getRemainingQty(item);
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

  get displaySubTotal(): number {
    return this.totalSoldPrice;
  }

  get displayGrossAmount(): number {
    const discountAmt = parseFloat(this.model.discount) || 0;
    return this.displaySubTotal - discountAmt;
  }

  get displayTotal(): number {
    const specialDiscount = parseFloat(this.model.special_discount) || 0;
    const freight = parseFloat(this.model.freight) || 0;
    const tax = parseFloat(this.model.tax) || 0;
    const roundOff = parseFloat(this.model.round_off) || 0;
    return this.displayGrossAmount - specialDiscount + freight + tax + roundOff;
  }
  trackByItemIndex(index: number, item: any): any {
    return (item.item_id ? item.item_id : 'empty') + '_' + index;
  }

  get activeItems() {
    if (this.isApprovedVendorLoaded) {
      return this.model.items?.filter(i => !i.is_deleted) || [];
    }

    const active = this.model.items?.filter(i => !i.is_deleted) || [];
    const hasEmptyRow = active.some(item => !item.item_id || item.item_id === '');

    if (!hasEmptyRow) {
      const emptyRow = {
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
      };
      this.model.items.push(emptyRow);
    }

    return this.model.items?.filter(i => !i.is_deleted) || [];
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
          this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.currency_list = dataList?.currency_list;
          this.userbranch_list = dataList?.userbranch_list;
          this.company_list = dataList?.company_list;
          this.branchshowroom_list = dataList?.branchshowroom_list;
          this.cost_heads_list = dataList?.cost_heads_list;
          if (this.model.id == '') {
            if (!this.model.branch_showroom_id && this.branchshowroom_list?.length) {
              const headOffice = this.branchshowroom_list.find((b: any) =>
                (b.name || '').toString().toLowerCase().replace(/[\s\-_]+/g, '').includes('headoffice')
              );
              if (headOffice) {
                this.model.branch_showroom_id = headOffice.id;
              }
            }
            if (this.model.vendor) {
              this.applyCompanyBySupplierGroup(this.model.vendor);
            }
            const branch = this.userbranch_list.find(item => item.id == this.default_branch_id);
            if (branch) {
              this.model.terms_condition = branch.terms_condition;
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

  changeCompany(branch_id) {
    const branch = this.userbranch_list.find(item => item.id == branch_id);
    if (branch) {
      this.model.terms_condition = branch.terms_condition;
      this.getNextItem();
    }
  }

  saveItem(model: any) {
    this.loadingService.show();
    this.apiService.post('purchaseorder/add', model)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPorderDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error generating PDF:', error);
        },
        complete: () => {
          this.loadingService.hide();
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

    this.apiService.post('purchaseorder/update/' + itemId, updateData)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {

            this.model.items = this.model.items.filter(item =>
              !item.is_deleted || !this.itemsToDelete.includes(item.id)
            );


            this.itemsToDelete = [];

            this.toastr.success(data.message, 'Success');
            this.masterService.setPorderDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating purchase order:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  restoreItem(item: any): void {
    item.is_deleted = false;
    const index = this.itemsToDelete.indexOf(item.id);
    if (index > -1) {
      this.itemsToDelete.splice(index, 1);
    }
    this.updateGrandTotal();
  }
  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked;
  }
  updateExistingItemsTaxCode(): void {
    console.log("🔄 Updating existing items tax code...");
    console.log("Current tax_applicable:", this.model.tax_applicable);

    if (!this.model.items || this.model.items.length === 0) {
      console.log("No items to update");
      return;
    }
    let newTaxCode = '';

    if (this.model.tax_applicable === 'No' || this.model.tax_applicable === false || this.model.tax_applicable === 'no') {
      const nilTax = this.tax_group_list?.find(t => {
        const rate = parseFloat(t.rate_percentage);
        return rate === 0;
      });
      newTaxCode = nilTax ? nilTax.id : '';
      console.log("✅ Setting NIL tax code:", newTaxCode);
    } else {
      newTaxCode = this.default_tax_code || localStorage.getItem('default_tax_code') || '';
      console.log("✅ Setting default tax code:", newTaxCode);
    }

    if (!newTaxCode) {
      console.warn("⚠️ No tax code determined, skipping update");
      return;
    }

    let updatedCount = 0;
    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '') {
        const oldTaxCode = item.tax_code;
        item.tax_code = newTaxCode;
        item.tax_rate = this.getTaxRate(newTaxCode);

        updatedCount++;
        console.log(`📝 Updated item ${item.item_name}: ${oldTaxCode} → ${newTaxCode}`);
      }
    });

    console.log(`✅ Updated ${updatedCount} items`);

    this.updateGrandTotal();
  }

  viewItem(item: any): void {
    if (!item?.item_id) { return; }
    this.modalService.viewDocument('Items', item.item_id);
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "supplier_vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log("🔄 Vendor selected:", item.name);
        console.log("Vendor tax_applicable:", item.tax_applicable);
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

        if (previousTaxApplicable !== this.model.tax_applicable) {
          console.log("🔄 Tax applicability changed, updating existing items...");
          this.updateExistingItemsTaxCode();
        } else {
          console.log("ℹ️ Tax applicability unchanged, no update needed");
        }

        this.applyCompanyBySupplierGroup(item);
        this.getExchangeRate();
        this.modalService.resetItems(this);
        this.setDefaultContactPerson();
        this.checkApprovedVendor(item.id);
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
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe(async (item: any) => {
        let project_id = item.id
        this.model.bp_project = item;
        this.model.bp_project_id = project_id;
        this.model.project_name = item.name;
        this.model.project_value = item.project_value;
        this.model.total_purchase_value = item.total_purchase_value;
        modalRef.close();
      });
    }
    else if (type == "sales_emp") {
      modalOptions = {
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(SalesempComponent, modalOptions);
    } else if (type == "items") {

      if (this.model.purchase_type == 'Project' && this.model.bp_project_id == "") {
        this.alertService.showAlert("Warning!", `Please select the Project.`, "warning");
        return
      }

      console.log("Opening items modal with current tax_applicable:", this.model.tax_applicable);

      this.updateExistingItemsTaxCode();
      this.modalService.selectMultipleItemsWithVendorOrCustomer(
        this,
        this.model.vendor_id,
        3,
        '',
        this.model.tax_applicable
      );
    }
    else if (type == "enquiry") {
      modalRef = this.mService.open('', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.getFindItemData(item, 'enquiry')
      });
    }
    else if (type == "quotation") {
      modalRef = this.mService.open(FindquoteComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        console.log('item:', selecteditem);
        this.model.location_id = selecteditem.location_id;
        this.getFindItemData(selecteditem, 'quotation')
      });
    }
    else if (type == "indent") {
      if (this.model.vendor_id == "" || this.model.vendor_id == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Vendor.", "warning");
        return;
      }
      modalRef = this.mService.open(FindindentComponent, modalOptions);
      modalRef.componentInstance.indent_type = 'purchase_order';
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        console.log('item:', selecteditem);
        this.model.location_id = selecteditem[0].location_id;
        let selectedItemsIds = selecteditem.map((item: any) => item.id);
        this.getFindItemData(selectedItemsIds, 'indent')
      });
    }
    else if (type == "freight_charges") {
      console.log("this.model.freight_charges:", this.model.freight_charges)
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.module_type = 'purchase';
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
    else if (type == "cost_center") {

      modalRef = this.mService.open(FindcostcenterComponent, modalOptions);

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('cost_center:', item);
        let cost_center_id = item.id;
        let project_id = this.model.bp_project_id;
        this.model.items[index].cost_center = item;
        this.model.items[index].cost_center_id = cost_center_id;
        this.model.items[index].cost_center_code = item.cost_center || item.code || '';
        this.model.items[index].cost_center_name = item.name || '';
        this.getCostingByCostcenterProjectId(cost_center_id, project_id, this.model.items[index]);
        modalRef.close();
      });
    }
    else if (type == "sales_order") {

      modalRef = this.mService.open(FindorderComponent, modalOptions);

      modalRef.componentInstance.method = 'purchase_order';


      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        console.log('item:', selecteditem);
        this.model.location_id = selecteditem.location_id;

        this.getFindItemData(selecteditem, 'sales_order')
      });
    }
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
        const skippedRows: string[] = [];
        responses.forEach((response: any, idx: number) => {
          if (response?.status === 'success') {
            this.buildItemFromExcelRow(
              response.data,
              { Quantity: 1, 'Unit Price': response.data?.unit_price || 0 },
              matchedList[idx],
              skippedRows
            );
          }
        });

        this.model.items = this.model.items.filter((i: any) => i.item_id && i.item_id !== '');
        if (!this.isApprovedVendorLoaded) {
          this.model.items.push({
            id: '', item_id: '', item_no: '', quantity: '', unit_price: '',
            cog_distr_rule: '', discount: 0, distr_rule: '', tax_code: '9',
            total: '', uom_code: '', remarks: '', cost_center_id: '',
            quotation_quantity: '', is_deleted: false, base_type: ''
          });
        }

        this.model.items = [...this.model.items];
        this.updateGrandTotal();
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

  onItemSearch(event: any, index: number): void {
    const query = event.target.value?.trim().toLowerCase();
    const currentItem = this.model.items[index];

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
      this.toastr.error(`"${duplicate.name || duplicate.item_no}" is already added in another line item.`, 'Validation Error');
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


  private dropdownRafId: number | null = null;
  private modelDropdownRafId: number | null = null;
  private exchangeRateRequestId = 0;
  private exchangeRateInFlightKey: string | null = null;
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


  selectItemFromSearch(selectedItem: any, index: number): void {
    this.itemSearchResults[index] = [];
    this.activeDropdownIndex = -1;
    this.removeDropdownScrollListener();

    const alreadyAdded = this.model.items.some(
      (it: any, i: number) => i !== index && it.item_id && it.item_id == selectedItem.id && !it.is_deleted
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

          let tax_code = '9';
          let tax_rate = '0';

          let uom_code_id = itemDetail.s_uom_name || itemDetail.uom_code || itemDetail.uom_id || '';
          if (uom_code_id === '' || uom_code_id === null || uom_code_id === 'null') {
            uom_code_id = itemDetail.uom_group_id?.toString() || '';
          }

          const totalStock = itemDetail.warehouse_stocks?.reduce((sum: number, stock: any) => {
            return sum + (parseFloat(stock.stock_available) || 0);
          }, 0) || 0;

          const quantity = 1;
          const unitPrice = parseFloat(itemDetail.unit_price) || 0;

          const itemTotal = quantity * unitPrice;

          const item_new: any = {
            product_image: itemDetail?.product_image,
            technical_specification: itemDetail.specification,
            item_no: itemDetail.item_no || selectedItem.item_no || selectedItem.code,
            item_id: itemDetail.id,
            item_name: itemDetail.name,
            msdc: itemDetail.msdc || selectedItem.msdc || '',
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
            warehouse_id: this.getDefaultWarehouseId(),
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
            // Prefer Pedampalli if this item has stock configured for it, regardless of its own is_default flag
            const defaultWarehouseId = this.getDefaultWarehouseId();
            const pedampalliStock = defaultWarehouseId
              ? itemDetail.warehouse_stocks.find((w: any) => w.warehouse_id === defaultWarehouseId)
              : null;

            if (pedampalliStock) {
              item_new.warehouse_id = pedampalliStock.warehouse_id;
              item_new.selected_warehouse_stock = pedampalliStock.stock_available;
              item_new.selected_warehouse_name = pedampalliStock.warehouse_name;
              item_new.item_cost = pedampalliStock.item_cost;
            } else {
              const defaultWarehouse = itemDetail.warehouse_stocks.find((w: any) => w.is_default === 1);

              if (defaultWarehouse) {
                item_new.warehouse_id = defaultWarehouse.warehouse_id;
                item_new.selected_warehouse_stock = defaultWarehouse.stock_available;
                item_new.selected_warehouse_name = defaultWarehouse.warehouse_name;
                item_new.item_cost = defaultWarehouse.item_cost;
              } else {
                const firstWarehouse = itemDetail.warehouse_stocks.find((w: any) => w.stock_available > 0) || itemDetail.warehouse_stocks[0];
                item_new.warehouse_id = firstWarehouse.warehouse_id;
                item_new.selected_warehouse_stock = firstWarehouse.stock_available;
                item_new.selected_warehouse_name = firstWarehouse.warehouse_name;
                item_new.item_cost = firstWarehouse.item_cost;
              }
            }
          } else {
            // No warehouse_stocks configured for this item — default to Pedampalli
            const defaultWarehouseId = this.getDefaultWarehouseId();
            if (defaultWarehouseId) {
              item_new.warehouse_id = defaultWarehouseId;
              item_new.selected_warehouse_stock = 0;
              item_new.selected_warehouse_name = 'Pedampalli';
            }
          }

          item_new.tax_amount = 0;
          item_new.total = itemTotal;

          this.model.items[index] = item_new;

          const hasEmptyRow = this.model.items.some(
            (i: any) => !i.is_deleted && (!i.item_id || i.item_id === '')
          );
          if (!hasEmptyRow && !this.isApprovedVendorLoaded) {
            this.model.items.push({
              id: '', item_id: '', item_no: '', quantity: '', unit_price: '',
              cog_distr_rule: '', discount: 0, distr_rule: '', tax_code: '9',
              total: '', uom_code: '', remarks: '', cost_center_id: '',
              quotation_quantity: '', is_deleted: false, base_type: ''
            });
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
  onModelSearch(event: any, index: number): void {
    const query = event.target.value?.trim().toLowerCase();

    if (!query || query.length < 1) {
      this.modelSearchResults[index] = [];
      this.activeModelDropdownIndex = -1;
      this.removeModelDropdownScrollListener();
      return;
    }

    const selectedItemIds = this.model.items
      .filter((_: any, i: number) => i !== index && _.item_id)
      .map((item: any) => item.item_id)
      .filter((id: any) => id);

    const results = this.item_list?.filter((item: any) => {
      const modelNo = (item.msdc || '').toString().toLowerCase();
      return modelNo.includes(query);
    }) || [];

    this.modelSearchResults[index] = results
      .filter((item: any) => !selectedItemIds.includes(item.id))
      .slice(0, 50);

    if (this.modelSearchResults[index].length > 0) {
      this.activeModelDropdownIndex = index;
      this.activeModelDropdownHighlightIndex = -1;
      const inputEl = event.target as HTMLInputElement;
      this._activeModelSearchInput = inputEl;
      this.updateModelDropdownPosition(inputEl);
      this.startModelDropdownTracking();
    } else {
      this.activeModelDropdownIndex = -1;
      this.stopModelDropdownTracking();
    }
  }

  updateModelDropdownPosition(inputEl: HTMLInputElement): void {
    const rect = inputEl.getBoundingClientRect();
    let width = rect.width + 38;

    const table = inputEl.closest('table');
    const headerRow = table?.querySelector('tr');
    const headerCells = headerRow ? Array.from(headerRow.querySelectorAll('th')) : [];

    if (headerCells.length) {
      const modelTh = headerCells.find(th => th.textContent?.trim().startsWith('Supplier Model'));
      const nameTh = headerCells.find(th => th.textContent?.trim().startsWith('Name'));

      if (modelTh && nameTh) {
        const nameRect = nameTh.getBoundingClientRect();
        if (nameRect.right > rect.left) {
          width = nameRect.right - rect.left;
        }
      }
    }

    this.modelDropdownPosition = {
      top: rect.bottom,
      left: rect.left,
      width: width
    };
  }

  hideModelDropdown(index: number): void {
    setTimeout(() => {
      this.modelSearchResults[index] = [];
      this.activeModelDropdownIndex = -1;
      this.activeModelDropdownHighlightIndex = -1;
      this.stopModelDropdownTracking();
    }, 200);
  }

  removeModelDropdownScrollListener(): void {
    if (this.modelDropdownScrollHandler) {
      window.removeEventListener('scroll', this.modelDropdownScrollHandler, true);
      this.modelDropdownScrollHandler = null;
    }
    this._activeModelSearchInput = null;
  }

  private startModelDropdownTracking(): void {
    this.stopModelDropdownTracking();
    const loop = () => {
      if (this.activeModelDropdownIndex < 0 || !this._activeModelSearchInput || !document.body.contains(this._activeModelSearchInput)) {
        this.modelDropdownRafId = null;
        this.activeModelDropdownIndex = -1;
        return;
      }
      this.updateModelDropdownPosition(this._activeModelSearchInput);
      this.modelDropdownRafId = requestAnimationFrame(loop);
    };
    this.modelDropdownRafId = requestAnimationFrame(loop);
  }

  private stopModelDropdownTracking(): void {
    if (this.modelDropdownRafId) {
      cancelAnimationFrame(this.modelDropdownRafId);
      this.modelDropdownRafId = null;
    }
  }

  selectItemFromModelSearch(selectedItem: any, index: number): void {
    this.modelSearchResults[index] = [];
    this.activeModelDropdownIndex = -1;
    this.removeModelDropdownScrollListener();
    // Reuse the existing item-selection pipeline so tax, warehouse defaults,
    // and totals stay identical to picking the same item via Item No.
    this.selectItemFromSearch(selectedItem, index);
  }

  private scrollHighlightedModelItemIntoView(): void {
    setTimeout(() => {
      const el = document.getElementById(`dropdown-model-item-${this.activeModelDropdownHighlightIndex}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }, 50);
  }

  onModelKeyDown(event: KeyboardEvent, index: number): void {
    if (this.activeModelDropdownIndex === index && this.modelSearchResults[index]?.length > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.activeModelDropdownHighlightIndex = Math.min(
          this.activeModelDropdownHighlightIndex + 1,
          this.modelSearchResults[index].length - 1
        );
        this.scrollHighlightedModelItemIntoView();
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.activeModelDropdownHighlightIndex = Math.max(this.activeModelDropdownHighlightIndex - 1, 0);
        this.scrollHighlightedModelItemIntoView();
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        if (this.activeModelDropdownHighlightIndex >= 0 &&
          this.modelSearchResults[index][this.activeModelDropdownHighlightIndex]) {
          this.selectItemFromModelSearch(
            this.modelSearchResults[index][this.activeModelDropdownHighlightIndex],
            index
          );
          this.activeModelDropdownHighlightIndex = -1;
        }
        return;
      }
      if (event.key === 'Escape') {
        this.modelSearchResults[index] = [];
        this.activeModelDropdownIndex = -1;
        this.activeModelDropdownHighlightIndex = -1;
        this.removeModelDropdownScrollListener();
        return;
      }
    }
  }

  private readonly excelColumns = [
    'Item No', 'Supplier Model', 'Quantity', 'Warehouse', 'UoM Code', 'Unit Price', 'Cost Center Code', 'Remarks'
  ];

  downloadExcelTemplate(): void {
    const ws = XLSX.utils.aoa_to_sheet([this.excelColumns]);
    ws['!cols'] = [{ wch: 18 }, { wch: 22 }, { wch: 10 }, { wch: 16 }, { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 25 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Items');
    XLSX.writeFile(wb, 'purchase_order_items_template.xlsx');
  }

  async exportContentsTableToExcel(): Promise<void> {
    const items = this.poValidItems;
    if (!items.length) {
      this.toastr.warning('No items available to export.');
      return;
    }

    const foreign = this.isForeignCurrency;
    const headers: string[] = [
      '#',
      'Item No.',
      'Supplier Model',
      'Name',
      'Quantity',
      'Warehouse',
      'UoM Code',
      this.getUnitPriceHeader(),
    ];
    const numericColIndices: number[] = [5, 8];
    const colWidths: number[] = [6, 18, 20, 32, 14, 18, 12, 20];

    if (foreign) {
      headers.push('Unit Price (INR)');
      numericColIndices.push(headers.length);
      colWidths.push(18);
    }

    headers.push('Discount %', 'Discount', 'Total (LC)');
    numericColIndices.push(headers.length - 2, headers.length - 1, headers.length);
    colWidths.push(14, 14, 16);

    if (foreign) {
      headers.push('INR Value');
      numericColIndices.push(headers.length);
      colWidths.push(16);
    }

    headers.push('Line Status', 'Open Qty');
    numericColIndices.push(headers.length);
    colWidths.push(14, 14);

    const rows = items.map((item: any, index: number) => {
      const row: any[] = [
        index + 1,
        item.item_no || '',
        item.msdc || '',
        item.item_name || '',
        parseFloat(item.quantity) || 0,
        this.getWarehouseName(item.warehouse_id) || '',
        this.getUOMName(item.uom_code) || '',
        parseFloat(item.unit_price) || 0,
      ];
      if (foreign) {
        row.push(this.getUnitPriceINR(item));
      }
      row.push(
        parseFloat(item.discount_percent) || 0,
        parseFloat(item.discount) || 0,
        this.getDisplayTotal(item)
      );
      if (foreign) {
        row.push(this.getINRValue(item));
      }
      row.push(
        item.line_status || '',
        item.open_qty != null && item.open_qty !== '' ? (parseFloat(item.open_qty) || 0) : ''
      );
      return row;
    });

    const totalRow: any[] = ['', '', '', 'TOTAL:', this.totalQuantity, '', '', ''];
    if (foreign) {
      totalRow.push(this.totalUnitPriceINR);
    }
    totalRow.push('', this.totalDiscountAmount, this.totalSoldPrice);
    if (foreign) {
      totalRow.push(this.totalINRValue);
    }
    totalRow.push('', '');

    const orderNoSafe = (this.model?.order_no || 'PO').toString().replace(/[^a-zA-Z0-9_-]+/g, '_');
    try {
      await this.exportTableToExcel({
        sheetName: 'Contents',
        fileName: `PO_${orderNoSafe}_Contents.xlsx`,
        headers,
        rows,
        totalRow,
        numericColIndices,
        colWidths,
      });
    } catch (err) {
      console.error('Contents Excel export error:', err);
      this.toastr.error('Failed to export Contents table to Excel.');
    }
  }

  async exportSailingTableToExcel(): Promise<void> {
    const items = this.poValidItems;
    if (!items.length) {
      this.toastr.warning('No items available to export.');
      return;
    }

    const s1Dates: string[] = [];
    if (this.model.container_dispatch_date_1) s1Dates.push(`Disp: ${this.formatDateForExcel(this.model.container_dispatch_date_1)}`);
    if (this.model.container_arrival_date_1) s1Dates.push(`Arr: ${this.formatDateForExcel(this.model.container_arrival_date_1)}`);
    const s1Header = s1Dates.length ? `Sailing Qty 1\n(${s1Dates.join(' | ')})` : 'Sailing Qty 1';

    const s2Dates: string[] = [];
    if (this.model.container_dispatch_date_2) s2Dates.push(`Disp: ${this.formatDateForExcel(this.model.container_dispatch_date_2)}`);
    if (this.model.container_arrival_date_2) s2Dates.push(`Arr: ${this.formatDateForExcel(this.model.container_arrival_date_2)}`);
    const s2Header = s2Dates.length ? `Sailling Qty 2\n(${s2Dates.join(' | ')})` : 'Sailling Qty 2';

    const headers = [
      '#',
      'Item No.',
      'Quantity',
      'Warehouse',
      'Ready Stock',
      s1Header,
      s2Header,
      'Remaining Qty',
    ];

    const rows = items.map((item: any, index: number) => [
      index + 1,
      item.item_no || '',
      parseFloat(item.quantity) || 0,
      this.getWarehouseName(item.warehouse_id) || '',
      parseFloat(item.ready_stock) || 0,
      parseFloat(item.sailing_qty_1) || 0,
      parseFloat(item.sailing_qty_2) || 0,
      this.getRemainingQty(item),
    ]);

    const totalRow = [
      '',
      'TOTAL:',
      this.totalQuantity,
      '',
      this.totalReadyStock,
      this.totalSailingQty1,
      this.totalSailingQty2,
      this.totalRemainingQty,
    ];

    const orderNoSafe = (this.model?.order_no || 'PO').toString().replace(/[^a-zA-Z0-9_-]+/g, '_');
    try {
      await this.exportTableToExcel({
        sheetName: 'Sailing',
        fileName: `PO_${orderNoSafe}_Sailing.xlsx`,
        headers,
        rows,
        totalRow,
        numericColIndices: [3, 5, 6, 7, 8],
        colWidths: [6, 20, 14, 18, 16, 28, 28, 16],
      });
    } catch (err) {
      console.error('Sailing Excel export error:', err);
      this.toastr.error('Failed to export Sailing table to Excel.');
    }
  }

  private formatDateForExcel(dateVal: any): string {
    if (!dateVal) return '';
    const date = new Date(dateVal);
    if (isNaN(date.getTime())) return String(dateVal);
    const day = ('0' + date.getDate()).slice(-2);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${day}-${months[date.getMonth()]}-${date.getFullYear()}`;
  }

  private async exportTableToExcel(options: {
    sheetName: string;
    fileName: string;
    headers: string[];
    rows: any[][];
    totalRow: any[];
    numericColIndices: number[];
    colWidths: number[];
  }): Promise<void> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(options.sheetName);

    const borderStyle: Partial<ExcelJS.Borders> = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' },
    };

    const headerRow = worksheet.addRow(options.headers);
    const hasMultilineHeader = options.headers.some((h) => h.includes('\n'));
    headerRow.height = hasMultilineHeader ? 36 : 24;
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

    const numericSet = new Set(options.numericColIndices);

    options.rows.forEach((rowData) => {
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

    const footerRow = worksheet.addRow(options.totalRow);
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

    options.colWidths.forEach((w, idx) => {
      worksheet.getColumn(idx + 1).width = w;
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(blob, options.fileName);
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
        this.processExcelRows(rows);
      } catch (err) {
        console.error('Excel parse error:', err);
        this.toastr.error('Could not read the Excel file. Please use the provided template.');
      }
    };
    reader.readAsArrayBuffer(file);
  }

  private normalize(str: string): string {
    return (str || '').toString().trim().replace(/\s+/g, ' ').toLowerCase();
  }

  private processExcelRows(rows: any[]): void {
    this.loadingService.show();

    const alreadySelectedIds = this.model.items
      .filter((i: any) => i.item_id && i.item_id !== '')
      .map((i: any) => i.item_id);

    const validRows: any[] = [];
    const skippedRows: string[] = [];
    let duplicateCount = 0;

    rows.forEach((row: any, idx: number) => {
      const itemNoFromExcel = (row['Item No'] || '').toString().trim();
      const modelFromExcel = (row['Supplier Model'] || '').toString().trim();
      if (!itemNoFromExcel && !modelFromExcel) return;

      // Item No takes priority; Supplier Model is used only when Item No is empty
      const itemNo = itemNoFromExcel || modelFromExcel;
      let matched: any;
      if (itemNoFromExcel) {
        const searchVal = this.normalize(itemNoFromExcel);
        matched = this.item_list?.find((it: any) =>
          this.normalize(it.item_no) === searchVal || this.normalize(it.name) === searchVal);
      } else {
        const modelVal = this.normalize(modelFromExcel);
        matched = this.item_list?.find((it: any) => this.normalize(it.msdc) === modelVal);
      }

      if (!matched) {
        skippedRows.push(itemNoFromExcel
          ? `"${itemNo}" — not found in item master`
          : `Supplier Model "${modelFromExcel}" — not found in item master`);
        return;
      }
      if (alreadySelectedIds.includes(matched.id)) {
        duplicateCount++;
        skippedRows.push(`"${itemNo}" — already added to this order`);
        return;
      }

      const quantity = parseFloat(row['Quantity']) || 0;
      if (quantity <= 0) {
        skippedRows.push(`"${itemNo}" — quantity missing or invalid`);
        return;
      }

      alreadySelectedIds.push(matched.id);
      validRows.push({ row, matched });
    });

    if (!validRows.length) {
      this.loadingService.hide();
      console.warn('Excel upload skipped:', skippedRows);

      if (duplicateCount > 0 && duplicateCount === skippedRows.length) {
        this.alertService.showAlert('Nothing to import', 'Every item in this file has already been added to this order.', 'info');
      } else {
        const message = skippedRows.map(r => '• ' + r).join('\n');
        this.alertService.showAlert(`${skippedRows.length} row(s) could not be imported`, message, 'warning');
      }
      return;
    }

    const fetches = validRows.map(({ row, matched }) =>
      this.apiService.get(`items/${matched.id}`)
    );

    forkJoin(fetches).subscribe({
      next: (responses: any[]) => {
        responses.forEach((response: any, i: number) => {
          if (response?.status === 'success') {
            this.buildItemFromExcelRow(response.data, validRows[i].row, validRows[i].matched, skippedRows);
          } else {
            skippedRows.push(`Item "${validRows[i].matched.item_no}": failed to fetch details`);
          }
        });

        this.model.items = this.model.items.filter((i: any) => i.item_id && i.item_id !== '');
        if (!this.isApprovedVendorLoaded) {
          this.model.items.push({
            id: '', item_id: '', item_no: '', quantity: '', unit_price: '',
            cog_distr_rule: '', discount: 0, distr_rule: '', tax_code: '9',
            total: '', uom_code: '', remarks: '', cost_center_id: '',
            quotation_quantity: '', is_deleted: false, base_type: ''
          });
        }

        this.model.items = [...this.model.items];
        this.updateGrandTotal();
        this.loadingService.hide();

        this.toastr.success(`${validRows.length} item(s) imported successfully.`);
        if (skippedRows.length) {
          console.warn('Excel upload — skipped rows:', skippedRows);
          const message = skippedRows.map(r => '• ' + r).join('\n');
          this.alertService.showAlert(
            `${validRows.length} imported, ${skippedRows.length} skipped`,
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

  private buildItemFromExcelRow(itemDetail: any, row: any, matched: any, skippedRows: string[]): void {
    const quantity = parseFloat(row['Quantity']) || 0;
    const rowUnitPrice = parseFloat(row['Unit Price']);
    const unitPrice = !isNaN(rowUnitPrice) && rowUnitPrice > 0 ? rowUnitPrice : (parseFloat(itemDetail.unit_price) || 0);
    const itemTotal = quantity * unitPrice;

    let uom_code_id = itemDetail.s_uom_name || itemDetail.uom_code || itemDetail.uom_id || '';
    if (uom_code_id === '' || uom_code_id === null || uom_code_id === 'null') {
      uom_code_id = itemDetail.uom_group_id?.toString() || '';
    }
    const uomCodeFromExcel = (row['UoM Code'] || '').toString().trim();
    if (uomCodeFromExcel) {
      const uomMatch = this.uom_group_list?.find((u: any) =>
        (u.name || '').toString().trim().toLowerCase() === uomCodeFromExcel.toLowerCase());
      if (uomMatch) uom_code_id = uomMatch.id;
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
      remarks: (row['Remarks'] || '').toString(),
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

    const whCodeFromExcel = (row['Warehouse'] || row['Warehouse Code'] || '').toString().trim();
    const whSearchVal = this.normalize(whCodeFromExcel);
    let matchedWarehouse = whSearchVal
      ? this.warehouse_list?.find((w: any) =>
        this.normalize(w.name) === whSearchVal || this.normalize(w.code) === whSearchVal)
      : null;

    if (matchedWarehouse) {
      const stockEntry = itemDetail.warehouse_stocks?.find((w: any) => w.warehouse_id === matchedWarehouse.id);
      item_new.warehouse_id = matchedWarehouse.id;
      item_new.selected_warehouse_stock = stockEntry?.stock_available || 0;
      item_new.selected_warehouse_name = matchedWarehouse.name;
      item_new.item_cost = stockEntry?.item_cost || itemDetail.item_cost || 0;
    } else if (!whCodeFromExcel && itemDetail.warehouse_stocks && itemDetail.warehouse_stocks.length > 0) {
      const defaultWarehouse = itemDetail.warehouse_stocks.find((w: any) => w.is_default === 1)
        || itemDetail.warehouse_stocks.find((w: any) => w.stock_available > 0) || itemDetail.warehouse_stocks[0];
      item_new.warehouse_id = defaultWarehouse.warehouse_id;
      item_new.selected_warehouse_stock = defaultWarehouse.stock_available;
      item_new.selected_warehouse_name = defaultWarehouse.warehouse_name;
      item_new.item_cost = defaultWarehouse.item_cost;
    }

    if (!matchedWarehouse && whCodeFromExcel) {
      skippedRows.push(`Item "${item_new.item_no}": Warehouse "${whCodeFromExcel}" not found in master — please set it manually`);
    }

    const ccCodeFromExcel = (row['Cost Center Code'] || '').toString().trim();
    if (ccCodeFromExcel) {
      const ccMatch = this.cost_center_list?.find((c: any) =>
        (c.cost_center || c.code || '').toString().trim().toLowerCase() === ccCodeFromExcel.toLowerCase());
      if (ccMatch) {
        item_new.cost_center_id = ccMatch.id;
        item_new.cost_center_code = ccMatch.cost_center || ccMatch.code || '';
        item_new.cost_center_name = ccMatch.name || '';
      }
    }

    this.model.items.push(item_new);
  }

  calculateTaxTotal(item: any): number {
    const totalAfterDiscount = parseFloat(item.total_after_discount) || 0;
    const taxRate = parseFloat(item.tax_rate) || 0;
    return (totalAfterDiscount * taxRate) / 100;
  }
  checkApprovedVendor(vendorId: number) {
    this.loadingService.show();
    this.isApprovedVendorLoaded = false;

    this.apiService.get(`approvedvendor/vendor/${vendorId}`)
      .subscribe(
        (response: any) => {
          if (response.status === 'success') {
            const approvedVendor = response.data;

            this.model.items = [];

            approvedVendor.items.forEach((item: any) => {
              this.model.items.push({
                id: '',
                item_id: item.item_id,
                item_no: item.item_no,
                item_name: item.item_name,
                quantity: '',
                unit_price: item.rate || 0,
                cog_distr_rule: '',
                discount: item.discount || 0,
                distr_rule: '',
                tax_code: item.tax_code || this.default_tax_code,
                total: '',
                uom_code: item.uom_group_id || '',
                remarks: '',
                make: '',
                brand: '',
                warranty: '',
                warehouse_id: item.warehouse_id,
                warehouses: item.warehouses,
                approved_vendor_item_id: item.id,
                base_type: '',
                cost_center_id: '',
                cost_center_name: '',
                cost_center_flg: ''
              });
            });

            this.isApprovedVendorLoaded = true;

            this.updateGrandTotal();

            this.toastr.success('Approved vendor items loaded', 'Success');
          } else {
            this.toastr.info('Vendor is not an approved vendor. You can add items manually.', 'Info');
            this.resetItems();

            this.model.items = [];
            this.addInput('');
            this.isApprovedVendorLoaded = false;
          }
          this.loadingService.hide();
        },
        error => {
          console.error('Error checking approved vendor:', error);

          if (error.status === 404) {
            this.toastr.info('Vendor is not an approved vendor. You can add items manually.', 'Info');
            this.resetItems();

            this.model.items = [];
            this.addInput('');
          } else {
            this.toastr.error('Error checking approved vendor status', 'Error');
          }
          this.isApprovedVendorLoaded = false;
          this.loadingService.hide();
        }
      );
  }

  onFooterTaxChange(): void {
    const taxValue = parseFloat(this.model.tax) || 0;
    this.model.tax = this.formatNumber(taxValue);
    this.recalculateFooterTotals();
  }

  resetItems() {
    this.model.items = [];
    this.isApprovedVendorLoaded = false;
    this.updateGrandTotal();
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
    const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
    else {
      this.model.contact_person_id = this.model.vendor?.contactPersons[0]?.id
    }
  }
  back() {
    this.tabService.back('purchase/orders', this.tabId);
  }

  getFindItemData(item_id: any, type: any) {
    let url = "";
    let intent_type = '';
    if (type == "enquiry") {
      url = 'purchaseenquiry';
    }
    else if (type == "indent") {
      url = 'purchaseindent';
      intent_type = "purchase_order";
    }
    else if (type == "quotation") {
      url = 'purchasequotation';
    }
    else if (type == "sales_order") {
      url = 'salesorder';
    }

    this.apiService.post(url, { item_id, intent_type, orderId: item_id })
      .subscribe(
        data => {
          let parentData = data.parentData;
          let res = data.data;
          let id = res.id;
          console.log("res:", res);
          delete res.id;
          let document_no = ''

          if (type == "enquiry") {
            delete res.enquiry_no;
            delete res.enquiry_date;
            document_no = parentData.enquiry_no;
          }
          else if (type == "quotation") {
            delete res.quotaion_no;
            delete res.quotaion_date;
            document_no = parentData.quotation_no;
          }
          else if (type == "indent") {
            document_no = parentData.indent_no;
          }
          else if (type == "sales_order") {
            document_no = parentData.order_no;
          }

          this.model.purchase_type = parentData.purchase_type;
          this.model.location_id = parentData.location_id;
          this.model.contact_person_id = parentData.contact_person_id;
          this.model.vendor_ref_no = parentData.vendor_ref_no;
          this.model.payment_term_id = parentData.payment_term_id;
          this.model.discount_percent = parentData.discount_percent;
          this.model.discount = parentData.discount;
          this.model.branch_id = parentData.branch_id;
          if (parentData.branch_showroom_id) {
            this.model.branch_showroom_id = parentData.branch_showroom_id;
          }
          this.model.narration = parentData.narration;
          this.model.mrs_no = parentData.mrs_no;
          this.model.mrs_date = parentData.mrs_date;
          this.model.delivery_date = parentData.delivery_date;
          this.model.due_date = parentData.due_date;
          if (parentData.bp_project) {
            this.model.bp_project = parentData.bp_project;
            this.model.project_code = parentData.bp_project.code;
            this.model.project_name = parentData.bp_project.name;
            this.model.bp_project_id = parentData.bp_project.id;
          }
          this.model.discount_percent = parentData.discount_percent;
          this.model.discount = parentData.discount;
          this.model.round_off = parentData.round_off;
          this.model.freight = parentData.freight;
          this.model.freight_tax_amount = parentData.freight_tax_amount;
          this.model.tax = parentData.tax;
          this.model.total = parentData.total;
          this.model.freight_charges = parentData?.freight_charges;

          if (type == 'enquiry') {
            this.model?.freight_charges?.forEach(item => {
              item.id = '';
            });
          }

          this.model.purchase_type = parentData.purchase_type;
          this.model.project_name = parentData.bp_project?.name;
          this.model.bp_project_id = parentData.bp_project_id;
          this.model.bp_project = parentData.bp_project;

          this.model.items = res;
          this.model.items.forEach(item => {
            if (type == 'enquiry') {
              item.base_id = item.enquiry_id;
              item.base_line_id = item.id;
            }
            else if (type == 'request') {
              item.base_id = item.request_id;
              item.base_line_id = item.id;
            }
            else if (type == 'indent') {
              item.base_id = item.indent_id;
              item.base_line_id = item.id;
            }
            else if (type == 'quotation') {
              item.base_id = item.quotation_id;
              item.base_line_id = item.id;
              item.tax_code = '9';
              item.tax_rate = '0';
            }
            else if (type == 'sales_order') {
              item.base_id = item.order_id;
              item.base_line_id = item.id;

              const originalUnitPrice = item.unit_price;
              const originalRevisionRate = item.revision_rate;

              item.unit_price = originalRevisionRate || originalUnitPrice;
              item.revision_rate = originalUnitPrice;

              item.so_unit_price = originalUnitPrice;

              item.tax_code = '9';
              item.tax_rate = '0';
            }

            item.base_type = type;
            item.id = '';
            item.item_id = item.item_id;

            const quantity = parseFloat(item.quantity) || 0;
            const unitPrice = parseFloat(item.unit_price) || 0;
            item.total = quantity * unitPrice;
            item.total_after_discount = item.total;

            item.tax_amount = 0;
          });

          this.model.remarks = "Against Purchase " + type + " " + document_no + ".\n";

          console.log("Final items:", this.model);
          this.updateGrandTotal();
        }
      );
  }

  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list?.find(uom => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getWarehouseName(warehouse_id: any): string {
    const wh = this.warehouse_list?.find(w => w.id == warehouse_id);
    return wh ? wh.name : '';
  }
  getDefaultWarehouseId(): any {
    const defaultWh = this.warehouse_list?.find((w: any) =>
      (w.name || '').toString().trim().toLowerCase() === 'peedampalli'
    );
    return defaultWh ? defaultWh.id : null;
  }

  getSailingBaseQty(item: any): number {
    const quantity = parseFloat(item?.quantity) || 0;
    if (item && item.received_qty != null && item.received_qty !== '') {
      const received = parseFloat(item.received_qty) || 0;
      return Math.max(0, quantity - received);
    }
    if (item && item.open_qty != null && item.open_qty !== '') {
      return Math.max(0, parseFloat(item.open_qty) || 0);
    }
    return quantity;
  }

  getRemainingQty(item: any): number {
    const baseQty = this.getSailingBaseQty(item);
    const readyStock = parseFloat(item.ready_stock) || 0;
    const sailingQty1 = parseFloat(item.sailing_qty_1) || 0;
    const sailingQty2 = parseFloat(item.sailing_qty_2) || 0;
    const remaining = baseQty - (readyStock + sailingQty1 + sailingQty2);
    return Math.max(0, remaining);
  }

  onSailingQtyChange(item: any): void {
    const baseQty = this.getSailingBaseQty(item);
    const readyStock = parseFloat(item.ready_stock) || 0;
    const sailingQty1 = parseFloat(item.sailing_qty_1) || 0;
    const sailingQty2 = parseFloat(item.sailing_qty_2) || 0;
    const totalAllocated = readyStock + sailingQty1 + sailingQty2;
    item.sailing_qty = sailingQty1 + sailingQty2;

    if (totalAllocated > baseQty) {
      this.alertService.showAlert('Warning', `Total Allocated Qty (${totalAllocated}) cannot exceed the Open Qty (${baseQty}).`, 'warning');
    }
    this.syncSailingQuantities();
    this.cdr.detectChanges();
  }

  applyCompanyBySupplierGroup(vendorItem: any): void {
    if (!vendorItem) return;

    const selectCompany = (groupNameStr: string) => {
      if (!this.company_list?.length) return;
      const isImport = (groupNameStr || '').toLowerCase().includes('import');
      let targetCompany: any = null;
      if (isImport) {
        targetCompany = this.company_list.find((c: any) =>
          (c.name || '').toString().toLowerCase().includes('trinethran')
        );
      } else {
        targetCompany = this.company_list.find((c: any) =>
          (c.name || '').toString().toLowerCase().includes('energy')
        );
      }
      if (targetCompany && targetCompany.id != null) {
        this.model.branch_id = targetCompany.id;
        this.changeCompany(this.model.branch_id);
      }
    };

    if (vendorItem.group_name != null) {
      selectCompany(vendorItem.group_name);
    } else if (vendorItem.id) {
      this.apiService.get('businesspartner/' + vendorItem.id).subscribe((res: any) => {
        const bp = res?.data || {};
        if (bp.group_name) {
          vendorItem.group_name = bp.group_name;
        }
        selectCompany(bp.group_name || '');
      });
    }
  }

  onContainerDateChange(containerNum: 1 | 2): void {
    if (!this.model?.items) return;

    if (containerNum === 1) {
      const hasDate1 = !!(this.model.container_dispatch_date_1 || this.model.container_arrival_date_1);
      if (hasDate1) {
        this.model.items.forEach((item: any) => {
          if (!item.item_id || item.item_id === '' || item.is_deleted) return;
          const currentS1 = parseFloat(item.sailing_qty_1) || 0;
          if (currentS1 === 0) {
            const qty = this.getSailingBaseQty(item);
            const readyStock = parseFloat(item.ready_stock) || 0;
            const s2 = parseFloat(item.sailing_qty_2) || 0;
            const available = Math.max(0, qty - readyStock - s2);
            if (available > 0) {
              item.sailing_qty_1 = available;
            }
          }
          const s1 = parseFloat(item.sailing_qty_1) || 0;
          const s2 = parseFloat(item.sailing_qty_2) || 0;
          item.sailing_qty = s1 + s2;
        });
      }
    } else if (containerNum === 2) {
      const hasDate2 = !!(this.model.container_dispatch_date_2 || this.model.container_arrival_date_2);
      if (hasDate2) {
        this.model.items.forEach((item: any) => {
          if (!item.item_id || item.item_id === '' || item.is_deleted) return;
          const currentS2 = parseFloat(item.sailing_qty_2) || 0;
          if (currentS2 === 0) {
            const qty = this.getSailingBaseQty(item);
            const readyStock = parseFloat(item.ready_stock) || 0;
            const s1 = parseFloat(item.sailing_qty_1) || 0;
            const available = Math.max(0, qty - readyStock - s1);
            if (available > 0) {
              item.sailing_qty_2 = available;
            }
          }
          const s1 = parseFloat(item.sailing_qty_1) || 0;
          const s2 = parseFloat(item.sailing_qty_2) || 0;
          item.sailing_qty = s1 + s2;
        });
      }
    }
    this.syncSailingQuantities();
    this.cdr.detectChanges();
  }

  get poValidItems(): any[] {
    return (this.model?.items || []).filter((item: any) => item.item_id && item.item_id !== '' && !item.is_deleted);
  }

  get existingContainers(): string[] {
    if (!this.model?.sailing_items) return [];
    const list = this.model.sailing_items
      .map((s: any) => (s.container_no || '').trim())
      .filter((c: string) => c.length > 0);
    return Array.from(new Set(list));
  }

  onContainerSelectChange(): void {
    const cNo = (this.currentContainer.container_no || '').trim();
    if (!cNo) return;
    const existing = this.model.sailing_items?.find((s: any) => (s.container_no || '').trim().toLowerCase() === cNo.toLowerCase());
    if (existing && existing.arrival_date && !this.currentContainer.arrival_date) {
      this.currentContainer.arrival_date = existing.arrival_date;
    }
  }

  getItemAllocations(item: any): any[] {
    if (!this.model?.sailing_items || !item?.item_id) return [];
    return this.model.sailing_items.filter((s: any) => s.item_id == item.item_id);
  }

  getItemAllocatedSailingQty(item: any, excludeIndex: number = -1): number {
    if (!this.model?.sailing_items || !item?.item_id) return 0;
    return this.model.sailing_items.reduce((sum: number, s: any, idx: number) => {
      if (idx === excludeIndex) return sum;
      if (s.item_id == item.item_id) {
        return sum + (parseFloat(s.sailing_qty) || 0);
      }
      return sum;
    }, 0);
  }

  getItemAvailableToSail(item: any, excludeIndex: number = -1): number {
    const qty = this.getSailingBaseQty(item);
    const allocated = this.getItemAllocatedSailingQty(item, excludeIndex);
    return Math.max(0, qty - allocated);
  }

  onSelectedItemChange(): void {
    if (this.currentContainer.selected_item_index == null) return;
    const item = this.poValidItems[this.currentContainer.selected_item_index];
    if (item) {
      const available = this.getItemAvailableToSail(item, this.editingAllocationIndex);
      if (this.currentContainer.sailing_qty == null || this.currentContainer.sailing_qty <= 0) {
        this.currentContainer.sailing_qty = available > 0 ? available : null;
      }
    }
  }

  quickAssignContainer(item: any): void {
    const index = this.poValidItems.findIndex((it: any) => it.item_id == item.item_id);
    if (index >= 0) {
      this.currentContainer.selected_item_index = index;
      const available = this.getItemAvailableToSail(item, this.editingAllocationIndex);
      this.currentContainer.sailing_qty = available > 0 ? available : null;
      this.cdr.detectChanges();
    }
  }

  saveContainerAllocation(): void {
    const cNo = (this.currentContainer.container_no || '').trim();
    if (!cNo) {
      this.alertService.showAlert('Warning', 'Please enter or choose a Container Number.', 'warning');
      return;
    }
    if (!this.currentContainer.arrival_date) {
      this.alertService.showAlert('Warning', 'Please choose an Arrival Date.', 'warning');
      return;
    }
    if (this.currentContainer.selected_item_index == null || !this.poValidItems[this.currentContainer.selected_item_index]) {
      this.alertService.showAlert('Warning', 'Please select an item from the Purchase Order.', 'warning');
      return;
    }
    const selectedItem = this.poValidItems[this.currentContainer.selected_item_index];
    const sailingQty = parseFloat(this.currentContainer.sailing_qty as any);
    if (isNaN(sailingQty) || sailingQty <= 0) {
      this.alertService.showAlert('Warning', 'Please enter a valid Sailing Quantity greater than 0.', 'warning');
      return;
    }
    const available = this.getItemAvailableToSail(selectedItem, this.editingAllocationIndex);
    if (sailingQty > available) {
      this.alertService.showAlert('Warning', `Sailing Qty cannot exceed the available quantity (${available}).`, 'warning');
      return;
    }

    if (!this.model.sailing_items) {
      this.model.sailing_items = [];
    }

    const allocationData: any = {
      item_id: selectedItem.item_id,
      item_no: selectedItem.item_no,
      container_no: cNo,
      arrival_date: this.currentContainer.arrival_date,
      sailing_qty: sailingQty,
      warehouse_id: selectedItem.warehouse_id,
      remarks: (this.currentContainer.remarks || '').trim()
    };

    if (this.editingAllocationIndex >= 0 && this.editingAllocationIndex < this.model.sailing_items.length) {
      allocationData.id = this.model.sailing_items[this.editingAllocationIndex].id;
      allocationData.order_id = this.model.sailing_items[this.editingAllocationIndex].order_id;
      this.model.sailing_items[this.editingAllocationIndex] = allocationData;
      this.toastr.success('Container allocation updated', 'Success');
    } else {
      this.model.sailing_items.push(allocationData);
      this.toastr.success('Item added to container', 'Success');
    }

    this.syncSailingQuantities();
    this.resetContainerForm();
    this.cdr.detectChanges();
  }

  editContainerAllocation(index: number): void {
    if (!this.model.sailing_items || !this.model.sailing_items[index]) return;
    const alloc = this.model.sailing_items[index];
    const itemIdx = this.poValidItems.findIndex((it: any) => it.item_id == alloc.item_id);
    this.currentContainer = {
      container_no: alloc.container_no,
      arrival_date: alloc.arrival_date,
      selected_item_index: itemIdx >= 0 ? itemIdx : null,
      sailing_qty: alloc.sailing_qty,
      remarks: alloc.remarks || ''
    };
    this.editingAllocationIndex = index;
    this.showAddItemForm = true;
    this.cdr.detectChanges();
  }

  deleteContainerAllocation(index: number): void {
    if (!this.model.sailing_items || !this.model.sailing_items[index]) return;
    this.model.sailing_items.splice(index, 1);
    if (this.editingAllocationIndex === index) {
      this.resetContainerForm();
    } else if (this.editingAllocationIndex > index) {
      this.editingAllocationIndex--;
    }
    this.syncSailingQuantities();
    this.toastr.info('Container allocation removed', 'Removed');
    this.cdr.detectChanges();
  }

  resetContainerForm(): void {
    this.currentContainer = {
      container_no: this.currentContainer.container_no,
      arrival_date: this.currentContainer.arrival_date,
      selected_item_index: null,
      sailing_qty: null,
      remarks: ''
    };
    this.editingAllocationIndex = -1;
  }

  clearContainerFormFull(): void {
    this.currentContainer = {
      container_no: '',
      arrival_date: '',
      selected_item_index: null,
      sailing_qty: null,
      remarks: ''
    };
    this.editingAllocationIndex = -1;
  }

  syncSailingQuantities(): void {
    if (!this.model?.items) return;
    const sailingItems: any[] = [];
    this.model.items.forEach((item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;
      const s1 = parseFloat(item.sailing_qty_1) || 0;
      const s2 = parseFloat(item.sailing_qty_2) || 0;
      item.sailing_qty = s1 + s2;

      if (s1 > 0) {
        sailingItems.push({
          item_id: item.item_id,
          item_no: item.item_no,
          container_no: 'Container 1',
          dispatch_date: this.model.container_dispatch_date_1 || null,
          arrival_date: this.model.container_arrival_date_1 || null,
          sailing_qty: s1,
          warehouse_id: item.warehouse_id || null,
          remarks: 'Container 1 Sailing'
        });
      }
      if (s2 > 0) {
        sailingItems.push({
          item_id: item.item_id,
          item_no: item.item_no,
          container_no: 'Container 2',
          dispatch_date: this.model.container_dispatch_date_2 || null,
          arrival_date: this.model.container_arrival_date_2 || null,
          sailing_qty: s2,
          warehouse_id: item.warehouse_id || null,
          remarks: 'Container 2 Sailing'
        });
      }
    });
    if (sailingItems.length > 0) {
      this.model.sailing_items = sailingItems;
    }
  }

  get totalContainerSailingQty(): number {
    if (!this.model?.sailing_items) return 0;
    return this.model.sailing_items.reduce((sum: number, s: any) => sum + (parseFloat(s.sailing_qty) || 0), 0);
  }

  trackByContainerNo(index: number, bin: any): string {
    return bin?.container_no || index;
  }

  get containerBins(): any[] {
    const map = new Map<string, any>();
    for (const item of (this.model?.sailing_items || [])) {
      const cNo = (item.container_no || '').trim();
      if (!cNo) continue;
      const key = cNo.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          container_no: cNo,
          arrival_date: item.arrival_date || '',
          total_qty: 0,
          item_count: 0,
          items: []
        });
      }
      const bin = map.get(key);
      bin.total_qty += parseFloat(item.sailing_qty) || 0;
      bin.item_count += 1;
      bin.items.push(item);
      if (!bin.arrival_date && item.arrival_date) {
        bin.arrival_date = item.arrival_date;
      }
    }

    // Always ensure currentContainer is visible as an active container in the
    // dock — even if it has no items yet (e.g. just deployed via "+ New
    // Container", or the default first container offered on a fresh PO).
    // This is a pure read: it must never mutate component state, since a
    // getter can be re-evaluated many times per change-detection cycle and
    // doing so here was causing the dock/click state to desync.
    const curNo = (this.currentContainer?.container_no || '').trim() || 'C1';
    if (!map.has(curNo.toLowerCase())) {
      map.set(curNo.toLowerCase(), {
        container_no: curNo,
        arrival_date: this.currentContainer?.arrival_date || this.model.delivery_date || this.model.order_date || '',
        total_qty: 0,
        item_count: 0,
        items: []
      });
    }

    return Array.from(map.values());
  }

  get totalPoOrderQty(): number {
    if (!this.model?.items) return 0;
    return this.model.items.reduce((sum: number, it: any) => {
      if (it.item_id && !it.is_deleted) {
        return sum + (parseFloat(it.quantity) || 0);
      }
      return sum;
    }, 0);
  }

  get totalPoRemainingToSail(): number {
    const diff = this.totalPoOrderQty - this.totalContainerSailingQty;
    return diff > 0 ? diff : 0;
  }

  getBinPercentage(bin: any): number {
    if (!this.totalPoOrderQty || this.totalPoOrderQty <= 0) return 0;
    return Math.min(100, Math.round(((bin.total_qty || 0) / this.totalPoOrderQty) * 100));
  }

  get activeContainerAllocations(): any[] {
    const cNo = (this.currentContainer.container_no || '').trim().toLowerCase();
    if (!cNo || !this.model?.sailing_items) return [];
    return this.model.sailing_items.filter((s: any) => (s.container_no || '').trim().toLowerCase() === cNo);
  }

  get activeContainerTotalQty(): number {
    return this.activeContainerAllocations.reduce((sum: number, s: any) => sum + (parseFloat(s.sailing_qty) || 0), 0);
  }

  getContainerTheme(index: number): any {
    const themes = [
      { base: '#1e40af', light: '#2563eb', dark: '#172554', highlight: '#60a5fa', name: 'Marine Blue' },
      { base: '#c2410c', light: '#ea580c', dark: '#7c2d12', highlight: '#fb923c', name: 'Terracotta' },
      { base: '#047857', light: '#059669', dark: '#064e3b', highlight: '#34d399', name: 'Evergreen' },
      { base: '#9f1239', light: '#be123c', dark: '#4c0519', highlight: '#fb7185', name: 'Crimson' },
      { base: '#334155', light: '#475569', dark: '#0f172a', highlight: '#94a3b8', name: 'Steel' },
      { base: '#4338ca', light: '#4f46e5', dark: '#312e81', highlight: '#818cf8', name: 'Indigo' }
    ];
    return themes[index % themes.length];
  }

  isContainerSelected(containerNo: string): boolean {
    return (this.currentContainer?.container_no || '').trim().toLowerCase() === (containerNo || '').trim().toLowerCase();
  }

  getContainerBackground(index: number): string {
    const theme = this.getContainerTheme(index);
    return `repeating-linear-gradient(90deg, ${theme.dark} 0px, ${theme.base} 3px, ${theme.light} 6px, ${theme.base} 9px, ${theme.dark} 12px)`;
  }

  get modalTitle(): string {
    if (this.is_disabled || this.modalMode === 'view') {
      return 'View Shipment & Container Details';
    }
    if (this.btnName === 'Update') {
      return 'Edit Shipment & Container Details';
    }
    return 'Add Shipment & Container Details';
  }

  get shipmentOrigin(): { city: string, country: string, location: string, vendorName: string } {
    const vendor = this.model?.vendor || {};
    let city = vendor.city_name || vendor.city || '';
    let country = vendor.country_name || vendor.country || '';

    if (!city && vendor.billing_addresses && vendor.billing_addresses.length > 0) {
      city = vendor.billing_addresses[0].city_name || vendor.billing_addresses[0].city || '';
      country = country || vendor.billing_addresses[0].country_name || '';
    }
    if (!city && vendor.billing_address_details) {
      city = vendor.billing_address_details.city_name || vendor.billing_address_details.city || '';
      country = country || vendor.billing_address_details.country_name || '';
    }
    if (!country && vendor.country_id && this.country_list) {
      const foundCountry = this.country_list.find((c: any) => c.id == vendor.country_id);
      if (foundCountry) country = foundCountry.name;
    }

    const parts = [city, country].filter(p => !!p && p.trim() !== '');
    const location = parts.length > 0 ? parts.join(', ') : 'Vendor Origin';
    const vendorName = vendor.name || this.model?.name || 'Business Partner';

    return { city: city || 'Origin', country: country || '', location, vendorName };
  }

  get shipmentDestination(): { city: string, country: string, location: string } {
    return {
      city: 'Coimbatore',
      country: 'India',
      location: 'Coimbatore, Tamil Nadu, India'
    };
  }

  switchModalTab(tab: 'containers' | 'tracking'): void {
    this.modalActiveTab = tab;
    this.cdr.detectChanges();
  }

  formatDisplayDate(dateVal: any): string {
    if (!dateVal) return '-';
    const str = String(dateVal).trim();
    if (!str || str === 'null' || str === 'undefined') return '-';
    if (/^\d{1,2}[\/-]\d{1,2}[\/-]\d{4}$/.test(str)) {
      const parts = str.split(/[\/-]/);
      return `${parts[0].padStart(2, '0')}/${parts[1].padStart(2, '0')}/${parts[2]}`;
    }
    const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (isoMatch) {
      const yyyy = isoMatch[1];
      const mm = isoMatch[2].padStart(2, '0');
      const dd = isoMatch[3].padStart(2, '0');
      return `${dd}/${mm}/${yyyy}`;
    }
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      const dd = String(d.getDate()).padStart(2, '0');
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const yyyy = d.getFullYear();
      return `${dd}/${mm}/${yyyy}`;
    }
    return str;
  }

  toggleContainerBay(): void {
    this.isContainerBayOpen = !this.isContainerBayOpen;
    if (!this.isContainerBayOpen) {
      this.currentContainer.container_no = '';
    }
    this.cdr.detectChanges();
  }

  selectContainerBin(containerNo: string): void {
    if (this.isContainerBayOpen && (this.currentContainer?.container_no || '').toLowerCase() === containerNo.toLowerCase()) {
      // Toggle closed if clicking currently opened container
      this.isContainerBayOpen = false;
      this.currentContainer.container_no = '';
      this.showAddItemForm = false;
      this.editingAllocationIndex = -1;
      this.cdr.detectChanges();
      return;
    }
    const bin = this.containerBins.find((b: any) => b.container_no.toLowerCase() === containerNo.toLowerCase());
    if (bin) {
      this.currentContainer = {
        container_no: bin.container_no,
        arrival_date: bin.arrival_date,
        selected_item_index: this.currentContainer?.selected_item_index != null ? this.currentContainer.selected_item_index : null,
        sailing_qty: null,
        remarks: ''
      };
      this.editingAllocationIndex = -1;
      this.modalActiveTab = 'containers';
      this.isContainerBayOpen = true;
      this.showAddItemForm = (bin.item_count === 0 && this.modalMode !== 'view');
      this.cdr.detectChanges();
      this.scrollToContainerInspectionBay();
    }
  }

  private scrollToContainerInspectionBay(): void {
    setTimeout(() => {
      this.containerInspectionBay?.nativeElement?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  createNewContainerBin(): void {
    const existingNos = this.containerBins.map((b: any) => (b.container_no || '').toUpperCase());
    let nextNum = 1;
    while (existingNos.includes(`C${nextNum}`)) {
      nextNum++;
    }
    this.currentContainer = {
      container_no: `C${nextNum}`,
      arrival_date: this.model.delivery_date || this.model.order_date || new Date().toISOString().slice(0, 10),
      selected_item_index: null,
      sailing_qty: null,
      remarks: ''
    };
    this.editingAllocationIndex = -1;
    this.modalMode = 'add';
    this.isContainerBayOpen = true;
    this.showAddItemForm = true;
    this.cdr.detectChanges();
    this.scrollToContainerInspectionBay();
  }

  fillMaxAvailable(): void {
    if (this.currentContainer.selected_item_index == null) return;
    const item = this.poValidItems[this.currentContainer.selected_item_index];
    if (item) {
      const available = this.getItemAvailableToSail(item, this.editingAllocationIndex);
      this.currentContainer.sailing_qty = available > 0 ? available : null;
      this.cdr.detectChanges();
    }
  }

  deleteEntireContainer(containerNo: string): void {
    if (!containerNo) return;
    Swal.fire({
      title: 'Delete Container',
      text: `Are you sure you want to remove container "${containerNo}" and all its assigned items?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it',
      cancelButtonText: 'Cancel'
    }).then((result) => {
      if (!result.isConfirmed) return;
      const cNo = containerNo.trim().toLowerCase();
      this.model.sailing_items = (this.model.sailing_items || []).filter(
        (s: any) => (s.container_no || '').trim().toLowerCase() !== cNo
      );
      this.syncSailingQuantities();
      this.isContainerBayOpen = false;
      this.currentContainer = { container_no: '', arrival_date: '', selected_item_index: null, sailing_qty: null, remarks: '' };
      const remainingBins = this.containerBins.filter((b: any) => b.container_no.toLowerCase() !== cNo);
      if (remainingBins.length > 0) {
        this.selectContainerBin(remainingBins[0].container_no);
      } else {
        this.createNewContainerBin();
      }
      this.toastr.info(`Container "${containerNo}" removed`, 'Removed');
      this.cdr.detectChanges();
    });
  }

  resetContainerItemOnly(): void {
    this.currentContainer.selected_item_index = null;
    this.currentContainer.sailing_qty = null;
    this.currentContainer.remarks = '';
    this.editingAllocationIndex = -1;
    this.cdr.detectChanges();
  }

  openContainerModal(content: any, item?: any, mode: 'add' | 'edit' | 'view' = 'add', targetContainerNo?: string, initialTab: 'containers' | 'tracking' = 'containers'): void {
    this.modalMode = mode;
    this.modalActiveTab = initialTab;
    this.hoveredContainerNo = null;

    // Never show table or form by default on modal open - wait for user to click a container!
    this.isContainerBayOpen = false;
    this.showAddItemForm = false;
    this.editingAllocationIndex = -1;
    this.currentContainer = {
      container_no: '',
      arrival_date: '',
      selected_item_index: null,
      sailing_qty: null,
      remarks: ''
    };

    if (item) {
      const index = this.poValidItems.findIndex((it: any) => it.item_id == item.item_id);
      if (index >= 0) {
        this.currentContainer.selected_item_index = index;
      }
    }

    this.mService.open(content, { size: 'xl', centered: true, backdrop: 'static', keyboard: false });
  }

  getItemName(item_id: any): string {
    const uom = this.item_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }
  getStatus(status: any): string {
    const uom = this.status_list.find(item => item.id == status);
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

  get hasAnyItems(): boolean {
    return (this.model.items || []).some((i: any) => i.item_id && i.item_id !== '' && !i.is_deleted);
  }

  deleteAllItems(): void {
    if (!this.hasAnyItems) return;

    Swal.fire({
      title: 'Delete All Items',
      text: 'Are you sure you want to delete all items from this table?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes',
      cancelButtonText: 'No'
    }).then((result) => {
      if (result.isConfirmed) {
        this.removeAllItems();
      }
    });
  }

  private removeAllItems(): void {
    const remaining: any[] = [];
    this.model.items.forEach((item: any) => {
      if (item.id && item.id !== '') {
        item.is_deleted = true;
        if (!this.itemsToDelete.includes(item.id)) {
          this.itemsToDelete.push(item.id);
        }
        remaining.push(item);
      }
    });

    remaining.push({
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '',
      cog_distr_rule: '', discount: 0, distr_rule: '', tax_code: '9',
      total: '', uom_code: '', remarks: '', cost_center_id: '',
      quotation_quantity: '', is_deleted: false, base_type: ''
    });

    this.model.items = remaining;
    this.updateGrandTotal();
  }

  deleteItem(item: any, index: number): void {
    const item_id = item.id;
    if (item_id === "" || item_id === null || item_id === undefined) {
      this.model.items.splice(index, 1);

      this.model.items = [...this.model.items];
      this.updateGrandTotal();
    } else {
      this.apiService.get('purchaseorder/deleteItem/' + item_id)
        .subscribe(
          data => {
            console.log('Item successfully deleted:', data);
            this.model.items.splice(index, 1);
            this.model.items = [...this.model.items];
            this.updateGrandTotal();
          },
          error => {
            console.error('Error deleting item:', error);
          }
        );
    }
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

    const action = this.actionMap[option.action];
    if (action) {
      action(item);
    } else {
      console.error(`Action '${option.action}' is not defined in the action map`);
    }
  }


  private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
    delete: (item) => this.deleteEntry(item),
    cancel: (item) => this.cancelEntry(),
    close: (item) => this.closeEntry(),
  };

  cancelEntry() {
    this.modalService.cancelEntry(this, "purchaseorder", this.model.id, (updatedList) => {
      console.log("updatedList:", updatedList);
      this.masterService.setPorderDataList(updatedList);
    });
  }

  closeEntry() {
    this.modalService.closeEntry(this, "purchaseorder", this.model.id, (updatedList) => {
      this.masterService.setPorderDataList(updatedList);
    });
  }

  deleteEntry(item: any) {

  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("purchase_order", this.model.id, "purchase");
  }

  delete(item: any): void {
    console.log('Delete action for item:', item);
  }

  findRecord() {
    this.title = "View Purchase Order";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchaseorder');
  }

  addNewRecord() {
    this.title = "View Purchase Order";
    this.title = "Add Purchase Order";
    this.iconButtonService.addNewRecord('purchaseorder', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Purchase Order";
    this.iconButtonService.previousRecord(this.model.id, 'purchaseorder');
  }

  nextRecord() {
    this.title = "View Purchase Order";
    this.iconButtonService.nextRecord(this.model.id, 'purchaseorder');
  }

  firstRecord() {
    this.title = "View Purchase Order";
    this.iconButtonService.firstRecord('purchaseorder', this.model.id);
  }

  async lastRecord() {
    this.title = "View Purchase Order";
    await this.iconButtonService.lastRecord(this.model.id, 'purchaseorder');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchaseorder');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Order";
    await this.iconButtonService.duplicateRecord('purchaseorder', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordPurchaseOrder(this.model, 'purchaseorder');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'purchase_orders');
  }
  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchaseorder');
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
    this.stopDropdownTracking();
    this.stopModelDropdownTracking();
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
  private scrollHighlightedItemIntoView(): void {
    setTimeout(() => {
      const el = document.getElementById(`dropdown-item-${this.activeDropdownHighlightIndex}`);
      if (el) {
        el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }, 50);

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
    if (item.quantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => {
          input.focus();
        });
    }
    else {

      if (item.quantity > item.quotation_quantity && (item.base_type != '' && item.base_type != null)) {
        this.alertService.showAlert('Warning', 'Quantity should not greater than open Quantity.', 'info')
          .then(() => {
            input.focus();
          });
        return;
      }
    }
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
    }
  }

  viewApprovals(document_id) {
    const document_type = 'Purchase Orders';
    this.modalService.viewApprovals(document_id, document_type)

  }

  getAuthorizerName() {
    return this.model.approvedBy.map((item) => item.authorizer_name).join(',<br>');;
  }

  getStageName() {
    const uniqueStageNames = [
      ...new Set(
        (this.model?.approvedBy || [])
          .filter((item) => item.status === "Approved")
          .map((item) => item.stage_name)
      ),
    ];
    return uniqueStageNames.join(',<br>');
  }

  calculateUnitPrice(item) {
    let quantity = parseFloat(item.quantity);
    const total_after_discount = item.total_after_discount.replace(/[^0-9.-]/g, '');

    let total = parseFloat(total_after_discount);
    let unit_price = total / quantity;
    item.unit_price = this.formatNumber(unit_price)
  }

  async getCostingByCostcenterProjectId(cost_center_id: any, project_id: any, item_new: any) {
    let response = await this.modalService.getCostingByCostcenterProjectId(cost_center_id, project_id);

    if (response.status == "success") {
      let costingDetails = response.data;
      item_new.contract_value = costingDetails?.contract_value;
      item_new.balance_budget = costingDetails?.balance_budget;
      item_new.budget = costingDetails?.budget_cost;
      item_new.committed = costingDetails?.total_committed_value;
      item_new.balance_budget = costingDetails?.balance_budget;
      item_new.progress_percent = costingDetails?.progress_percent;
      item_new.progress_budget = costingDetails?.progress_budget;
      item_new.cost_center_flg = 1;
    }
    else if (response.status == "error") {
      let costingDetails = response.data;
      item_new.cost_center_flg = costingDetails?.cost_center_flg;
      if (!costingDetails?.cost_center_flg) {
        this.alertService.showAlert("Warning!", response.message, "warning");
        return;
      }
    }
  }

  async getPurchaseValueByProjectId(project_id: any, po_id: any) {
    let response = await this.modalService.getPurchaseValueByProjectId(project_id, po_id);
    this.model.total_purchase_value = response?.total_purchase_value;
  }

  async getCostingByProjectId(project_id: any) {
    let response = await this.modalService.getCostingByProjectId(project_id);
    this.model.total_contract_value = response?.contract_value;
    this.model.total_billed_value = response?.total_billed_value;
    this.model.total_budget_value = response?.total_budget_value;
    this.model.total_committed_value = response?.total_committed_value;
    this.model.total_utilized_value = response?.total_utilized_value;
    this.model.total_balance_budget = response?.balance_budget;
    this.model.progress_percent = response?.progress_percent;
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

  calculateRevRage() {
    this.model.items.forEach(item => {
      item.revision_rate = item.unit_price * this.model.exchange_rate;
    });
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
    const requestKey = `${this.model.currency_id}_${this.model.order_date}`;
    if (this.exchangeRateInFlightKey === requestKey) return;

    const localCurrencyId = this.getDefaultCurrencyId();
    if (this.model.currency_id && localCurrencyId && +this.model.currency_id === +localCurrencyId) {
      this.model.exchange_rate = 1;
      this.calculateRevRage();
      return;
    }

    this.exchangeRateInFlightKey = requestKey;
    const requestId = ++this.exchangeRateRequestId;

    this.exchangeRateService.getConvertRate(
      this.model.currency_id,
      this.model.order_date,
      () => {
        this.exchangeRateInFlightKey = null;
        this.getExchangeRate();
      }
    ).subscribe({
      next: (exchange_rate) => {
        this.exchangeRateInFlightKey = null;
        if (requestId !== this.exchangeRateRequestId) return;
        setTimeout(() => {
          this.model.exchange_rate = exchange_rate;
          this.calculateRevRage();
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

  // Holds 'manual' / 'days_30' etc. Kept outside this.model so it is never sent to the backend
  creditOption: string = '';
  private readonly creditPeriodDays: { [key: string]: number } = {
    days_30: 30, days_45: 45, days_90: 90, days_180: 180
  };

  get paymentTermSelection(): any {
    return this.creditOption || this.model.payment_term_id;
  }

  isCreditPeriodSelected(): boolean {
    return Object.prototype.hasOwnProperty.call(this.creditPeriodDays, this.creditOption);
  }

  onPaymentTermSelect(value: any): void {
    if (value === 'manual' || Object.prototype.hasOwnProperty.call(this.creditPeriodDays, value)) {
      this.creditOption = value;
      this.calculateDueDate();
    } else {
      this.creditOption = '';
      this.model.payment_term_id = value;
      this.onPaymentTermChange();
    }
  }

  onPaymentTermChange() {
    this.calculateDueDate();
  }

  calculateDueDate() {
    if (this.creditOption === 'manual') {
      return;
    }
    if (this.isCreditPeriodSelected()) {
      if (!this.model.order_date) return;
      const d = new Date(this.model.order_date);
      d.setUTCDate(d.getUTCDate() + this.creditPeriodDays[this.creditOption]);
      this.model.due_date = d.toISOString().split('T')[0];
      return;
    }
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
        if (!this.model.order_date) {
          console.warn('Document Date is not set');
          return;
        }
        baseDate = new Date(this.model.order_date);
        break;

      case 'Posting Date':
        if (!this.model.posting_date) {
          console.warn('Posting Date is not set');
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

    } else {

      dueDate.setDate(baseDate.getDate() + selectedPaymentTerm.no_of_days);
    }

    this.model.due_date = dueDate.toISOString().split('T')[0];
  }

  onDocumentDateChange() {
    if (this.model.payment_term_id || this.creditOption) {
      this.calculateDueDate();
    }
    if (this.model.currency_id && this.model.order_date) this.getExchangeRate();
  }


  getCurrencyName(item_id: any): string {
    const uom = this.currency_list?.find(item => item.id == item_id);
    return uom ? uom.code : '';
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
    const total = this.getDisplayTotal(item);
    const exchangeRate = parseFloat(this.model.exchange_rate) || 0;
    return total * exchangeRate;
  }

  get totalDiscountAmount(): number {
    let total = 0;
    this.model.items.forEach((item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;
      total += parseFloat(item.discount) || 0;
    });
    return total;
  }

  get totalTaxAmount(): number {
    let total = 0;
    this.model.items.forEach((item: any) => {
      if (!item.item_id || item.item_id === '' || item.is_deleted) return;
      total += parseFloat(item.tax_amount) || 0;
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

  onRevRateChange(event: any, index: number): void {
    const value = event.target.value;
    this.activeItems[index].revision_rate = parseFloat(value) || 0;
    this.calculateUnitPrice(this.activeItems[index])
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
          this.convertQty(numVal, this.model.items, originalIndex);
          this.calculateItemTotal(originalIndex);
          updatedCount++;
        }
      }
    });

    this.recalculateFooterTotals();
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
          this.model.items[originalIndex].revision_rate = this.formatNumber(numVal * (this.model.exchange_rate || 1));
          this.calculateItemTotal(originalIndex);
          updatedCount++;
        }
      }
    });

    this.recalculateFooterTotals();
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} price value(s) updated successfully!`);
    }
  }

  onSailingQtyMultiPaste(data: SapMultiPasteData, sailingCol: 1 | 2): void {
    if (!data || !data.items || data.items.length === 0) return;

    const rows = data.rows && data.rows.length > 0 ? data.rows : data.items.map(i => [i]);
    const startIndex = data.startIndex;
    const activeItems = this.activeItems;
    let updatedCount = 0;

    rows.forEach((rowCols: string[], offset: number) => {
      const activeIndex = startIndex + offset;
      if (activeIndex >= activeItems.length) return;
      const item = activeItems[activeIndex];
      if (!item || !item.item_id || item.is_deleted) return;

      if (rowCols.length > 1 && sailingCol === 1) {
        // Multi-column paste starting from Sailing Qty 1 (e.g. copied both columns from Excel)
        const val1 = parseFloat((rowCols[0] || '').replace(/,/g, '').trim());
        const val2 = parseFloat((rowCols[1] || '').replace(/,/g, '').trim());
        if (!isNaN(val1) && val1 >= 0) item.sailing_qty_1 = val1;
        if (!isNaN(val2) && val2 >= 0) item.sailing_qty_2 = val2;
      } else {
        const cleanText = (rowCols[0] || '').replace(/,/g, '').trim();
        if (cleanText !== '') {
          const numVal = parseFloat(cleanText);
          if (!isNaN(numVal) && numVal >= 0) {
            if (sailingCol === 1) {
              item.sailing_qty_1 = numVal;
            } else if (sailingCol === 2) {
              item.sailing_qty_2 = numVal;
            }
          }
        }
      }

      this.onSailingQtyChange(item);
      updatedCount++;
    });

    this.syncSailingQuantities();
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} sailing qty row(s) updated successfully!`);
    }
  }

  onReadyStockMultiPaste(data: SapMultiPasteData): void {
    if (!data || !data.items || data.items.length === 0) return;

    const rows = data.rows && data.rows.length > 0 ? data.rows : data.items.map(i => [i]);
    const startIndex = data.startIndex;
    const activeItems = this.activeItems;
    let updatedCount = 0;

    rows.forEach((rowCols: string[], offset: number) => {
      const activeIndex = startIndex + offset;
      if (activeIndex >= activeItems.length) return;
      const item = activeItems[activeIndex];
      if (!item || !item.item_id || item.is_deleted) return;

      if (rowCols.length >= 3) {
        // 3-column paste: Ready Stock, Sailing 1, Sailing 2
        const vStock = parseFloat((rowCols[0] || '').replace(/,/g, '').trim());
        const vS1 = parseFloat((rowCols[1] || '').replace(/,/g, '').trim());
        const vS2 = parseFloat((rowCols[2] || '').replace(/,/g, '').trim());
        if (!isNaN(vStock) && vStock >= 0) item.ready_stock = vStock;
        if (!isNaN(vS1) && vS1 >= 0) item.sailing_qty_1 = vS1;
        if (!isNaN(vS2) && vS2 >= 0) item.sailing_qty_2 = vS2;
      } else if (rowCols.length === 2) {
        // 2-column paste: Ready Stock, Sailing 1
        const vStock = parseFloat((rowCols[0] || '').replace(/,/g, '').trim());
        const vS1 = parseFloat((rowCols[1] || '').replace(/,/g, '').trim());
        if (!isNaN(vStock) && vStock >= 0) item.ready_stock = vStock;
        if (!isNaN(vS1) && vS1 >= 0) item.sailing_qty_1 = vS1;
      } else {
        const cleanText = (rowCols[0] || '').replace(/,/g, '').trim();
        if (cleanText !== '') {
          const numVal = parseFloat(cleanText);
          if (!isNaN(numVal) && numVal >= 0) {
            item.ready_stock = numVal;
          }
        }
      }

      this.onSailingQtyChange(item);
      updatedCount++;
    });

    this.syncSailingQuantities();
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} ready stock row(s) updated successfully!`);
    }
  }

}
