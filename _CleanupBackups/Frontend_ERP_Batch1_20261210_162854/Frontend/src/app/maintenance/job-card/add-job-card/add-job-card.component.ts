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
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';

import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { Observable, Subscription } from 'rxjs';
import { AlertService } from 'src/app/_services/alert.service';
import { UserAccessService } from 'src/app/_services/user-access.service';


import { FindOpertaionComponent } from 'src/app/masters/operations/find-opertaion/find-opertaion.component';
import { FindorderComponent } from 'src/app/sales/orders/findorder/findorder.component';
import { FindSalesOrderComponent } from 'src/app/sales/orders/find-sales-order/find-sales-order.component';

import { FindShiftComponent } from 'src/app/masters/shift/find-shift/find-shift.component';
import { FindVehicleComponent } from '../../vehicle/find-vehicle/find-vehicle.component';
import { FindActivityComponent } from '../../activity/find-activity/find-activity.component';
import { FindMplanComponent } from '../../maintenance-plan/find-mplan/find-mplan.component';
import { FindChecklistComponent } from '../../pm-checklist/find-checklist/find-checklist.component';
import { FindequipmentComponent } from 'src/app/masters/machines/findequipment/findequipment.component';
import { CanComponentDeactivate } from 'src/app/_guard/unsaved-changes.guard';
import { isEqual } from 'lodash';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-add-job-card',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './add-job-card.component.html',
  styleUrl: './add-job-card.component.scss',
  providers: [DecimalPipe]
})
export class AddJobCardComponent implements CanComponentDeactivate {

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
  service_type_list: any = ['PM Checklist', 'Manual'];
  bom_type_list: any = [
    { id: 'Assembly', name: 'Assembly' },
    { id: 'Production', name: 'Production' }
  ];
  fileUrl = DattaConfig.fileUrl;
  types = "job_card";
  title: any = "Add Bill of Materials";
  model: any = {
    id: '',
    jobcard_no: '',
    location_id: '',
    type_id: '',
    document_date: '',
    service_type: '',
    service_checklist_name: '',
    item_id: '',
    item_no: '',
    status: 'Open',
    driver_name: '',
    project_id: '',
    technician_id: '',
    current_hrs: '',
    checklist_id: '',
    expected_date: '',
    vehicle_from: '',
    prepared_by: '',
    total_item_cost: '',
    total_cashpo_cost: '',
    total_manpower_cost: '',
    total_accesories_cost: '',
    total_lubricant_cost: '',
    total_jobcard_cost: '',
    remarks: '',
    approved_status: '',
    activities: [{
      id: '',
      activity_id: '',
      activity_name: '',
      parameters: '',
      remarks: ''
    }],
    items: [{
      id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
    }],
    manhours_cost: [{
      id: '',
      employee_id: '',
      employee_name: '',
      manhours_spent: '',
      cost: '',
      total_cost: '',
      remarks: ''
    }]
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() state: any;
  @Input('itemId') itemId!: number | string;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;

  frequency_list: any = ["Daily",
    "Weekly",
    "Monthly",
    "Quarterly",
    "Half Yearly",
    "Annually",
  ];
  type_list: any = [
    // {id:1, name:'MC - Machine'},
    // {id:2, name:'EQ - Equipment'},
    // {id:3, name:'IN - Instrument'},
    // {id:4, name:'VH - Vehicle'}
  ]
  item_type_list: any = ['Stock', 'Cash Purchase'];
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
  emp_list: any;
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
  status_list: any = ['Open', 'Closed', 'Cancelled'];
  activity_status_list: any = ['Pending', 'Completed'];
  //iconButtonConfig: { name: string; action: string }[];
  formChanged: any = false;
  chartaccount_list: any;
  private menuId = 138; // The ID for this menu
  public userPermissions: any = {};
  table_type: any;
  table_index: any;
  originalModel: any;
  disable_flg: boolean = false;
  btn_disable: boolean = false;
  is_disabled: boolean = false;
  userbranch_list: any;
  default_branch_id: string;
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
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
  }


  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;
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
        this.btn_disable = this.model.status !== "Open";
        // if (this.model.status != 'Open') {
        //   this.disable_flg = true;
        //   this.btn_disable = true;
        // }
        // else {
        //   this.disable_flg = false;
        //   this.btn_disable = false;
        // }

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
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;

    this.model = {
      id: '',
      jobcard_no: '',
      location_id: '',
      type_id: '',
      document_date: '',
      service_type: '',
      service_checklist_name: '',
      item_id: '',
      item_no: '',
      status: 'Open',
      driver_name: '',
      project_id: '',
      technician_id: '',
      current_hrs: '',
      checklist_id: '',
      expected_date: '',
      vehicle_from: '',
      prepared_by: '',
      total_item_cost: '',
      total_cashpo_cost: '',
      total_manpower_cost: '',
      total_accesories_cost: '',
      total_lubricant_cost: '',
      total_jobcard_cost: '',
      remarks: '',
      approved_status: '',
      activities: [{
        id: '',
        activity_id: '',
        activity_name: '',
        parameters: '',
        remarks: ''
      }],
      items: [{
        id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
      }],
      manhours_cost: [{
        id: '',
        employee_id: '',
        employee_name: '',
        manhours_spent: '',
        cost: '',
        total_cost: '',
        remarks: ''
      }],
      branch_id: this.default_branch_id,
    };

    let document_date = this.current_date.toISOString().slice(0, 10);
    this.model.document_date = document_date;
    this.btn_disable = true;
  }

  setupEditMode(itemId) {
    this.editMode = true;
    this.btn_disable = true;
    this.btnName = "Update";
    this.getItemData(itemId);
  }

  fetchAdditionalData() {
    this.warehouseService.getLocationList().subscribe(dataList => {
      this.location_list = dataList;
    });

  }



  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_id != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        item_no: '',
        item_id: '',
        item_name: '',
        parameters: '',

        remarks: ''
      });


    }
  }


  addActivityInput(item: any) {

    const allItemsHaveIds = this.model.activities.every(item => item.activity_id != '');
    if (allItemsHaveIds) {

      this.model.activities.push({
        id: '',
        activity_id: '',
        activity_name: '',
        parameters: '',

        remarks: ''
      });


    }
  }

  addManHoursInput(item: any) {
    const allItemsHaveIds = this.model.manhours_cost.every(item => item.employee_id != '');
    if (allItemsHaveIds) {
      this.model.manhours_cost.push({
        id: '',
        employee_id: '',
        employee_name: '',
        manhours_spent: '',
        cost: '',
        total_cost: '',
        remarks: ''
      });


    }
  }

  changeServiceType() {
    if (this.model.service_type != 'PM Checklist') {
      this.model.checklist_id = '';
      this.model.service_checklist_name = '';
      this.model.checklist = { checklist_no: '' };
      this.model.activities = [{
        id: '',
        activity_id: '',
        activity_name: '',
        parameters: '',

        remarks: ''
      }];
    }
  }

  onMHInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.manhours_cost[index][field] = val;

    console.log('items:', this.model.items);
    this.model.manhours_cost[index].total_cost = this.calculateMHTotal(this.model.manhours_cost[index]);
    this.updateGrandTotal();
  }

  calculateMHTotal(item: any): number {
    const quantity = parseFloat(item.manhours_spent) || 0;
    const unit_price = parseFloat(item.cost_hrs) || 0;

    let total_amount = (quantity * unit_price);

    return total_amount;
  }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
  }


  changeItemType(item) {
    this.updateGrandTotal();
  }

  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.unit_price) || 0;

    let total_amount = (quantity * unit_price);

    return total_amount;
  }

  updateGrandTotal(): void {
    let item_total = this.model.items.reduce(
      (sum, item) => sum + (item.item_type === "Stock" ? parseFloat(item.total) || 0 : 0),
      0
    );

    let cashpo_cost = this.model.items.reduce(
      (sum, item) => sum + (item.item_type === "Cash Purchase" ? parseFloat(item.total) || 0 : 0),
      0
    );

    let manhours_total = this.model.manhours_cost.reduce((sum, item) => {
      const taxTotal = parseFloat(item.total_cost) || 0;
      console.log(`Item total: ${taxTotal}`);
      return sum + taxTotal;
    }, 0);



    //let cashpo_cost = parseFloat(this.model.total_cashpo_cost);
    let accesories_cost = parseFloat(this.model.total_accesories_cost) || 0;
    let lubricant_cost = parseFloat(this.model.total_lubricant_cost) || 0;
    let grandTotal = item_total + manhours_total + cashpo_cost + accesories_cost + lubricant_cost;

    this.model.total_item_cost = this.formatNumber(item_total);
    this.model.total_cashpo_cost = this.formatNumber(cashpo_cost);
    this.model.total_manpower_cost = this.formatNumber(manhours_total);
    this.model.total_jobcard_cost = this.formatNumber(grandTotal);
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

    const activitiesData = this.model.activities.filter(existingItem => existingItem.activity_id && existingItem.activity_id !== '');

    if (activitiesData.length == 0) {
      this.alertService.showAlert("Warning!", `Activities should not be left empty.`, "warning");
      return;
    }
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
    this.apiService.get('jobcard/getNextItem')
      .subscribe(
        data => {
          this.model.jobcard_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('jobcard/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.addInput('');
          this.addActivityInput('');
          this.addManHoursInput('');
          this.is_disabled = this.model.status !== "Open";
          this.btn_disable = this.model.status !== "Open";
          this.disable_flg = this.model.status !== 'Open';

        }
      );
  }



  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.emp_list = dataList?.emp_list;
          this.type_list = dataList?.type_list;

          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.userbranch_list = dataList?.userbranch_list;
        });
  }



  saveItem(model: any) {

    this.apiService.post('jobcard/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.formChanged = false;
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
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

    let itemId = model.id;
    this.apiService.post('jobcard/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.formChanged = false;
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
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
    if (type == "vehicles") {
      if (this.model.type_id == "" || this.model.type_id == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Type.", "warning");
        return;
      }
      if (this.model.type_id == 3) {
        modalRef = this.mService.open(FindVehicleComponent, modalOptions);
        modalRef.componentInstance.status_id = 1; //Only Active vechicles
      }
      else if (this.model.type_id != 3) {
        modalRef = this.mService.open(FindequipmentComponent, modalOptions);
      }

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        this.model.vehicles = item;
        this.model.vehicle_id = item.id;
        this.model.project_id = item.project_id;
        this.model.project = item.project;
        if (this.model.type_id == 3) {
          this.model.vehicles.registration_no = item.registration_no;
          this.model.vehicles.item_no = item?.items?.item_no;
          this.model.description = item.vehicle_name;
        }
        else if (this.model.type_id != 3) {
          this.model.description = item.description;
          this.model.vehicles.registration_no = item.items.item_no;
          this.model.vehicles.item_no = item?.items?.item_no;
        }
        this.onFormChange();
        modalRef.close();
      });
    }
    else if (type == "activity") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindActivityComponent, modalOptions);
      //modalRef.componentInstance.item_listed = 2; //sales item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        let closeFlag = false;

        // Check if the item already exists
        const itemExists = this.model.activities.some(existingItem => existingItem.activity_id === item.id);

        if (!itemExists) {
          // Add the new item
          this.model.activities[index] = {
            ...this.model.activities[index],
            activity: item,
            activity_id: item.id,
            activity_name: item.name,
          };
          this.onFormChange();
          // Call addInput to handle additional actions
          this.addActivityInput('');

          closeFlag = true; // Indicate that the modal can be closed
        } else {
          // Show a warning if the item already exists
          this.alertService.showAlert(
            "Warning!",
            `Item with Activity name: ${item.name} already exists.`,
            "warning"
          );
          return; // Stop further execution
        }

        // Close the modal if an item was successfully added
        if (closeFlag) {
          modalRef.close();
        }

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
        this.onFormChange();
        modalRef.close();
      });
    }
    else if (type == "mainitems") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 2; //sales item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.item_no = item.item_no;
        this.model.item_id = item.id;
        this.model.item_name = item.name;


        modalRef.close();
      });
    }
    else if (type == "items") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 2; //sales item
      modalRef.componentInstance.type = "Item_Group_Exclude";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        const itemExists = this.model.items.some(existingItem => existingItem.item_id === item.id);

        if (!itemExists) {
          this.model.items[index].item_no = item.item_no;
          this.model.items[index].item_id = item.id;
          this.model.items[index].item_name = item.name;
          this.model.items[index].quantity = 1;
          this.model.items[index].unit_price = item.item_cost;
          this.model.items[index].uom_code = item.uom_group_id;

          this.model.items[index].uom_code_name = item.uom_name;
          this.model.items[index].warehouse_id = item.warehouse_id;
          this.model.items[index].stock = item.stock_available;
          this.model.items[index].total = this.calculateTotal(this.model.items[index]);

          this.onFormChange();
          this.addInput('');
        }
        else {
          this.alertService.showAlert("Warning!", `Item No ${item.item_no}, Item name ${item.name} already exists.`, "warning");

        }
        modalRef.close();
      });
    }
    else if (type == "employee") {

      modalRef = this.mService.open(FindempComponent, modalOptions);
      // modalRef.componentInstance.item_id = this.model.item_id;
      modalRef.componentInstance.method = "AllEmployee";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        let close_flg = 0;

        const itemExists = this.model.manhours_cost.some(existingItem => existingItem.employee_id === item.id);

        if (!itemExists) {
          // Push the item if it does not already exist
          this.model.manhours_cost[index].employee = item.emp_code;
          this.model.manhours_cost[index].employee_id = item.id;
          this.model.manhours_cost[index].employee_name = item.last_name + " " + item.first_name;
          this.model.manhours_cost[index].cost_hrs = item.emp_costs;
          this.onFormChange();
          this.addManHoursInput('');
          close_flg = 1;
        } else {
          //alert(`Item with WO Item id ${item.wo_line_id} already exists.`);
          this.alertService.showAlert("Warning!", `Item with Sales order Item id ${item.employee_name} already exists.`, "warning");
          return;
        }


        if (close_flg == 1)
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
    else if (type == "technician") {
      modalOptions = {
        //backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindempComponent, modalOptions);

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        item.name = item.last_name + " " + item.first_name;
        this.model.technician = item;
        this.model.technician_id = item.id;
        this.onFormChange();
      });
    }
    else if (type == "pmchecklist") {

      modalRef = this.mService.open(FindChecklistComponent, modalOptions);

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log("item:", item);
        this.model.checklist = item;
        this.model.checklist_id = item.id;
        this.model.service_checklist_name = item.name;
        let activities = item.activities.map(activity => ({
          ...activity,
          id: '' // Replace with a default value if id is empty or undefined
        }));
        this.model.activities = activities;
        this.onFormChange();
      });
    }
    else if (type == "maintenanceplan") {
      modalRef = this.mService.open(FindMplanComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.mplan = item;
        this.model.mplan_id = item.id;
        this.onFormChange();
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
    //this.router.navigateByUrl('maintenance/job-card');
    this.tabService.back('maintenance/job-card', this.tabId);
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




  toggleActivitiesSelected(event: any, item: any) {
    if (item.process_id != "") {
      this.model.activities.forEach(warehouse => {
        warehouse.is_selected = false;
      });
      item.is_selected = true; // Update item.is_selected with the new checkbox value
    }
  }



  toggleItemSelected(event: any, item: any) {

    this.model.items.forEach(warehouse => {
      warehouse.is_selected = false;
    });
    item.is_selected = true; // Update item.is_selected with the new checkbox value

  }

  toggleMHSelected(event: any, item: any) {

    this.model.manhours_cost.forEach(warehouse => {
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
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this row?')
      .then((result) => {
        if (result.isConfirmed) {

          const item_id = item.id;
          let url_str: any;
          if (table_type == "Activities") {
            url_str = 'jobcard/deleteActivity/' + item_id;
            this.model.activities.splice(index, 1);
          }
          else if (table_type == "Items") {
            url_str = 'jobcard/deleteItem/' + item_id;
            this.model.items.splice(index, 1);
          }
          else if (table_type == "Manhours") {
            url_str = 'jobcard/deleteManhours/' + item_id;
            this.model.manhours_cost.splice(index, 1);
          }

          if (item_id != "" && item_id != undefined) {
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


  findRecord() {
    this.title = "View Job Card";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'jobcard');
  }

  addNewRecord() {

    this.title = "Add Job Card";
    this.iconButtonService.addNewRecord('jobcard', this);

  }

  previousRecord() {
    this.title = "View Job Card";
    this.iconButtonService.previousRecord(this.findNo, 'jobcard');
  }

  nextRecord() {
    this.title = "View Job Card";
    this.iconButtonService.nextRecord(this.findNo, 'jobcard');
  }

  firstRecord() {
    this.title = "View Job Card";
    this.iconButtonService.firstRecord('jobcard');
  }

  async lastRecord() {
    this.title = "View Job Card";
    await this.iconButtonService.lastRecord(this.findNo, 'jobcard');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'jobcard');
  }

  async duplicateRecord() {
    this.title = "Add Job Card";
    await this.iconButtonService.duplicateRecord('jobcard', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'jobcard');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/maintenance/jobcard-sheet');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'jobcard');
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

  get emptyActivityRows() {
    const minRows = 7;
    const itemsLength = this.model.activities.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  get emptyManhoursRows() {
    const minRows = 7;
    const itemsLength = this.model.manhours_cost.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  canDeactivate(): Observable<boolean> | Promise<boolean> | boolean {
    // this.formChanged = this.isModelChanged();
    console.log(" this.formChangeddeactivate:", this.formChanged)

    if (this.formChanged) {
      return this.alertService.showConfirm('Unsaved Changes', 'You have unsaved changes. Do you really want to leave?')
        .then((result) => { return result.isConfirmed; });

      //return returnValue;
    }
    return true;
  }

  onFormChange(): void {

    //this.formChanged = true;
    this.formChanged = this.isModelChanged();
  }

  isModelChanged(): boolean {
    // Compare the current model with the original model
    return !isEqual(this.model, this.originalModel);
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }

  changeApprovedStatus() {
    if (this.model.approved_status == "Yes") {
      this.model.status = "Closed";
    }
    else {
      this.model.status = "Open";
    }
  }

  changeWareHouse(item: any) {
    this.apiService.post('items/getStockByWarehouse', { item_id: item.item_id, warehouse_id: item.warehouse_id })
      .subscribe(
        data => {
          const response = data;
          if (response.status == 'success') {
            if (response.data) {
              item.stock = response.data.stock_available;
            }
            else {
              this.alertService.showAlert('Warning!', 'Stock not available for selected Warehouse', 'error');
            }
          }
          else {
            this.alertService.showAlert('Warning!', 'Stock not available for selected Warehouse', 'error');
          }
        }
      );
  }

  updateStockPosting() {

    const invalidWH = this.model.items.filter(item => { return item.item_id !== '' && item.item_type == 'Stock' && !item.warehouse_id; });
    if (invalidWH.length > 0) {
      this.alertService.showAlert("Warning!", `Please update the Warehouse for selected item.`, "warning");
      return;
    }

    const invalidItemType = this.model.items.filter(item => { return item.item_id !== '' && !item.item_type; });
    if (invalidItemType.length > 0) {
      this.alertService.showAlert('Warning', 'Please update the Item Type for selected item.', 'info');
      return;
    }

    const invalidStock = this.model.items.filter(item => { return item.item_id !== '' && item.item_type == 'Stock' && !item.stock; });
    if (invalidStock.length > 0) {
      this.alertService.showAlert('Warning', 'Please update the stock.', 'info');
      return;
    }

    const insufficientStockItems = this.model.items.filter(item => {
      return item.item_id !== '' &&
        item.item_type === 'Stock' &&
        item.quantity > item.stock;
    });

    if (insufficientStockItems.length > 0) {
      this.alertService.showAlert(
        'Warning',
        'Some items exceed available stock. Please update quantities before proceeding.',
        'warning'  // changed from 'info' to 'warning'
      );
      return;
    }

    const invalidItems = this.model.items.filter(item => { return item.item_id !== '' && !item.inventory_account_id; });
    if (invalidItems.length > 0) {
      this.alertService.showAlert("Warning!", `Please update the Inventory Account details for selected item.`, "warning");
      return;
    }

    if (this.model.approved_by == '' || this.model.approved_by == null) {
      this.alertService.showAlert('Warning', 'Please select Approved By', 'info');
      return;
    }
    if (this.model.approved_status == "" || this.model.approved_status == null) {
      this.alertService.showAlert('Warning', 'Please select Approved Status', 'info');
      return;
    }
    this.alertService.showConfirm('Are you sure?', 'Do you want to update the Stock Posting?').then((result) => {
      if (result.isConfirmed) {
        this.changeApprovedStatus();
        if (this.model.approved_status == "Yes") this.model.stock_posting_flg = 1;
        this.updateItem(this.model);
      } else if (result.isDismissed) {
        this.alertService.showAlert('Cancelled', 'Your stock is not posting.', 'info');
      }
    });
  }

  viewDocument(material_issue_id: any) {
    this.modalService.viewDocument('Material Issue', material_issue_id);

  }

}

