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
import Swal from 'sweetalert2';
import { AlertService } from 'src/app/_services/alert.service';
import { CanComponentDeactivate } from 'src/app/_guard/unsaved-changes.guard';
import { Observable, Subscription } from 'rxjs';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { FindmachineComponent } from '../../machines/findmachine/findmachine.component';
import { FindbomComponent } from 'src/app/production/bill-of-materials/findbom/findbom.component';
import { FindtoolsComponent } from '../../tools/findtools/findtools.component';
import { FindOpertaionComponent } from '../../operations/find-opertaion/find-opertaion.component';
import { sequence } from '@angular/animations';
import { FindOpertaionMachineComponent } from '../../operations/find-opertaion-machine/find-opertaion-machine.component';
import { TabService } from 'src/app/_services/tab.service';
import { DecimalPipe } from '@angular/common';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

@Component({
  selector: 'app-addrouting',
  // standalone: true,
  // imports: [],
  templateUrl: './addrouting.component.html',
  styleUrl: './addrouting.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddroutingComponent implements CanComponentDeactivate, OnChanges, DoCheck {


  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions = [
    // { label: 'Edit', action: 'edit' },
    // { label: 'Relationship-Map', action: "openRelationshipMap" },
    //  { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
    //  { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },
    { label: 'Delete', action: 'delete' }
  ];

  contextMainMenuOptions = [
    // { label: 'Relationship-Map', action: "openRelationshipMap" },
    { label: 'Delete', action: 'delete' }
  ];

  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };

  iconButtonConfig = [
    // {
    //   name: 'Print',
    //   onclickevent: () => this.printRecord()
    // },
    // {
    //   name: 'Excel',
    //   onclickevent: () => this.excelRecord()
    // },
    // // {
    // //   name: 'Word',
    // //   onclickevent: () => void()
    // // },
    // {
    //   name: 'PDF',
    //   onclickevent: () => this.viewReport()
    // },

    // {
    //   name: 'Find',
    //   onclickevent: () => this.findRecord()
    // },
    // {
    //   name: 'Add New',
    //   onclickevent: () => this.addNewRecord()
    // },
    // {
    //   name: 'First Record',
    //   onclickevent: () => this.firstRecord()
    // },
    // {
    //   name: 'Previous Record',
    //   onclickevent: () => this.previousRecord()
    // },
    // {
    //   name: 'Next Record',
    //   onclickevent: () => this.nextRecord()
    // },

    // {
    //   name: 'Last Record',
    //   onclickevent: () => this.lastRecord()
    // },
    // {
    //   name: 'Duplicate',
    //   onclickevent: () => this.duplicateRecord()
    // },
    {
      name: 'Back',
      onclickevent: () => this.back()
    }
  ]

  tableMachineHeaders = [
    // {key:'id', display:'#' },
    { key: 'name', display: 'Usage' },
    { key: 'item_no', display: 'Machine/Tool No' },
    { key: 'description', display: 'Machine/Tool Name' },
    { key: 'unit_price', display: 'Minimum Qty.' },
    { key: 'stock_available', display: 'Setup Time For Min Qty' },
    { key: 'item_cost', display: 'Setup Time Measr.' },
    { key: 'status', display: '	Setup Time' },
    { key: 'status', display: 'Setup Time Measr.' },
    { key: 'status', display: 'Alt Setup Time' },
    { key: 'status', display: 'Setup Time Measr.' },
    { key: 'status', display: 'Setup Time 2' },
    { key: 'status', display: 'Setup Time Measr.' },
    { key: 'status', display: 'Setup Time 3' },
    { key: 'status', display: 'Setup Time Measr.' },
    { key: 'status', display: 'Cycle Time' },
    { key: 'status', display: 'Cycle Time Measr.' },
    { key: 'status', display: 'Handling Time' },
    { key: 'status', display: 'Handling Time Measr.' },
    { key: 'status', display: 'Qty Per Hr.' },
    { key: 'status', display: 'M/c Hr Rate' },
    { key: 'status', display: 'Actvity Cost' },
    { key: 'status', display: 'Labour Min./Qty' },
    { key: 'status', display: 'Labour Type' },
    { key: 'status', display: 'Labor Hr.Rate' },
    { key: 'status', display: 'Activity Labor Cost' },
    { key: 'status', display: 'Consumable Cost' },
    { key: 'status', display: 'Total' },
  ];

  tableToolsHeaders = [
    // {key:'id', display:'#' },
    { key: 'name', display: 'Usage' },
    { key: 'item_no', display: 'Tool No' },
    { key: 'description', display: 'Tool Name' },
    { key: 'unit_price', display: 'Tool Life' },
    { key: 'stock_available', display: 'Tool Cost' },
    { key: 'item_cost', display: 'Standard Strokes Per Qty' },
    { key: 'status', display: 'No OF Tools' },
    { key: 'status', display: 'Activity Tool Cost' },

    // {key:'status', display:'Status'},
  ];

  tableBomHeaders = [
    // {key:'id', display:'#' },
    { key: 'name', display: 'Base Line' },
    { key: 'item_no', display: 'Item Code' },
    { key: 'description', display: 'Item Name' },
    { key: 'unit_price', display: 'UOM' },
    { key: 'stock_available', display: 'Base Qty' },
    { key: 'item_cost', display: 'Last Pur.Price' },
    { key: 'status', display: 'Remarks' },
    { key: 'status', display: 'Activity Tool Cost' },
    { key: 'status', display: 'Total Cost' },
    // {key:'status', display:'Status'},
  ];
  fileUrl = DattaConfig.fileUrl;
  types = "component_routing";
  // title: any = "Add Component Routing";
  model: any = {
    item_no: '',
    location_id: 1,
    item_id: '',
    status: 'active',

    owner: { last_name: '', first_name: '' },
    items: [
      {
        id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
      }
    ],
    machine_details: [],
    tools_details: [],
    bom_details_view: [],
    bom_details: [],
    // showBOMTab = false;
  };
  //is_disabled: boolean = false;
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  // @Input() itemId: any = { id: '' };
  @Input() itemId: any = ''; // or number = 0

  @Input('menuId') menuId!: number;
  @Input() state: any;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  private oldModel: any;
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

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;
  table_type: any;
  table_index: any;
  is_disabled: boolean = false;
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
    private iconButtonService: IconButtonService, private tabService: TabService,
  ) { }

  ngOnInit() {
    console.log("itemId:", this.itemId)
    if (!this.itemId) {
      this.route.params.subscribe(params => {
        this.itemId = params['id'] || '';

      });
    }
    this.setupMode(this.itemId);
    // this.initializeSubscription();
    // this.tabService.changeFormMenuType(this);
    this.fetchDropdownData();






  }


  fetchDropdownData() {
    this.getDropdownData();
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
  initializeSubscription() {

    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        console.log('Received model data in parent:', this.model);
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
    this.title = "Add Component Routing";
    this.btnName = "Save";
    this.editMode = true;
    // this.disableCompany = false;
    //  this.initializeNewModel();
    this.getNextItem();
     let receipt_date = this.current_date.toISOString().slice(0, 10);
    this.model.document_date = receipt_date;
    this.model.last_modified_date = receipt_date;
  }

  setupEditMode(id: any) {
    this.title = "Edit Component Routing";
    this.editMode = true;
    // this.disableCompany = true;
    this.btnName = "Update";
    this.getItemData(id);
  }


  setupMode(id: any) {
    this.getDropdownData();
    if (!id) {
      this.title = "Add Component Routing";
      this.btnName = "Save";
      this.editMode = false;
      this.getNextItem();
      this.model.contactPersons = [];
      this.model.billing_addresses = [];
      this.model.shipping_addresses = [];
    } else {
      this.title = "Edit Component Routing";
      this.btnName = "Update";

      this.editMode = true;
      this.getItemData(id);

    }

  }

  get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model.items.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        process_id: '',
        process_description: '',
        sequence_no: '',
        work_place: '',
        work_center: '',
        inventory_type: '',
        item_id: '',
        item_no: '',
        item_name: '',
        specification: '',
        drawing_no: '',
        revision_no: '',
        inprocess_qc: '',
        final_qc: '',
        serial_batch_creation: '',
        scrap_item_id: '',
        scrap_item_no: '',
        scrap_item_name: '',
        scrap_item_uom: '',
        scrap_qty: '',
        setup_time: '',
        setup_time_measer: '',
        cycle_time: '',
        cycle_time_measer: '',
        lead_time: '',
        inspection_time: '',
        inspection_time_measer: '',
        qty_per_hr: '',
        mc_expense_acct: '',
        tool_expense_acct: '',
        labour_expense_acct: '',
        conversion_cost: '',
        subcontract_cost: '',
        consumable_cost: '',
        labour_cost: '',
        tool_cost: '',
        unit_cost: '',
        remarks: '',
        material_cost: '',
        vendor_code: '',
        vendor_name: '',

      });

      // Update the grand total
      //this.updateGrandTotal();
    }
  }

  onSubcontractInputChange(event: any, index: number, field: string) {
    const value = parseFloat(event.target.value) || 0;
    this.model.items[index][field] = value;

    // Recalculate subcontract total
    this.updateTotalSubcontractCost();
  }

  updateTotalSubcontractCost(): void {
    const sum = this.model.items.reduce((acc, item) => {
      return acc + (parseFloat(item.subcontract_cost) || 0);
    }, 0);

    this.model.total_subcontract_cost = this.formatNumber(sum);

    this.updateStdProdCost();
  }


  onBOMInputChange(event: any, index: number, field: string) {
    const value = parseFloat(event.target.value) || 0;
    this.model.bom_details[index][field] = value;

    const detail = this.model.bom_details[index];
    const qty = parseFloat(detail.quantity) || 0;
    const unitCost = parseFloat(detail.unit_cost) || 0;

    // Auto calculate total_cost
    if (field === 'quantity' || field === 'unit_cost') {
      const total = qty * unitCost;
      detail.total_cost = this.formatNumber(total);
    }

    // Recalculate total_material_cost
    this.updateTotalMaterialCost();
  }
  updateTotalMaterialCost(): void {
    const sum = this.model.bom_details.reduce((acc, item) => {
      return acc + (parseFloat(item.total_cost) || 0);
    }, 0);

    this.model.total_material_cost = this.formatNumber(sum);

    this.updateStdProdCost();
  }

  onTlInputChange(event: any, index: number, field: string) {
    const value = event.target.value;
    this.model.tools_details[index][field] = value;

    const detail = this.model.tools_details[index];
    const toolCost = parseFloat(detail.tool_cost) || 0;
    const noOfTools = parseFloat(detail.no_of_tools) || 0;

    // Auto calculate Activity Tool Cost
    if (field === 'tool_cost' || field === 'no_of_tools') {
      const activityCost = noOfTools * toolCost;
      detail.activity_cost = this.formatNumber(activityCost);
    }

    // Recalculate total_tool_cost
    this.calculateTotalToolCost();
  }
  calculateTotalToolCost() {
    const sum = this.model.tools_details.reduce((acc, item) => {
      return acc + (parseFloat(item.activity_cost) || 0);
    }, 0);

    this.model.total_tool_cost = this.formatNumber(sum);

    this.updateStdProdCost();
  }

  //   onMCInputChange_new(event: Event, index: number, field: string) {
  //   const input = event.target as HTMLInputElement;
  //   const value = input.value;
  //   console.log(`Time input changed: item[${index}].${field} = ${value}`);
  //   this.model.items[index][field] = value;
  // }

  onMCInputChange(event: any, index: number, field: string): void {
    let value = event.target.value;

    // Convert to number if numeric field
    if (['qty', 'consumable_cost'].includes(field)) {
      value = parseFloat(value) || 0;
    }

    this.model.machine_details[index][field] = value;

    // 🔹 Recalculate row total when qty or consumable_cost changes
    if (field === 'qty' || field === 'consumable_cost') {
      const qty = parseFloat(this.model.machine_details[index].qty) || 0;
      const consumable = parseFloat(this.model.machine_details[index].consumable_cost) || 0;

      this.model.machine_details[index].total = +(qty * consumable).toFixed(3);
    }

    if (field === 'activity_labour_cost') {
      this.calculateTotalLabourCost();
    }

    // 🔹 Recalculate total material cost after any change
    this.updateTotalMachineCost();
  }
  updateTotalMachineCost(): void {
    const sum = this.model.machine_details.reduce((acc, item) => {
      return acc + (item.activity_cost || 0);
    }, 0);

    this.model.total_machine_cost = this.formatNumber(sum);// full precision kept

    this.updateStdProdCost();
  }

  calculateTotalLabourCost(): void {
    const sum = this.model.machine_details.reduce(
      (acc, detail) => acc + (parseFloat(detail.activity_labour_cost) || 0),
      0
    );

    // keep 3 decimal places
    this.model.total_labour_cost = this.formatNumber(sum);


    this.updateStdProdCost();
  }


  updateStdProdCost(): void {
    const total =
      (parseFloat(this.model.total_material_cost) || 0) +
      (parseFloat(this.model.total_labour_cost) || 0) +
      (parseFloat(this.model.total_machine_cost) || 0) +
      (parseFloat(this.model.total_tool_cost) || 0) +
      (parseFloat(this.model.total_subcontract_cost) || 0);

    this.model.std_prod_cost = this.formatNumber(total);
  }


  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    // console.log('items:', this.model.items);
    // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    // this.updateGrandTotal();
    // if (field == "quantity") {
    //   let quotation_quantity = this.model.items[index]['order_quantity'];
    //   if (val >= quotation_quantity) {
    //     this.model.items[index]['order_status'] = 2;
    //   }
    //   else if (val < quotation_quantity) {
    //     this.model.items[index]['order_status'] = 1;
    //   }
    // }
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }



  // onchangeTaxcode(value: any, index: number, field: string) {
  //   console.log('items:', value);
  //   this.model.items[index]['tax_rate'] = this.getTaxRate(value);

  //   console.log('items:', value);
  //   this.model.items[index].total = this.calculateTotal(this.model.items[index]);
  //   this.updateGrandTotal();
  // }

  // calculateTotal(item: any): number {
  //   const quantity = parseFloat(item.quantity) || 0;
  //   const unit_price = parseFloat(item.unit_price) || 0;
  //   const discount = parseFloat(item.discount) || 0;
  //   const tax_rate = parseFloat(item.tax_rate) || 0;
  //   let sub_total_amount = (quantity * unit_price);
  //   const tax_amount = sub_total_amount * tax_rate / 100;
  //   item.tax_amount = tax_amount;
  //   let total_amount = sub_total_amount - discount;
  //   return total_amount;
  // }

  // updateGrandTotal(): void {
  //   let sub_total = this.model.items.reduce((sum, item) => {
  //     const itemTotal = parseFloat(item.total) || 0;
  //     console.log(`Item total: ${itemTotal}`);
  //     return sum + itemTotal;
  //   }, 0);
  //   console.log(this.model);

  //   let tax_amount = this.model.items.reduce((sum, item) => {
  //     const taxTotal = parseFloat(item.tax_amount) || 0;
  //     console.log(`Item total: ${taxTotal}`);
  //     return sum + taxTotal;
  //   }, 0);


  //   let round_off = parseFloat(this.model.round_off) || 0;
  //   let discount_percent = parseFloat(this.model.discount_percent) || 0;
  //   let discount = sub_total * (discount_percent / 100);
  //   let grandTotal = sub_total - discount + tax_amount - round_off;
  //   this.model.sub_total = this.formatNumber(sub_total);
  //   this.model.tax = this.formatNumber(tax_amount);
  //   this.model.discount = this.formatNumber(discount);
  //   this.model.total = this.formatNumber(grandTotal);
  // }

  setNumberFormat(value: any, key: any): void {
    this.model[key] = this.formatNumber(value);
  }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
      // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
    }
    return '';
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
    console.log("dataModel:", dataModel);
    let itemId = dataModel.id;
    console.log("itemId", itemId);

    // ✅ Validation: Items should exist
    if (!this.model.items || this.model.items.length === 0) {
      this.alertService.showAlert('Warning!', 'Items are missing or not defined.', 'warning');
      return;
    }

    // ✅ Validation: subcontract_cost
    // for (let op of this.model.items) {
    //   // Skip validation for blank rows
    //   if (!op.process_id && !op.item_no) {
    //     continue;
    //   }

    //   if (!op.subcontract_cost || op.subcontract_cost <= 0) {
    //     this.alertService.showAlert(
    //       'Validation Error!',
    //       'SubContract Cost is required for all operations.',
    //       'error'
    //     );
    //     return;
    //   }
    // }

    // ✅ Validation: tools_details
    for (let tool of this.model.tools_details) {
      if (!tool.no_of_tools || !tool.tool_cost) {
        this.alertService.showAlert(
          'Validation Error!',
          'Please fill both No of Tools and Tool Cost for all rows before submitting.',
          'error'
        );
        return;
      }
    }

    // ✅ Validation: bom_details
    for (let bom of this.model.bom_details) {
      if (!bom.quantity || !bom.unit_cost) {
        this.alertService.showAlert(
          'Validation Error!',
          'Please fill both Base Qty and Unit Cost for all BOM rows before submitting.',
          'error'
        );
        return;
      }
    }

    // ✅ Pass validation → decide save or update
    if (!itemId) {
      this.saveItem(dataModel);   // 🚀 save
    } else {
      this.updateItem(dataModel); // 🚀 update
    }
  }


  getNextItem() {
    this.apiService.get('componentrouting/getNextItem')
      .subscribe(
        data => {
          this.model.routing_no = data.data;

        }
      );
  }


  getItemData(item_id: any) {
    // alert(item_id)
    this.apiService.get('componentrouting/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.std_prod_cost = this.formatNumber(this.model.std_prod_cost);
          this.model.total_material_cost = this.formatNumber(this.model.total_material_cost);
          this.model.total_labour_cost = this.formatNumber(this.model.total_labour_cost);
          this.model.total_labour_cost = this.formatNumber(this.model.total_labour_cost);
          this.model.total_machine_cost = this.formatNumber(this.model.total_machine_cost);
          this.model.total_tool_cost = this.formatNumber(this.model.total_tool_cost);
          this.model.total_subcontract_cost = this.formatNumber(this.model.total_subcontract_cost);
          this.updateTotalMaterialCost();
          // this.addInput('');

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
          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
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

    this.apiService.post('componentrouting/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            // ✅ Set the returned ID into the model
            this.model.id = data.data?.id;

            this.masterService.setCompRoutDataList(data.data);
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
    this.apiService.post('componentrouting/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setCompRoutDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }
  toggleSelected(event: any, item: any) {
    if (item.process_id != "") {
      this.model.items.forEach(warehouse => {
        warehouse.is_selected = false;
      });
      item.is_selected = true; // Update item.is_selected with the new checkbox value
    }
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
    //alert(type)
    if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index].vendor_code = item.code;
        this.model.items[index].vendor_name = item.name;

        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        // this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "bom") {

      if (!this.model.item_no) {
        this.alertService.showAlert('Validation Error!', 'Item No must need before adding BOM details', 'error');
        return; // stop opening modal
      }

      modalOptions = {
        keyboard: false,
        size: 'xl'
      };

      const selectedItem = this.model.items.find(item => item.is_selected);
      const process_id = selectedItem ? selectedItem.process_id : '';

      if (process_id == "") {
        this.alertService.showAlert('Warning!', 'Please select one of the Process Ids to add BOM details', 'warning');
        return;
      }

      const modalRef = this.mService.open(FindbomComponent, modalOptions);

      // ✅ Filter already-selected BOMs for the current process_id
      const selectedBOMs = this.model.bom_details.filter(bom => bom.process_id === process_id);
      const unselectedBOMs = this.model.bom_details.filter(bom => bom.process_id !== process_id);

      // ✅ Pass all necessary data to the modal
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.item_listed = this.model.BOM_id;
      modalRef.componentInstance.type = "BOM_List_only";
      modalRef.componentInstance.process_id = process_id;
      modalRef.componentInstance.preselectedBOMs = selectedBOMs;
      modalRef.componentInstance.unselectedBOMs = unselectedBOMs; // Pass unselected BOMs from other process IDs
      // Handle BOM refresh
      modalRef.componentInstance.refreshBom.subscribe(() => {
        console.log('Refresh BOM event received in addrouting.component.ts');
        this.model.bom_details = [];
      });

      // Handle selected BOM items (multiple)
      modalRef.componentInstance.selectedWarehouse.subscribe((items: any[]) => {
        let anyAdded = false;

        items.forEach((item: any) => {
          const exists = this.model.bom_details.some(
            detail => detail.process_id === process_id && detail.base_line_id === item.base_line_id
          );

          if (!exists) {
            item.process_id = process_id;
            item.last_purchase_price = item.product_std_cost;
            item.remarks = item.remarks || null;
            item.activity_tool_cost = item.activity_tool_cost || null;
            item.unit_cost = item.product_std_cost;
            item.total_cost = item.total_product_cost || null;
            this.model.bom_details.push(item);
            anyAdded = true;
          }
        });
        this.updateTotalMaterialCost();
        if (anyAdded) {
          modalRef.close();
        } else {
          this.alertService.showAlert('Warning!', 'All selected BOM items already exist in this Process Id', 'warning');
        }
      });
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

    else if (type == "tools") {
      modalOptions = {
        keyboard: false,
        size: 'xl'
      };

      const selectedItem = this.model.items.find(item => item.is_selected);
      const process_id = selectedItem ? selectedItem.process_id : '';

      if (process_id == "") {
        this.alertService.showAlert('Warning!', 'Please select one of the Process Ids to add Tools details', 'warning');
        return;
      }

      const modalRef = this.mService.open(FindOpertaionMachineComponent, modalOptions);

      // ✅ Filter already-selected tools for current process_id
      const selectedTOOLs = this.model.tools_details.filter(tools => tools.process_id === process_id);
      const unselectedTOOLs = this.model.tools_details.filter(tools => tools.process_id !== process_id);

      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.process_id = process_id;
      //modalRef.componentInstance.type = "TOOLS_List_only";
      modalRef.componentInstance.type = "Tools";
      modalRef.componentInstance.title = "Find Tools";
      modalRef.componentInstance.preselectedTOOLs = selectedTOOLs;
      modalRef.componentInstance.unselectedTOOLs = unselectedTOOLs;

      // 🔄 Refresh handler
      modalRef.componentInstance.refreshBom.subscribe(() => {
        console.log('Refresh Tools event received in addrouting.component.ts');
        this.model.tools_details = [];
      });

      // ✅ Handle selected Tools items
      modalRef.componentInstance.selectedWarehouse.subscribe((items: any[]) => {
        let anyAdded = false;

        items.forEach((item: any) => {
          const exists = this.model.tools_details.some(
            detail => detail.process_id === item.process_id && detail.machine_id === item.machine_id
          );

          if (!exists) {
            item.process_id = process_id;
            item.machine_no = item.machine_no;
            item.description = item.description || null;
            item.tool_cost = item?.rate_per_hour
            item.total_cost = '';
            item.std_strokes_qty = '';
            item.no_of_tools = 1;
            item.activity_cost = item?.rate_per_hour * 1;
            this.model.tools_details.push(item);
            anyAdded = true;
          }
        });
        this.calculateTotalToolCost()
        if (anyAdded) {
          modalRef.close();
        } else {
          this.alertService.showAlert('Warning!', 'All selected Tools items already exist in this Process Id', 'warning');
        }
      });
    }


    else if (type == "machine") {
      modalOptions = {
        keyboard: false,
        size: 'xl'
      };

      const selectedItem = this.model.items.find(item => item.is_selected);
      const process_id = selectedItem ? selectedItem.process_id : '';

      if (process_id == "") {
        this.alertService.showAlert('Warning!', 'Please select one of the Process Ids to add Machine details', 'warning');
        return;
      }

      const modalRef = this.mService.open(FindOpertaionMachineComponent, modalOptions);

      // ✅ Filter already-selected machines for current process_id
      const selectedMachines = this.model.machine_details.filter(m => m.process_id === process_id);
      const unselectedMachines = this.model.machine_details.filter(m => m.process_id !== process_id);

      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.process_id = process_id;
      modalRef.componentInstance.type = "OperationLink_Machine";
      modalRef.componentInstance.title = "Find Machine";
      modalRef.componentInstance.preselectedTOOLs = selectedMachines;   // Keep naming consistent (ideally rename to preselectedMachines)
      modalRef.componentInstance.unselectedTOOLs = unselectedMachines; // Same here

      // 🔄 Refresh handler
      modalRef.componentInstance.refreshBom.subscribe(() => {
        console.log('Refresh Machine event received in addrouting.component.ts');
        this.model.machine_details = [];
      });

      // ✅ Handle selected Machine items
      modalRef.componentInstance.selectedWarehouse.subscribe((items: any[]) => {

        const selectedArray = Array.isArray(items) ? items : [items];

        let anyAdded = false;

        items.forEach((item: any) => {
          const exists = this.model.machine_details.some(
            detail => detail.process_id === item.process_id && detail.machine_id === item.machine_id
          );

          if (!exists) {
            item.process_id = process_id;
            item.process_code = selectedItem.item_no;
            item.machine_no = item.machine_id;
            item.description = item.description || null;


            item.qty = 1;



            const defaultTime = '10:00';
            item.setup_time_min_qty = defaultTime;
            item.setup_time_measr_min_qty = defaultTime;
            item.setup_time = defaultTime;
            item.setup_time_measr = defaultTime;
            item.alt_setup_time = defaultTime;
            item.alt_setup_time_measr = defaultTime;
            item.setup_time2 = defaultTime;
            item.setup_time2_measr = defaultTime;
            item.setup_time3 = defaultTime;
            item.setup_time3_measr = defaultTime;
            item.machine_process_time = defaultTime;
            item.machine_process_time_measr = defaultTime;
            item.handling_time = defaultTime;
            item.handling_time_measr = defaultTime;

            const defaultRate = '1';

            item.qty_per_hr = 1;
            item.mc_hr_rate = item.rate_per_hour;
            item.activity_cost = item.rate_per_hour * item.qty_per_hr;
            item.labour_qty = defaultRate;
            item.labour_rate_per_hour = defaultRate;
            item.activity_labour_cost = item.labour_qty * item.labour_rate_per_hour;
            item.consumable_cost = defaultRate;

            item.labour_type = '1';

            //item.total = 0;


            this.model.machine_details.push(item);

            const newIndex = this.model.machine_details.length - 1;
            this.onMCInputChange({ target: { value: item.qty } }, newIndex, 'qty');
            this.onMCInputChange({ target: { value: item.consumable_cost } }, newIndex, 'consumable_cost');
            this.onMCInputChange({ target: { value: item.activity_labour_cost } }, newIndex, 'activity_labour_cost');


            anyAdded = true;
          }
        });
        this.updateTotalMachineCost();
        if (anyAdded) {
          modalRef.close();
        } else {
          this.alertService.showAlert('Warning!', 'All selected Machine items already exist in this Process Id', 'warning');
        }
      });
    }




    else if (type == "mainitems") {
      const modalOptions = {
        keyboard: false,
        size: 'lg'
      };

      let modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 1;
      modalRef.componentInstance.type = "Item_Group_BOM_only";

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log("Selected item:", item);

        // Map selected item data into the model
        this.model.item_id = item.id;
        this.model.item_no = item.item_no;
        this.model.item_description = item.name;
        this.model.BOM_id = item.BOM_id;

        modalRef.close();

        const process_id = this.model.process_id; // Ensure process_id exists in the model
        if (this.model.BOM_id) {
          this.apiService.get('billmaterials/get_Bom_List/' + this.model.BOM_id).subscribe(data => {
            let bom_details_view = data.data;
            this.model.bom_details_view = bom_details_view;



          });
          // const bomModalRef = this.mService.open(FindbomComponent, modalOptions);
          // bomModalRef.componentInstance.item_listed = this.model.BOM_id;
          // bomModalRef.componentInstance.type = "getByBOMListOnly";

          // // Call the method in FindBomComponent directly
          // bomModalRef.componentInstance.getByBOMListOnly(this.model.BOM_id);

          // bomModalRef.componentInstance.filteredWarehouses.subscribe((bomDetails: any[]) => {
          //   console.log("Fetched BOM details:", bomDetails);

          //   // Ensure bom_details_view exists before pushing data
          //   if (!this.model.bom_details_view) {
          //     this.model.bom_details_view = [];
          //   }

          //   bomDetails.forEach((bomItem: any) => {
          //     const exists = this.model.bom_details_view.some(detail =>
          //       detail.process_id === process_id && detail.base_line_id === bomItem.base_line_id
          //     );

          //     if (!exists) {
          //       // Add additional attributes to the BOM item
          //       bomItem.process_id = process_id;
          //       bomItem.last_purchase_price = bomItem.product_std_cost;
          //       bomItem.remarks = bomItem.remarks || null;
          //       bomItem.activity_tool_cost = bomItem.activity_tool_cost || null;
          //       bomItem.total_cost = bomItem.total_cost || null;

          //       // Push the BOM item into the bom_details_view array
          //       this.model.bom_details_view.push(bomItem);
          //       console.log("Added BOM item to bom_details_view:", bomItem);
          //     } else {
          //       console.warn(`Item with process_id ${process_id} and base_line_id ${bomItem.base_line_id} already exists.`);
          //     }
          //   });
          // });
        }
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
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        this.model.items[index].quantity = 1;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].uom_code = item.uom_group_id;
        this.model.items[index].tax_code = item.p_tax_group_id;
        this.model.items[index].discount = 0.00;
        this.model.items[index].item_no = item.item_no;
        //this.model.items[index].total = this.calculateTotal(this.model.items[index]);

        //this.updateGrandTotal();

        this.addInput('');

        modalRef.close();
      });
    }

    else if (type == "operations") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };

      modalRef = this.mService.open(FindOpertaionComponent, modalOptions);
      modalRef.componentInstance.item_listed = '';

      modalRef.componentInstance.selectedWarehouse.subscribe(async (item: any) => {
        let close_flg = 0;
        const exists = this.model.items.some(
          detail => detail.process_id === item.id
        );

        if (!exists) {
          this.model.items[index].process_id = item.id;
          this.model.items[index].process_description = item.description;
          this.model.items[index].sequance_no = 1;
          this.model.items[index].work_place = 'Inhouse';
          this.model.items[index].work_center = "1";
          this.model.items[index].warehouse_id = this.warehouse_list?.[0]?.id || null;
          this.model.items[index].inventory_type = (item.type == "Inventory");
          this.model.items[index].item_no = item.item_no;
          this.model.items[index].item_name = item.item_name;

          this.addInput('');
          close_flg = 1;

          // ✅ Check if process_id is selected
          const selectedItem = this.model.items.find(item => item.is_selected);
          const process_id = selectedItem ? selectedItem.process_id : item.id; // Fallback to current item
          // alert(process_id)


          if (!process_id) {
            this.alertService.showAlert(
              'Warning!',
              'Please select one of the Process Ids to add machine details.',
              'warning'
            );
          }
          // else {
          //   // ✅ Ask BEFORE API call
          //   // const confirmMapping = window.confirm("Do you want to map the machine details for this process?");
          //   // if (confirmMapping) {
          //     const result = await this.alertService.showConfirm(
          //       'Are you sure?',
          //       'You cannot change this document after you have added it. Continue?'
          //     );

          //     if (result.isConfirmed) {
          //     const type = 'Machine';

          //     this.apiService.post('operations/getMachines', { process_id, type })
          //       .subscribe(response => {
          //         if (response.status) {
          //           const machines = response.data;

          //           machines.forEach((machine: any) => {
          //             const existsMachine = this.model.machine_details.some(
          //               detail => detail.process_id === machine.process_id && detail.machine_id === machine.machine_id
          //             );

          //             if (!existsMachine) {
          //               this.model.machine_details.push(machine);
          //             }
          //           });
          //         }
          //       });
          //   }

          // }
        } else {
          this.alertService.showAlert('Warning!', 'Process already exists', 'warning');
          return;
        }

        if (close_flg == 1) {
          modalRef.close();
        }
      });
    }
    else if (type == "prefered_by") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Save the ID
        this.model.prefered_by = item.id;

        // Save the display name (use the `name` field from response)
        this.model.prefered_by_name = item.name;
        // or if you want first + last name manually:
        // this.model.prefered_by_name = `${item.first_name} ${item.last_name}`;

        modalRef.close();
      });
    }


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
  }
  back() {
    this.tabService.back('masters/comp-routing', this.tabId);
    //  this.router.navigateByUrl('masters/comp-routing');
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
  //         let res = data.data;
  //         let id = res.id;
  //         console.log("res:", res);
  //         delete res.id;
  //         if (type == "enquiry") {
  //           delete res.enquiry_no;
  //           delete res.enquiry_date;
  //         }
  //         else if (type == "quotation") {
  //           delete res.quotaion_no;
  //           delete res.quotaion_date;
  //         }


  //         //   this.model = { ...this.model, ...res };
  //         this.model.items = res;
  //         this.model.items.forEach(item => {
  //           if (type == "orders") {
  //             item.base_type = "Orders";
  //           }

  //           else if (type == "receipt") {
  //             item.base_type = "purchase_receipt";
  //           }
  //           item.base_id = item.order_id;
  //           item.base_line_id = item.id;
  //           item.id = '';
  //           item.quantity = 1;
  //         });
  //         //this.model.items.forEach(item =>  item.quantity = 1);
  //         this.model.remarks = "Based on Purchase " + type + " " + item_id + ".\n";
  //         this.model.items.push({
  //           id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
  //           discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', quotation_quantity: ''
  //         });
  //         console.log("Final items:", this.model);
  //         this.updateGrandTotal();
  //       }
  //     );
  // }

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

  deleteItem(item: any, index: number, table_type: any): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this record?')
      .then((result) => {
        if (result.isConfirmed) {

          const item_id = item.id;
          let url_str: any;
          if (table_type == "Items") {
            url_str = 'componentrouting/deleteItem/' + item_id;
            this.model.items.splice(index, 1);
          }
          else if (table_type == "Machines") {
            url_str = 'componentrouting/deleteMachine/' + item_id;
            this.model.machine_details.splice(index, 1);
          }
          else if (table_type == "Tools") {
            url_str = 'componentrouting/deleteTool/' + item_id;
            this.model.tools_details.splice(index, 1);
          }
          else if (table_type == "BOM") {
            url_str = 'componentrouting/deleteBOM/' + item_id;
            this.model.bom_details.splice(index, 1);
          }

          this.apiService.get(url_str)
            .subscribe(
              data => {
                const response = data.data;
                if (response.status == 'success') {
                  this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
                }
                else {
                  this.alertService.showAlert('Warning!', response.message, 'error');
                }
              }
            );
          // Ensure change detection picks up the change
          // this.model.items = [...this.model.items];
          // this.updateGrandTotal();

        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });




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
  ngOnChanges(changes: SimpleChanges): void {

    if (changes['model']) {
      this.formChanged = true;
      console.log('Model changed:', changes['model'].currentValue);
    }
  }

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
  //   return this.apiService.get('componentrouting/getNextItem').toPromise().then(data => {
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

    this.apiService.post('componentrouting/searchDocumentNo', { document_no: document_no })
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
          this.model.items.push({
            id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "", status: 'active',
            discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', quotation_quantity: ''
          });
        }
      );
  }


  findRecord() {
    this.title = "View Purchase Invoice";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'componentrouting');
  }

  addNewRecord() {
    this.title = "View Purchase Invoice";
    this.title = "Add Purchase Invoice";
    this.iconButtonService.addNewRecord('componentrouting');
  }

  previousRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.previousRecord(this.findNo, 'componentrouting');
  }

  nextRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.nextRecord(this.findNo, 'componentrouting');
  }

  firstRecord() {
    this.title = "View Purchase Invoice";
    this.iconButtonService.firstRecord('componentrouting');
  }

  async lastRecord() {
    this.title = "View Purchase Invoice";
    await this.iconButtonService.lastRecord(this.findNo, 'componentrouting');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'componentrouting');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Invoice";
    await this.iconButtonService.duplicateRecord('componentrouting', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'componentrouting');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'componentrouting');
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
}


