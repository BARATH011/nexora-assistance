import { Component, ElementRef, EventEmitter, Input, Output, SimpleChanges, QueryList, ViewChild, ViewChildren, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { TabService } from 'src/app/_services/tab.service';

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
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';

import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { Subscription } from 'rxjs';
import { AlertService } from 'src/app/_services/alert.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FindbomComponent } from '../../bill-of-materials/findbom/findbom.component';
import { FindBomitemsComponent } from '../../bill-of-materials/find-bomitems/find-bomitems.component';
import { FindOpertaionComponent } from 'src/app/masters/operations/find-opertaion/find-opertaion.component';
import { FindorderComponent } from 'src/app/sales/orders/findorder/findorder.component';
import { FindSalesOrderComponent } from 'src/app/sales/orders/find-sales-order/find-sales-order.component';
import { FindWoComponent } from '../../workorder/find-wo/find-wo.component';
import { FindShiftComponent } from 'src/app/masters/shift/find-shift/find-shift.component';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';


@Component({
  selector: 'app-add-wip',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-wip.component.html',
  styleUrl: './add-wip.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddWipComponent {



  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions = [
    // { label: 'Edit', action: 'edit' },
    // { label: 'Relationship-Map', action: "openRelationshipMap" },
    //  { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
    //  { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },
    { label: 'Delete', action: 'delete' }
  ];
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
    price_list: any = [];
    bom_type_list: any = [
      { id: 'Assembly', name: 'Assembly' },
      { id: 'Production', name: 'Production' }
    ];
    fileUrl = DattaConfig.fileUrl;

    types = "work_order";
    // title: any = "Add Bill of Materials";
    model: any = {
      order_for: 'Production',
      item_no: '',
      location_id : 1,
      transfer_type: "Regular",filter_by: "Single WO",
      item_description: '',
      uom_group: '',
      status: 'Planned',
      product:{name:''},
      owner: { last_name: '', first_name: '' },
      items: [],
      routings: [],
      scrap: [
        { item_no: '', item_name: '', uom_code: '', warehouse_id: '', quantity: 0, remarks: '' }
      ],
      byproduct: [
        { item_no: '', item_name: '', uom_code: '', quantity: 0, remarks: '' }
      ],

    // items: [{
    //   id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
    //   discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
    // }]
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() itemId: any = { id: '' };
  @Input() state: any;
  // @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @Input() id: string = '';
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
  //id: any;
  contact_person_list: any;
  grandTotal: any;
  item_list: any;
  // status_list: any = [
  //   { id: 1, name: 'Open' },
  //   { id: 2, name: 'Closed' }
  // ];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  transfer_type_list: any = ['Regular', 'Rework'];
  filterby_list: any = ['Single WO', 'Multiple WO'];
  print_source_list: any = [];
  status_list: any = ['Draft']
  //iconButtonConfig: { name: string; action: string }[];
  formChanged: any = false;
  chartaccount_list: any;

  public userPermissions: any = {};
  table_type: any;
  table_index: any;

  is_disabled: boolean = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: any;

  login_user: any;
  disableCompany: boolean;
  default_tax_code: string;
  pagetitle: 'WIP';
  today = new Date();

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
    private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    private tabService: TabService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private userAccessService: UserAccessService,
    private userService: UsersService,
    private cdr: ChangeDetectorRef,
  ) {

    this.default_tax_code = this.tabService.getDefaultTaxCode();
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
  }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.pagetitle = this.userPermissions.title;

    if (!this.model.document_date) {

      const today = new Date();
      this.model.document_date = today.toISOString().split('T')[0];
    }

    if (!this.model.prod_date) {
      const today = new Date();
      this.model.prod_date = today.toISOString().split('T')[0];
    }
    this.initializeContextMenus();
    this.initializeSubscription();
    // this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.fetchDropdownData();
  }

  ngOnChanges(changes: SimpleChanges) {
   // alert(changes['itemId'])
    if (changes['itemId'] || changes['itemId'] == undefined) {
      //this.handleItemIdChange()
      if (this.itemId != 0) this.setupEditMode(this.itemId)
    }

  }

  handleItemIdChange() {
    this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  initializeContextMenus() {
    // this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('purchase_order');
    // this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('purchase_order');
  }

  initializeSubscription() {

    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.disableCompany = false;
        this.is_disabled = this.model.status == "Closed";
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
  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }
  checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    // If an alert is already visible, return early to avoid recursion
    if (item.quantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => {
          input.focus(); // Focus the input element after dismissing the alert
        });
    }
    // else {

    //   if (item.quantity > item.quotation_quantity) {
    //     this.alertService.showAlert('Warning', 'Quantity should not greater than open Quantity.', 'info')
    //       .then(() => {
    //         input.focus(); // Focus the input element after dismissing the alert
    //       });
    //     return;
    //   }
    // }
  }
  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }
  setupAddMode() {
    //  this.title = `Add ${this.pagetitle}`;
    this.btnName = "Save";
    this.getNextItem();
    this.status_list = ['Planned']
    // let invoice_date = this.current_date.toISOString().slice(0, 10);
    // this.model.invoice_date = invoice_date;
    // // this.model.posting_date = this.addOneMonth(this.current_date);
    // this.model.posting_date = invoice_date;
    // this.title = "Add Purchase Order";
    // this.btnName = "Save";
    // this.editMode = true;
    // this.disableCompany = false;
    this.initializeNewModel();
    // this.getNextItem();

  }

  setupEditMode(id: any) {
    // this.title = `Edit WIP`;
    // this.title = "Edit Purchase Order";
    // this.editMode = true;
    // this.disableCompany = true;
    // this.btnName = "Update";
    // this.getItemData(id);
    //this.status_list = ['Planned', 'Released', 'Closed']
    //  this.title = "Edit Bill of Materials";
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(id);
    // setTimeout(() => {
    //   this.selectCountry(this.model.country_id);
    // }, 2000);
  }

  initializeNewModel() {
    this.model = {
      id: '',
      location_id: 1,
      order_for: 'Production',
      transfer_type: 'Regular',
      filter_by: "Single WO",
      status: 'Planned',
      prepared_by: this.login_user.id,
      preparedBy: this.login_user || { last_name: '', first_name: '' },
      product: { name: '' },
      items: [],
      routings: [],
      scrap: [{ item_no: '', item_name: '', uom_code: '', warehouse_id: '', quantity: 0, remarks: '' }],
      byproduct: [{ item_no: '', item_name: '', uom_code: '', quantity: 0, remarks: '' }],
    };
    this.is_disabled = false;
    const order_date = this.current_date.toISOString().slice(0, 10);
    this.model.document_date = order_date;
    this.model.prod_date = order_date;
    //this.model.valid_until = this.addOneMonth(this.current_date);
  }

  fetchDropdownData() {
    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe(dataList => this.location_list = dataList);
    this.warehouseService.getStateList().subscribe(dataList => this.state_list = dataList);
    this.warehouseService.getSalesempList().subscribe(dataList => this.sales_emp_list = dataList);
  }


  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        item_no: '',
        quantity: '',
        unit_price: '',
        cog_distr_rule: '',
        discount: '',
        distr_rule: '',
        tax_code: '',
        total: '',
        uom_code: ''
      });

      // Update the grand total
      this.updateGrandTotal();
    }
  }


  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    // this.updateGrandTotal();
    // if (field == "quantity") {
    //   let order_quantity = this.model.items[index]['order_quantity'];
    //   if (val >= order_quantity) {
    //     this.model.items[index]['order_status'] = 2;
    //   }
    //   else if (val < order_quantity) {
    //     this.model.items[index]['order_status'] = 1;
    //   }
    // }
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }



  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    console.log('items:', value);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
  }

  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.unit_price) || 0;
    const discount = parseFloat(item.discount) || 0;
    const tax_rate = parseFloat(item.tax_rate) || 0;
    let sub_total_amount = (quantity * unit_price);
    const tax_amount = sub_total_amount * tax_rate / 100;
    item.tax_amount = tax_amount;
    let total_amount = sub_total_amount - discount;
    return total_amount;
  }

  updateTotal(): void {

    let total_bom_qty = this.model.items.reduce((sum, item) => {
      const itemTotal = parseFloat(item.quantity) || 0;
      console.log(`Item total: ${itemTotal}`);
      return sum + itemTotal;
    }, 0);
    this.model.total_bom_qty = total_bom_qty;

    //  let total_plan_qty = this.model.items.reduce((sum, item) => {
    //   const itemTotal = parseFloat(item.plan_qty) || 0;
    //   console.log(`plan_qty total: ${itemTotal}`);
    //   return sum + itemTotal;
    // }, 0);

    // this.model.make_order_qty  = total_plan_qty;
  }

  updateGrandTotal(): void {
    let sub_total = this.model.items.reduce((sum, item) => {
      const itemTotal = parseFloat(item.total) || 0;
      console.log(`Item total: ${itemTotal}`);
      return sum + itemTotal;
    }, 0);
    console.log(this.model);

    let tax_amount = this.model.items.reduce((sum, item) => {
      const taxTotal = parseFloat(item.tax_amount) || 0;
      console.log(`Item total: ${taxTotal}`);
      return sum + taxTotal;
    }, 0);


    let round_off = parseFloat(this.model.round_off) || 0;
    let discount_percent = parseFloat(this.model.discount_percent) || 0;
    let discount = sub_total * (discount_percent / 100);
    let grandTotal = sub_total - discount + tax_amount - round_off;
    this.model.sub_total = this.formatNumber(sub_total);
    this.model.tax = this.formatNumber(tax_amount);
    this.model.discount = this.formatNumber(discount);
    this.model.total = this.formatNumber(grandTotal);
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
    // let alert_flg = 0;
    // let make_order_qty = this.model.order_details.forEach((item) => {
    //   if (item.planned_qty == "") {
    //     alert_flg = 1;

    //   }

    // });

    // if (alert_flg) {
    //   this.alertService.showAlert("Warning!", "Please enter Planned Qty.", "warning");
    //   return;
    // }


    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  getNextItem() {
    this.apiService.get('workinprogress/getNextItem')
      .subscribe(
        data => {
          this.model.wip_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('workinprogress/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
          this.updateTotal();
          // this.model.items.push({
          //   id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
          //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
          // });
        }
      );
  }

  getWOItemData(wo_id: any, operation_id: any) {
    //alert(wo_id)
    // alert(operation_id)
    //alert(wo_id)


    this.apiService.get('workorder/getByWorkorderId_new/' + wo_id + '/' + operation_id)
      .subscribe(
        data => {

          this.model.items = data.data.items;
          this.model.routings = data.data.routings;


          //this.model.routings = data.data;
          // this.model.routings = data.data;
          // this.model.sub_total = this.formatNumber(this.model.sub_total);
          // this.model.discount = this.formatNumber(this.model.discount);
          // this.model.tax = this.formatNumber(this.model.tax);
          // this.model.round_off = this.formatNumber(this.model.round_off);
          // this.model.total = this.formatNumber(this.model.total);
          // this.updateTotal();
          // this.model.items.push({
          //   id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
          //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
          // });
        }
      );
  }

  preventOverInput(event: KeyboardEvent, item: any, target: EventTarget | null): void {
    const input = target as HTMLInputElement;
    const allowedKeys = ['Backspace', 'ArrowLeft', 'ArrowRight', 'Tab', 'Delete'];
    const inputChar = event.key;

    if (allowedKeys.includes(inputChar)) return;

    const currentValue = input.value ?? '';
    const nextValue = currentValue + inputChar;
    const parsedNextValue = parseFloat(nextValue);

    const balance_qty = parseFloat(item.balance_qty);
    if (!isNaN(balance_qty) && parsedNextValue > balance_qty) {
      this.alertService
        .showAlert("Warning!", `Produce Qty must be <= Balance Qty.`, "warning")
        .then(() => {
          // Clear input after alert confirmation
          input.value = '';
          item.produce_qty = null; // Optional: also clear the bound model value if needed
        });
      event.preventDefault();
      return;
    }



  }
  syncProduceQty(routingItem: any): void {
    if (!routingItem || !routingItem.process_id) return;


    // 1. Clear the fields in model.routings (same object being edited)
    routingItem.accept_qty = null;
    routingItem.reject_qty = null;
    routingItem.rework_qty = null;


    const matchedItems = this.model.items.filter(
      (item: any) => item.process_id === routingItem.process_id
    );

    matchedItems.forEach((item: any) => {
      // Sync OPP_produce_qty
      item.OPP_produce_qty = routingItem.produce_qty;

      // Recalculate consumed_qty
      const base_qty = parseFloat(item.base_qty) || 0;
      const oppQty = parseFloat(item.OPP_produce_qty) || 0;
      item.consumed_qty = base_qty * oppQty;

      // // Only clear if values exist
      // if (item.accept_qty || item.reject_qty || item.rework_qty) {
      //   item.accept_qty = null;
      //   item.reject_qty = null;
      //   item.rework_qty = null;
      // }
    });

    // Trigger view update
    this.cdr.detectChanges();
  }




  allowNumbersWithDecimal(event: KeyboardEvent, item: any): boolean {
    const inputChar = event.key;
    const currentValue = (event.target as HTMLInputElement).value;

    // Allow digits
    if (/\d/.test(inputChar)) {
      return true;
    }

    // Allow one dot (.) if it’s not already present
    if (inputChar === '.' && !currentValue.includes('.')) {
      return true;
    }

    // Prevent all other keys
    event.preventDefault();
    return false;
  }
  validateQty(item: any, fieldName: string): void {
    const produceQty = parseFloat(item.produce_qty);

    // 1. Require valid and positive produceQty
    if (isNaN(produceQty) || produceQty <= 0) {
      this.alertService.showAlert(
        "Warning!",
        "Please enter Produce Qty first.",
        "warning"
      ).then(() => {
        item[fieldName] = null;
      });
      return;
    }

    // 2. Parse and validate individual fields
    const acceptQty = parseFloat(item.accept_qty);
    const rejectQty = parseFloat(item.reject_qty);
    const reworkQty = parseFloat(item.rework_qty);

    const hasAllFields =
      !isNaN(acceptQty) && acceptQty > 0 &&
      !isNaN(rejectQty) && rejectQty > 0 &&
      !isNaN(reworkQty) && reworkQty > 0;

    if (!hasAllFields) {
      return; // Wait until all 3 values are entered and greater than 0
    }

    // 3. Validate the sum
    const total = acceptQty + rejectQty + reworkQty;
    const epsilon = 0.0001;
    //alert(produceQty)
    //alert(total)
    // if (Math.abs(total - produceQty) > epsilon) {
    if (total !== produceQty) {
      this.alertService.showAlert(
        "Warning!",
        "Accept, Reject, and Rework Qty must exactly match the Produce Qty.",
        "warning"
      ).then(() => {
        item[fieldName] = null; // Only clear the recently edited field
      });
    }
  }





  preventOverInput_add(event: KeyboardEvent, item: any, target: EventTarget | null): void {
    const input = target as HTMLInputElement;
    const allowedKeys = ['Backspace', 'ArrowLeft', 'ArrowRight', 'Tab', 'Delete', '.', 'Home', 'End'];
    const inputChar = event.key;

    if (allowedKeys.includes(inputChar)) return;

    const currentField = input.name?.split('_')[0]; // get field like accept_qty, reject_qty etc.
    const currentValue = input.value ?? '';
    const nextValue = currentValue + inputChar;
    const parsedNextValue = parseFloat(nextValue);

    const produceQty = parseFloat(item.produce_qty) || 0;
    const acceptQty = parseFloat(item.accept_qty) || 0;
    const rejectQty = parseFloat(item.reject_qty) || 0;
    const reworkQty = parseFloat(item.rework_qty) || 0;

    // If produce_qty is not entered
    if (produceQty === 0) {
      this.alertService
        .showAlert("Warning!", "Please enter Produce Qty first.", "warning")
        .then(() => {
          input.value = '';
          if (currentField) item[currentField] = null;
        });
      event.preventDefault();
      return;
    }

    // Predict total after adding this key
    let predictedTotal = acceptQty + rejectQty + reworkQty;

    // Add typed value to the current field
    switch (currentField) {
      case 'accept_qty':
        predictedTotal = parsedNextValue + rejectQty + reworkQty;
        break;
      case 'reject_qty':
        predictedTotal = acceptQty + parsedNextValue + reworkQty;
        break;
      case 'rework_qty':
        predictedTotal = acceptQty + rejectQty + parsedNextValue;
        break;
    }
    alert(predictedTotal)
    // alert(produceQty)
    // If total exceeds produce_qty, block input
    if (predictedTotal > produceQty) {
      this.alertService
        .showAlert("Warning!", "Sum of Accept, Reject, and Rework Qty must not exceed Produce Qty.", "warning")
        .then(() => {
          input.value = '';
          if (currentField) item[currentField] = null;
        });
      event.preventDefault();
    }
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
        });
  }

  selectCountry(country_id: any) {

    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;

      }
    }
  }

  onModelChange(value: string): void {
    console.log('Model changed:', value);
    // this.formChanged = true;
  }

  saveItem(model: any) {

    this.apiService.post('workinprogress/add', model)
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
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('workinprogress/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  calculteRejectQty() {
    let order_qty = 0;
    if (this.model.is_make_order == true) {
      order_qty = this.model.order_details.reduce((sum, item) => {
        const itemTotal = parseFloat(item.planned_qty) || 0;
        console.log(`Item total: ${itemTotal}`);
        return sum + itemTotal;
      }, 0);
      this.model.make_order_qty = order_qty;
    }
    else if (this.model.is_make_stock == true) {
      order_qty = parseFloat(this.model.make_stock_qty) || 0;

    }
    else if (this.model.is_forecasts == true) {
      order_qty = parseFloat(this.model.forecasts) || 0;

    }
    else if (this.model.is_min_stock == true) {
      order_qty = parseFloat(this.model.min_stock) || 0;
    }



    let rejection_qty = 0;
    if (this.model.incl_rejection_norms) {
      const rejection_percent = parseFloat(this.model.rejection_percent) || 0;
      rejection_qty = order_qty * (rejection_percent / 100);
    }
    else {
      this.model.rejection_percent = "";
    }
    this.model.rejection_qty = this.formatNumber(rejection_qty);
    let total_order_qty = order_qty + rejection_qty;
    this.model.total_order_qty = total_order_qty;

    this.calculateBaseQty();
  }

  calculateTotalQty() {

  }

  calculateBaseQty() {
    const total_order_qty = parseFloat(this.model.total_order_qty);
    let make_order_qty = this.model.items.forEach((item) => {
      const bom_qty = parseFloat(item.quantity) || 0;
      item.base_qty = bom_qty * total_order_qty;
    });
  }

  calculateRemainingQty(item: any): void {
    const quantity = parseFloat(item.quantity) || 0;
    const planned_qty = parseFloat(item.planned_qty) || 0;

    if (quantity < planned_qty) {
      this.alertService.showAlert("Warning!", "Please enter Planned Qty is less than or equal to Order Qty.", "warning");
      item.planned_qty = '';
      return;
    }

    let remaining_qty = (quantity - planned_qty);
    item.remaining_qty = remaining_qty;



    this.calculteRejectQty();
  }

  onCheckboxChange(selected: string): void {

    if (selected === 'order') {
      this.model.is_make_order = true;
      this.model.is_make_stock = false;
      this.model.is_forecasts = false;
      this.model.is_min_stock = false;

    } else if (selected === 'stock') {
      this.model.is_make_order = false;
      this.model.is_make_stock = true;
      this.model.is_forecasts = false;
      this.model.is_min_stock = false;


    }
    else if (selected === 'forecasts') {
      this.model.is_make_order = false;
      this.model.is_make_stock = false;
      this.model.is_forecasts = true;
      this.model.is_min_stock = false;


    }
    else if (selected === 'min_stock') {
      this.model.is_make_order = false;
      this.model.is_make_stock = false;
      this.model.is_forecasts = false;
      this.model.is_min_stock = true;


    }
    this.calculteRejectQty();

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
    if (type == "bomitems") {

      if (this.model.order_for == "" || this.model.order_for == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Order Type.", "warning");
        return;
      }
      if (this.model.order_for == "Assembly" || this.model.order_for == "Production") {
        modalRef = this.mService.open(FindBomitemsComponent, modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
        modalRef.componentInstance.item_listed = this.model.order_for;
        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          // Check if warehouse with the same id already exists in selected_whse
          //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
          this.model.bom = item;
          this.model.item_no = item.item_no;
          this.model.item_id = item.id;
          this.model.item_description = item.item_description;
          this.model.uom_group = item.uom_group_id;
          this.model.total_bom_qty = item.qty;
          //this.model.items.push(...item.bom_items)
          //this.model.routings.push(...item.routing);
          this.model.items = item.bom_items;
          this.model.routings = item.routing;
          modalRef.close();
        });
      }
      else if (this.model.order_for == 'Special') {
        modalRef = this.mService.open(FinditemComponent, modalOptions);
        modalRef.componentInstance.item_listed = 2; //sales item
        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          // Check if warehouse with the same id already exists in selected_whse
          //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
          this.model.bom = item;
          this.model.item_no = item.item_no;
          this.model.item_id = item.id;
          this.model.item_description = item.item_description;
          this.model.uom_group = item.uom_group_id;
          this.model.total_bom_qty = item.qty;
          //this.model.items.push(...item.bom_items)
          //this.model.routings.push(...item.routing);
          this.model.items = [{ id: '', item_id: '' }];
          this.model.routings = item.routing;


          modalRef.close();
        });
      }
    }
    else if (type == "operations") {
      modalRef = this.mService.open(FindOpertaionComponent, modalOptions);
      modalRef.componentInstance.item_listed = this.model.wo_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        this.model.operations = item;
        this.model.operation_id = item.id;

        const woId = this.model.wo_id || 0;
        const operationId = this.model.operation_id || 0;
        this.getWOItemData(woId, operationId);



        modalRef.close();
      });
    }
    else if (type == "workorder") {
      //alert(1)
      const modalRef = this.mService.open(FindWoComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;

      modalRef.componentInstance.item_listed = '';//this.model.operation_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        this.model.workorder = item;
        this.model.wo_id = item.id;
        let WODate = item.WODate.slice(0, 10);
        this.model.wo_date = WODate;
        this.model.product_id = item.product_id;
        this.model.product_code = item.product_code;
        this.model.product_name = item.product_name;
        //alert(this.model.wo_id)
        //
        const woId = this.model.wo_id || 0;
        const operationId = this.model.operation_id || 0;
        this.getWOItemData(woId, operationId);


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
        this.model.project = item;
        this.model.project_id = item.id;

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

      this.modalService.selectMultipleItems_scrap(this);


      // alert(1)
      // modalOptions = {
      //   // backdrop: 'static',
      //   keyboard: false,
      //   size: 'lg'
      // };
      // modalRef = this.mService.open(FinditemComponent, modalOptions);
      // modalRef.componentInstance.item_listed = null; //sales item
      // modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      //   // Check if warehouse with the same id already exists in selected_whse
      //   //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      //   this.model.items[index].item_no = item.item_no;
      //   this.model.items[index].item_id = item.id;
      //   this.model.items[index].item_name = item.name;
      //   this.model.items[index].quantity = 1;
      //   this.model.items[index].unit_price = item.unit_price;
      //   this.model.items[index].uom_code = item.uom_code;
      //  // this.model.items[index].discount = 0.00;
      //   this.model.items[index].item_no = item.item_no;
      //  // this.model.items[index].base = item.item_no;
      //   //this.model.items[index].total = this.calculateTotal(this.model.items[index]);

      //   this.calculteRejectQty();

      //   this.addInput('');

      //   modalRef.close();
      // });
    }
    else if (type == "items_byproduct") {

      this.modalService.selectMultipleItems_byproduct(this);
    }
    else if (type == "orders") {

      //alert(this.model.item_id)
      if (this.model.item_id == "" || this.model.item_id == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Item No.", "warning");
        return;
      }
      modalRef = this.mService.open(FindSalesOrderComponent, modalOptions);
      modalRef.componentInstance.item_id = this.model.item_id;
      modalRef.componentInstance.method = "WorkOrder";
      modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        // this.getFindItemData(item, 'orders')
        console.log("orderitem:", selectedFilteredItems)
        //this.model.order_details.push(...selectedFilteredItems);

        let close_flg = 0;
        selectedFilteredItems.forEach((item) => {
          const itemExists = this.model.order_details.some(existingItem => existingItem.order_no === item.order_no && existingItem.item_id === item.item_id);

          if (!itemExists) {
            // Push the item if it does not already exist
            this.model.order_details.push(item);
            close_flg = 1;
          } else {
            //alert(`Item with WO Item id ${item.wo_line_id} already exists.`);
            this.alertService.showAlert("Warning!", `Item with Sales order Item id ${item.item_id} already exists.`, "warning");
            return;
          }
        });

        if (close_flg == 1)
          modalRef.close();

      });
    }
    else if (type == "shift") {
      modalRef = this.mService.open(FindShiftComponent, modalOptions);

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log("shiftitem:", item)
        this.model.shift = item;
        this.model.shift_id = item.id;

      });
    }
    else if (type == "product") {

      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 2; //sales item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log("item:", item);
        this.model.product = item;
        this.model.product_id = item.id;
        this.model.product_name = item.name;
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

    else if (type == "prepared_by" || type == "buyer" || type == "approved_by") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (type == "prepared_by") {
          this.model.preparedBy = item;
          this.model.prepared_by = item.id;
        }
        else if (type == "buyer") {
          this.model.buyer = item;
          this.model.sales_emp_id = item.id;
        }
        else if (type == "approved_by") {
          this.model.approvedBy = item;
          this.model.approved_by = item.id;
        }
        modalRef.close();
      });
    }
    // else if(type =="emp_status")
    // {
    //   modalRef = this.mService.open(EmpstatusComponent, modalOptions);
    // }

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
    const defaultContact = this.model.customer.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }
  back() {
    this.tabService.back('productions/wip', this.tabId);
    //this.router.navigateByUrl('productions/wip');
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
    else if (type == "delivery") {
      url = 'salesdelivery';
    }

    this.apiService.post(url, item_id)
      .subscribe(
        data => {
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


          //   this.model = { ...this.model, ...res };
          this.model.items = res;
          this.model.items.forEach(item => {
            item.base_type = "Delivery";
            item.base_id = item.delivery_id;
            item.base_line_id = item.id;
            item.id = '';
            item.quantity = 1;
          });
          //this.model.items.forEach(item =>  item.quantity = 1);
          this.model.remarks = "Based on Sales " + type + " " + item_id + ".\n";
          this.model.items.push({
            id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
            discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', order_quantity: ''
          });
          console.log("Final items:", this.model);
        }
      );
  }



  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list.find(uom => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {
    const uom = this.item_list.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }
  getStatus(status: any): string {

    const uom = this.status_list.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  toggleOrderSelected(event: any, item: any) {

    this.model.order_details.forEach(warehouse => {
      warehouse.is_selected = false;
    });
    item.is_selected = true; // Update item.is_selected with the new checkbox value

  }

  onRightClick(event: MouseEvent, item: any, table_type: any, index: any): void {
    event.preventDefault();
    // console.log("right click")
    this.table_type = table_type;
    this.table_index = index;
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
    // Add more actions here
  };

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

        this.deleteItem(item, this.table_index, this.table_type);


        break;

      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap("purchase_invoice", this.model.id, "purchase");
        break;
      // Add more cases as needed
    }
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("sales_invoice", this.model.id, "sales");
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
  }


  deleteItem(item: any, index: number, table_type: any): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this record?')
      .then((result) => {
        if (result.isConfirmed) {

          const item_id = item.id;
          let url_str: any;
          if (table_type == "order_details") {
            url_str = 'wo/deleteItem/' + item_id;
            this.model.order_details.splice(index, 1);
          }

          if (item_id != "" && item_id != undefined) {
            this.apiService.get(url_str)
              .subscribe(
                data => {
                  const response = data.data;
                  if (response.status == 'success') {
                    this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
                    this.calculteRejectQty();
                  }
                  else {
                    this.alertService.showAlert('Warning!', response.message, 'error');
                  }
                }
              );
          }
          else if (item_id == undefined) {
            this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
            this.calculteRejectQty();
          }
          // Ensure change detection picks up the change
          // this.model.items = [...this.model.items];
          // this.updateGrandTotal();

        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });




  }


  findRecord() {
    this.title = "View Work In Progress";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'workinprogress');
  }

  addNewRecord() {

    this.title = "Add Work In Progress";
    this.iconButtonService.addNewRecord('workinprogress');
  }

  previousRecord() {
    this.title = "View Work In Progress";
    this.iconButtonService.previousRecord(this.findNo, 'workinprogress');
  }

  nextRecord() {
    this.title = "View Work In Progress";
    this.iconButtonService.nextRecord(this.findNo, 'workinprogress');
  }

  firstRecord() {
    this.title = "View Work In Progress";
    this.iconButtonService.firstRecord('workinprogress');
  }

  async lastRecord() {
    this.title = "View Work In Progress";
    await this.iconButtonService.lastRecord(this.findNo, 'workinprogress');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'workinprogress');
  }

  async duplicateRecord() {
    this.title = "Add Work In Progress";
    await this.iconButtonService.duplicateRecord('workinprogress', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'workinprogress');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'workinprogress');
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

  //   deleteItem(item: any, index: number): void {
  //     this.alertService.showConfirm('Are you sure?', 'Do you want to delete this record?')
  //       .then((result) => {
  //         if (result.isConfirmed) {
  //           const item_id = item.id;
  //           this.model.items.splice(index, 1);
  //           // Ensure change detection picks up the change
  //           this.model.items = [...this.model.items];
  //           this.updateGrandTotal();
  //           this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
  //         } else if (result.isDismissed) {
  //           // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
  //         }
  //       });

  // }

  get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model.items.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }


}

