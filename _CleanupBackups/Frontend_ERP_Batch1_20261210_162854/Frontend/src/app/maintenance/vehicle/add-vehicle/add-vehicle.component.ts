import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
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
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';

import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { Subscription } from 'rxjs';
import { AlertService } from 'src/app/_services/alert.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';

import { FindOpertaionComponent } from 'src/app/masters/operations/find-opertaion/find-opertaion.component';
import { FindorderComponent } from 'src/app/sales/orders/findorder/findorder.component';
import { FindSalesOrderComponent } from 'src/app/sales/orders/find-sales-order/find-sales-order.component';

import { FindShiftComponent } from 'src/app/masters/shift/find-shift/find-shift.component';
import { FindChecklistComponent } from '../../pm-checklist/find-checklist/find-checklist.component';
@Component({
  selector: 'app-add-vehicle',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-vehicle.component.html',
  styleUrl: './add-vehicle.component.scss',
  providers: [DecimalPipe]
})
export class AddVehicleComponent {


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
  types = "vehicles";
  title: any = "";
  model: any = {
    id: '', location_id: '1', item_group_id: '1', vehicle_id: '', vehicle_name: '', status: '1',
    registration_no: '', model_no: '', chassis_no: '', engine_no: '', fuel_type: '', make: '', color: '',
    mulikia_exp_date: '', service_expiry_date: '', petrol_card_no: '', pc_expiry_date: '', seat_capacity: '',
    supplier_id: '', supplier_name: '', purchase_date: '', opening_reading_km: '', uom_code: '', price: '', invoice_no: '',
    invoice_date: '', recovery_period: '', depreciation: '', purchase_comments: '', insurance_company: '', policy_no: '',
    policy_name: '', policy_start_date: '', policy_end_date: '', payment: '', deductible: '', insurance_remarks: '', remarks: '',
    certificates:[]
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() itemId: any = { id: '' };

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
  item_list: any;
  fuel_type_list: any = ['Petrol', 'Diesel']
  // status_list: any = [
  //   { id: 1, name: 'Open' },
  //   { id: 2, name: 'Closed' }
  // ];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  transfer_type_list: any = ['Regular'];
  filterby_list: any = ['Process'];
  print_source_list: any = [];
  status_list: any = [{ id: 1, name: 'Active' }, { id: 2, name: 'In-Active' }, { id: 3, name: 'Under Maintenance' }]
  //iconButtonConfig: { name: string; action: string }[];
  formChanged: any = false;
  chartaccount_list: any;
  private menuId = 134; // The ID for this menu
  public userPermissions: any = {};
  table_type: any;
  table_index: any;
  item_groups_list: any;
  vehicle_category_list: any;
  frequency_list: any = [
    "Daily",
    "Weekly",
    "Monthly",
    "Quarterly",
    "Half Yearly",
    "Annually",
  ];
  fixed_asset_id: any;
  disable_flg: boolean = true;
  userbranch_list: any = [];
  default_branch_id: string;
  certifiacte_list: any = [];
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
    public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
  }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;

    //  this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('sales_invoice');
    //  this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('sales_invoice');
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        console.log('Received model data in parent:', this.model);
      }
    });
    this.route.params.subscribe(params => {

      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }

      console.log("branchId:", params);
      if (this.itemId?.id == "") {
        this.title = "Add " + this.title;
        this.btnName = "Save";
        this.getNextItem();
        this.editMode = true;
        this.disable_flg = true;
        this.model.branch_id = this.default_branch_id;
        // let invoice_date = this.current_date.toISOString().slice(0, 10);
        // this.model.invoice_date = invoice_date;
        // // this.model.posting_date = this.addOneMonth(this.current_date);
        // this.model.posting_date = invoice_date;
      }
      else {
        //this.status_list = ['Planned', 'Released', 'Closed']
        this.title = "Edit " + this.title;
        this.editMode = true;
        this.disable_flg = false;
        this.btnName = "Update";
        this.getItemData(this.itemId?.id);
        // setTimeout(() => {
        //   this.selectCountry(this.model.country_id); 
        // }, 2000);
      }
    });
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
      //this.updateGrandTotal();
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
    this.apiService.get('vehicles/getNextItem')
      .subscribe(
        data => {
          this.model.ref_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('vehicles/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
          //this.updateTotal();
          // this.model.items.push({
          //   id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
          //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
          // });
        }
      );
  }

  getWOItemData(wo_id: any) {
    this.apiService.get('workorder/getByWorkorderId/' + wo_id)
      .subscribe(
        data => {

          this.model.items = data.data;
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

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.sales_emp_list = dataList?.sales_emp_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.item_groups_list = dataList?.item_groups_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.country_list = dataList?.country_list;
          this.vehicle_category_list = dataList?.vehicle_category_list;
          this.userbranch_list = dataList?.userbranch_list;
          //  this.fixed_asset_id = dataList?.fixed_asset_id;
          //  this.model.item_group_id = this.fixed_asset_id;
          this.certifiacte_list = dataList?.certifiacte_list;
          this.loadWhse();

        });
  }

  async loadWhse() {
    const whse_list = this.model.certificates;


    if (this.certifiacte_list && whse_list.length == 0) {

      this.model.certificates = this.certifiacte_list.map((warehouse) => ({
        id: '',
        vehicle_id: this.id,
        certificate_id: warehouse.id,
        certificate_name: warehouse.name,
        certificate_no: '',
        start_date: '',
        end_date: '',
        remarks: ''
      }));

    }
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

    this.apiService.post('vehicles/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setVehicleDataList(data.data);
            // this.back();
            //this.modalService.close();
            this.activeModal.close();
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('vehicles/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setVehicleDataList(data.data);
            // this.back();
            //this.modalService.close();
            this.activeModal.close();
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
    if (type == "vehicle") {
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_group_id = this.model.item_group_id; //sales item  
      modalRef.componentInstance.type = "Item_Group_Exclude_Vehicle";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('paymentMeans:', item);
        this.model.vehicle = item;
        this.model.vehicle_id = item.id;
        this.model.vehicle_name = item.name;
        modalRef.close();
      });
    }
    else if (type == "workorder") {
      const modalRef = this.mService.open('FindWoComponent', modalOptions);
      modalRef.componentInstance.modalRef = modalRef;

      modalRef.componentInstance.item_listed = this.model.operation_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        this.model.workorder = item;
        this.model.wo_id = item.id;
        let document_date = item.document_date.slice(0, 10);
        this.model.wo_date = document_date;
        this.getWOItemData(item.id);
        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    }
    else if (type == "pmchecklist") {

      modalRef = this.mService.open(FindChecklistComponent, modalOptions);

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log("item:", item);
        this.model.checklist = item;
        this.model.pm_checklist_id = item.id;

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
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 2; //sales item
      modalRef.componentInstance.item_group_id = this.model.item_group_id; //sales item  
      modalRef.componentInstance.type = "Item_Group_Exclude_Vehicle";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        this.model.items[index].item_name = item.name;
        this.model.items[index].quantity = 1;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].uom_code = item.uom_code;
        // this.model.items[index].discount = 0.00;
        this.model.items[index].item_no = item.item_no;
        // this.model.items[index].base = item.item_no;
        //this.model.items[index].total = this.calculateTotal(this.model.items[index]);

        this.calculteRejectQty();

        this.addInput('');

        modalRef.close();
      });
    }
    else if (type == "supplier") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.supplier = item;
        this.model.supplier_id = item.id;
        this.model.supplier_name = item.name;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "orders") {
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
    this.router.navigateByUrl('maintenance/vehicles');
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

  toggleCertificateSelected(event: any, item: any) {
    this.model.certificates.forEach(warehouse => {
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
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this row')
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
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'vehicles');
  }

  addNewRecord() {

    this.title = "Add Work In Progress";
    this.iconButtonService.addNewRecord('vehicles');
  }

  previousRecord() {
    this.title = "View Work In Progress";
    this.iconButtonService.previousRecord(this.findNo, 'vehicles');
  }

  nextRecord() {
    this.title = "View Work In Progress";
    this.iconButtonService.nextRecord(this.findNo, 'vehicles');
  }

  firstRecord() {
    this.title = "View Work In Progress";
    this.iconButtonService.firstRecord('vehicles');
  }

  async lastRecord() {
    this.title = "View Work In Progress";
    await this.iconButtonService.lastRecord(this.findNo, 'vehicles');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'vehicles');
  }

  async duplicateRecord() {
    this.title = "Add Work In Progress";
    await this.iconButtonService.duplicateRecord('vehicles', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'vehicles');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'vehicles');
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
  //     this.alertService.showConfirm('Are you sure?', 'Do you want to delete this row')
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

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }
}

