import { Component, DoCheck, ElementRef, EventEmitter, Input, OnChanges, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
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
import { FindorderComponent } from '../../orders/findorder/findorder.component';
import Swal from 'sweetalert2';
import { AlertService } from 'src/app/_services/alert.service';
import { CanComponentDeactivate } from 'src/app/_guard/unsaved-changes.guard';
import { Observable, Subscription, forkJoin } from 'rxjs';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import { FindinvoiceComponent } from '../../ap-invoice/findinvoice/findinvoice.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { DecimalPipe } from '@angular/common';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddPurchaseReasonComponent } from 'src/app/masters/purchase-reason/add-purchase-reason/add-purchase-reason.component';
import { SelectSourceItemsComponent } from 'src/app/theme/shared/components/select-source-items/select-source-items/select-source-items.component';

@Component({
  selector: 'purchase-addcredit',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './addcredit.component.html',
  styleUrl: './addcredit.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddcreditComponent implements CanComponentDeactivate, OnChanges, DoCheck {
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
  itemsToDelete: any[] = [];

  fileUrl = DattaConfig.fileUrl;
  types = "purchase_creditmemo";
  //title: any = "Add Purchase Credit Memo";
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
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  editMode: boolean = true;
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
  dateError: string = '';
  is_disabled: boolean = false;
  userbranch_list: any;
  company_list: any;
  default_branch_id: string;
  login_user: any;
  default_tax_code: any;
  chartaccount_list: any;
  cost_heads_list: any = [];
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
  currency_list: any = [];
  reason_list: any = [];

  // Manual tax entry: only enabled when the source Purchase Invoice had NIL tax on
  // every line (no tax percentage selected) and its tax was a manually-typed header
  // amount — in that case the credit memo's own Tax field becomes user-editable,
  // capped at the original invoice's tax amount (see applySourceItems/onManualTaxChange).
  allowManualTax: boolean = false;
  sourceInvoiceTax: number = 0;
  manualTaxAmount: number = 0;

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
    private loadingService: LoadingService,
    private tabService: TabService,
    private userService: UsersService,
    private contextMenuService: ContextmenuService,
    private exchangeRateService: ExchangeRateService,
  ) {
    this.default_tax_code = this.tabService.getDefaultTaxCode('purchase') || '';
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit() {

    this.initializeContextMenus();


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
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('purchase_creditmemo');
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('purchase_creditmemo');
  }
  setupAddMode() {

    //this.title = "Add Purchase Credit Memo";
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;

    this.model = {
      id: '',
      status: 'Open',
      location_id: 1,
      currency_type: 'BP Currency',
      sales_emp_id: this.login_user.id,
      buyer: this.login_user || { last_name: '', first_name: '' },
      owner: { last_name: '', first_name: '' },
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', base_type: ''
      }],
      branch_id: this.default_branch_id,
    };
    let credit_date = this.current_date.toISOString().slice(0, 10);
    this.model.credit_date = credit_date;
    this.model.valid_until = this.addOneMonth(this.current_date);
    this.model.posting_date = credit_date;
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    //this.title = "Edit Purchase Credit Memo";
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
    this.masterService.getPurchaseReasonDataList().subscribe(dataList => {
      this.reason_list = dataList;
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


  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);
    // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    //
    if (field == "unit_price") {

    }
    else if (field == "discount_percent") {
      this.validateDiscount(this.model.items[index]);
      let discount_amount = this.calculateDiscountAmount(this.model.items[index]);
      //let sub_total = this.model.items[index].sub_total;
      this.model.items[index].discount = discount_amount;
      //this.model.items[index].total_after_discount = sub_total - discount_amount;
    }
    else if (field == "quantity") {
      let quotation_quantity = this.model.items[index]['order_quantity'];
      if (val >= quotation_quantity) {
        this.model.items[index]['order_status'] = 2;
      }
      else if (val < quotation_quantity) {
        this.model.items[index]['order_status'] = 1;
      }

      // recalculate this line when quantity changes
      const qtyItem = this.model.items[index];
      const qtyValue = parseFloat(qtyItem.quantity) || 0;
      const priceValue = parseFloat(qtyItem.unit_price) || 0;
      qtyItem.sub_total = qtyValue * priceValue;
      const qtyDiscountPercent = parseFloat(qtyItem.discount_percent) || 0;
      if (qtyDiscountPercent > 0) {
        qtyItem.discount = ((qtyItem.sub_total * qtyDiscountPercent) / 100).toFixed(2);
      }
      qtyItem.total_after_discount = qtyItem.sub_total - (parseFloat(qtyItem.discount) || 0);
      qtyItem.total = qtyItem.total_after_discount - (parseFloat(qtyItem.footer_discount) || 0);
      if (parseFloat(this.model.discount_percent) > 0) {
        this.changeDiscount('discount_percent');
      }
    } else if (field == "discount") {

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

  updateGrandTotal(): void {
    // modalService.calculateTaxTotal returns 0 and updatePurchaseGrandTotal skips line tax
    // for the credit memo, so calculate each line's tax here before the totals are summed
    (this.model.items || []).forEach((item: any) => {
      if (item.item_id && item.item_id !== '' && !item.is_deleted) {
        const base = (parseFloat(item.total_after_discount) || 0) - (parseFloat(item.footer_discount) || 0);
        const rate = parseFloat(item.tax_rate) || 0;
        item.tax_amount = (base * rate) / 100;
      }
    });
    this.modalService.updatePurchaseGrandTotal(this);

    // updatePurchaseGrandTotal() above always sets model.tax to the sum of line
    // tax_amounts (0 for every NIL-tax line) — when the source Purchase Invoice had no
    // tax percentage to carry over, Tax is instead a manual, user-capped header amount
    // (see applySourceItems/onManualTaxChange), so restore it here. Otherwise a
    // quantity/discount edit elsewhere would silently wipe the manual value back to 0.
    if (this.allowManualTax) {
      this.applyManualTax(this.manualTaxAmount);
    }
  }

  // Fired when the user edits the credit memo's header Tax field directly (only
  // editable when allowManualTax is true, i.e. the source invoice's tax was NIL/manual).
  onManualTaxChange(): void {
    this.manualTaxAmount = parseFloat(this.model.tax) || 0;
    this.applyManualTax(this.manualTaxAmount);
  }

  private applyManualTax(value: number): void {
    const cap = parseFloat(this.sourceInvoiceTax as any) || 0;
    let entered = parseFloat(value as any) || 0;
    if (entered > cap) {
      this.toastr.warning(`Tax cannot exceed the Purchase Invoice tax amount (${cap.toFixed(2)}).`, 'Warning');
      entered = cap;
    }
    this.manualTaxAmount = entered;
    this.model.tax = this.formatNumber(entered);

    const gross_amount = parseFloat(this.model.gross_amount) || 0;
    const down_payment = parseFloat(this.model.down_payment) || 0;
    const round_off = parseFloat(this.model.round_off) || 0;
    const freight = parseFloat(this.model.freight) || 0;
    const freight_tax_amount = parseFloat(this.model.freight_tax_amount) || 0;
    this.model.total = this.formatNumber(gross_amount - down_payment + entered + round_off + freight + freight_tax_amount);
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
  saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;

    const itemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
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
            this.model.credit_no = data.data;
          }
          else {
            this.model.invoice_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('purchasecredit/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.credit_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('purchasecredit/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.gross_amount = this.formatNumber(this.model.gross_amount);
          this.model.freight = this.formatNumber(this.model.freight);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
          this.addInput('');
          if (this.model.payment_term_id) {
            this.calculateDueDate();
          }
          this.restoreManualTaxState();

        }
      );
  }

  // Re-enable the manual-tax cap/editability (allowManualTax/sourceInvoiceTax) when
  // reopening an existing credit memo that was created against a Purchase Invoice whose
  // tax was a NIL/manual header amount — this state isn't itself persisted, so it has to
  // be re-derived the same way applySourceItems does when first creating the memo.
  private restoreManualTaxState(): void {
    const items = this.model.items || [];
    const sourceInvoiceItem = items.find((it: any) => it.base_type === 'invoice' && it.base_id);
    if (!sourceInvoiceItem) { return; }

    const allLinesNil = items.every((it: any) => !(parseFloat(it.tax_rate) > 0));
    if (!allLinesNil) { return; }

    this.apiService.get('purchaseinvoice/' + sourceInvoiceItem.base_id).subscribe((res: any) => {
      const headerTax = parseFloat(res?.data?.tax) || 0;
      if (headerTax > 0) {
        this.allowManualTax = true;
        this.sourceInvoiceTax = headerTax;
        this.manualTaxAmount = parseFloat(this.model.tax) || 0;
      }
    });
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
          this.company_list = dataList?.company_list;
          this.chartaccount_list = dataList?.chartaccount_list;
          this.cost_heads_list = dataList?.cost_heads_list;
          this.currency_list = dataList?.currency_list;
          this.reason_list = dataList?.reason_list;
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

    this.apiService.post('purchasecredit/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPcreditDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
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

    this.apiService.post('purchasecredit/update/' + itemId, updateData)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {

            this.model.items = this.model.items.filter(item =>
              !item.is_deleted || !this.itemsToDelete.includes(item.id)
            );

            this.itemsToDelete = [];

            this.toastr.success(data.message, 'Success');
            this.masterService.setPcreditDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating purchase credit:', error);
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
  openAddPurchaseReasonModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(AddPurchaseReasonComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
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



      console.log("Opening items modal with current tax_applicable:", this.model.tax_applicable);

      // ✅ First, make sure existing items are updated with current tax_applicable
      this.updateExistingItemsTaxCode();

      // Then open modal for new items
      this.modalService.selectMultipleItems(this, 3, '', this.model.tax_applicable);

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
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        this.getFindItemData(item, 'orders')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "invoice") {
      modalRef = this.mService.open(FindinvoiceComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        modalRef.close();   // ADDED — close the Find Invoice modal before opening item selection

        this.openSourceItemSelection(item, 'purchaseinvoice', 'invoice', 'Select Items from Purchase Invoice', 'Already Converted');
      });
    }
    else if (type == "return") {
      modalRef = this.mService.open('FindreturnComponent', modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'return')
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
    this.tabService.back('purchase/creditmemo', this.tabId);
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
    else if (type == "invoice") {
      url = 'purchaseinvoice';
    }

    this.apiService.post(url, item_id)
      .subscribe(
        data => {
          let parentData = data.parentData;
          let res = data.data;
          let id = res.id;
          console.log("res:", res);
          let document_no;
          delete res.id;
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
          else if (type == "invoice") {
            document_no = parentData.invoice_no;
          }

          this.model.location_id = parentData.location_id;
          this.model.contact_person_id = parentData.contact_person_id;
          this.model.vendor_ref_no = parentData.vendor_ref_no;
          this.model.payment_term_id = parentData.payment_term_id;
          this.model.branch_id = parentData.branch_id;
          this.model.narration = parentData.narration;
          this.model.mrs_no = parentData.mrs_no;
          this.model.mrs_date = parentData.mrs_date;
          this.model.bill_no = parentData.bill_no;
          this.model.bill_date = parentData.bill_date;

          this.model.currency_type = parentData.currency_type;
          this.model.currency_id = parentData.currency_id;
          this.bp_currency_id = parentData.currency_id;
          this.model.sub_total = parentData.sub_total;
          this.model.discount_percent = parentData.discount_percent;
          this.model.discount = parentData.discount;
          this.model.freight = parentData.freight;
          this.model.freight_tax_amount = parentData.freight_tax_amount;
          this.model.freight_charges = parentData.freight_charges;
          this.model.tax = parentData.tax;
          this.model.round_off = parentData.round_off;
          this.model.gross_amount = parentData.gross_amount;
          this.model.total = parentData.total;

          if (parentData.exchange_rate) {
            this.model.exchange_rate = parentData.exchange_rate;
          } else if (this.model.currency_id && this.model.credit_date) {
            this.getExchangeRate();
          }

          //   this.model = { ...this.model, ...res };
          this.model.items = res;
          this.model.items.forEach(item => {
            item.base_type = type;
            item.base_id = item.invoice_id;
            item.base_line_id = item.id;
            item.id = '';
            item.quantity = item.remaining_qty;
            item.tax_code = item.tax_code || this.default_tax_code;
            item.tax_rate = this.getTaxRate(item.tax_code);
            item.tax_amount = this.modalService.calculateTaxTotal(item);
            item.inventory_account_id = item.inventory_account_id;

            const quantity = parseFloat(item.quantity) || 0;
            const unitPrice = parseFloat(item.unit_price) || 0;
            item.sub_total = quantity * unitPrice;
            item.total_after_discount = item.sub_total;

            item.accounts = item?.accounts;
          });
          //this.model.items.forEach(item =>  item.quantity = 1);
          this.model.remarks = "Against Purchase " + type + " " + document_no + ".\n";
          console.log("Final items:", this.model);
          this.updateGrandTotal();
        }
      );
  }

  openSourceItemSelection(sourceRef: any, apiUrl: string, baseType: string, title: string, usedLabel: string) {
    this.apiService.post(apiUrl, sourceRef)
      .subscribe(
        data => {
          const parentData = data.parentData;
          const items = data.data || [];

          const itemModalOptions: NgbModalOptions = {
            keyboard: false,
            size: 'xl'
          };
          const itemModalRef = this.mService.open(SelectSourceItemsComponent, itemModalOptions);
          itemModalRef.componentInstance.displayMode = 'full';
          itemModalRef.componentInstance.items = items;
          itemModalRef.componentInstance.title = title;
          itemModalRef.componentInstance.usedLabel = usedLabel;
          itemModalRef.componentInstance.currencySymbol = this.getSourceCurrencySymbol(parentData.currency_id);
          itemModalRef.componentInstance.documentNo = parentData.invoice_no;

          itemModalRef.componentInstance.itemsSelected.subscribe((selectedItems: any[]) => {
            this.applySourceItems(parentData, selectedItems, baseType);
          });
        }
      );
  }

  getSourceCurrencySymbol(currency_id: any): string {
    const code = this.getCurrencyName(currency_id);
    switch ((code || '').toUpperCase()) {
      case 'USD': return '$';
      case 'EUR': return '€';
      case 'GBP': return '£';
      default: return '';
    }
  }

  applySourceItems(parentData: any, res: any[], baseType: string) {
    const document_no = parentData.invoice_no;

    this.model.location_id = parentData.location_id;
    this.model.contact_person_id = parentData.contact_person_id;
    this.model.vendor_ref_no = parentData.vendor_ref_no;
    this.model.payment_term_id = parentData.payment_term_id;
    this.model.branch_id = parentData.branch_id;
    this.model.narration = parentData.narration;
    this.model.mrs_no = parentData.mrs_no;
    this.model.mrs_date = parentData.mrs_date;
    this.model.bill_no = parentData.bill_no;
    this.model.bill_date = parentData.bill_date;

    this.model.currency_type = parentData.currency_type;
    this.model.currency_id = parentData.currency_id;
    this.bp_currency_id = parentData.currency_id;
    this.model.sub_total = parentData.sub_total;
    this.model.discount_percent = parentData.discount_percent;
    this.model.discount = parentData.discount;
    this.model.freight = parentData.freight;
    this.model.freight_tax_amount = parentData.freight_tax_amount;
    this.model.freight_charges = parentData.freight_charges;
    this.model.tax = parentData.tax;
    this.model.round_off = parentData.round_off;
    this.model.gross_amount = parentData.gross_amount;
    this.model.total = parentData.total;

    if (parentData.exchange_rate) {
      this.model.exchange_rate = parentData.exchange_rate;
    } else if (this.model.currency_id && this.model.credit_date) {
      this.getExchangeRate();
    }

    this.model.items = res;
    this.model.items.forEach(item => {
      item.base_type = baseType;
      item.base_id = item.invoice_id;
      item.base_line_id = item.id;
      item.id = '';
      item.quantity = (item.available_for_credit_qty !== undefined && item.available_for_credit_qty !== null)
        ? item.available_for_credit_qty
        : item.remaining_qty;
      // console.log('PCM source item tax:', item.item_no, item.tax_code, item.tax_rate, item.tax_amount);

      // keep the tax code coming from the invoice line; fall back to default only if missing
      item.tax_code = item.tax_code || this.default_tax_code;
      // take the rate from the tax master; if not found, use the rate already on the invoice line
      const lookedUpRate = this.getTaxRate(item.tax_code);
      item.tax_rate = (lookedUpRate !== '' && lookedUpRate !== null && lookedUpRate !== undefined)
        ? lookedUpRate
        : (item.tax_rate || 0);
      item.inventory_account_id = item.inventory_account_id;

      const quantity = parseFloat(item.quantity) || 0;
      const unitPrice = parseFloat(item.unit_price) || 0;
      item.sub_total = quantity * unitPrice;
      item.total_after_discount = item.sub_total;
      // moved below sub_total so tax is calculated on the credit quantity
      item.tax_amount = this.modalService.calculateTaxTotal(item);

      item.accounts = item?.accounts;
    });

    // Source Purchase Invoice had NIL tax on every line (no tax percentage was ever
    // selected) and its tax was a manually-typed header amount — let the user type the
    // credit memo's own tax amount instead of guessing a tax code/rate from the ratio,
    // capped so it can never exceed what was actually charged on the original invoice.
    // When any line DID have a real tax percentage, none of this applies: that line's
    // tax_code/tax_rate carried over above continues to drive automatic recalculation
    // exactly as before.
    const headerTax = parseFloat(parentData.tax) || 0;
    const allLinesNil = this.model.items.every((it: any) => !(parseFloat(it.tax_rate) > 0));
    this.allowManualTax = headerTax > 0 && allLinesNil;
    this.sourceInvoiceTax = headerTax;
    this.manualTaxAmount = headerTax;
    if (this.allowManualTax) {
      this.model.tax = this.formatNumber(headerTax);
    }

    this.model.remarks = "Against Purchase " + baseType + " " + document_no + ".\n";
    this.updateGrandTotal();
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
    if (parseFloat(this.model.discount_percent) > 0) {
      this.changeDiscount('discount_percent');
    } else {
      this.updateGrandTotal();
    }
  }

  deleteItem(item: any, index: number): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this record?')
      .then((result) => {
        if (result.isConfirmed) {
          const item_id = item.id;
          this.model.items.splice(index, 1);
          // Ensure change detection picks up the change
          this.model.items = [...this.model.items];

          // Same reasoning as markForDeletion: recompute discount amount from
          // the stored discount % against the new base after removing a line.
          if (parseFloat(this.model.discount_percent) > 0) {
            this.changeDiscount('discount_percent');
          } else {
            this.updateGrandTotal();
          }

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

  onModelChange(value: string): void {
    console.log('Model changed:', value);
    this.formChanged = true;
  }

  ngDoCheck(): void {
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
  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("purchase_creditmemo", this.model.id, "sales");
  }

  private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
    // delete: (item) => this.delete(item),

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

    const item_id = this.model.id;
    //alert(this.model.return_no)

    if (!item_id) {
      alert('Document number not found');
      return;
    }

    if (!confirm('Are you sure you want to cancel this Advance?')) {
      return;
    }

    this.apiService.get('purchasecredit/cancel/' + item_id)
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

    this.apiService.get('purchasecredit/close/' + item_id)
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

  findRecord() {
    this.title = "View Purchase Credit Memo";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchasecredit');
  }

  addNewRecord() {
    this.title = "View Purchase Credit Memo";
    this.title = "Add Purchase Credit Memo";
    this.iconButtonService.addNewRecord('purchasecredit', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Purchase Credit Memo";
    this.iconButtonService.previousRecord(this.model.id, 'purchasecredit');
  }

  nextRecord() {
    this.title = "View Purchase Credit Memo";
    this.iconButtonService.nextRecord(this.model.id, 'purchasecredit');
  }

  firstRecord() {
    this.title = "View Purchase Credit Memo";
    this.iconButtonService.firstRecord('purchasecredit', this.model.id);
  }

  async lastRecord() {
    this.title = "View Purchase Credit Memo";
    await this.iconButtonService.lastRecord(this.model.id, 'purchasecredit');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchasecredit');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Credit Memo";
    await this.iconButtonService.duplicateRecord('purchasecredit', this.model);
  }

  excelRecord() {
    // this.iconButtonService.excelRecord(this.model, 'purchasecredit');
    this.iconButtonService.excelRecordPurchaseCreditMemo(this.model, 'purchasecredit');

  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
    this.iconButtonService.downloadPdf(this.model, 'purchase_creditmemo');

  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchasecredit');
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

  onDocumentDateChange() {
    if (this.model.payment_term_id) {
      this.calculateDueDate();
    }
    if (this.model.currency_id && this.model.credit_date) this.getExchangeRate();
  }
}
