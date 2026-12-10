import { Component, DoCheck, ElementRef, EventEmitter, Input, OnChanges, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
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
import { Observable, Subscription } from 'rxjs';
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
import { UserAccessService } from 'src/app/_services/user-access.service';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';


@Component({
  selector: 'app-add-advance-payment',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './add-advance-payment.component.html',
  styleUrl: './add-advance-payment.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddAdvancePaymentComponent implements CanComponentDeactivate, OnChanges, DoCheck {


  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions = [
    // { label: 'Edit', action: 'edit' },
    { label: 'Relationship-Map', action: "openRelationshipMap" },
    //  { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
    //  { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },
    { label: 'Delete', action: 'delete' }
  ];

  contextMainMenuOptions = [
    //{ label: 'Relationship-Map', action: "openRelationshipMap" },
    //{ label: 'Cancel', action: 'cancel' }
    //  { label: 'Delete', action: 'delete' }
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
  ]
  fileUrl = DattaConfig.fileUrl;
  types = "purchase_invoice";
  //title: any = "Add Purchase Invoice";
  model: any = {
    id: '',
    status: 'Open', print_type: 1,
    buyer: { last_name: '', first_name: '' },
    owner: { last_name: '', first_name: '' },
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
    }]
  };

  print_type_list = [
    { id: 1, value: 'Proforma Invoice', name: 'Proforma Invoice' },
    { id: 2, value: 'Advance Payment', name: 'Advance Payment' }
];
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  //private menuId = 4171; // The ID for this menu
  public userPermissions: any = {};


  private oldModel: any;
  private exchangeRateRequestId = 0;
  private exchangeRateInFlightKey: string | null = null;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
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
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  formChanged: any = false;
  chartaccount_list: any;
itemsToDelete: any[] = [];
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;
  dateError: string = '';
  is_disabled: boolean = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: string;
  login_user: any;
  default_tax_code: string;
  cost_heads_list: any = [];
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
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
    private loadingService: LoadingService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private userAccessService: UserAccessService,
    private exchangeRateService: ExchangeRateService,
        private contextMenuService: ContextmenuService,

  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('purchase') || '';
    this.login_user = this.userService.getEmpDetails();
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title;
  }


  ngOnInit() {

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

        this.model.sub_total = this.formatNumber(this.model.sub_total);
        this.model.discount = this.formatNumber(this.model.discount);
        this.model.tax = this.formatNumber(this.model.tax);
        this.model.gross_amount = this.formatNumber(this.model.gross_amount);
        this.model.freight = this.formatNumber(this.model.freight);
        this.model.round_off = this.formatNumber(this.model.round_off);
        this.model.total = this.formatNumber(this.model.total);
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
    // this.title = "Add " + this.userPermissions.title;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    this.model = {
      id: '',
      status: 'Open',
      purchase_type: 'Project',
      project_name: '',
      currency_type: 'BP Currency',
      sales_emp_id: this.login_user.id,
      buyer: this.login_user || { last_name: '', first_name: '' },
      owner: { last_name: '', first_name: '' },
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', base_type: ''
      }],
      branch_id: this.default_branch_id,
      location_id: 1,
      transaction_type: '',
      vendor_id: '', invoice_no: '', invoice_date: '', posting_date: '', name: '', contact_person_id: '',
      payment_term_id: '', bp_project_id: '', owner_id: '', sub_total: '', discount_percent: '',
      discount: '', tax: '', round_off: '', total: '', remarks: '', freight: '', applied_amount: '', paid_amount: '',
      balance_amount: '', currency_id: '',
      gross_amount: '', freight_tax_amount: '', narration: '', dbm_amount: 0, dbm_percent: 0
    };
    let invoice_date = this.current_date.toISOString().slice(0, 10);
    this.model.invoice_date = invoice_date;
    // this.model.valid_until = this.addOneMonth(this.current_date);
    this.model.posting_date = invoice_date;

  }

  setupEditMode(itemId) {
    //this.title = "Edit " + this.userPermissions.title;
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
        tax_code: '',
        total: '',
        uom_code: '',
        remarks: '',
        base_type: ''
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


  discountValidate(dbm_type) {
    const sub_total = parseFloat(this.model.sub_total) || 0;
    const dbm_percent = parseFloat(this.model.dbm_percent) || 0;
    const dbm_amount = parseFloat(this.model.dbm_amount) || 0;
    if (dbm_percent > 100) {
      this.alertService.showAlert('Warning', `DBM % cannot exceed the 100%.`, 'warning');
      this.model.discount = 0; // Clear the error if discount is valid
      this.model.discount_percent = 0;
      this.model.dbm_amount = 0; // Clear the error if discount is valid
      this.model.dbm_percent = 0;
      return;
    }
    else if (dbm_amount > sub_total) {
      this.alertService.showAlert('Warning', `DBM cannot exceed the Total (${sub_total}).`, 'warning');
      this.model.discount = 0; // Clear the error if discount is valid
      this.model.discount_percent = 0;
      this.model.dbm_amount = 0; // Clear the error if discount is valid
      this.model.dbm_percent = 0;
      return;
    }
    let dbm_amount1 = 0;
    let dbm_percent1 = 0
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
    let total_tax_amount = this.model.items.reduce((sum, item) => {
      return sum + (parseFloat(item.tax_amount) || 0);
    }, 0);

    let tax_amount = total_tax_amount * (parseFloat(this.model.dbm_percent || 0) / 100)
    this.model.tax = this.formatNumber(tax_amount);
    this.model.gross_amount = this.formatNumber(this.model.dbm_amount)
    this.updateGrandTotal();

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
      item.tax_amount = tax_amount1;
      tax_amount += tax_amount1;

      // gross_amount += item_total;
    });

    // Calculate final grand total
    //let grandTotal = ((sub_total - total_footer_discount + tax_amount + round_off + freight_charges + freight_tax_amount));
    //let grandTotal = parseFloat((sub_total  + tax_amount - round_off + freight_charges + freight_tax_amount).toFixed(2));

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

    gross_amount = parseFloat(this.model.dbm_amount);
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

    const invaliItemsCA = this.model.items.filter(item => {

      return item.item_id !== '' && !item.inventory_account_id;
    });

    if (invaliItemsCA.length > 0) {

      this.alertService.showAlert("Warning!", `G/L Account is required.`, "warning");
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
            this.model.invoice_no = data.data;
          }
          else {
            this.model.invoice_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('purchaseadvancepay/getNextItem')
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
    this.apiService.get('purchaseadvancepay/' + item_id)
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
          this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.chartaccount_list = dataList?.chartaccount_list;
          this.currency_list = dataList?.currency_list;
          this.userbranch_list = dataList?.userbranch_list;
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

    this.apiService.post('purchaseadvancepay/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPurchaseAdvanceDataList(data.data);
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
  //   this.apiService.post('purchaseadvancepay/update/' + itemId, model)
  //     .subscribe(
  //       data => {
  //         if (data.status == "success") {
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setPurchaseAdvanceDataList(data.data);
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

    this.apiService.post('purchaseadvancepay/update/' + itemId, updateData)
        .subscribe({
            next: (data) => {
                if (data.status == "success") {

                    if (this.model.items) {
                        this.model.items = this.model.items.filter(item =>
                            !item.is_deleted || !this.itemsToDelete.includes(item.id)
                        );
                    }


                    this.itemsToDelete = [];

                    this.toastr.success(data.message, 'Success');
                    this.masterService.setPurchaseAdvanceDataList(data.data);
                    this.back();
                    this.formChanged = false;
                } else {
                    this.toastr.error(data.message, 'Error');
                }
            },
            error: (error) => {
                console.error('Error updating purchase advance payment:', error);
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


        // this.lead_time = item.lead_time;
        this.getExchangeRate();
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
        // this.getFindItemData(selecteditem, 'orders')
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
        this.getFindItemData(selecteditem, 'receipt')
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

  getFindItemData(item_id: any, type: any) {
    let url = "";
    if (type == "enquiry") {
      // url = 'purchaseenquiry/'+item_id;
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
          }

          else if (type == "quotation") {
            delete res.quotaion_no;
            delete res.quotaion_date;
            document_no = parentData.quotaion_no;
          }
          else if (type == "receipt") {
            document_no = parentData.receipt_no;
          }

          this.model.location_id = parentData.location_id;
          this.model.contact_person_id = parentData.contact_person_id;
          this.model.vendor_ref_no = parentData.vendor_ref_no;
          this.model.payment_term_id = parentData.payment_term_id;
          this.model.branch_id = parentData.branch_id;
          this.model.narration = parentData.narration;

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
          //   this.model = { ...this.model, ...res };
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
            //item.quantity = 1;
            // item.inventory_account_id= item?.inventory_account_id;
            // item.revenue_account_id= item?.revenue_account_id;
            // item.costofgoods_account_id= item?.costofgoods_account_id;
            // item.return_account_id= item?.return_account_id;
            // item.accounts= item?.accounts;
          });
          //this.model.items.forEach(item =>  item.quantity = 1);
          this.model.remarks = "Against Purchase " + type + " " + document_no + ".\n";
          //this.addInput('')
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

    initializeContextMenus() {

    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_advance', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_advance', this.model);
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
    //delete: (item) => this.delete(item),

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

this.apiService.get('purchaseadvancepay/cancel/' + item_id)
    .subscribe({
      next: () => {
        alert('Advance cancelled successfully');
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

  this.apiService.get('purchaseadvancepay/close/' + item_id)
    .subscribe({
      next: () => {
        alert('Advance closed successfully');
        item.status = 'Closed';
      },
      error: err => {
        console.error('Close failed', err);
        alert('Failed to close advance');
      }
    });
}

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    // Check if the Tab key is pressed and the input field is empty
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();  // Prevent the default tab behavior if needed
      this.openAddModal(modelType, index)
    }

  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("purchase_invoice", this.model.id, "purchase");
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
  //   return this.apiService.get('purchaseadvancepay/getNextItem').toPromise().then(data => {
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
  //    FileSaver.saveAs(data, `${'purchaseadvancepay'}_${new Date().getTime()}.xlsx`);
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

    this.apiService.post('purchaseadvancepay/searchDocumentNo', { document_no: document_no })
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
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchaseadvancepay');
  }

  addNewRecord() {
    this.title = "View Purchase Advance Payment";
    this.title = "Add Purchase Advance Payment";
    this.iconButtonService.addNewRecord('purchaseadvancepay', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Purchase Advance Payment";
    this.iconButtonService.previousRecord(this.model.id, 'purchaseadvancepay');
  }

  nextRecord() {
    this.title = "View Purchase Advance Payment";
    this.iconButtonService.nextRecord(this.model.id, 'purchaseadvancepay');
  }

  firstRecord() {
    this.title = "View Purchase Advance Payment";
    this.iconButtonService.firstRecord('purchaseadvancepay', this.model.id);
  }

  async lastRecord() {
    this.title = "View Purchase Advance Payment";
    await this.iconButtonService.lastRecord(this.model.id, 'purchaseadvancepay');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchaseadvancepay');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Advance Payment";
    await this.iconButtonService.duplicateRecord('purchaseadvancepay', this.model);
  }

  excelRecord() {

        this.iconButtonService.excelRecordPurchaseAdvancePay(this.model, 'purchaseadvancepay');


    //this.iconButtonService.excelRecord(this.model, 'purchaseadvancepay');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/purchase-invoice');
    this.iconButtonService.downloadPdf(this.model, 'purchase_advancepayment');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchaseadvancepay');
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


