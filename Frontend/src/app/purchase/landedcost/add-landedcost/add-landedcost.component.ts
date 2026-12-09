import {
  Component, ElementRef, Input, OnChanges, OnDestroy, OnInit,
  QueryList, SimpleChanges, ViewChild, ViewChildren
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgForm } from '@angular/forms';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';

import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { AlertService } from 'src/app/_services/alert.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { UomConversionService } from 'src/app/_services/uom-conversion.service';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';

import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { AddpaytermsComponent } from 'src/app/masters/paymentterms/addpayterms/addpayterms.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { RelationshipMapComponent } from 'src/app/reports/relationship-map/relationship-map.component';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
//import { FindreceiptComponent } from 'src/app/purchases/purchasereceipt/findreceipt/findreceipt.component';

import { DattaConfig } from 'src/app/app-config';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';
import { FindreceiptComponent } from '../../goodsreceipt/findreceipt/findreceipt.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'purchase-addlandedcost',
  templateUrl: './add-landedcost.component.html',
  styleUrl: './add-landedcost.component.scss'
  //providers: [DecimalPipe, NumberFormatPipe]
})
export class AddLandedcostComponent implements OnInit, OnChanges, OnDestroy {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('f') ngForm!: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  // ─── Context Menu Options ────────────────────────────────────────────
  contextMenuOptions = [
    { label: 'Relationship-Map', action: 'openRelationshipMap' },
    { label: 'Delete', action: 'delete' }
  ];
  contextMainMenuOptions: any[] = [];

  // ─── Icon Button Toolbar ─────────────────────────────────────────────
  iconButtonConfig = [
    { name: 'Print',          onclickevent: () => this.printRecord() },
    { name: 'Excel',          onclickevent: () => this.excelRecord() },
    { name: 'PDF',            onclickevent: () => this.viewReport() },
    { name: 'Find',           onclickevent: () => this.findRecord() },
    { name: 'Add New',        onclickevent: () => this.addNewRecord() },
    { name: 'First Record',   onclickevent: () => this.firstRecord() },
    { name: 'Previous Record',onclickevent: () => this.previousRecord() },
    { name: 'Next Record',    onclickevent: () => this.nextRecord() },
    { name: 'Last Record',    onclickevent: () => this.lastRecord() },
    { name: 'Duplicate',      onclickevent: () => this.duplicateRecord() },
    { name: 'Back',           onclickevent: () => this.back() }
  ];

  // ─── Inputs ───────────────────────────────────────────────────────────
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId')  tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title')  title!: string;
  @Input('menuId') menuId!: number;

  // ─── Model ────────────────────────────────────────────────────────────
  model: any = {
    id: '',
    landcost_no: '',
    series: '',
    posting_date: '',
    due_date: '',
    reference: '',
    file_no: '',
    branch_id: '',
    vendor_id: '',
    vendor: null,
    broker_id: '',
    broker: null,
    currency_id: '',
    currency_type: 'Local Currency',
    exchange_rate: '',
    closed_document: false,
    contact_person_id: '',
    payment_term_id: '',
    vendor_ref_no: '',
    vendor_address: '',
    purchase_type: 'Purchase',
    bp_project_id: '',
    bp_project: null,
    project_name: '',
    delivery_date: '',
    status: 'Open',
    bill_no: '',
    bill_date: '',
    narration: '',
    // Costs tab
    projected_customs: '0.000',
    actual_customs: '0.000',
    customs_date: '',
    customs_affects_inventory: true,
    cost_remarks: '',
    // Footer totals
    journal_no: '',
    total_freight_charges: '0.000',
    before_tax: '0.000',
    amount_to_balance: '0.000',
    tax1: '0.000',
    tax2: '0.000',
    total_base_value: '0.000',   // SUM of all base_doc_value (D18 in Excel)
    total_expense:    '0.000',   // getCostTotal() = SUM of Costs tab (D19 in Excel)
    total: '0.000',
    // Owner / buyer
    owner: { first_name: '', last_name: '' },
    // Attachments
    attachments_list: [],
    // Costs tab — rows auto-loaded from landed_costs master (3 fixed rows, no add/remove)
    costs: [],
    // Items
    items: [{
      id: '', item_id: '', item_no: '', item_name: '', quantity: '',
      uom_code: '', uom_code_display: '',
      unit_price: '',          // Base Doc. Price
      base_doc_value: '',      // qty × unit_price
      expenditure: '',         // alloc_costs_val / qty
      alloc_costs_val: '',     // (base_doc_value / total_base_value) × total_expense
      whse_price: '',          // unit_price + expenditure
      total: '',               // base_doc_value + alloc_costs_val
      total_costs: '',
      total_lc: '',
      price_before_discount: '', discount_percent: '',
      discount: '', tax_code: '', tax_value: '',
      warehouse_id: '', warehouse_code: '',
      base_type: '',
      receipt_id: '', receipt_no: ''
    }]
  };

  // ─── State Flags ──────────────────────────────────────────────────────
  loading = false;
  isReadOnly = true;
  is_disabled = false;
  searchIconActive = false;
  editMode = false;
  print_flg = false;
  btnName: any;
  id: any;
  dateError = '';
  activeTab = 1;   // default active tab (Items)
  private subscription!: Subscription;

  // ─── Lists ────────────────────────────────────────────────────────────
  sales_emp_list: any[]     = [];
  payment_terms_list: any[] = [];
  uom_group_list: any[]     = [];
  location_list: any[]      = [];
  cost_center_list: any[]   = [];
  item_list: any[]          = [];
  tax_group_list: any[]     = [];
  warehouse_list: any[]     = [];
  currency_list: any[]      = [];
  userbranch_list: any[]    = [];
  cost_heads_list: any[]    = [];
  allocation_by_list = [
    { id: 'CashValueBeforeCustoms', name: 'Cash Value Before Customs' },
    { id: 'InsuranceValue',         name: 'Insurance Value' },
    { id: 'CustomsValue',           name: 'Customs Value' },
    { id: 'FreightValue',           name: 'Freight Value' },
    { id: 'Quantity',               name: 'Quantity' },
    { id: 'Weight',                 name: 'Weight' },
    { id: 'Volume',                 name: 'Volume' },
    { id: 'Equal',                  name: 'Equal' },
  ];
  currency_type_list = ['BP Currency', 'Local Currency'];
  landed_costs_list: any[] = [];
  type_list = [
    { id: 'Purchase',          value: 'Trading' },
    { id: 'Project',           value: 'Service' },
    { id: 'Internal Purchase', value: 'Internal Purchase' }
  ];

  fileUrl = DattaConfig.fileUrl;
  types = 'ap_invoice';
  bp_currency_id: any;
  login_user: any;
  default_branch_id: any;
  itemsToDelete: any[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private alertService: AlertService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private uomService: UomConversionService,
    private contextMenuService: ContextmenuService,
    private exchangeRateService: ExchangeRateService,

        private masterService: MasterdataService,

  ) {
    this.login_user = this.userService.getEmpDetails();
    this.uomService.initialize();
  }

  // ─── Lifecycle ───────────────────────────────────────────────────────

  ngOnInit(): void {
    this.initializeSubscription();
    this.getDropdownData();
    this.btnName = 'Save';

    if (this.itemId) {
      this.loadRecord(this.itemId);
    } else {
      this.model.posting_date = this.apiService.getCurrentDate();
      this.model.status = 'Open';
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['itemId'] && !changes['itemId'].firstChange) {
      this.loadRecord(this.itemId);
    }
  }

  ngOnDestroy(): void {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  // ─── Initialisation ───────────────────────────────────────────────────

  private initializeSubscription(): void {
    // this.subscription = this.contextMenuService.contextMenuAction$.subscribe(
    //   (action: string) => this.handleContextMenuAction(action)
    // );
  }

  getDropdownData(): void {
    this.apiService.get('common/getDropdownData').subscribe((data: any) => {
      const dataList = data.data;
      this.sales_emp_list      = dataList?.sales_emp_list;
      this.payment_terms_list  = dataList?.payment_terms_list;
      this.uom_group_list      = dataList?.uom_group_list;
      this.location_list       = dataList?.location_list;
      this.cost_center_list    = dataList?.cost_center_list;
      this.item_list           = dataList?.item_list;
      this.tax_group_list      = dataList?.tax_group_list;
      this.warehouse_list      = dataList?.warehouse_list;
      this.currency_list       = dataList?.currency_list;
      this.userbranch_list     = dataList?.userbranch_list;
      this.cost_heads_list     = dataList?.cost_heads_list;

      if (this.model.id == '') {
        const branch = this.userbranch_list?.find((item: any) => item.id == this.default_branch_id);
        if (branch) {
          this.model.terms_condition = branch.terms_condition;
        }
        // Auto-load Land Cost No from document numbering (same as purchase receipt)
        this.getNextItem();
      }
    });

    // Load landed_costs master → build fixed cost rows (one row per master record)
    this.apiService.get('landedcost/landed_costs').subscribe((data: any) => {
      if (data?.data) {
        this.landed_costs_list = data.data;
        // Only initialise rows when creating a new record (not editing)
        if (!this.model.id) {
          this.model.costs = data.data.map((lc: any) => ({
            id:             '',
            landed_cost_id: lc.id,
            landed_cost_name: lc.name || lc.landed_costs || '',
            allocation_by:  'CashValueBeforeCustoms',
            amount:         ''
          }));
        }
      }
    });
  }

  // ─── CRUD ────────────────────────────────────────────────────────────

  loadRecord(id: any): void {
    this.apiService.get('landedcost/' + id).subscribe((data: any) => {
      this.model = data.data;
      this.btnName = 'Update';
      this.is_disabled = this.model.status !== 'Open';

       // Re-run allocation & footer after loading saved data,
    // so all calculated columns (Expenditure, Alloc. Costs Val.,
    // Whse Price, Total, Total Costs) and footer totals are correct in edit mode.
    // Small timeout ensures model binding is fully settled before calculation.
    setTimeout(() => {
      this.allocateCostsAcrossItems();
      this.updateFooterTotals();
    }, 0);

    });
  }

  send(): void { this.ngForm.onSubmit(undefined); }

  async saveFormsubmit(f: NgForm): Promise<void> {
    const dataModel = this.model;
    const itemId    = dataModel.id;

    // ── 1. Items must not be empty ─────────────────────────────────────
    const validItems = this.model.items.filter(
      (item: any) => item.item_id && item.item_id !== ''
    );
    if (validItems.length === 0) {
      this.alertService.showAlert('Warning!', 'Item should not be left empty.', 'warning');
      return;
    }

    // ── 2. Quantity required ───────────────────────────────────────────
    const missingQty = validItems.filter((item: any) => !item.quantity);
    if (missingQty.length > 0) {
      this.alertService.showAlert('Warning!', 'Quantity is required.', 'warning');
      return;
    }

    // ── 3. Quantity >= 1 ──────────────────────────────────────────────
    const lowQty = validItems.filter((item: any) => parseFloat(item.quantity) <= 0);
    if (lowQty.length > 0) {
      this.alertService.showAlert('Warning!', 'Quantity should be minimum 1.', 'warning');
      return;
    }

    // ── 4. Warehouse required ─────────────────────────────────────────
    const missingWH = validItems.filter((item: any) => !item.warehouse_id);
    if (missingWH.length > 0) {
      this.alertService.showAlert('Warning!', 'Warehouse is required.', 'warning');
      return;
    }

    // ── 5. Confirm before save ────────────────────────────────────────
    try {
      const result = await this.alertService.showConfirm(
        'Are you sure?',
        'You cannot change this document after you have added it. Continue?'
      );

      if (result.isConfirmed) {
        if (!itemId) {
          await this.saveItem(dataModel);
        } else {
          await this.updateItem(dataModel);
        }
      }
    } catch (error) {
      console.error('An error occurred during the save process:', error);
    }
  }
  back() {
    //this.router.navigateByUrl('purchase/receipt');
    this.tabService.back('purchase/landedcost', this.tabId);
  }
saveItem(model: any) {

  this.loading = true;

  this.apiService.post('landedcost/add', model)
    .subscribe(
      (data: any) => {

        if (data.status == "success") {

          this.toastr.success(data.message, 'Success');

          // this.model = data.data;
          // this.btnName = 'Update';
          // this.is_disabled = this.model.status !== 'Open';

          // optional list refresh
          this.masterService.setLandCostDataList(data.data);

          this.back();

        } else {

          this.toastr.error(data.message, 'Error');

        }

        this.loading = false;

      },
      (error: any) => {

        this.loading = false;
        this.toastr.error(error?.error?.message || 'Error saving record.', 'Error');

      }
    );

}

updateItem(model: any) {

  let itemId = model.id;

  const updateData = {
    ...model,
    items_to_delete: this.itemsToDelete
  };

  this.apiService.post('landedcost/update/' + itemId, updateData)
    .subscribe(
      data => {

        if (data.status == "success") {

          this.model.items = this.model.items.filter(item =>
            !item.is_deleted || !this.itemsToDelete.includes(item.id)
          );

          this.itemsToDelete = [];

          this.toastr.success(data.message, 'Success');

          this.masterService.setLandCostDataList(data.data);

          this.back();

        } else {

          this.toastr.error(data.message, 'Error');

        }

      }
    );

}
  // ─── Navigation ──────────────────────────────────────────────────────


  addNewRecord(): void {
    this.model = {
      id: '', landcost_no: '', series: '', posting_date: this.apiService.getCurrentDate(),
      due_date: '', reference: '', file_no: '', branch_id: '', vendor_id: '',
      vendor: null, broker_id: '', broker: null, currency_id: '', currency_type: 'Local Currency',
      exchange_rate: '', closed_document: false, status: 'Open',
      projected_customs: '0.000', actual_customs: '0.000', customs_affects_inventory: true,
      total_freight_charges: '0.000', before_tax: '0.000', amount_to_balance: '0.000',
      tax1: '0.000', tax2: '0.000', total: '0.000',
      owner: { first_name: '', last_name: '' }, attachments_list: [],
      costs: this.landed_costs_list.map((lc: any) => ({
        id: '', landed_cost_id: lc.id,
        landed_cost_name: lc.name || lc.landed_costs || '',
        allocation_by: 'CashValueBeforeCustoms', amount: ''
      })),
      items: [this.newItemRow()]
    };
    this.btnName = 'Save';
    this.is_disabled = false;
    this.editMode = false;
    this.isReadOnly = true;
  }

  firstRecord(): void {
    this.apiService.get('landedcost/navigate/first').subscribe((data: any) => {
      this.model = data.data;

          setTimeout(() => { this.allocateCostsAcrossItems(); this.updateFooterTotals(); }, 0);

    });
  }

  previousRecord(): void {
    this.apiService.get('landedcost/navigate/previous/' + this.model.id).subscribe((data: any) => {
      this.model = data.data;

          setTimeout(() => { this.allocateCostsAcrossItems(); this.updateFooterTotals(); }, 0);
    });
  }

  nextRecord(): void {
    this.apiService.get('landedcost/navigate/next/' + this.model.id).subscribe((data: any) => {
      this.model = data.data;

          setTimeout(() => { this.allocateCostsAcrossItems(); this.updateFooterTotals(); }, 0);
    });
  }

  lastRecord(): void {
    this.apiService.get('landedcost/navigate/last').subscribe((data: any) => {
      this.model = data.data;

          setTimeout(() => { this.allocateCostsAcrossItems(); this.updateFooterTotals(); }, 0);
    });
  }

  duplicateRecord(): void {
    const duplicate = { ...this.model };
    duplicate.id = '';
    duplicate.landcost_no = '';
    duplicate.status = 'Open';
    duplicate.posting_date = this.apiService.getCurrentDate();
    duplicate.items = this.model.items.map((item: any) => ({ ...item, id: '' }));
    this.model = duplicate;
    this.btnName = 'Save';
    this.is_disabled = false;
  }

  findRecord(): void {
    this.isReadOnly = false;
    setTimeout(() => { this.findNo?.nativeElement?.focus(); }, 100);
  }

  printRecord(): void {
    //this.iconButtonService.printComponent(this.printContent);
  }

  excelRecord(): void {
   // this.iconButtonService.exportToExcel(this.model, 'ap_invoice');
  }

  viewReport(): void {
    this.iconButtonService.downloadPdf(this.model, 'ap_invoice');
  }

  onEnterKeyPressed(event: any): void {
    if (!this.model.landcost_no) { return; }
    this.apiService.post('landedcost/find', { landcost_no: this.model.landcost_no }).subscribe((data: any) => {
      if (data.data) {
        this.model = data.data;
        this.btnName = 'Update';
        this.is_disabled = this.model.status !== 'Open';

              setTimeout(() => { this.allocateCostsAcrossItems(); this.updateFooterTotals(); }, 0);
      }
      this.isReadOnly = true;
    });
  }

  // ─── Item Row Helpers ─────────────────────────────────────────────────

  newItemRow(): any {
    return {
      id: '', item_id: '', item_no: '', item_name: '', quantity: '',
      uom_code: '', uom_code_display: '',
      unit_price: '',          // Base Doc. Price
      base_doc_value: '',      // qty × unit_price  (Base Doc. Value)
      expenditure: '',         // alloc_costs_val / qty  (per unit)
      alloc_costs_val: '',     // (base_doc_value / total_base_value) × total_expense
      whse_price: '',          // unit_price + expenditure
      total: '',               // base_doc_value + alloc_costs_val
      total_costs: '',         // carried from receipt / legacy
      // kept for mapping from receipt (not displayed separately now)
      total_lc: '',
      price_before_discount: '', discount_percent: '', discount: '',
      tax_code: '', tax_value: '',
      warehouse_id: '', warehouse_code: '',
      base_type: '',
      receipt_id: '', receipt_no: ''
    };
  }

  addInput(item: any): void {
    const lastItem = this.model.items[this.model.items.length - 1];
    if (lastItem.item_id) {
      this.model.items.push(this.newItemRow());
    }
  }

  removeItem(index: number): void {
    if (this.model.items.length <= 1) { return; }
    const removed = this.model.items.splice(index, 1);
    if (removed[0]?.id) { this.itemsToDelete.push(removed[0].id); }
    this.updateFooterTotals();
  }

  onInputChange(event: any, index: number, field: string): void {
    const value = (event.target as HTMLInputElement).value;
    this.model.items[index][field] = value;
    if (['quantity', 'unit_price'].includes(field)) {
      this.recalculateItemTotals(index);
      this.allocateCostsAcrossItems();  // re-spread costs when qty or price changes
    }
  }

  /**
   * Step 1 — per-item basic recalculation (before cost allocation).
   *
   * Excel formula reference (Sheet1 rows 14-19):
   *   Base Doc. Value (D)  = Qty (B) × Base Doc. Price (C)        → D15 = B15*C15
   *   base_doc_value       = quantity × unit_price
   */
  recalculateItemTotals(index: number): void {
    const item     = this.model.items[index];
    const qty      = parseFloat(item.quantity)   || 0;
    const price    = parseFloat(item.unit_price) || 0;

    // Base Doc. Value = qty × unit_price
    item.base_doc_value = this.formatNumber(qty * price);
    // Keep total_lc in sync (used by footer totals)
    item.total_lc       = item.base_doc_value;

    this.updateFooterTotals();
  }

  /**
   * Step 2 — allocate Total Expense (from Costs tab) across all items.
   *
   * Excel formula reference (Sheet1 rows 14-19):
   *   Total Base Value (D18)    = SUM(D15:D17)   → sum of all base_doc_value
   *   Total Expense    (D19)    = getCostTotal()  → sum of all cost rows
   *
   *   Alloc. Costs Val. (F)     = (D_item / D18) × D19
   *                             → (base_doc_value / totalBaseValue) × totalExpense
   *
   *   Expenditure per unit (E)  = F / B           → alloc_costs_val / qty
   *
   *   Whse Price (G)            = C + E           → unit_price + expenditure
   *
   *   Total (H)                 = D + F           → base_doc_value + alloc_costs_val
   *
   *   Total Costs (I)           = alloc_costs_val (overall allocation amount per line)
   */
  allocateCostsAcrossItems(): void {
    const totalExpense = this.getCostTotal();   // D19 — sum of all Costs tab amounts

    // D18 — sum of all Base Doc. Values (only items that have item_id)
    const totalBaseValue = this.model.items.reduce((sum: number, item: any) => {
      if (!item.item_id) return sum;
      return sum + (parseFloat(item.base_doc_value) || 0);
    }, 0);

    this.model.items.forEach((item: any) => {
      if (!item.item_id) return;

      const qty           = parseFloat(item.quantity)      || 0;
      const unitPrice     = parseFloat(item.unit_price)    || 0;
      const baseDocValue  = parseFloat(item.base_doc_value) || 0;

      // Alloc. Costs Val. = (base_doc_value / totalBaseValue) × totalExpense
      const allocCostsVal = totalBaseValue > 0
        ? (baseDocValue / totalBaseValue) * totalExpense
        : 0;

      // Expenditure per unit = allocCostsVal / qty
      const expenditure = qty > 0 ? allocCostsVal / qty : 0;

      // Whse Price = unit_price + expenditure
      const whsePrice = unitPrice + expenditure;

      // Total = base_doc_value + alloc_costs_val
      const total = baseDocValue + allocCostsVal;

      item.alloc_costs_val = this.formatNumber(allocCostsVal);
      item.expenditure     = this.formatNumber(expenditure);
      item.whse_price      = this.formatNumber(whsePrice);
      item.total           = this.formatNumber(total);
      item.total_costs     = this.formatNumber(allocCostsVal);  // Total Costs = allocation
    });

    this.updateFooterTotals();
  }

  updateFooterTotals(): void {
    let baseDocTotal = 0;

    this.model.items.forEach((item: any) => {
      if (item.item_id) {
        baseDocTotal += parseFloat(item.base_doc_value) || parseFloat(item.total_lc) || 0;
      }
    });

    const totalExpense = this.getCostTotal();  // D19 — live sum of all Costs tab amounts

    // These two are displayed in footer AND saved to backend
    this.model.total_base_value = this.formatNumber(baseDocTotal);  // D18
    this.model.total_expense    = this.formatNumber(totalExpense);   // D19

    this.model.before_tax        = this.formatNumber(baseDocTotal);
    this.model.total             = this.formatNumber(baseDocTotal + totalExpense);
    this.model.amount_to_balance = this.model.total;
  }

  checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    if (item.quantity <= 0) {
      this.alertService.showAlert('Warning!', 'Quantity should be minimum 1.', 'warning')
        .then(() => { input.focus(); });
    }
  }

  preventNegative(event: KeyboardEvent): void {
    if (event.key === '-') { event.preventDefault(); }
  }


    getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.landcost_no = data.data;
          }
          else {
            this.model.landcost_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('purchasereceipt/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.landcost_no = data.data;
    //     }
    //   );
  }

  // ─── Modal Openers ───────────────────────────────────────────────────

  openAddModal(type: string, index: any = ''): void {
    const opts: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;

    switch (type) {
      case 'vendor':
  modalRef = this.mService.open(FindpartnerComponent, opts);
  modalRef.componentInstance.partner_type = 'supplier_vendor';

  modalRef.componentInstance.selectedWarehouse.subscribe((vendor: any) => {

    this.model.vendor = vendor;
        this.model.vendor_id = vendor.id;
        this.model.name = vendor.name;

    this.model.vendor_address = vendor.address || vendor.name || '';
    this.bp_currency_id  = vendor.currency_id;

    this.onVendorChange();
    modalRef.close();
  });
break;

      case 'broker':
        modalRef = this.mService.open(FindpartnerComponent, opts);
        modalRef.componentInstance.partner_type = 'broker';
        modalRef.componentInstance.selectedPartner.subscribe((broker: any) => {
          this.model.broker_id = broker.id;
          this.model.broker    = broker;
          modalRef.close();
        });
        break;

      case 'items':
             this.modalService.selectMultipleItems(this, 3, '', this.model.tax_applicable);

        break;

      case 'warehouse':
        modalRef = this.mService.open(WarehousesComponent, opts);
        modalRef.componentInstance.selectedWarehouse?.subscribe((wh: any) => {
          this.model.items[index].warehouse_id   = wh.id;
          this.model.items[index].warehouse_code = wh.code;
          modalRef.close();
        });
        break;

      case 'payment_terms':
        modalRef = this.mService.open(AddpaytermsComponent, opts);
        modalRef.componentInstance.savedPaymentTerm?.subscribe((term: any) => {
          this.payment_terms_list.push(term);
          this.model.payment_term_id = term.id;
          modalRef.close();
        });
        break;

      case 'bp_project':
        modalRef = this.mService.open(FindbppComponent, opts);
        modalRef.componentInstance.selectedProject?.subscribe((project: any) => {
          this.model.bp_project_id  = project.id;
          this.model.bp_project     = project;
          this.model.project_name   = project.name;
          modalRef.close();
        });
        break;

      case 'goods_receipt':
      //case 'orders':
        modalRef = this.mService.open(FindreceiptComponent, { ...opts, size: 'xl' });
        modalRef.componentInstance.vendor_id = this.model.vendor_id;
        // selectedWarehouse emits the header object { id: 1005, receipt_no: '...', ... }
        // This object has NO items[] — must fetch by id to get full receipt with items
        modalRef.componentInstance.selectedWarehouse.subscribe((selected: any) => {
          if (!selected) { return; }
          const receiptId = selected?.id;
          if (!receiptId) {
            this.toastr.warning('Invalid receipt selected.', 'Warning');
            return;
          }
          this.apiService.get('purchasereceipt/' + receiptId).subscribe((res: any) => {
            if (res?.data) {
              this.copyFromPurchaseReceipt(res.data);  // res.data has items[]
            } else {
              this.toastr.warning('Could not load receipt data.', 'Warning');
            }
          });
          modalRef.close();
        });
        break;
    }
  }

  // ─── Search Icon ─────────────────────────────────────────────────────

  toggleSearchIcon(state: boolean): void {
    this.searchIconActive = state;
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = ''): void {
    const inputEl = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputEl.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  // ─── Dates & Currency ─────────────────────────────────────────────────

  validateDates(): void {
    if (this.model.posting_date && this.model.due_date) {
      if (new Date(this.model.due_date) < new Date(this.model.posting_date)) {
        this.dateError = 'Due Date cannot be before Posting Date.';
        this.toastr.warning(this.dateError, 'Warning');
      } else {
        this.dateError = '';
      }
    }
  }

  onDocumentDateChange(): void {
    if (this.model.payment_term_id) { this.calculateDueDate(); }
    this.getExchangeRate();
  }

  getExchangeRate(): void {
    this.exchangeRateService
      .getConvertRate(this.model.currency_id, this.model.posting_date)
      .subscribe((rate: any) => { this.model.exchange_rate = rate; });
  }

  onPaymentTermChange(): void { this.calculateDueDate(); }

  calculateDueDate(): void {
    if (!this.model.payment_term_id) { return; }
    const term = this.payment_terms_list.find(t => t.id == this.model.payment_term_id);
    if (!term || term.no_of_days === undefined) { return; }
    const base = new Date(this.model.posting_date || new Date());
    const due  = new Date(base);
    if (!term.name?.toLowerCase().includes('cash') && term.no_of_days > 0) {
      due.setDate(base.getDate() + term.no_of_days);
    }
    this.model.due_date = due.toISOString().split('T')[0];
  }

  changeCurrencyType(currencyType: string): void {
    if (currencyType === 'BP Currency') {
      this.model.currency_id = this.bp_currency_id;
    } else if (currencyType === 'Local Currency') {
      const local = this.userService.getLocalCurrency();
      this.model.currency_id = local?.id;
    }
  }

  // ─── Context Menu ─────────────────────────────────────────────────────

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    //this.contextMenu.open(event, item);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions.length) {
      //this.contextMenu.open(event, null);
    }
  }

  onOptionSelected(option: any): void { this.handleContextMenuAction(option.action, option.data); }

  handleContextMenuAction(action: string, data?: any): void {
    switch (action) {
      case 'delete':
        if (data?.id) { this.deleteItem(data); }
        break;
      case 'openRelationshipMap':
        this.openRelationshipMap(data);
        break;
    }
  }

  deleteItem(item: any): void {
    this.alertService.showAlert('Confirm', 'Delete this item?', 'warning').then((confirmed: any) => {
      if (!confirmed) { return; }
      const idx = this.model.items.findIndex((i: any) => i === item);
      if (idx > -1) { this.removeItem(idx); }
    });
  }

  openRelationshipMap(data: any): void {
    const opts: NgbModalOptions = { keyboard: false, size: 'xl' };
    const modalRef = this.mService.open(RelationshipMapComponent, opts);
    modalRef.componentInstance.document_id = this.model.id;
    modalRef.componentInstance.document_type = 'ap_invoice';
  }

  // ─── Attachments ─────────────────────────────────────────────────────

  updateAttachments(updated: any[]): void {
    this.model.attachments_list = updated;
  }

  // ─── Cost Row Helpers ────────────────────────────────────────────────

  newCostRow(): any {
    return { id: '', landed_cost_id: '', landed_cost_name: '', allocation_by: 'CashValueBeforeCustoms', amount: '' };
  }

  // ── Cost tab: any amount change → re-allocate across all items ──────────
  // Total Expense (D19) = getCostTotal() = sum of all cost rows
  // This triggers allocateCostsAcrossItems() which recalculates all item columns
  onCostAmountChange(event: any, index: number): void {
    const value  = (event.target as HTMLInputElement).value;
    const amount = parseFloat(value) || 0;
    this.model.costs[index].amount = value;

    // If this row is "Freight Charges" → mirror into total_freight_charges footer field
    const name = (this.model.costs[index].landed_cost_name || '').toLowerCase();
    if (name.includes('freight')) {
      this.model.total_freight_charges = this.formatNumber(amount);
    }

    // Re-allocate Total Expense across all items whenever any cost row changes
    this.allocateCostsAcrossItems();
  }

  getCostTotal(): number {
    return (this.model.costs || [])
      .reduce((sum: number, r: any) => sum + (parseFloat(r.amount) || 0), 0);
  }

  // ─── Utilities ───────────────────────────────────────────────────────

  formatNumber(value: number, decimals = 3): string {
    return isNaN(value) ? '0.000' : value.toFixed(decimals);
  }

  // ─── Vendor onchange: clear items only if items already have data from another receipt ──
  onVendorChange(): void {
    const hasItems = this.model.items.some((i: any) => i.item_id && i.item_id !== '');
    if (hasItems) {
      this.model.items             = [this.newItemRow()];
      this.model.before_tax        = '0.000';
      this.model.total             = '0.000';
      this.model.tax1              = '0.000';
      this.model.tax2              = '0.000';
      this.model.total_freight_charges = '0.000';
      this.model.amount_to_balance     = '0.000';
    }
  }

  // ─── Copy From Purchase Receipt ──────────────────────────────────────
  // Field reference from addreceipt component:
  //   item.item_no, item.item_name, item.quantity, item.uom_code
  //   item.unit_price, item.sub_total (qty*unit_price)
  //   item.discount_percent, item.discount, item.total (after discount)
  //   item.tax_code, item.tax_amount, item.warehouse_id
  copyFromPurchaseReceipt(receipt: any): void {
    if (!receipt) { return; }

    // ── Copy header from receipt into landed cost header ──────────────
    // Support both flat structure (from getAll list: receipt.name, receipt.receipt_date)
    // and nested structure (from direct API: receipt.vendor.name, receipt.posting_date)
    this.model.vendor_id       = receipt.vendor_id                              || this.model.vendor_id;
    this.model.vendor          = receipt.vendor                                 || this.model.vendor;
    this.model.name            = receipt.vendor?.name   || receipt.name         || this.model.name;
    this.model.vendor_address  = receipt.vendor?.address || receipt.vendor?.name || receipt.name || this.model.vendor_address;
    this.model.currency_id     = receipt.currency_id                            || this.model.currency_id;
    this.model.posting_date    = receipt.posting_date   || receipt.receipt_date || this.model.posting_date;
    this.model.due_date        = receipt.due_date                               || this.model.due_date;
    this.model.branch_id       = receipt.branch_id                              || this.model.branch_id;
    this.model.payment_term_id = receipt.payment_term_id                        || this.model.payment_term_id;
    this.model.reference       = receipt.receipt_no                             || this.model.reference;
    this.bp_currency_id        = receipt.vendor?.currency_id                    || this.bp_currency_id;


       // ── Vendors tab ───────────────────────────────────────────────────
    this.model.payment_term_id   = receipt.payment_term_id   || this.model.payment_term_id;
    this.model.contact_person_id = receipt.contact_person_id || this.model.contact_person_id;
    this.model.vendor_ref_no     = receipt.vendor_ref_no     || this.model.vendor_ref_no;

    // ── Details tab ───────────────────────────────────────────────────
    this.model.bp_project_id = receipt.bp_project_id || this.model.bp_project_id;
    this.model.bp_project    = receipt.bp_project     || this.model.bp_project;
    this.model.project_name  = receipt.project_name   || receipt.bp_project?.name || this.model.project_name;
    this.model.bill_no       = receipt.bill_no        || this.model.bill_no;
    this.model.bill_date     = receipt.bill_date      || this.model.bill_date;
    

    // ── Map receipt items → landed cost item rows ─────────────────────
    const receiptItems: any[] = receipt.items || [];
    const mappedItems = receiptItems
      .filter((ri: any) => ri.item_id && ri.item_id !== '')
      .map((ri: any) => {
        const qty            = parseFloat(ri.quantity)         || 0;
        const unitPrice      = parseFloat(ri.unit_price)       || 0;
        const subTotal       = parseFloat(ri.sub_total)        || (qty * unitPrice);
        const discPct        = parseFloat(ri.discount_percent) || 0;
        const discAmt        = parseFloat(ri.discount)         || 0;
        const totalAfterDisc = parseFloat(ri.total)            || (subTotal - discAmt);
        const taxAmt         = parseFloat(ri.tax_amount)       || 0;
        const taxCode        = ri.tax_code        || '';
        const warehouseId    = ri.warehouse_id    || '';
        const warehouseCode  = ri.warehouse_code  || ri.warehouse?.code || '';

        return {
          id:                    '',
          item_id:               ri.item_id,
          item_no:               ri.item_no          || '',
          item_name:             ri.item_name         || '',
          quantity:              this.formatNumber(qty),
          uom_code:              ri.uom_code          || '',
          uom_code_display:      ri.uom_code_display  || '',
          unit_price:            this.formatNumber(unitPrice),   // Base Doc. Price
          base_doc_value:        this.formatNumber(subTotal),    // qty × unit_price
          total_lc:              this.formatNumber(totalAfterDisc), // kept for footer
          price_before_discount: this.formatNumber(subTotal),
          discount_percent:      this.formatNumber(discPct),
          discount:              this.formatNumber(discAmt),
          tax_code:              taxCode,
          tax_value:             this.formatNumber(taxAmt),
          alloc_costs_val:       '',   // calculated by allocateCostsAcrossItems
          expenditure:           '',   // calculated
          whse_price:            '',   // calculated
          total:                 '',   // calculated
          total_costs:           '',   // calculated
          warehouse_id:          warehouseId,
          warehouse_code:        warehouseCode,
          base_type:             'GoodsReceipt',
          receipt_id:            receipt.id           || '',
          receipt_no:            receipt.receipt_no   || ''
        };
      });

    if (mappedItems.length > 0) {
      // Resolve tax_code display name from tax_group_list
      mappedItems.forEach((item: any) => {
        if (item.tax_code && this.tax_group_list?.length) {
          const tg = this.tax_group_list.find((t: any) => String(t.id) === String(item.tax_code));
          item.tax_code_name = tg ? `${tg.name} - ${tg.rate_percentage}%` : item.tax_code;
        }
      });

      // Clear all existing items and load only the selected receipt items
      this.model.items = [...mappedItems, this.newItemRow()];

      // Run allocation if any costs are already entered in the Costs tab
      this.allocateCostsAcrossItems();
    } else {
      this.toastr.warning('No items found in the selected receipt.', 'Warning');
    }

    this.updateFooterTotals();
  }
}
