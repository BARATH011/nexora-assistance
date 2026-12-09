import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnChanges, OnInit, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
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

import { AuthService } from 'src/app/_services/auth.service';
import { FindenquiryComponent } from '../../enquiry/findenquiry/findenquiry.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { BehaviorSubject, Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { FindcostcenterComponent } from 'src/app/masters/costcenter/findcostcenter/findcostcenter.component';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddIncoTermsComponent } from 'src/app/masters/inco-terms/add-inco-terms/add-inco-terms.component';


@Component({
  selector: 'purchase-addquote',

  templateUrl: './addquote.component.html',
  styleUrl: './addquote.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddquoteComponent implements OnInit, OnChanges {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  // contextMenuOptions = [
  //   // { label: 'Edit', action: 'edit' },
  //   { label: 'Relationship-Map', action: "openRelationshipMap" },
  //   //  { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
  //   //  { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },
  //   { label: 'Delete', action: 'delete' }
  // ];

  // contextMainMenuOptions = [
  //   { label: 'Relationship-Map', action: "openRelationshipMap" },
  //   { label: 'Cancel', action: 'cancel' }
  //   //  { label: 'Delete', action: 'delete' }
  // ];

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
  itemsToDelete: any[] = [];
  fileUrl = DattaConfig.fileUrl;
  types = "purchase_quotation";
  //title: any = "Add Purchase Quotation";
  model: any = {
    id: '',
    status: 'Open',
    buyer: { last_name: '', first_name: '' },
    owner: { last_name: '', first_name: '' },
    inco_terms: '',
    remarks: '',
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', make: '', brand: '', warranty: ''
    }]
  };
  type_list = [
    { id: 'Purchase', value: 'Trading' },
    { id: 'Project', value: 'Service' },
    { id: 'Internal Purchase', value: 'Internal Purchase' }
  ];
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() state: any;
  @Input('itemId') itemId!: number | string;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Output() itemIdChanged = new EventEmitter<string>();
  @Input('type') type!: string;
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
  uom_group_list: any;
  cost_center_list: any;
  item_list: any;
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  tax_group_list: any;
  warehouse_list: any;
  dateError: string;
  is_disabled: boolean = false;
  currency_list: any;
  default_tax_code: any;
  userbranch_list: any;
  default_branch_id: any;
  login_user: any = { first_name: '', last_name: '', id: '' };
  cost_heads_list: any = [];
  incoterm_list: any = [];
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
  local_currency: any;
  isApprovedVendorLoaded: boolean = false;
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
    private authService: AuthService,
    private alertService: AlertService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private loadingService: LoadingService,
    private tabService: TabService,
    private cdr: ChangeDetectorRef,
    private userService: UsersService,
    private exchangeRateService: ExchangeRateService,
    private contextMenuService: ContextmenuService,

  ) {
    this.default_tax_code = this.tabService.getDefaultTaxCode('purchase') || '';
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
    this.local_currency = this.userService.getLocalCurrency();
  }

  ngOnInit() {
    // this.initializeContextMenus();

    this.authService.checkToken();
    this.initializeSubscription();
    //this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.loadWarehouseData();
    this.fetchAdditionalData();


  }



  ngOnChanges(changes: SimpleChanges) {

    if (changes['itemId'] || changes['itemId'] == undefined) {
      //this.handleItemIdChange();
      if (this.itemId != 0) this.setupEditMode(this.itemId)
    }
  }

  initializeSubscription() {

    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status !== "Open";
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
    this.warehouseService.getIncoTermsDataList().subscribe(dataList => {
      this.incoterm_list = dataList;
    });
    this.warehouseService.getPaymenttermList().subscribe(dataList => {
      console.log("Payment term:", dataList);
      this.payment_terms_list = dataList;
    });
  }
  setupAddMode() {
    //this.title = "Add Purchase Quotation";
    this.btnName = "Save";
    this.is_disabled = false;
      this.isApprovedVendorLoaded = false;
    this.editMode = true;
    this.getNextItem();
    this.model = {
      id: '',
      location_id: 1,
      status: 'Open',
      //buyer: { last_name: '', first_name: '' },
      sales_emp_id: this.login_user.id,
      currency_type: 'BP Currency',
      buyer: this.login_user || { last_name: '', first_name: '' },
      owner: { last_name: '', first_name: '', name: '' },
      approvedBy: [],
      narration: '',
      remarks: '',
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', make: '', brand: '', warranty: ''
      }],
      branch_id: this.default_branch_id,
    };
    const document_date = this.current_date.toISOString().slice(0, 10);
    this.model.document_date = document_date;
    this.model.valid_until = document_date;
    this.model.posting_date = document_date;
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId: any) {
    //this.title = "Edit Purchase Quotation";
    this.btnName = "Update";
    this.editMode = true;
    this.getItemData(itemId);
    // alert("edit:"+this.itemId);

  }

  handleItemIdChange() {
    this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_quotation', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_quotation', this.model);
  }


  loadWarehouseData() {
    this.warehouseService.getLocationList().subscribe((data) => this.location_list = data);
    this.warehouseService.getStateList().subscribe((data) => this.state_list = data);
    this.warehouseService.getSalesempList().subscribe((data) => this.sales_emp_list = data);
  }

  validateDates() {
    const document_date = new Date(this.model.document_date);
    const validUntilDate = new Date(this.model.valid_until);
    const today = new Date();

    // Clear previous error
    this.dateError = '';

    // Check if the enquiry_date is in the future
    if (validUntilDate < document_date) {
      this.dateError = 'Valid Until Date must be in the Document Date.';
      return;
    }

    // Check if the enquiry_date >= valid_until
    if (this.model.valid_until && validUntilDate < document_date) {
      this.dateError =
        'Valid Until Date must be greater than or equal to the Document date.';
    }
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
        tax_code: '',
        total: '',
        uom_code: '',
        remarks: '', make: '', brand: '', warranty: ''
      });

      // Update the grand total
      this.updateGrandTotal();
    }
  }


  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);
    // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    //this.updateGrandTotal();
    if (field == "unit_price") {
      // this.model.items[index].entry_flg = 'unit_price';
    }
    else if (field == "discount_percent") {
      this.validateDiscount(this.model.items[index]);
      let discount_amount = this.calculateDiscountAmount(this.model.items[index]);
      //let sub_total = this.model.items[index].sub_total;
      this.model.items[index].discount = discount_amount;
      //this.model.items[index].total_after_discount = sub_total - discount_amount;
    }
    else if (field == "quantity") {
      let enquiry_quantity = this.model.items[index]['enquiry_quantity'];
      if (val >= enquiry_quantity) {
        this.model.items[index]['enquiry_status'] = 2;
      }
      else if (val < enquiry_quantity) {
        this.model.items[index]['enquiry_status'] = 1;
      }
    }
    else if (field == "discount") {
      this.validateDiscount(this.model.items[index]);
      let discount_percent = this.calculateDiscountPercent(this.model.items[index]);

      this.model.items[index].discount_percent = discount_percent;
    }
    this.updateGrandTotal();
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
    } else {
      // item.total = this.calculateTotal(item);

      this.updateGrandTotal();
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
  //       this.model.discount = (discount_amount); // Update discount amount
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
  //       this.model.discount_percent = (discount_percent); // Update discount percentage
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
        discount_amount = total_after_discount * (discount_percent / 100);
        this.model.discount_percent = this.formatNumber(discount_percent);
        this.model.discount = this.formatNumber(discount_amount);
      }
    }
    else if (type == "discount_amount") {
      if (discount_amount == 0 || !discount_amount) {
        this.model.discount_percent = 0;
        this.model.discount = 0;
      }

      if (discount_amount > 0) {
        discount_percent = total_after_discount > 0 ? (discount_amount / total_after_discount) * 100 : 0;
        this.model.discount = this.formatNumber(discount_amount);
        this.model.discount_percent = this.formatNumber(discount_percent);
      }
    }


    this.model.items.forEach(item => {
      const item_total_after_discount = parseFloat(item.total_after_discount) || 0;
      let footer_discount = 0;

      if (discount_percent > 0) {
        footer_discount = item_total_after_discount * (discount_percent / 100);
      } else if (discount_amount > 0 && total_after_discount > 0) {
        footer_discount = (item_total_after_discount / total_after_discount) * discount_amount;
      }

      item.footer_discount = this.formatNumber(footer_discount);
      item.total = this.formatNumber(item_total_after_discount - footer_discount);
    });

    this.updateGrandTotal();
  }


  // updateGrandTotal(): void {
  //   let sub_total = 0;
  //   let tax_amount = 0;
  //   let total_footer_discount = 0;
  //   let freight_charges = parseFloat(this.model.freight) || 0;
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
  //   let grandTotal = parseFloat((sub_total - total_footer_discount + tax_amount - round_off + freight_charges).toFixed(2));

  //   // **Step 7: Assign Formatted Values to Model**
  //   this.model.sub_total = this.formatNumber(sub_total);
  //   this.model.gross_amount = this.formatNumber(gross_amount);
  //   this.model.tax = this.formatNumber(tax_amount);
  //   //this.model.discount = this.formatNumber(total_footer_discount);
  //   this.model.total = this.formatNumber(grandTotal);
  // }

  updateGrandTotal(): void {


    this.modalService.updatePurchaseGrandTotal(this);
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
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.quotation_no = data.data;
          }
          else {
            this.model.quotation_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('purchasequotation/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.quotation_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('purchasequotation/' + item_id)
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
              this.isApprovedVendorLoaded = false; 
          this.is_disabled = this.model.status !== "Open";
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
          this.currency_list = dataList?.currency_list;
          this.sales_emp_list = dataList?.sales_emp_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.userbranch_list = dataList?.userbranch_list;
          this.cost_heads_list = dataList?.cost_heads_list;
          this.incoterm_list = dataList?.incoterm_list;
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

    this.apiService.post('purchasequotation/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPquoteDataList(data.data);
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
  //   this.apiService.post('purchasequotation/update/' + itemId, model)
  //     .subscribe(
  //       data => {
  //         if (data.status == "success") {
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setPquoteDataList(data.data);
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

    this.apiService.post('purchasequotation/update/' + itemId, updateData)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {

            this.model.items = this.model.items.filter(item =>
              !item.is_deleted || !this.itemsToDelete.includes(item.id)
            );


            this.itemsToDelete = [];

            this.toastr.success(data.message, 'Success');
            this.masterService.setPquoteDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating purchase quotation:', error);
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
    this.setDefaultContactPerson();
    
    // ✅ Check if vendor is approved and load items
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

 
  this.updateExistingItemsTaxCode();

 
  this.modalService.selectMultipleItemsWithVendorOrCustomer(
    this, 
    this.model.vendor_id,  // Pass the vendor ID
    3, 
    '', 
    this.model.tax_applicable
  );
}
    else if (type == "enquiry") {
      modalRef = this.mService.open(FindenquiryComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.method = 'multiSelect';

      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        console.log('item:', selecteditem);
        this.model.location_id = selecteditem.location_id;
        // let selectedItemsIds = selecteditem.map((item: any) => item.id);
        this.getFindItemData(selecteditem, 'enquiry')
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
    else if (type == "cost_center") {

      modalRef = this.mService.open(FindcostcenterComponent, modalOptions);

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('cost_center:', item);
        let cost_center_id = item.id;
        let project_id = this.model.bp_project_id;
        this.model.items[index].cost_center = item;
        this.model.items[index].cost_center_id = cost_center_id;
        this.model.items[index].cost_center_code = item.cost_center;
        this.model.items[index].cost_center_name = item.name;
        modalRef.close();
      });
    }


    //  modalRef.componentInstance.modalRef = modalRef;
  }
checkApprovedVendor(vendorId: number) {
  this.loadingService.show();
  this.isApprovedVendorLoaded = false; // Reset flag
  
  this.apiService.get(`approvedvendor/vendor/${vendorId}`)
    .subscribe(
      (response: any) => {
        if (response.status === 'success') {
          const approvedVendor = response.data;
          
          // Clear existing items
          this.model.items = [];
     
          // Add approved vendor items - NO EMPTY ROW ADDED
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
              approved_vendor_item_id: item.id 
            });
          });
          
          // Set flag to indicate approved vendor items are loaded
          this.isApprovedVendorLoaded = true;
          
          this.updateGrandTotal();
          
          this.toastr.success('Approved vendor items loaded', 'Success');
        } else {
          // Vendor is not approved - allow manual entry with ONE empty row
          this.toastr.info('Vendor is not an approved vendor. You can add items manually.', 'Info');
          this.resetItems();
          
          // Add exactly ONE empty row for manual entry
          this.model.items = []; // Clear any existing items
          this.addInput(''); // Add one empty row
          this.isApprovedVendorLoaded = false;
        }
        this.loadingService.hide();
      },
      error => {
        console.error('Error checking approved vendor:', error);
     
        if (error.status === 404) {
          // Vendor not found in approved vendors - allow manual entry
          this.toastr.info('Vendor is not an approved vendor. You can add items manually.', 'Info');
          this.resetItems();
          
          // Add exactly ONE empty row for manual entry
          this.model.items = []; // Clear any existing items
          this.addInput(''); // Add one empty row
        } else {
          this.toastr.error('Error checking approved vendor status', 'Error');
        }
        this.isApprovedVendorLoaded = false;
        this.loadingService.hide();
      }
    );
}

resetItems() {
  this.model.items = []; 
  this.isApprovedVendorLoaded = false; 
  this.updateGrandTotal();
}
  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(LocationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }


  openAddIncoTermModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(AddIncoTermsComponent, modalOptions);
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
    this.setupAddMode();
    //this.router.navigateByUrl('purchase/quotation');
    this.tabService.back('purchase/quotation', this.tabId);
  }

  getFindItemData(item_id: any, type: any) {
    let url = "";
    if (type == "enquiry") {
      // url = 'purchaseenquiry/'+item_id;
      url = 'purchaseenquiry';
    }
    else if (type == "quotation") {
      url = 'purchasequotation';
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
          this.model.purchase_type = parentData.purchase_type;
          this.model.location_id = parentData.location_id;
          this.model.contact_person_id = parentData.contact_person_id;
          this.model.branch_id = parentData.branch_id;
          this.model.narration = parentData.narration;
          this.model.mrs_no = parentData.mrs_no;
          this.model.mrs_date = parentData.mrs_date;
          if (parentData.bp_project) {
            this.model.bp_project = parentData.bp_project;
            this.model.project_code = parentData.bp_project.code;
            this.model.project_name = parentData.bp_project.name;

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
          this.model.freight_charges = parentData.freight_charges;
          this.model.freight_charges.forEach(item => {
            item.id = '';
          });
          //   this.model = { ...this.model, ...res };
          this.model.items = res;
          this.model.items.forEach(item => {

            //item.quantity = 1;
            item.enquiry_status = 2;
            if (type == 'enquiry') {
              item.base_id = item.enquiry_id;
              item.base_line_id = item.id;
            }
            else if (type == 'request') {
              item.base_id = item.request_id;
              item.base_line_id = item.id;
            }
            item.base_type = type;
            item.id = '';
            item.item_id = item.item_id;
            item.unit_price = item.unit_price;
            item.tax_code = item.tax_code || this.default_tax_code;
            item.tax_rate = this.getTaxRate(item.tax_code);
            item.tax_amount = this.modalService.calculateTaxTotal(item);
            item.total = this.calculateTotal(item);
          });
          //this.model.items.forEach(item =>  item.quantity = 1);
          this.model.remarks = "Against Purchase " + type + " " + parentData.enquiry_no + ".\n" + this.model.remarks || '';
          this.addInput('');
          // this.model.items.push({
          //   id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
          //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', enquiry_quantity: '', remarks: '', cost_center_id: ''
          // });
          this.updateGrandTotal();
          console.log("Final items:", this.model);
        }
      );
  }

  getUOMName(uom_code: any): string {
    if (uom_code != '' && this.uom_group_list) {
      const uom = this.uom_group_list.find(uom => uom.id == uom_code);
      return uom ? uom.name : '';
    }
    else return '';
  }

  getItemName(item_id: any): string {
    if (item_id != '' && this.item_list) {
      const uom = this.item_list.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else return '';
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

  deleteItem(item: any, index: number): void {
    const item_id = item.id;

    if (item_id === "" || item_id === null || item_id === undefined) {
      // Remove the item from the array using splice
      this.model.items.splice(index, 1);
      // Ensure change detection picks up the change
      this.model.items = [...this.model.items];
    } else {
      this.apiService.get('purchasequotation/deleteItem/' + item_id)
        .subscribe(
          data => {
            // Optionally handle successful deletion here
            console.log('Item successfully deleted:', data);
            // Remove the item from the array
            this.model.items.splice(index, 1);
            // Ensure change detection picks up the change
            this.model.items = [...this.model.items];
          },
          error => {
            // Handle error scenario
            console.error('Error deleting item:', error);
          }
        );
    }
  }

  restoreItem(item: any): void {
    item.is_deleted = false;
    const index = this.itemsToDelete.indexOf(item.id);
    if (index > -1) {
      this.itemsToDelete.splice(index, 1);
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
    // Handle the option action (edit/delete/etc.)
    switch (option.action) {
      case 'edit':
        // Handle edit action
        break;
      case 'delete':
        // Handle delete action
        break;
      case 'cancel':
        // Handle delete action
        this.modalService.cancelEntry(this, "purchasequotation", this.model.id);

        break;
      case 'close':

        this.modalService.closeEntry(this, "purchasequotation", this.model.id);
        break;
      case 'viewReport':
        // Handle delete action
        this.viewReport();
        break;
      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap("purchase_quotation", this.model.id, "purchase");
        break;
      // Add more cases as needed
    }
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
  //       this.modalService.cancelEntry(this, "purchasequotation", this.model.id);
  //       break;
  //     case 'openRelationshipMap':
  //       // Handle openRelationshipMap action
  //       this.modalService.openRelationshipMap("purchase_quotation", this.model.id, "purchase");
  //       break;
  //     // Add more cases as needed
  //   }
  // }

  findRecord() {
    this.title = "View Purchase Quotation";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchasequotation');
  }

  addNewRecord() {
    this.title = "View Purchase Quotation";
    this.title = "Add Purchase Quotation";
    this.iconButtonService.addNewRecord('purchasequotation', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Purchase Quotation";
    this.iconButtonService.previousRecord(this.model.id, 'purchasequotation');

  }

  nextRecord() {
    this.title = "View Purchase Quotation";
    this.iconButtonService.nextRecord(this.model.id, 'purchasequotation');
  }

  firstRecord() {
    this.title = "View Purchase Quotation";
    this.iconButtonService.firstRecord('purchasequotation', this.model.id);

  }

  async lastRecord() {
    this.title = "View Purchase Quotation";
    await this.iconButtonService.lastRecord(this.model.id, 'purchasequotation');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchasequotation');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Quotation";
    await this.iconButtonService.duplicateRecord('purchasequotation', this.model);
  }

  excelRecord() {
    // this.iconButtonService.excelRecord(this.model, 'purchasequotation');
    this.iconButtonService.excelRecordPurchaseQuotation(this.model, 'purchasequotation');

  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
    this.iconButtonService.downloadPdf(this.model, 'purchase_quote');

  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchasequotation');
    this.model.sub_total = this.formatNumber(this.model.sub_total);
    this.model.discount = this.formatNumber(this.model.discount);
    this.model.tax = this.formatNumber(this.model.tax);
    this.model.gross_amount = this.formatNumber(this.model.gross_amount);
    this.model.freight = this.formatNumber(this.model.freight);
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
      make: '',
      brand: '',
      warranty: '',
      cost_center_id: '',
      quotation_quantity: '',
    });
    this.isReadOnly = true;
  }

  ngOnDestroy() {

    this.itemId = '';
    this.cdr.detectChanges();
    // Unsubscribe to avoid memory leaks
    if (this.subscription) {
      this.subscription.unsubscribe();

    }
    this.model = {};
  }


  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    // Check if the Tab key is pressed and the input field is empty
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();  // Prevent the default tab behavior if needed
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
          //  input.focus(); // Focus the input element after dismissing the alert
        });
    }
    else {

      if (item.quantity > item.enquiry_quantity) {
        this.alertService.showAlert('Warning', 'Quantity should not greater than open Quantity.', 'info')
          .then(() => {
            // input.focus(); // Focus the input element after dismissing the alert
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

  public resetModel() {
    ///alert('resetModel')
    this.is_disabled = false;
    this.model = { id: '', status: 'Open', items: [] };
    this.setupAddMode();
    //this.itemId = '';

  }

  viewApprovals(document_id) {
    const document_type = 'Purchase Quotation';
    this.modalService.viewApprovals(document_id, document_type)

  }

  getAuthorizerName() {
    return this.model.approvedBy.map((item) => item.authorizer_name).join(',<br>');;
  }

  getStageName() {
    const uniqueStageNames = [
      ...new Set(
        (this.model?.approvedBy || [])
          .filter((item) => item.status === "Approved") // Filter only approved items
          .map((item) => item.stage_name) // Extract stage_name
      ),
    ];
    return uniqueStageNames.join(',<br>');
  }

  get activeItems() {
    // Safely get non-deleted items
    const active = this.model.items?.filter(i => !i.is_deleted) || [];
  if (this.isApprovedVendorLoaded) {
    return active;
  }

    // Check if there's already an empty row
    const hasEmptyRow = active.some(item => !item.item_id || item.item_id === '');

    if (!hasEmptyRow) {
      // Create a proper empty item object with consistent typing
      const emptyItem = {
        id: '', // Consider if this should be null or generate a temporary ID
        item_id: '',
        item_no: '',
        quantity: '', // Should this be 0 instead of ''?
        unit_price: '', // Should this be 0.00 instead of ''?
        cog_distr_rule: '',
        discount: 0.00,
        distr_rule: '',
        tax_code: this.default_tax_code,
        total: '', // Should this be 0.00 instead of ''?
        uom_code: '',
        remarks: '',
        make: '',
        brand: '',
        warranty: '',
        cost_center_id: '',
        quotation_quantity: '', // Should this be '' or 0?
        is_deleted: false,
        base_type: '' // Confirm this is the correct default
      };

      // Check if we should add a new empty row
      // Consider: should we only add if active.length === 0? Or always?
      active.push(emptyItem);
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

  async getExchangeRate() {

    this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.document_date)
      .subscribe(exchange_rate => {
        this.model.exchange_rate = exchange_rate;
        this.updateGrandTotal();
      });
  }

  async getExchangeRateBycurrencyId(currency_id) {

    this.exchangeRateService.getConvertRate(currency_id, this.model.document_date)
      .subscribe(exchange_rate => {
        return exchange_rate;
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
        if (!this.model.document_date) {
          console.warn('Document Date is not set');
          return;
        }
        baseDate = new Date(this.model.document_date);
        break;

      case 'Posting Date':
        if (!this.model.posting_date) {
          console.warn('Posting Date is not set');
          baseDate = this.model.document_date ? new Date(this.model.document_date) : new Date();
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
  }

  getCurrencyName(item_id: any): string {
    const uom = this.currency_list?.find(item => item.id == item_id);
    return uom ? uom.code : '';
  }
}

