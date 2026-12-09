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
import { EmployeesComponent } from 'src/app/masters/employees/employees.component';
import { FindindentComponent } from '../../indent/findindent/findindent.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { DecimalPipe } from '@angular/common';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';


import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { FindcostcenterComponent } from 'src/app/masters/costcenter/findcostcenter/findcostcenter.component';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'purchase-addenquiry',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './addenquiry.component.html',
  styleUrl: './addenquiry.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddenquiryComponent {
  @Input() modelType: any = 'Card';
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

  rowBtnConfig = [
    {
      name: 'Edit',
      class: 'btn-primary',
      //onclick: (item: any) => void()
    }
  ];
  suppliertableHeaders = [

    { key: 'code', display: 'Supplier Code' },
    { key: 'name', display: 'Supplier Name' },

  ];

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

  //private menuId = 43; // The ID for this menu
  public userPermissions: any = {};

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;

  fileUrl = DattaConfig.fileUrl;
  types = "purchase_enquiry";
  //title: any = "Add Purchase Enquiry";
  model: any = {
    id: '',
    status: 'Open',
    preferedBy: { last_name: '', first_name: '' },
    suppliers: [{ id: '', code: '', name: '' }],
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: ''
    }],
    attachment_list: []
  };
  itemsToDelete: any[] = [];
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
  type_list: any = [{ id: 'Direct', name: 'Direct' }, { id: 'Indent', name: 'Indent' },]
    ;

  purchase_type_list = [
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
  cost_center_list: any = [];
  uom_group_list: any = [];
  tax_group_list: any = [];
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  cost_center_id = 3;
  grandTotal: any;
  item_list: any;
  enableIndent: boolean = true;
  warehouse_list: any;
  dateError: string = '';
  is_disabled: boolean = false;
  userbranch_list: any;
  default_branch_id: any;
  login_user: any;
  default_tax_code: string;
  mrs_date = this.current_date.toISOString().slice(0, 10);
  cost_heads_list: any = [];
  costHeadInputs: any;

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
    //  public activeModal: NgbActiveModal,
    private alertService: AlertService,
    private loadingService: LoadingService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private contextMenuService: ContextmenuService,
    private exchangeRateService: ExchangeRateService,

  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('purchase') || '';
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit() {
    // this.initializeContextMenus();

    this.initializeSubscription();
    //this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.loadWarehouseData();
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
        this.model.round_off = this.formatNumber(this.model.round_off);
        this.model.total = this.formatNumber(this.model.total);
        this.model.freight = this.formatNumber(this.model.freight);
        this.initializeContextMenus();
      }
    });
  }

  initializeRouteParams() {
    this.route.params.subscribe((params) => {
      this.id = params['id'] || '';


      if (this.modelType === 'Card') {
        this.id ? this.setupEditMode(this.id) : this.setupAddMode();
      } else {
        this.setupViewMode();
      }
    });
  }

  setupAddMode() {
    //this.title = "Add Purchase Enquiry";
    this.btnName = "Save";
    this.editMode = true;
    this.is_disabled = false;

    this.getNextItem();
    this.model = this.getDefaultModel();
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    // this.title = "Edit Purchase Enquiry";
    this.btnName = "Update";
    this.editMode = true;
    // this.is_disabled = false;

    this.getItemData(itemId);
  }

  setupViewMode() {
    this.title = "View Purchase Enquiry";
    this.btnName = "Update";
    this.editMode = true;
    this.is_disabled = true;

    this.getItemData(this.itemId);
  }

  handleItemIdChange() {
    this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_enquiry', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_enquiry', this.model);
  }

  loadWarehouseData() {
    this.warehouseService.getLocationList().subscribe((data) => this.location_list = data);
    this.warehouseService.getStateList().subscribe((data) => this.state_list = data);
    this.warehouseService.getSalesempList().subscribe((data) => this.sales_emp_list = data);
  }

  getDefaultModel() {
    const currentDate = this.current_date.toISOString().slice(0, 10);

    return {
      id: '',
      location_id: 1,
      status: 'Open',
      type: 'Indent',
      //preferedBy: { last_name: '', first_name: '' },
      prefered_by: this.login_user.id,
      preferedBy: this.login_user || { last_name: '', first_name: '' },
      suppliers: [{ id: '', code: '', name: '' }],
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: ''
      }],
      attachment_list: [],
      document_date: currentDate,
      valid_until: currentDate,
      posting_date: currentDate,
      delivery_date: currentDate,
      //valid_until: this.addOneMonth(this.current_date),
      branch_id: this.default_branch_id,
    };
  }


  validateDates() {
    this.modalService.validateDates(this);
    // const document_date = new Date(this.model.document_date);
    // const validUntilDate = new Date(this.model.valid_until);
    // const today = new Date();

    // // Clear previous error
    // this.dateError = '';

    // // Check if the enquiry_date is in the future
    // if (validUntilDate < document_date) {
    //   this.dateError = 'Valid Until Date must be in the Document Date.';
    //   return;
    // }

    // // Check if the enquiry_date >= valid_until
    // if (this.model.valid_until && validUntilDate < document_date) {
    //   this.dateError =
    //     'Valid Until Date must be greater than or equal to the Document date.';
    // }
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
        remarks: ''
      });

      // Update the grand total
      this.updateGrandTotal();
    }
  }

  addSupplierInput(item: any) {
    const allItemsHaveIds = this.model.suppliers.every(item => item.supplier_id != '');
    if (allItemsHaveIds) {
      this.model.suppliers.push({
        id: '',
        supplier_id: '',
        code: '',
        name: '',

      });


    }
  }

  checkItemTypes(item: any): void {

    if (typeof item === 'string') {
      console.log('item_no is a string');
    }

    if (typeof item === 'number') {
      console.log('quantity is a number:', item);
    }


  }
  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list?.find(uom => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {

    if (item_id != "" && item_id != undefined) {
      const uom = this.item_list?.find(item => item.id === item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }

  onInputChange(event: any, index: number, field: string) {
    let value = event.target.value
    this.model.items[index][field] = value;

    console.log('items:', this.model.items);
    //this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
    if (field == "unit_price") {

    }
    else if (field == "discount_percent") {
      this.validateDiscount(this.model.items[index]);
      let discount_amount = this.calculateDiscountAmount(this.model.items[index]);
      //let sub_total = this.model.items[index].sub_total;
      this.model.items[index].discount = discount_amount;
      //this.model.items[index].total_after_discount = sub_total - discount_amount;
    }
    else if (field == "discount") {

      this.validateDiscount(this.model.items[index]);
      let discount_percent = this.calculateDiscountPercent(this.model.items[index]);

      this.model.items[index].discount_percent = discount_percent;
    }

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
    const uom = this.tax_group_list?.find(item => item.id == code);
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

    const supplierData = this.model.suppliers.filter(existingItem => existingItem.supplier_id && existingItem.supplier_id !== '');

    if (supplierData.length == 0) {
      this.alertService.showAlert("Warning!", `Supplier should not be left empty.`, "warning");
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
            this.model.enquiry_no = data.data;
          }
          else {
            this.model.invoice_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('purchaseenquiry/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.enquiry_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('purchaseenquiry/' + item_id)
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
          this.addSupplierInput('')
          this.is_disabled = this.model.status !== "Open";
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
          this.userbranch_list = dataList?.userbranch_list;
          // const defaultBranch = this.userbranch_list.find(item => item.is_default);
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

    this.apiService.post('purchaseenquiry/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPenquiryDataList(data.data);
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
  //   this.apiService.post('purchaseenquiry/update/' + itemId, model)
  //     .subscribe(
  //       data => {
  //         if (data.status == "success") {
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setPenquiryDataList(data.data);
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

    this.apiService.post('purchaseenquiry/update/' + itemId, updateData)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
            // Filter out deleted items from the model
            this.model.items = this.model.items.filter(item =>
              !item.is_deleted || !this.itemsToDelete.includes(item.id)
            );

            // Clear the deletion tracking array
            this.itemsToDelete = [];

            this.toastr.success(data.message, 'Success');
            this.masterService.setPenquiryDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating purchase enquiry:', error);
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
        this.model.vendor = item;
        this.model.vendor_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.getExchangeRate();
        // this.lead_time = item.lead_time;
        this.modalService.resetItems(this);
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        this.modalService.resetItems(this);
        modalRef.close();
      });
    }
    else if (type == "supplier") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "supplier_vendor";
      // if (type == "supplier")
      // {
      //   modalRef.componentInstance.method = "multiSelect";
      // }
      // else if(type == "multi_supplier")
      // {
      //   modalRef.componentInstance.method = "multipleSelect";
      // }
      modalRef.componentInstance.method = "multipleSelect";
      modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {

        this.model.suppliers = this.model.suppliers.filter(existingItem => existingItem.supplier_id && existingItem.supplier_id !== '');
        let close_flg = 0;
        let allItemsAdded = true; // Flag to track if all items are added
        selectedFilteredItems.forEach((item) => {
          const itemExists = this.model.suppliers.some(existingItem => existingItem.supplier_id === item.id);
          if (!itemExists) {
            // Push the item if it does not already exist
            const item_new = {
              supplier_id: item.id,
              code: item.code,
              name: item.name,
            }

            this.model.suppliers.push(item_new);
            close_flg = 1;
          } else {
            this.alertService.showAlert("Warning!", `Supplire Code ${item.code}, Name ${item.name} already exists.`, "warning");
            allItemsAdded = false; // Set flag to false if any item already exists
          }
        });

        // Call `addInput` only after all items are processed
        if (close_flg === 1 && allItemsAdded) {
          this.addSupplierInput('');

        }
      });
      // modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      //   // Check if warehouse with the same id already exists in selected_whse
      //   //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);

      //   this.model.suppliers[index].supplier_id = item.id;
      //   this.model.suppliers[index].code = item.code;
      //   this.model.suppliers[index].name = item.name;
      //   // this.contact_person_list = item.contactPersons;

      //   this.addSupplierInput('');
      //   modalRef.close();
      // });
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
    else if (type == "prefered_by") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.preferedBy = item;
        this.model.prefered_by = item.id;
        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    }
    else if (type == "items") {
      this.modalService.selectMultipleItems(this);
      // modalOptions = {
      //   // backdrop: 'static',
      //   keyboard: false,
      //   size: 'lg'
      // };
      // modalRef = this.mService.open(FinditemComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 3; //purchase item
      // modalRef.componentInstance.method = "multipleSelect";
      // modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {

      //   this.model.items = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');


      //   let close_flg = 0;

      //   let allItemsAdded = true; // Flag to track if all items are added

      //   selectedFilteredItems.forEach((item) => {
      //     const itemExists = this.model.items.some(existingItem => existingItem.item_id === item.id);

      //     if (!itemExists) {
      //       // Push the item if it does not already exist
      //       const item_new = {
      //         item_no: item.item_no,
      //         item_id: item.item_id,
      //         item_name: item.name,
      //         quantity: 1,
      //         unit_price: item.unit_price,
      //         uom_code: item.uom_group_id,
      //         tax_code: item.p_tax_group_id,
      //         discount: 0.00,
      //         remarks: ''
      //       }
      //       item_new['total'] = this.calculateTotal(item_new);
      //       this.model.items.push(item_new);
      //       close_flg = 1;
      //     } else {
      //       this.alertService.showAlert("Warning!", `Item No ${item.item_no}, Item name ${item.name} already exists.`, "warning");
      //       allItemsAdded = false; // Set flag to false if any item already exists
      //     }
      //   });

      //   // Call `addInput` only after all items are processed
      //   if (close_flg === 1 && allItemsAdded) {
      //     this.addInput('');
      //     this.updateGrandTotal();
      //   }

      // });
    }
    else if (type == "indent") {
      modalRef = this.mService.open(FindindentComponent, modalOptions);
      modalRef.componentInstance.indent_type = 'rfq'; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        console.log('selecteditem:', selecteditem);
        this.model.location_id = selecteditem[0].location_id;
        let selectedItemsIds = selecteditem.map((item: any) => item.id);
        this.getFindItemData(selectedItemsIds, 'indent')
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
    //this.router.navigateByUrl('purchase/enquiry');
    this.tabService.back('purchase/enquiry', this.tabId);
  }

  onchangeType(type) {
    if (type == "Indent")
      this.enableIndent = false;
    else
      this.enableIndent = true;

    this.modalService.resetItems(this);
  }

  getFindItemData(item_id: any, type: any) {
    let url = "";
    let intent_type = '';
    if (type == "enquiry") {
      // url = 'purchaseenquiry/'+item_id;
      url = 'purchaseenquiry';
    }
    else if (type == "indent") {
      url = 'purchaseindent';
      intent_type = "rfq";
    }
    else if (type == "quotation") {
      url = 'purchasequotation';
    }

    this.apiService.post(url, { item_id, intent_type })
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
          else if (type == "quotation") {
            delete res.quotaion_no;
            delete res.quotaion_date;
            document_no = parentData.quotaion_no;
          }
          else if (type == "indent") {
            document_no = parentData.indent_no;
          }
          this.model.branch_id = parentData.branch_id;
          this.model.narration = parentData.narration;
          this.model.mrs_no = parentData.mrs_no;
          this.model.mrs_date = parentData.mrs_date;
          if (parentData.bp_project) {
            this.model.bp_project = parentData.bp_project;
            this.model.project_code = parentData.bp_project.code;
            this.model.project_name = parentData.bp_project.name;

            this.model.bp_project_id = parentData.bp_project.id;
          }
          this.model.purchase_type = parentData.purchase_type;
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
            else if (type == 'indent') {
              item.base_id = item.indent_id;
              item.base_line_id = item.id;
            }
            item.base_type = type;
            item.id = '';
            item.total = this.calculateTotal(item);
            // item.cost_center_id = item?.cost_center_id;
            // item.cost_center_name = item?.cost_center_name;
            // item.cost_center_code = item?.cost_center_code;
          });
          let remarks = parentData.remarks;
          //this.model.items.forEach(item =>  item.quantity = 1);
          this.model.remarks = "Against on Purchase " + type + " " + document_no;
          // this.model.items.push({
          //   id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
          //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', enquiry_quantity: '', remarks: '', cost_center_id: ''
          // });
          this.updateGrandTotal();
          console.log("Final items:", this.model);
        }
      );
  }

  deleteSupplier(item: any, index: number): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this record?')
      .then((result) => {
        if (result.isConfirmed) {

          const supplier_id = item.id;

          if (supplier_id === "" || supplier_id === null || supplier_id === undefined) {
            // Remove the item from the array using splice
            this.model.suppliers.splice(index, 1);
            // Ensure change detection picks up the change
            this.model.suppliers = [...this.model.suppliers];
          } else {
            this.apiService.get('purchaseenquiry/deleteSupplier/' + supplier_id)
              .subscribe(
                data => {
                  // Optionally handle successful deletion here
                  console.log('Item successfully deleted:', data);
                  // Remove the item from the array
                  this.model.suppliers.splice(index, 1);
                  // Ensure change detection picks up the change
                  this.model.suppliers = [...this.model.suppliers];
                },
                error => {
                  // Handle error scenario
                  console.error('Error deleting suppliers:', error);
                }
              );
          }
        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });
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

          if (item_id === "" || item_id === null || item_id === undefined) {
            // Remove the item from the array using splice
            this.model.items.splice(index, 1);
            // Ensure change detection picks up the change
            this.model.items = [...this.model.items];
          } else if (item_id != "" && item_id != undefined) {
            this.apiService.get('purchaseenquiry/deleteItem/' + item_id)
              .subscribe(
                data => {
                  const response = data.data;
                  if (response.status == 'success') {
                    this.model.items.splice(index, 1);
                    this.model.items = [...this.model.items];
                    this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');

                  }
                  else {
                    this.alertService.showAlert('Warning!', response.message, 'error');
                  }
                }
              );
          }
          else if (item_id == undefined) {
            this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');

          }
          // Ensure change detection picks up the change
          // this.model.items = [...this.model.items];
          // this.updateGrandTotal();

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
        this.modalService.cancelEntry(this, "purchaseenquiry", this.model.id);

        break;
      case 'close':

        this.modalService.closeEntry(this, "purchaseenquiry", this.model.id);
        break;
      case 'viewReport':
        // Handle delete action
        this.viewReport();
        break;
      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap("purchase_enquiry", this.model.id, "purchase");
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
  //       this.modalService.cancelEntry(this, "purchaseenquiry", this.model.id);
  //       break;
  //     case 'openRelationshipMap':
  //       // Handle openRelationshipMap action
  //       this.modalService.openRelationshipMap("purchase_enquiry", this.model.id, "purchase");
  //       break;
  //     // Add more cases as needed
  //   }
  // }

  findRecord() {
    this.title = "View Purchase Enquiry";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchaseenquiry');
  }

  addNewRecord() {
    this.title = "View Purchase Enquiry";
    this.title = "Add Purchase Enquiry";
    this.iconButtonService.addNewRecord('purchaseenquiry', this, this.model.id);
    //this.router.navigateByUrl('purchase/enquiry/add');
  }

  previousRecord() {
    this.title = "View Purchase Enquiry";
    this.iconButtonService.previousRecord(this.model.id, 'purchaseenquiry');
  }

  nextRecord() {
    this.title = "View Purchase Enquiry";
    this.iconButtonService.nextRecord(this.model.id, 'purchaseenquiry');
  }

  firstRecord() {
    this.title = "View Purchase Enquiry";
    this.iconButtonService.firstRecord('purchaseenquiry', this.model.id);
  }

  async lastRecord() {
    this.title = "View Purchase Enquiry";
    await this.iconButtonService.lastRecord(this.model.id, 'purchaseenquiry');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchaseenquiry');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Enquiry";
    await this.iconButtonService.duplicateRecord('purchaseenquiry', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordPurchaseEnquiry(this.model, 'purchaseenquiry');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
    this.iconButtonService.downloadPdf(this.model, 'purchase_enquiry');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchaseenquiry');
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
          input.focus(); // Focus the input element after dismissing the alert
        });
    }
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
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

    this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.document_date)
      .subscribe(exchange_rate => {
        this.model.exchange_rate = exchange_rate;
      });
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
}
