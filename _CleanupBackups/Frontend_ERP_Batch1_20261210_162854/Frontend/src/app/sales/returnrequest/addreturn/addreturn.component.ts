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
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { FinddeliveryComponent } from '../../delivery/finddelivery/finddelivery.component';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddreasonComponent } from 'src/app/masters/reasons/addreason/addreason.component';



@Component({
  selector: 'sales-addreturn',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './addreturn.component.html',
  styleUrl: './addreturn.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddreturnComponent {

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
  reason_list: any = [];
  fileUrl = DattaConfig.fileUrl;
  types = "sales_returnrequest";
  //title: any = "Add Sales Return Request";
  model: any = {
    status: 'Open',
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
   itemsToDelete: any[] = [];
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
  //private menuId = 39; // The ID for this menu
  public userPermissions: any = {};
  default_tax_code: string;
  login_user: any;
  cost_heads_list: any = [];
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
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
      private loadingService: LoadingService,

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
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales');
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
  }


  ngOnInit() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('sales_return');
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('sales_return');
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
    // this.title = "Add Return Request";
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;

    this.model = {
      status: 'Open',
      //sales_emp_id: this.login_user.id,
      branch_id: this.default_branch_id,
      //buyer: this.login_user || { last_name: '', first_name: '' },
      //owner: { last_name: '', first_name: '' },
      currency_type: 'BP Currency',
      owner_id: this.login_user.id,
      owner: this.login_user || { last_name: '', first_name: '' },
      items: [{
        id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
      }]
    };
    let return_date = this.current_date.toISOString().slice(0, 10);
    this.model.return_date = return_date;
    // this.model.posting_date = this.addOneMonth(this.current_date);
    this.model.posting_date = return_date;
  }

  setupEditMode(itemId) {
    //this.title = "Edit Return Request";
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
        remarks: ''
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
    this.updateGrandTotal();
    if (field == "quantity") {
      let order_quantity = this.model.items[index]['order_quantity'];
      if (val >= order_quantity) {
        this.model.items[index]['order_status'] = 2;
      }
      else if (val < order_quantity) {
        this.model.items[index]['order_status'] = 1;
      }
    }  else if (field == "discount_percent") {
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


  this.updateGrandTotal();
}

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



onchangeTaxcode(value: any, index: number, field: string) {
  console.log('Tax code changed to:', value);
  this.model.items[index]['tax_rate'] = this.getTaxRate(value);


  this.calculateLineTotals(index, true);
}

calculateTotal(item: any): number {

  return item.total || 0;
}
  updateGrandTotal(): void {
    //this.modalService.updateGrandTotal(this);
    this.modalService.updatePurchaseGrandTotal(this);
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
            this.model.return_no = data.data;
          }
          else {
            this.model.return_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('salesreturnrequest/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.return_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('salesreturnrequest/' + item_id)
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
      initializeContextMenus() {

    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_return', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_return', this.model);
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

    this.apiService.post('salesreturnrequest/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setSreturnDataList(data.data);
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
  //   this.apiService.post('salesreturnrequest/update/' + itemId, model)
  //     .subscribe(
  //       data => {
  //         if (data.status == "success") {
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setSreturnDataList(data.data);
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

    this.apiService.post('salesreturnrequest/update/' + itemId, updateData)
        .subscribe({
            next: (data) => {
                if (data.status == "success") {

                    this.model.items = this.model.items.filter(item =>
                        !item.is_deleted || !this.itemsToDelete.includes(item.id)
                    );


                    this.itemsToDelete = [];

                    this.toastr.success(data.message, 'Success');
                    this.masterService.setSreturnDataList(data.data);
                    this.back();
                } else {
                    this.toastr.error(data.message, 'Error');
                }
            },
            error: (error) => {
                console.error('Error updating sales return request:', error);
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
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'orders')
      });
    }
    else if (type == "delivery") {
      modalRef = this.mService.open(FinddeliveryComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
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
    //this.router.navigateByUrl('sales/returnrequest');
    this.tabService.back('sales/returnrequest', this.tabId);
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
          let parentData = data.parentData;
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
          else if (type == "delivery") {
            document_no = parentData.delivery_no;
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
          this.model.freight_tax_amount = parentData.freight_tax_amount;
          //   this.model = { ...this.model, ...res };
          this.model.items = res;
          this.model.items.forEach(item => {
            if (type == "orders") {
              item.base_type = "Orders";
              item.base_id = item.order_id;
            }
            else if (type == "delivery") {
              item.base_type = "Delivery";
              item.base_id = item.delivery_id;
            }
            item.base_line_id = item.id;
            item.id = '';
            item.quantity = 1;
            item.item_id = item.item_id;
            item.unit_price = item.unit_price;
            item.tax_code = item.tax_code || this.default_tax_code;
            item.tax_rate = this.getTaxRate(item.tax_code || this.default_tax_code);
            item.tax_amount = this.modalService.calculateTaxTotal(item);
            // item.quantity = 1;
            item.total = this.calculateTotal(item);
          });
          //this.model.items.forEach(item =>  item.quantity = 1);
          this.model.remarks = "Based on Sales " + type + " " + document_no + ".\n";
          // this.model.items.push({
          //   id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
          //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', order_quantity: ''
          // });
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
  //alert('Action clicked: ' + option.action); // ✅ DEBUG (remove later)

  const action = this.actionMap[option.action];

  if (action) {
    action(item);
  } else {
    console.error(`Action '${option.action}' is not defined in the action map`);
  }
}


cancelAdvance(item: any) {

  const item_id = this.model.id;
  //alert(this.model.return_no)

  if (!item_id) {
    alert('Document number not found');
    return;
  }

  if (!confirm('Are you sure you want to cancel this Advance?')) {
    return;
  }

this.apiService.get('salesreturnrequest/cancel/' + item_id)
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

  this.apiService.get('salesreturnrequest/close/' + item_id)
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
  // private actionMap: { [key: string]: (item: any) => void } = {
  //   openRelationshipMap: (item) => this.openRelationshipMap(item),
  //   delete: (item) => this.delete(item),
  //   // Add more actions here
  // };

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

  // openRelationshipMap(item: any): void {
  //   this.modalService.openRelationshipMap("sales_return", this.model.id, "sales");
  // }

  // delete(item: any): void {
  //   // Handle delete action
  //   console.log('Delete action for item:', item);
  // }
 openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("sales_return", this.model.id, "sales");
  }

    private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
 //   delete: (item) => this.delete(item),

      cancel: (item) => this.cancelAdvance(item),
  close: (item) => this.closeAdvance(item)
    // Add more actions here
  };



  findRecord() {
    this.title = "View Sales Return Request";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'salesreturnrequest');
  }

  addNewRecord() {
    this.title = "View Sales Return Request";
    this.title = "Add Sales Return Request";
    this.iconButtonService.addNewRecord('salesreturnrequest', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Sales Return Request";
    this.iconButtonService.previousRecord(this.model.id, 'salesreturnrequest');
  }

  nextRecord() {
    this.title = "View Sales Return Request";
    this.iconButtonService.nextRecord(this.model.id, 'salesreturnrequest');
  }

  firstRecord() {
    this.title = "View Sales Return Request";
    this.iconButtonService.firstRecord('salesreturnrequest', this.model.id);
  }

  async lastRecord() {
    this.title = "View Sales Return Request";
    await this.iconButtonService.lastRecord(this.model.id, 'salesreturnrequest');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'salesreturnrequest');
  }

  async duplicateRecord() {
    this.title = "Add Sales Return Request";
    await this.iconButtonService.duplicateRecord('salesreturnrequest', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordSalesReturn(this.model, 'salesreturnrequest');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
    this.iconButtonService.downloadPdf(this.model, 'sales_return');

  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'salesreturnrequest');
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
    this.modalService.deleteItem(this, 'salesreturn', item.id, index);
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

    this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.return_date)
      .subscribe(exchange_rate => {
        this.model.exchange_rate = exchange_rate;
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
      if (!this.model.return_date) {
        console.warn('Document Date is not set');
        return;
      }
      baseDate = new Date(this.model.return_date);
      break;

    case 'Posting Date':
      if (!this.model.posting_date) {
        console.warn('Posting Date is not set');
        baseDate = this.model.return_date ? new Date(this.model.return_date) : new Date();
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
            if (
              this.model.tax_applicable === 'No' ||
              this.model.tax_applicable === false ||
              this.model.tax_applicable === 'no' ||
              this.model.tax_applicable === 0
            ) {
              const nilTax = this.tax_group_list?.find(
                (t: any) =>
                  t.name?.toLowerCase().includes('nil') ||
                  t.code?.toLowerCase().includes('nil') ||
                  t.rate_percentage == 0
              );
              tax_code = nilTax ? nilTax.id : '';
            }

            let uom_code_id = itemDetail.s_uom_name || itemDetail.uom_code || itemDetail.uom_id || '';
            if (!uom_code_id) {
              uom_code_id = itemDetail.uom_group_id?.toString() || '';
            }

            const defaultWarehouseId = 8;
            let warehouseStocks = itemDetail.warehouse_stocks || [];
            if (warehouseStocks.length === 0 && this.warehouse_list && this.warehouse_list.length > 0) {
              warehouseStocks = this.warehouse_list.map((wh: any) => ({
                warehouse_id: wh.id,
                warehouse_name: wh.name,
                warehouse_code: wh.code,
                stock_available: 0,
                is_default: wh.id === defaultWarehouseId ? 1 : 0
              }));
            }
            if (warehouseStocks.length === 0) {
              warehouseStocks = [{
                warehouse_id: defaultWarehouseId,
                warehouse_name: 'Peedampalli',
                warehouse_code: 'WHS008',
                stock_available: 0,
                is_default: 1
              }];
            }

            let defaultWarehouse = warehouseStocks.find((w: any) => w.warehouse_id === defaultWarehouseId);
            if (!defaultWarehouse) {
              defaultWarehouse = warehouseStocks.find((w: any) => w.is_default === 1);
            }
            if (!defaultWarehouse && warehouseStocks.length > 0) {
              defaultWarehouse = warehouseStocks[0];
            }

            const selectedWarehouseId = defaultWarehouse ? defaultWarehouse.warehouse_id : defaultWarehouseId;
            const selectedStock = defaultWarehouse ? defaultWarehouse.stock_available || 0 : 0;
            const selectedName = defaultWarehouse ? defaultWarehouse.warehouse_name || '' : 'Peedampalli';

            const quantity = 1;
            const unitPrice = itemDetail.mrp_unit_price || itemDetail.unit_price || 0;

            const item_new = {
              product_image: itemDetail?.product_image,
              technical_specification: itemDetail.specification,
              item_no: itemDetail.item_no || matched.item_no,
              item_id: itemDetail.id,
              item_name: itemDetail.name,
              quantity: quantity,
              standard_price: itemDetail.item_cost,
              mrp_unit_price: itemDetail.mrp_unit_price,
              unit_price: unitPrice,
              selling_price: itemDetail.selling_unit_price,
              approval_price: itemDetail.approval_price,
              dealer_price: itemDetail.dealer_price,
              uom_code: uom_code_id || '',
              converted_uom_id: itemDetail.uom_group_id,
              converted_qty: 1,
              tax_code: tax_code,
              tax_rate: this.getTaxRate(tax_code) || '0',
              warehouse_id: selectedWarehouseId,
              warehouse_stocks: warehouseStocks,
              inventory_account_id: itemDetail?.inventory_account_id,
              revenue_account_id: itemDetail?.revenue_account_id,
              costofgoods_account_id: itemDetail?.costofgoods_account_id,
              return_account_id: itemDetail?.return_account_id,
              purchase_account_id: itemDetail?.expense_account_id || itemDetail?.accounts?.expense_account_id,
              variance_account_id: itemDetail?.variance_account_id || itemDetail?.accounts?.variance_account_id,
              purchase_offset_account_id: itemDetail?.purchase_offset_account_id || itemDetail?.accounts?.purchase_offset_account_id,
              accounts: itemDetail?.accounts,
              stock_available: selectedStock,
              i_minimum: itemDetail?.i_minimum,
              i_maximum: itemDetail?.i_maximum,
              discount: 0.0,
              discount_percent: 0,
              total_after_discount: null,
              total: 0,
              remarks: '',
              base_type: '',
              item_type: itemDetail?.item_type,
              project_details: '',
              mailestone: '',
              cost_center_id: itemDetail?.cost_center_id,
              cost_center_name: itemDetail?.cost_center_name,
              cost_center_code: itemDetail?.cost_center_code,
              item_cost: itemDetail?.item_cost,
              profit_percent: itemDetail?.profit_percent,
              revision_flg: 1,
              manage_itemby_id: itemDetail?.manage_itemby_id,
              selected_warehouse_stock: selectedStock,
              selected_warehouse_name: selectedName,
              motor_warranty: this.model.motor_warranty ?? null,
              other_parts_warranty: this.model.other_parts_warranty ?? null,
              consumable_warranty: this.model.consumable_warranty ?? null,
              is_deleted: false,
              id: '',
            };

            this.model.items.push(item_new);
            const lineIndex = this.model.items.length - 1;
            this.calculateLineTotals(lineIndex, false);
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

  onDocumentDateChange() {
    if (this.model.payment_term_id) {
      this.calculateDueDate();
    }
  }
}

