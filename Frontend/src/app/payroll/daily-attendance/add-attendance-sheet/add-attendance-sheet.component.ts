import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { TabService } from 'src/app/_services/tab.service';
import * as XLSX from 'xlsx';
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

import { FindOpertaionComponent } from 'src/app/masters/operations/find-opertaion/find-opertaion.component';
import { FindorderComponent } from 'src/app/sales/orders/findorder/findorder.component';
import { FindSalesOrderComponent } from 'src/app/sales/orders/find-sales-order/find-sales-order.component';
import { FindPayPeriodComponent } from 'src/app/masters/pay-period/find-pay-period/find-pay-period.component';
import { UsersService } from 'src/app/_services/users.service';

@Component({
  selector: 'app-add-attendance-sheet',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-attendance-sheet.component.html',
  styleUrl: './add-attendance-sheet.component.scss',
  providers: [DecimalPipe]
})
export class AddAttendanceSheetComponent {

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
pay_period_list: any[] = [];
  fileUrl = DattaConfig.fileUrl;
  types = "work_order";
  title: any = "Add";
  model: any = {
    attendance_date: '',
    attendance_no: '',
    emp_type_id: '',
    document_date: '',
    location_id: '',
    status: 'Open',
    pay_period_id: '',

    items: [],

  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() state: any;
  @Input('itemId') itemId!: number | String;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;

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
  attendance_list: any = ['Present', 'Absent', 'Holiday', 'AL', 'SL', 'EL', 'CL'];
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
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
  orderfor_list: any = ['Assembly', 'Production', 'Special'];
  wip_tracking_list: any = [];
  emp_type_list: any = [];
  status_list: any = ['Planned', 'Released', 'Closed']
  holiday_list: any = [];
  //iconButtonConfig: { name: string; action: string }[];
  formChanged: any = false;
  chartaccount_list: any;
  private menuId = 121; // The ID for this menu
  public userPermissions: any = {};
  table_type: any;
  table_index: any;
  holiday: any;
  payroll_setup: any;
  btn_disable: boolean = false;
  login_user: any;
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
    private userService: UsersService,
  ) {
    this.login_user = this.userService.getEmpDetails();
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
      if (this.itemId == "") {
        // this.title = "Add Bill of Materials";
        this.btnName = "Save";
        this.btn_disable = false;
        this.getNextItem();
        // this.status_list = ['Open']
        let document_date = this.current_date.toISOString().slice(0, 10);
        this.model.document_date = document_date;
        // this.model.posting_date = this.addOneMonth(this.current_date);
        this.model.attendance_date = document_date;
        this.model.prepared_by = this.login_user.id;
        this.model.preparedBy = this.login_user || { last_name: '', first_name: '', name: '' };
      //  this.updateHolidayStatus();
      }
      else {
        //this.status_list = ['Planned', 'Released', 'Closed']
        //  this.title = "Edit Bill of Materials";
        this.btn_disable = true;
        this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.itemId);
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

     this.getPayPeriods();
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

  updateHolidayStatus() {
    this.model.items.forEach(item => {
      // Determine if the date is a holiday
      const isHoliday = !!this.checkHoliday(this.model.attendance_date);

      // Update the item's holiday status and hours worked
      item.holiday = isHoliday;
      item.hours_worked = isHoliday ? 0 : this.payroll_setup.no_of_hours_per_day;

      // Set the attendance to 'Present' only if it's not a holiday
      item.attendance = isHoliday ? 'Holiday' : 'Present';
    });
  }

  onInputChange(event: any, index: number, field: string) {
    const val = field === 'holiday' ? event.target.checked : event.target.value;

    // Update the field value
    this.model.items[index][field] = val;

    // If 'holiday' field is changed, update 'hours_worked'
    if (field === 'holiday') {
      this.model.items[index]['hours_worked'] = val ? 0 : this.payroll_setup.no_of_hours_per_day;
      this.model.items[index]['attendance'] = val ? 'Holiday' : 'Present';
    }

  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }

  checkHoliday(attendance_date) {
    // Ensure attendance_date is a Date object
    const attendanceDate = new Date(attendance_date);

    const holiday = this.holiday_list.find(item => {
      const startDate = new Date(item.start_date);
      const endDate = new Date(item.end_date);

      return startDate <= attendanceDate && attendanceDate <= endDate;
    });

    return holiday || null;  // Returns null if no holiday is found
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
 
  send() { this.ngForm.onSubmit(undefined); }
  saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;
    // let alert_flg = 0;
    // let make_order_qty = this.model.items.forEach((item) => {
    //     if(item.planned_qty == "")
    //     {
    //       alert_flg = 1;

    //     }

    // });

    // if(alert_flg)
    //   {
    //     this.alertService.showAlert("Warning!", "Please enter Planned Qty.", "warning");
    //     return;
    //   }


    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  getNextItem() {
    this.apiService.get('dailyattendance/getNextItem')
      .subscribe(
        data => {
          this.model.attendance_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('dailyattendance/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;

        }
      );
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.emp_type_list = dataList?.emp_type_list;
          this.location_list = dataList?.location_list;
          this.holiday_list = dataList?.holiday_list;
          this.payroll_setup = dataList?.payroll_setup;
        });
  }

  // selectCountry(country_id: any) {

  //   for (var i = 0; i < this.country_list.length; i++) {
  //     if (this.country_list[i].id == country_id) {
  //       this.state_list = this.country_list[i]?.state_list;

  //     }
  //   }
  // }

  getEmployeeList(): void {
    console.log('Model changed:', this.model.emp_type_id);
    this.apiService.post('dailyattendance/getEmployeeListByType', { emp_type_id: this.model.emp_type_id, attendance_date: this.model.attendance_date })
      .subscribe(
        data => {
          if (data.status == "success") {
            this.model.items = data.data;
            // this.updateHolidayStatus();
            // this.toastr.success(data.message, 'Success');
            // this.masterService.setDataList(data.data);
            // this.back();
            //this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  saveItem(model: any) {

    this.apiService.post('dailyattendance/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDAttendanceList(data.data);
            this.back();
            //this.modalService.close();
            this.activeModal.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

     if (this.model.approved_by == '' || this.model.approved_by == null) {
      this.alertService.showAlert('Warning', 'Please select Approved By', 'info');
      return;
    }
    // if (this.model.approved_status == "" || this.model.approved_status == null) {
    //   this.alertService.showAlert('Warning', 'Please select Approved Status', 'info');
    //   return;
    // }

    if (this.model.approved_status == "Yes"){
      this.model.status = "Approved"
    }

    let itemId = model.id;
    this.apiService.post('dailyattendance/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDAttendanceList(data.data);
            this.back();
            //this.modalService.close();
            this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  calculteRejectQty() {
    let make_order_qty = this.model.order_details.reduce((sum, item) => {
      const itemTotal = parseFloat(item.planned_qty) || 0;
      console.log(`Item total: ${itemTotal}`);
      return sum + itemTotal;
    }, 0);
    this.model.make_order_qty = make_order_qty;


    let rejection_qty = 0;
    if (this.model.incl_rejection_norms) {
      const rejection_percent = parseFloat(this.model.rejection_percent) || 0;
      rejection_qty = make_order_qty * (rejection_percent / 100);
    }
    else {
      this.model.rejection_percent = "";
    }
    this.model.rejection_qty = this.formatNumber(rejection_qty);
    let total_order_qty = make_order_qty + rejection_qty;
    this.model.total_order_qty = total_order_qty;

    this.calculateBaseQty();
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
      const modalRef = this.mService.open('FindBomitemsComponent', modalOptions);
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
        this.model.items.push(...item.bom_items)

        this.model.routings.push(...item.routing);
        // this.model.order_details.push(...item.order_details);
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        //this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "pay_period") {
      const modalRef = this.mService.open(FindPayPeriodComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        this.model.pay_period = item;
        this.model.pay_period_id = item.id;
        this.model.pay_period_code = item.pay_period_code;
        modalRef.close();
      });
    }
    else if (type == "prepared_by" || type == "approved_by") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        if (type == "prepared_by") {
          this.model.preparedBy = item;
          this.model.prepared_by = item.id;
        }
        else if (type == "approved_by") {
          this.model.approvedBy = item;
          this.model.approved_by = item.id;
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
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 2; //sales item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        this.model.items[index].name = item.name;
        this.model.items[index].quantity = 1;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].tax_code = item.s_tax_group_id;
        this.model.items[index].discount = 0.00;
        this.model.items[index].item_no = item.item_no;
        //   this.model.items[index].total = this.calculateTotal(this.model.items[index]);

        //  this.updateGrandTotal();

        this.addInput('');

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
    else if (type == "operations") {
      modalRef = this.mService.open(FindOpertaionComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        // this.getFindItemData(item, 'delivery')
      });
    }
    // else if (type == "freight_charges") {
    //   console.log("this.model.freight_charges:", this.model.freight_charges)
    //   modalRef = this.mService.open(FreightChargesComponent, modalOptions);
    //   modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
    //   modalRef.componentInstance.freightCharges.subscribe((item: any) => {
    //     console.log('freight charges:', item);
    //     this.model.freight_charges = item;

    //     let freight_amount = this.model.freight_charges.reduce((sum, item) => {
    //       const itemTotal = parseFloat(item.net_amount) || 0;
    //       console.log(`Item total: ${itemTotal}`);
    //       return sum + itemTotal;
    //     }, 0);

    //     this.model.freight = freight_amount;
    //     this.updateGrandTotal();
    //   });
    // }
    // else if (type == "payment_means") {
    //   modalRef = this.mService.open(PaymentMeansComponent, modalOptions);
    //   modalRef.componentInstance.overall_amount = this.model.total;
    //   modalRef.componentInstance.payment_means = this.model.payment_means || {};
    //   modalRef.componentInstance.paymentMeans.subscribe((item: any) => {
    //     console.log('paymentMeans:', item);
    //     this.model.payment_means = item;
    //     this.model.applied_amount = item.paid_amount;
    //     this.updateGrandTotal();
    //   });
    // }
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
    this.tabService.back('payroll/daily-attendance', this.tabId);
    //  this.router.navigateByUrl('payroll/daily-attendance');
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
    this.title = "View Work Order";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'dailyattendance');
  }

  addNewRecord() {

    this.title = "Add Work Order";
    this.iconButtonService.addNewRecord('dailyattendance');
  }

  previousRecord() {
    this.title = "View Work Order";
    this.iconButtonService.previousRecord(this.findNo, 'dailyattendance');
  }

  nextRecord() {
    this.title = "View Work Order";
    this.iconButtonService.nextRecord(this.findNo, 'dailyattendance');
  }

  firstRecord() {
    this.title = "View Work Order";
    this.iconButtonService.firstRecord('dailyattendance');
  }

  async lastRecord() {
    this.title = "View Work Order";
    await this.iconButtonService.lastRecord(this.findNo, 'dailyattendance');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'dailyattendance');
  }

  async duplicateRecord() {
    this.title = "Add Work Order";
    await this.iconButtonService.duplicateRecord('dailyattendance', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'dailyattendance');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'dailyattendance');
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

  get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model.items.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }


  // Add this method to your component class
importExcel(event: any): void {
  const file = event.target.files[0];
  if (!file) return;

  const fileReader = new FileReader();
  fileReader.onload = (e: any) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      
      // Convert to JSON
      const excelData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      this.processExcelData(excelData);
      
    } catch (error) {
      this.toastr.error('Error reading Excel file', 'Error');
      console.error('Error reading Excel:', error);
    }
  };
  fileReader.readAsArrayBuffer(file);
  
  // Reset file input
  event.target.value = '';
}



extractValue(row: any[], key: string): string {
  if (!row || row.length < 2) return '';
  
  for (let i = 0; i < row.length - 1; i++) {
    if (row[i]?.toString().trim() === key) {
      return row[i + 1]?.toString().trim() || '';
    }
  }
  return '';
}

extractFirstName(fullName: string): string {
  if (!fullName) return '';
  const names = fullName.split(' ');
  return names[0] || '';
}

extractLastName(fullName: string): string {
  if (!fullName) return '';
  const names = fullName.split(' ');
  return names.slice(1).join(' ') || '';
}



parseNumber(value: any): number {
  if (value === null || value === undefined) return 0;
  const num = parseFloat(value);
  return isNaN(num) ? 0 : num;
}

formatDate(dateValue: any): string {
  if (!dateValue) return '';
  
  if (dateValue instanceof Date) {
    return dateValue.toISOString().split('T')[0];
  }
  
  if (typeof dateValue === 'string') {
    // Handle different date formats
    const date = new Date(dateValue);
    if (!isNaN(date.getTime())) {
      return date.toISOString().split('T')[0];
    }
    
    // Handle Excel serial date numbers
    if (/^\d+$/.test(dateValue)) {
      const excelDate = parseInt(dateValue);
      const date = new Date((excelDate - 25569) * 86400 * 1000);
      return date.toISOString().split('T')[0];
    }
  }
  
  return '';
}


triggerFileInput(): void {
  this.fileInput.nativeElement.click();
}



// processExcelData(excelData: any[]): void {
//   if (!excelData || excelData.length < 7) {
//     this.toastr.error('Invalid Excel format', 'Error');
//     return;
//   }

//   try {
//     // Extract header information
//     const attendanceDateRaw = this.extractValue(excelData[0], 'Attendance Date :');
//     const employeeType = this.extractValue(excelData[1], 'Employee Type :');
//     const location = this.extractValue(excelData[2], 'Location :');
//     const payPeriodFromExcel = this.extractValue(excelData[3], 'Pay Period :');
    
//     console.log('Raw attendance date from Excel:', attendanceDateRaw);
    
//     // FORCE CURRENT DATE - Skip the broken Excel date parsing entirely
//     const currentDate = new Date();
//     this.model.attendance_date = this.formatDateToYYYYMMDD(currentDate);
//     console.log('Using current date instead of Excel date:', this.model.attendance_date);
    
//     if (employeeType) {
//       this.model.emp_type_id = parseInt(employeeType) || employeeType;
//       console.log("this.model.emp_type_id", this.model.emp_type_id);
//     }
//     if (location) {
//       this.model.location_id = parseInt(location) || location;
//     }

//     if (payPeriodFromExcel) {
//       this.matchPayPeriod(payPeriodFromExcel);
//     }
    
//     // Rest of your code remains the same...
//     const headerRowIndex = this.findHeaderRow(excelData);
//     if (headerRowIndex === -1) {
//       this.toastr.error('Could not find header row in Excel', 'Error');
//       return;
//     }
    
//     const headers = excelData[headerRowIndex];
//     const dataRows = excelData.slice(headerRowIndex + 1);
    
//     const columnMap = this.mapColumns(headers);
//     const employeeItems = [];
    
//     for (let i = 0; i < dataRows.length; i++) {
//       const row = dataRows[i];
//       if (!row || row.length === 0 || !row[columnMap.employeeId]) continue;
      
//       const attendanceValue = row[columnMap.attendance]?.toString().trim();
//       console.log("attendanceValue", attendanceValue);
      
//       const holidayValue = row[columnMap.holiday];
      
//       const item = {
//         id: '',
//         employee_id: '',
//         emp_no: row[columnMap.employeeId]?.toString() || '',
//         first_name: this.extractFirstName(row[columnMap.employeeName]?.toString() || ''),
//         last_name: this.extractLastName(row[columnMap.employeeName]?.toString() || ''),
//         emp_code: row[columnMap.employeeCode]?.toString() || '',
//         holiday: this.parseHoliday(holidayValue),
//         hours_worked: this.parseNumber(row[columnMap.hoursWorked]),
//         attendance: this.parseAttendance(attendanceValue),
//         ot_hours: this.parseNumber(row[columnMap.otHours]),
//         bp_project_id: null,
//         remarks: row[columnMap.remarks]?.toString() || '',
//         is_active: 1
//       };
      
//       employeeItems.push(item);
//     }
    
//     this.model.items = employeeItems;
//     this.toastr.success(`Imported ${employeeItems.length} employee records from Excel`, 'Success');
    
//   } catch (error) {
//     this.toastr.error('Error processing Excel data', 'Error');
//     console.error('Error processing Excel:', error);
//   }
// }

processExcelData(excelData: any[]): void {
  if (!excelData || excelData.length < 7) {
    this.toastr.error('Invalid Excel format', 'Error');
    return;
  }

  try {
    
    const attendanceDateRaw = this.extractValue(excelData[0], 'Attendance Date :');
    const employeeTypeName = this.extractValue(excelData[1], 'Employee Type :'); 
    const locationName = this.extractValue(excelData[2], 'Location :'); 
    const payPeriodFromExcel = this.extractValue(excelData[3], 'Pay Period :');
    
    console.log('Raw data from Excel - Employee Type:', employeeTypeName, 'Location:', locationName);
    
    
    const employeeTypeId = this.getEmployeeTypeIdByName(employeeTypeName);
    const locationId = this.getLocationIdByName(locationName);
    
 
    const currentDate = new Date();
    this.model.attendance_date = this.formatDateToYYYYMMDD(currentDate);
    console.log('Using current date instead of Excel date:', this.model.attendance_date);
    
    if (employeeTypeId) {
      this.model.emp_type_id = employeeTypeId;
      console.log("Converted Employee Type Name to ID:", employeeTypeName, "->", employeeTypeId);
    }
    if (locationId) {
      this.model.location_id = locationId;
      console.log("Converted Location Name to ID:", locationName, "->", locationId);
    }

    if (payPeriodFromExcel) {
      this.matchPayPeriod(payPeriodFromExcel);
    }
    

    const headerRowIndex = this.findHeaderRow(excelData);
    if (headerRowIndex === -1) {
      this.toastr.error('Could not find header row in Excel', 'Error');
      return;
    }
    
    const headers = excelData[headerRowIndex];
    const dataRows = excelData.slice(headerRowIndex + 1);
    
    const columnMap = this.mapColumns(headers);
    const employeeItems = [];
    
    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i];
      if (!row || row.length === 0 || !row[columnMap.employeeId]) continue;
      
      const attendanceValue = row[columnMap.attendance]?.toString().trim();
      console.log("attendanceValue", attendanceValue);
      
      const holidayValue = row[columnMap.holiday];
      
      const item = {
        id: '',
        employee_id: '',
        emp_no: row[columnMap.employeeId]?.toString() || '',
        first_name: this.extractFirstName(row[columnMap.employeeName]?.toString() || ''),
        last_name: this.extractLastName(row[columnMap.employeeName]?.toString() || ''),
        emp_code: row[columnMap.employeeCode]?.toString() || '',
        holiday: this.parseHoliday(holidayValue),
        hours_worked: this.parseNumber(row[columnMap.hoursWorked]),
        attendance: this.parseAttendance(attendanceValue),
        ot_hours: this.parseNumber(row[columnMap.otHours]),
        bp_project_id: null,
        remarks: row[columnMap.remarks]?.toString() || '',
        is_active: 1
      };
      
      employeeItems.push(item);
    }
    
    this.model.items = employeeItems;
    this.toastr.success(`Imported ${employeeItems.length} employee records from Excel`, 'Success');
    
  } catch (error) {
    this.toastr.error('Error processing Excel data', 'Error');
    console.error('Error processing Excel:', error);
  }
}


getEmployeeTypeIdByName(empTypeName: string): any {
  if (!empTypeName) return null;
  
  const empType = this.emp_type_list.find(type => 
    type.name.toLowerCase() === empTypeName.toLowerCase()
  );
  return empType ? empType.id : null;
}

getLocationIdByName(locationName: string): any {
  if (!locationName) return null;
  
  const location = this.location_list.find(loc => 
    loc.name.toLowerCase() === locationName.toLowerCase()
  );
  return location ? location.id : null;
}


private formatDateToYYYYMMDD(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}


private formatDateProperly(dateValue: any): string {
  console.log('Formatting date value:', dateValue, 'Type:', typeof dateValue);
  
  // If it's already a proper Date object
  if (dateValue instanceof Date && !isNaN(dateValue.getTime())) {
    return this.formatDateToYYYYMMDD(dateValue);
  }
  
  // If it's a string that contains the invalid date
  if (typeof dateValue === 'string' && dateValue.includes('+045929')) {
    console.warn('Invalid date detected, using current date instead');
    return this.formatDateToYYYYMMDD(new Date());
  }
  
  // If it's an Excel serial date number
  if (typeof dateValue === 'number') {
    return this.excelSerialToDate(dateValue);
  }
  
  // Try to parse as regular date string
  try {
    const parsedDate = new Date(dateValue);
    if (!isNaN(parsedDate.getTime())) {
      return this.formatDateToYYYYMMDD(parsedDate);
    }
  } catch (e) {
    console.warn('Failed to parse date, using current date');
  }
  
  // Fallback to current date
  return this.formatDateToYYYYMMDD(new Date());
}

private excelSerialToDate(serial: number): string {
  // Excel date serial number to JavaScript Date conversion
  const utc_days = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;
  const date_info = new Date(utc_value * 1000);
  
  // Adjust for timezone
  const fractional_day = serial - Math.floor(serial) + 0.0000001;
  let total_seconds = Math.floor(86400 * fractional_day);
  
  const seconds = total_seconds % 60;
  total_seconds -= seconds;
  
  const hours = Math.floor(total_seconds / (60 * 60));
  const minutes = Math.floor(total_seconds / 60) % 60;
  
  date_info.setHours(hours, minutes, seconds);
  
  return this.formatDateToYYYYMMDD(date_info);
}






findHeaderRow(excelData: any[]): number {
  for (let i = 0; i < Math.min(10, excelData.length); i++) {
    const row = excelData[i];
    if (row && Array.isArray(row)) {
    
      const rowString = row.join(' ').toLowerCase();
      if (rowString.includes('employee id') && rowString.includes('attendance')) {
        return i;
      }
    }
  }
  return 5; 
}


mapColumns(headers: any[]): any {
  const columnMap = {
    employeeId: 0,
    employeeName: 1,
    employeeCode: 2,
    holiday: 3,
    hoursWorked: 4,
    attendance: 5, 
    otHours: 6,
    projectCode: 7,
    remarks: 8
  };
  
  
  if (headers && Array.isArray(headers)) {
    headers.forEach((header, index) => {
      if (!header) return;
      
      const headerStr = header.toString().toLowerCase().trim();
      
      if (headerStr.includes('employee id')) columnMap.employeeId = index;
      else if (headerStr.includes('employee name')) columnMap.employeeName = index;
      else if (headerStr.includes('employee code')) columnMap.employeeCode = index;
      else if (headerStr.includes('holiday')) columnMap.holiday = index;
      else if (headerStr.includes('hours worked')) columnMap.hoursWorked = index;
      else if (headerStr.includes('attendance')) columnMap.attendance = index;
      else if (headerStr.includes('ot hours') || headerStr.includes('qt hours')) columnMap.otHours = index;
      else if (headerStr.includes('project code')) columnMap.projectCode = index;
      else if (headerStr.includes('remarks')) columnMap.remarks = index;
    });
  }
  
  // console.log('Column mapping:', columnMap); 
  return columnMap;
}


parseAttendance(value: any): string {
  if (!value && value !== 0 && value !== '0') {
    return 'Present'; 
  }
  
  const attendanceStr = value.toString().trim();

  console.log("attendanceStr", value, attendanceStr);
  

  const attendanceMap: { [key: string]: string } = {
    'present': 'Present',
    'absent': 'Absent', 
    'holiday': 'Holiday',
    'al': 'AL',
    'sl': 'SL',
    'el': 'EL',
    'cl': 'CL',
    'p': 'Present',
    'a': 'Absent',
    'h': 'Holiday'
  };
  
  const lowerValue = attendanceStr.toLowerCase();
  if (attendanceMap[lowerValue]) {
    return attendanceMap[lowerValue];
  }
  
  
  const validAttendances = ['Present', 'Absent', 'Holiday', 'AL', 'SL', 'EL', 'CL'];
  if (validAttendances.includes(attendanceStr)) {
    return attendanceStr;
  }
  
 
  return 'Present';
}


processExcelDataWithDebug(excelData: any[]): void {
  console.log('Raw Excel data:', excelData);
  
  if (!excelData || excelData.length < 7) {
    this.toastr.error('Invalid Excel format', 'Error');
    return;
  }

  try {
  
    const headerRowIndex = this.findHeaderRow(excelData);
    // console.log('Header row index:', headerRowIndex);
    
    if (headerRowIndex === -1) {
      this.toastr.error('Could not find header row in Excel', 'Error');
      return;
    }
    
    const headers = excelData[headerRowIndex];
    // console.log('Headers found:', headers);
    
    const dataRows = excelData.slice(headerRowIndex + 1);
    // console.log('Data rows:', dataRows);
    
   
    const columnMap = this.mapColumns(headers);
    // console.log('Final column mapping:', columnMap);
    
    const employeeItems = [];
    
    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i];
      if (!row || row.length === 0 || !row[columnMap.employeeId]) {
        console.log('Skipping empty row:', i);
        continue;
      }
      
      // console.log('Processing row:', i, row);
      
      const attendanceValue = row[columnMap.attendance];
      // console.log('Raw attendance value:', attendanceValue, 'Type:', typeof attendanceValue);
      
      const parsedAttendance = this.parseAttendance(attendanceValue);
      // console.log('Parsed attendance:', parsedAttendance);
      
      const item = {
        id: '',
        employee_id: '',
        emp_no: row[columnMap.employeeId]?.toString() || '',
        first_name: this.extractFirstName(row[columnMap.employeeName]?.toString() || ''),
        last_name: this.extractLastName(row[columnMap.employeeName]?.toString() || ''),
        emp_code: row[columnMap.employeeCode]?.toString() || '',
        holiday: this.parseCheckbox(row[columnMap.holiday]),
        hours_worked: this.parseNumber(row[columnMap.hoursWorked]),
        attendance: parsedAttendance, 
        ot_hours: this.parseNumber(row[columnMap.otHours]),
        bp_project_id: null,
        remarks: row[columnMap.remarks]?.toString() || '',
        is_active: 1
      };
      
      console.log('Created item:', item);
      employeeItems.push(item);
    }
    
  
    this.model.items = employeeItems;
    this.toastr.success(`Imported ${employeeItems.length} employee records from Excel`, 'Success');
    
  } catch (error) {
    this.toastr.error('Error processing Excel data', 'Error');
    console.error('Error processing Excel:', error);
  }
}


parseCheckbox(value: any): boolean {
  if (typeof value === 'boolean') return value;
  
  if (typeof value === 'string') {
    const stringValue = value.toString().toLowerCase().trim();
    
   
    if (stringValue === 'yes' || stringValue === 'y' || stringValue === '1' || stringValue === 'true' || stringValue === '☑' || stringValue === '✓') {
      return true;
    }
    if (stringValue === 'no' || stringValue === 'n' || stringValue === '0' || stringValue === 'false' || stringValue === '☐' || stringValue === '✗') {
      return false;
    }
    

    return stringValue === 'true' || stringValue === '1' || stringValue === '☑' || stringValue === '✓';
  }
  
 
  if (typeof value === 'number') {
    return value === 1;
  }
  
  return false;
}

parseHoliday(value: any): boolean {
  if (value === null || value === undefined) return false;
  
 
  if (typeof value === 'boolean') return value;
  

  if (typeof value === 'number') {
    return value === 1;
  }
  

  if (typeof value === 'string') {
    const stringValue = value.toString().toLowerCase().trim();
    
 
    if (['yes', 'y', 'true', '1', '☑', '✓', 'checked', 'x', '✔'].includes(stringValue)) {
      return true;
    }
    

    if (['no', 'n', 'false', '0', '☐', '✗', 'unchecked', ''].includes(stringValue)) {
      return false;
    }
  }
  
  return false;
}

getPayPeriods(): void {
  this.apiService.get('payperiod')
    .subscribe(
      data => {
        if (data.status === "success") {
          this.pay_period_list = data.data;
          console.log('Pay periods loaded:', this.pay_period_list);
        }
      },
      error => {
        console.error('Error loading pay periods:', error);
      }
    );
}

matchPayPeriod(payPeriodFromExcel: string): void {
  if (!payPeriodFromExcel || !this.pay_period_list.length) {
    console.warn('No pay period from Excel or pay period list not loaded');
    return;
  }

  console.log('Matching pay period from Excel:', payPeriodFromExcel);
  
 
  const extractedCode = this.extractPayPeriodCode(payPeriodFromExcel);
  console.log('Extracted pay period code:', extractedCode);
  
  
  let matchedPayPeriod = this.findPayPeriodByCode(extractedCode);
  
  if (!matchedPayPeriod) {
  
    matchedPayPeriod = this.findPayPeriodByName(payPeriodFromExcel);
  }
  
  if (!matchedPayPeriod) {
   
    matchedPayPeriod = this.findPayPeriodByPartialMatch(payPeriodFromExcel);
  }
  
  if (matchedPayPeriod) {
    this.model.pay_period_id = matchedPayPeriod.id;
    this.model.pay_period = matchedPayPeriod;
    this.model.pay_period_code = matchedPayPeriod.pay_period_code;
    console.log('Successfully matched pay period:', matchedPayPeriod);
    this.toastr.success(`Pay period set to: ${matchedPayPeriod.pay_period_code}`, 'Success');
  } else {
    console.warn('Could not match pay period from Excel:', payPeriodFromExcel);
    this.toastr.warning(`Could not find matching pay period for: ${payPeriodFromExcel}`, 'Warning');
  }
}

extractPayPeriodCode(payPeriodString: string): string {
  if (!payPeriodString) return '';
  
 
  const match = payPeriodString.match(/^([A-Za-z0-9]+)/);
  return match ? match[1] : payPeriodString;
}

findPayPeriodByCode(code: string): any {
  return this.pay_period_list.find(period => 
    period.pay_period_code.toLowerCase() === code.toLowerCase()
  );
}

findPayPeriodByName(name: string): any {
  return this.pay_period_list.find(period => 
    period.name.toLowerCase().includes(name.toLowerCase()) ||
    name.toLowerCase().includes(period.name.toLowerCase())
  );
}

findPayPeriodByPartialMatch(searchString: string): any {
  const searchLower = searchString.toLowerCase();
  return this.pay_period_list.find(period => 
    period.pay_period_code.toLowerCase().includes(searchLower) ||
    period.name.toLowerCase().includes(searchLower) ||
    searchLower.includes(period.pay_period_code.toLowerCase()) ||
    searchLower.includes(period.name.toLowerCase())
  );
}



// Add this method to download the template
// downloadTemplate(): void {
//   if (!this.model.emp_type_id) {
//     this.toastr.warning('Please select Employee Type first', 'Warning');
//     return;
//   }

//   this.loading = true;
  
//   // Get employee list for the selected employee type
//   this.apiService.post('dailyattendance/getEmployeeListByType', { 
//     emp_type_id: this.model.emp_type_id, 
//     attendance_date: this.model.attendance_date || new Date().toISOString().split('T')[0]
//   })
//   .subscribe(
//     data => {
//       if (data.status === "success") {
//         this.generateExcelTemplate(data.data);
//       } else {
//         this.toastr.error('Failed to get employee data', 'Error');
//       }
//       this.loading = false;
//     },
//     error => {
//       this.toastr.error('Error getting employee data', 'Error');
//       this.loading = false;
//       console.error('Error:', error);
//     }
//   );
// }



downloadTemplate(): void {
 
  
  if (!this.model.emp_type_id) {
    this.toastr.warning('Please select Employee Type first', 'Warning');
    return;
  }

  this.loading = true;
  
  console.log('Getting employee data for type:', this.model.emp_type_id);
  
 
  this.apiService.post('dailyattendance/getEmployeeListByType', { 
    emp_type_id: this.model.emp_type_id, 
    attendance_date: this.model.attendance_date || new Date().toISOString().split('T')[0]
  })
  .subscribe(
    data => {
      console.log('Employee data received:', data);
      if (data.status === "success" && data.data) {
        this.generateExcelTemplate(data.data);
      } else {
        this.toastr.error('Failed to get employee data or no data available', 'Error');
        console.error('No employee data:', data);
      }
      this.loading = false;
    },
    error => {
      this.toastr.error('Error getting employee data', 'Error');
      this.loading = false;
      console.error('Error getting employee data:', error);
    }
  );
}
//  generate Excel template
// generateExcelTemplate(employeeData: any[]): void {
//   try {
//     // Prepare worksheet data
//     const worksheetData = [
//       // Header rows
//       ['Attendance Date :', this.model.attendance_date || new Date().toISOString().split('T')[0], '', '', '', '', '', '', ''],
//       ['Employee Type :', this.model.emp_type_id, '', '', '', '', '', '', ''],
//       ['Location :', this.model.location_id || '', '', '', '', '', '', '', ''],
//       ['Pay Period :', this.getCurrentPayPeriodText(), '', '', '', '', '', '', ''],
//       [], // Empty row
//       // Column headers
//       ['Employee ID', 'Employee Name', 'Employee Code', 'Holiday', 'Hours Worked', 'Attendance', 'OT Hours', 'Project Code', 'Remarks'],
//       // Employee data rows
//       ...employeeData.map(emp => [
//         emp.emp_no || '',
//         `${emp.first_name || ''} ${emp.last_name || ''}`.trim(),
//         emp.emp_code || '',
//         'No', // Default holiday value
//         this.payroll_setup?.no_of_hours_per_day || 9, // Default hours worked
//         'Present', // Default attendance
//         0, // Default OT hours
//         '', // Empty project code
//         ''  // Empty remarks
//       ])
//     ];

//     // Create workbook and worksheet
//     const workbook = XLSX.utils.book_new();
//     const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

//     // Set column widths for better formatting
//     const colWidths = [
//       { wch: 15 }, // Employee ID
//       { wch: 20 }, // Employee Name
//       { wch: 15 }, // Employee Code
//       { wch: 10 }, // Holiday
//       { wch: 12 }, // Hours Worked
//       { wch: 12 }, // Attendance
//       { wch: 10 }, // OT Hours
//       { wch: 15 }, // Project Code
//       { wch: 20 }  // Remarks
//     ];
//     worksheet['!cols'] = colWidths;

//     // Add worksheet to workbook
//     XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance Template');

//     // Generate file and trigger download
//     const fileName = `Attendance_Template_${this.getEmployeeTypeName()}_${new Date().toISOString().split('T')[0]}.xlsx`;
//     XLSX.writeFile(workbook, fileName);
    
//     this.toastr.success('Template downloaded successfully', 'Success');
    
//   } catch (error) {
//     this.toastr.error('Error generating template', 'Error');
//     console.error('Error generating template:', error);
//   }
// }

generateExcelTemplate(employeeData: any[]): void {
  try {
    console.log('Generating template with employee data:', employeeData);

    if (!employeeData || employeeData.length === 0) {
      this.toastr.warning('No employee data available for selected type', 'Warning');
      return;
    }

  
    const locationName = this.getLocationName(this.model.location_id);
    const employeeTypeName = this.getEmployeeTypeNameById(this.model.emp_type_id);
    
    console.log('Using - Location:', locationName, 'Employee Type:', employeeTypeName);

   
    const worksheetData = [
      // Header rows
      ['Attendance Date :', this.model.attendance_date || new Date().toISOString().split('T')[0], '', '', '', '', '', '', ''],
      ['Employee Type :', employeeTypeName, '', '', '', '', '', '', ''],
      ['Location :', locationName, '', '', '', '', '', '', ''],
      ['Pay Period :', this.getCurrentPayPeriodText(), '', '', '', '', '', '', ''],
      [], 
   
      ['Employee ID', 'Employee Name', 'Employee Code', 'Holiday', 'Hours Worked', 'Attendance', 'OT Hours', 'Project Code', 'Remarks']
    ];

   
    employeeData.forEach(employee => {
      worksheetData.push([
        employee.emp_no || '',
        `${employee.first_name || ''} ${employee.last_name || ''}`.trim(),
        employee.emp_code || '',
        'No', 
        this.payroll_setup?.no_of_hours_per_day || 9, 
        'Present', 
        0, 
        '', 
        ''  
      ]);
    });

    console.log('Final worksheet data:', worksheetData);

   
    const workbook = XLSX.utils.book_new();
    
  
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

   
    const colWidths = [
      { wch: 15 }, 
      { wch: 25 }, 
      { wch: 15 }, 
      { wch: 10 }, 
      { wch: 12 }, 
      { wch: 12 }, 
      { wch: 10 }, 
      { wch: 15 }, 
      { wch: 20 }  
    ];
    worksheet['!cols'] = colWidths;

   
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance Template');

    // Generate the file name
    const fileName = `Attendance_Template_${this.sanitizeFileName(employeeTypeName)}_${new Date().toISOString().split('T')[0]}.xlsx`;

    // download the file
    XLSX.writeFile(workbook, fileName);
    
    console.log('File downloaded successfully:', fileName);
    this.toastr.success(`Template downloaded for ${employeeTypeName}`, 'Success');

  } catch (error) {
    console.error('Error in generateExcelTemplate:', error);
    this.toastr.error('Failed to generate template: ' + error.message, 'Error');
  }
}


sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9_\u0600-\u06FF\s]/g, '').replace(/\s+/g, '_');
}

// method to get current pay period text
getCurrentPayPeriodText(): string {
  if (this.model.pay_period) {
    return `${this.model.pay_period.pay_period_code} (${this.model.pay_period.name})`;
  }
  
 
  const today = new Date();
  const currentPayPeriod = this.pay_period_list.find(period => {
    const fromDate = new Date(period.from_date);
    const toDate = new Date(period.to_date);
    return today >= fromDate && today <= toDate;
  });
  
  if (currentPayPeriod) {
    return `${currentPayPeriod.pay_period_code} (${currentPayPeriod.name})`;
  }
  
  return ''; 
}





generateEnhancedExcelTemplate(employeeData: any[]): void {
  try {
    
    const workbook = XLSX.utils.book_new();
    
    
    const locationName = this.getLocationName(this.model.location_id);
    const employeeTypeName = this.getEmployeeTypeNameById(this.model.emp_type_id);
    
  
    const worksheetData = [
      
      ['Attendance Date :', this.model.attendance_date || new Date().toISOString().split('T')[0]],
      ['Employee Type :', employeeTypeName], 
      ['Location :', locationName], 
      ['Pay Period :', this.getCurrentPayPeriodText()],
      [''], 
      // Column headers
      ['Employee ID', 'Employee Name', 'Employee Code', 'Holiday', 'Hours Worked', 'Attendance', 'OT Hours', 'Project Code', 'Remarks'],
    
      ...employeeData.map(emp => [
        emp.emp_no || '',
        `${emp.first_name || ''} ${emp.last_name || ''}`.trim(),
        emp.emp_code || '',
        'No', 
        this.payroll_setup?.no_of_hours_per_day || 9, 
        'Present', 
        0, 
        '', 
        ''  
      ])
    ];

    // Create worksheet
    const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

    // Set column widths
    worksheet['!cols'] = [
      { wch: 15 }, { wch: 25 }, { wch: 15 }, { wch: 10 }, 
      { wch: 12 }, { wch: 12 }, { wch: 10 }, { wch: 15 }, { wch: 20 }
    ];

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendance Sheet');

    // Generate file name
    const empTypeNameForFile = employeeTypeName.replace(/\s+/g, '_');
    const dateStr = new Date().toISOString().split('T')[0];
    const fileName = `Attendance_Template_${empTypeNameForFile}_${dateStr}.xlsx`;

    // Download the file
    XLSX.writeFile(workbook, fileName);
    
    this.toastr.success(`Template downloaded for ${employeeTypeName}`, 'Success');
    
  } catch (error) {
    this.toastr.error('Error generating template', 'Error');
    console.error('Error generating template:', error);
  }
}

// Helper method to get location name by ID
getLocationName(locationId: any): string {
  if (!locationId) return '';
  
  const location = this.location_list.find(loc => loc.id == locationId);
  return location ? location.name : locationId; 
}

// Helper method to get employee type name by ID
getEmployeeTypeNameById(empTypeId: any): string {
  if (!empTypeId) return '';
  
  const empType = this.emp_type_list.find(type => type.id == empTypeId);
  return empType ? empType.name : empTypeId; 
}

//  getEmployeeTypeName method for file naming
getEmployeeTypeName(): string {
  const empTypeName = this.getEmployeeTypeNameById(this.model.emp_type_id);
  return empTypeName.replace(/\s+/g, '_');
}

}

