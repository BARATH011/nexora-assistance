import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { isEqual } from 'lodash';
import { Observable } from 'rxjs';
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

import { FindShiftComponent } from 'src/app/masters/shift/find-shift/find-shift.component';
import { FindVehicleComponent } from '../../vehicle/find-vehicle/find-vehicle.component';
import { CanComponentDeactivate } from 'src/app/_guard/unsaved-changes.guard';
import { FindequipmentComponent } from 'src/app/masters/machines/findequipment/findequipment.component';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-add-distribution',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './add-distribution.component.html',
  styleUrl: './add-distribution.component.scss',
  providers: [DecimalPipe]
})
export class AddDistributionComponent implements CanComponentDeactivate {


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
  title: any = "Add Bill of Materials";
  model: any = {
    id: '',
    distribute_type: 'Tanker',
    supplier_name: '',
    item_no: '',
    vehicle_id: '',
    fuel_type: '',
    location_id: '',
    warehouse_id: '',
    stock_qty: '',
    project_id: '',

    fuel_distribute_date: '',
    fuel_distribute_no: '',
    document_date: '',
    prepared_by: '',
    status: 'Open',
    approved_by: '',
    approved_status: '',
    stock_posting_flg: 0,
    remarks: '',
    items: [{
      id: '',
      site_id: '',
      project_id: '',
      project_code: '',
      project_name: '',
      type: '',
      item_no: '',
      vehicle_id: '',
      vehicle_name: '',
      ref_no: '',
      registration_no: '',
      driver_name: '',
      fuel_type: '',
      kilometer: '',
      quantity: '',
      remarks: '',
    }]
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
  emp_list: any = [];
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
  // status_list: any = [
  //   { id: 1, name: 'Open' },
  //   { id: 2, name: 'Closed' }
  // ];
  uom_group_list: any;
  site_list: any;
  fuel_type_list: any = ["Petrol", "Diesel"];
  warehouse_list: any;
  type_list: any = [
    "Vehicle", "Mechine", "Equipment"
  ];
  filterby_list: any = ['Process'];
  print_source_list: any = [];
  status_list: any = ['Open', 'Closed', 'Cancelled']
  //iconButtonConfig: { name: string; action: string }[];
  formChanged: any = false;
  chartaccount_list: any;
  private menuId = 141; // The ID for this menu
  public userPermissions: any = {};
  table_type: any;
  table_index: any;
  originalModel: any;
  disable_flg: boolean = false;
  btn_disable: boolean = false;
  is_disabled: boolean = false;
  userbranch_list: any = [];
  default_branch_id: string;
  distribute_type_list: any = ['Tanker', 'Manual'];
  supplier_required: boolean = false;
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
        this.disable_flg = this.model.status !== "Open";;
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
    this.disable_flg = false;
    this.is_disabled = false;
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    this.model = {
      id: '',
      distribute_type: 'Tanker',
      supplier_name: '',
      item_no: '',
      vehicle_id: '',
      fuel_type: '',
      location_id: '',
      warehouse_id: '',
      stock_qty: '',
      project_id: '',

      fuel_distribute_date: '',
      fuel_distribute_no: '',
      document_date: '',
      prepared_by: '',
      status: 'Open',
      approved_by: '',
      approved_status: '',
      stock_posting_flg: 0,
      remarks: '',
      items: [{
        id: '',
        site_id: '',
        project_id: '',
        project_code: '',
        project_name: '',
        type: '',
        item_no: '',
        vehicle_id: '',
        vehicle_name: '',
        ref_no: '',
        registration_no: '',
        driver_name: '',
        fuel_type: '',
        kilometer: '',
        quantity: '',
        remarks: '',
      }],
      branch_id: this.default_branch_id,
    };
    let document_date = this.current_date.toISOString().slice(0, 10);
    this.model.document_date = document_date;
    this.btn_disable = true;

  }

  setupEditMode(itemId) {
    this.disable_flg = true;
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
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        site_id: this.model.location_id,
        project_id: '',
        project_code: '',
        project_name: '',
        type: '',
        item_no: '',
        vehicle_id: '',
        ref_no: '',
        vehicle_name: '',
        registration_no: '',
        driver_name: '',
        fuel_type: '',
        kilometer: '',
        quantity: '',
        remarks: '',
      });


    }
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
    const itemsData = this.model.items.filter(existingItem => existingItem.vehicle_id && existingItem.vehicle_id !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Fleet should not be left empty.`, "warning");
      return;
    }

    const kilometerItems = this.model.items.filter(item => {

      return item.vehicle_id !== '' && !item.kilometer;
    });

    if (kilometerItems.length > 0) {

      this.alertService.showAlert("Warning!", `Kilometer is required.`, "warning");
      return;
    }


    const invalidItems = this.model.items.filter(item => {

      return item.vehicle_id !== '' && !item.quantity;
    });

    if (invalidItems.length > 0) {

      this.alertService.showAlert("Warning!", `Quantity is required.`, "warning");
      return;
    }

    const invalidItems1 = this.model.items.filter(item => {

      return item.vehicle_id !== '' && item.quantity <= 0;
    });

    if (invalidItems1.length > 0) {

      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning");
      return;
    }

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {
      if (this.model.inventory_account_id == '' || this.model.inventory_account_id == null) {
        this.alertService.showAlert('Warning', `Please update the Inventory Account details for selected item(${this.model.item_no} /${this.model.fuel_type}).`, 'info');
        return;
      }
      this.updateItem(dataModel);
    }


  }

  getNextItem() {
    this.apiService.get('fueldistribution/getNextItem')
      .subscribe(
        data => {
          this.model.fuel_distribute_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('fueldistribution/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.addInput('');
          this.is_disabled = this.model.status !== "Open";
          this.btn_disable = this.model.status !== "Open";
          this.disable_flg = this.model.status !== "Open";;
          if (this.model.status == 'Open') {
            this.changeFuelType();
          }
          this.changeDistributeType(this.model.distribute_type);
        }
      );
  }



  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.type_list = dataList?.type_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.item_list = dataList?.item_list;
          this.emp_list = dataList?.emp_list;
          this.warehouse_list = dataList.warehouse_list;
          this.userbranch_list = dataList?.userbranch_list;
        });
  }



  saveItem(model: any) {

    this.apiService.post('fueldistribution/add', model)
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
            this.toastr.success(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('fueldistribution/update/' + itemId, model)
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
            this.toastr.success(data.message, 'Error');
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
    if (type == "tanker") {
      modalRef = this.mService.open(FindVehicleComponent, modalOptions);
      // modalRef.componentInstance.overall_amount = this.model.total;
      modalRef.componentInstance.status_id = 'All';
      modalRef.componentInstance.type = 'fueltanker_vehicle';
      //modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        this.model.vehicles = item;
        this.model.vehicle_id = item.id;
        this.model.warehouse_id = item.warehouse_id;
        this.changeFuelType();
        this.onFormChange();
        modalRef.close();
      });
    }

    else if (type == "vehicles") {
      var selectedItem = this.model.items[index];
      if (selectedItem.type == "" || selectedItem.type == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Type.", "warning");
        return;
      }
      if (selectedItem.type == 3) {
        modalRef = this.mService.open(FindVehicleComponent, modalOptions);
        modalRef.componentInstance.status_id = 'All'; //Only Active vechicles
      }
      else if (selectedItem.type != 3) {
        modalRef = this.mService.open(FindequipmentComponent, modalOptions);
      }

      // modalRef = this.mService.open(FindVehicleComponent, modalOptions);
      // modalRef.componentInstance.status_id = 1; //Only Active vechicles
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'multipleSelect';
      //    modalRef.componentInstance.type = 'vehicle_machine';
      // modalRef.componentInstance.status_id = 'All';
      modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        let close_flg = 0;

        let allItemsAdded = true; // Flag to track if all items are added

        selectedFilteredItems.forEach((item) => {
         // const itemExists = this.model.items.some(existingItem => existingItem.vehicle_id === item.id && existingItem.type == item.type);
        //  const itemExists = this.model.items.some(existingItem => 
        //   (existingItem.vehicle_id) === (item.vehicle_id) && 
        //   String(existingItem.type) === String(item.type)
        // );

        console.log("Checking item:", item);

const itemExists = this.model.items.some(existingItem => {
  // console.log("Comparing with existingItem:", existingItem);
  
  // if (!existingItem.vehicle_id || !item.id) {
  //   console.log("Skipping comparison due to missing vehicle_id");
  //   return false;
  // }
  // console.log("existingItem.vehicle_id:",existingItem.vehicle_id);
  // console.log("item.id:",item.id);
  // console.log("compare:",existingItem.vehicle_id ==item.id);
  // console.log("existingItem.type:",existingItem.type);
  // console.log("item.type:",selectedItem.type);
  // console.log("compare:",existingItem.type ==selectedItem.type);
  // if (!existingItem.type || !selectedItem.type) {
  //   console.log("Skipping comparison due to missing type");
  //   return false;
  // }

  return String(existingItem.vehicle_id) === String(item.id) &&
         String(existingItem.type) === String(selectedItem.type);
});

console.log("Item exists:", itemExists);
          let registration_no = '';
          let description = '';
          let closing_km = 0;
          if (selectedItem.type == 3) {
            registration_no = item.registration_no;
            description = item.vehicle_name;
            closing_km = item.closing_km;
          }
          else if (selectedItem.type != 3) {
            description = item.description;
            registration_no = item.items.item_no;
          }
          if (!itemExists) {
            // Push the item if it does not already exist
            const item_new = {
              type: selectedItem.type,
              item_name: item.name,
              vehicle_name: description,
              vehicle_id: item.id,
              driver_name: item.driver_name,
              ref_no: item.ref_no,
              registration_no: registration_no,
              item_no: item?.items?.item_no,
              prev_closing_km: closing_km,
              remaining_qty: this.model.stock_qty,
            }
            console.log("item_new:", item_new)
            this.model.items = this.model.items.filter(existingItem => existingItem.vehicle_id && existingItem.vehicle_id !== '');

            this.model.items.push(item_new);
            close_flg = 1;
          } else {
            this.alertService.showAlert("Warning!", `Item No ${item?.items?.item_no}, Item name ${description} already exists.`, "warning");
            allItemsAdded = false; // Set flag to false if any item already exists
          }
        });


        // Call `addInput` only after all items are processed
        if (close_flg === 1 && allItemsAdded) {
          this.addInput('');
          this.onFormChange();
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
        this.model.project_id = item.id;
        this.model.project = item;
        // this.model.items[index].project_code = item.code;
        // this.model.items[index].project_id = item.id;
        // this.model.items[index].project_name = item.name;
        this.onFormChange();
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
        this.model.item_no = item.item_no;
        this.model.item_id = item.id;
        this.model.stock_qty = item.stock_available;
        // this.model.items[index].item_no = item.item_no;
        // this.model.items[index].item_id = item.id;
        // this.model.items[index].item_name = item.name;
        // this.model.items[index].quantity = 1;
        // this.model.items[index].unit_price = item.unit_price;
        // this.model.items[index].uom_code = item.uom_code;
        // // this.model.items[index].discount = 0.00;
        // this.model.items[index].item_no = item.item_no;
        // this.model.items[index].base = item.item_no;
        //this.model.items[index].total = this.calculateTotal(this.model.items[index]);

        this.onFormChange();
        this.addInput('');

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

  }

  back() {
    //this.router.navigateByUrl('maintenance/fuel-distribution');
    this.tabService.back('maintenance/fuel-distribution', this.tabId);
  }


  toggleItemSelected(event: any, item: any) {

    this.model.items.forEach(warehouse => {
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
          if (table_type == "Items") {
            url_str = 'fueldistribution/deleteItem/' + item_id;
            this.model.items.splice(index, 1);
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
    this.title = "View Fuel Distribution Entry";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'fueldistribution');
  }

  addNewRecord() {

    this.title = "Add Fuel Distribution Entry";
    this.iconButtonService.addNewRecord('fueldistribution');
    this.addInput('');

  }

  previousRecord() {
    this.title = "View Fuel Distribution Entry";
    this.iconButtonService.previousRecord(this.findNo, 'fueldistribution');
  }

  nextRecord() {
    this.title = "View Fuel Distribution Entry";
    this.iconButtonService.nextRecord(this.findNo, 'fueldistribution');
  }

  firstRecord() {
    this.title = "View Fuel Distribution Entry";
    this.iconButtonService.firstRecord('fueldistribution');
  }

  async lastRecord() {
    this.title = "View Fuel Distribution Entry";
    await this.iconButtonService.lastRecord(this.findNo, 'fueldistribution');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'fueldistribution');
  }

  async duplicateRecord() {
    this.title = "Add Fuel Distribution Entry";
    await this.iconButtonService.duplicateRecord('fueldistribution', this.model);
    this.changeFuelType();
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'fueldistribution');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'fueldistribution');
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

  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(LocationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }
  changeType() {
    const items = this.model.items.filter(
      (existingItem: any) => existingItem.vehicle_id && existingItem.vehicle_id !== ''
    );

    if (items.length > 0) {
      this.alertService.showConfirm('Are you sure?', 'Do you want to reset the content Items?').then((result) => {
        if (result.isConfirmed) {
          this.model.items = []; // Reset the items array
          this.addInput('');
        } else if (result.isDismissed) {
          this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });
    }
  }

  calculateRemain(item, index) {
    if (this.model.distribute_type == "Tanker") {
      let remaining_qty;

      // Initialize first row with stock_qty
      if (index === 0) {
        remaining_qty = this.model.stock_qty;
      } else {
        remaining_qty = this.model.items[index - 1].remaining_qty; // Get from previous row
      }

      item.prev_remaining_qty = remaining_qty; // Store previous remaining quantity
      item.remaining_qty = remaining_qty - item.quantity; // Calculate new remaining quantity

      // Update all following rows automatically
      for (let i = index + 1; i < this.model.items.length; i++) {
        let prevItem = this.model.items[i - 1]; // Previous row
        this.model.items[i].prev_remaining_qty = prevItem.remaining_qty;
        this.model.items[i].remaining_qty = prevItem.remaining_qty - this.model.items[i].quantity;
      }
    }
  }


  calculateTotal() {

    let sub_total = this.model.items.reduce((sum, item) => {
      const itemTotal = parseFloat(item.quantity) || 0;
      console.log(`Item total: ${itemTotal}`);
      return sum + itemTotal;
    }, 0);
    let stating_qty = this.model.stock_qty;
    let remaining_qty = stating_qty - sub_total;
    this.model.total_qty = this.formatNumber(sub_total);
    if (this.model.distribute_type == "Tanker") {
      this.model.remaining_qty = this.formatNumber(remaining_qty);
    }
  }

  changeFuelType() {
    if (this.model.distribute_type == "Tanker") {
      if (this.model.vehicle_id == '' || this.model.vehicle_id == null) {
        this.alertService.showAlert("Warning!", `Please select the Tanker Fleet No.`, "warning")
        return;
      }
    }
    this.apiService.post('items/getStockByFuelType', { fuel_type: this.model.fuel_type, warehouse_id: this.model.warehouse_id })
      .subscribe(
        data => {
          var response = data.data;
          if (this.model.distribute_type == "Tanker") {
            this.model.stock_qty = response?.stock_available;
          }
          this.model.item_no = response?.item_no || '';
          this.model.item_id = response.id;
          //this.model.warehouse_id = response.warehouse_id;
          this.model.inventory_account_id = response.inventory_account_id;
          let i = 0;
          let item = this.model.items[i];
          this.calculateRemain(item, i)
          this.calculateTotal();
        }
      );

  }

  checkKilometer(item: any, index: number, input: HTMLInputElement) {
    // If an alert is already visible, return early to avoid recursion
    var prev_closing_km = parseInt(item.prev_closing_km) || 0;
    if (item.vehicle_id != '' && item.kilometer <= prev_closing_km) {
      this.alertService.showAlert("Warning!", `Current Kilometer should be greater than Previous Closing Km.`, "warning")
        .then(() => {
          input.focus(); // Focus the input element after dismissing the alert
        });
    }
  }

  checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    // If an alert is already visible, return early to avoid recursion
    if (item.vehicle_id != '' && item.quantity <= 0) {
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

  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  changeApprovedStatus() {
    if (this.model.approved_status == "Yes") {
      this.model.status = "Closed";
    }
    else {
      this.model.status = "Open";
    }
  }

  updateStockPosting() {
    if (this.model.distribute_type == "Tanker") {
      if (this.model.inventory_account_id == '' || this.model.inventory_account_id == null) {
        this.alertService.showAlert('Warning', 'Please update the Inventory Account details for selected item.', 'info');
        return;
      }
      if (this.model.stock_qty == '' || this.model.stock_qty == 0 || this.model.stock_qty <= 0) {
        this.alertService.showAlert('Warning', 'Please update the stock.', 'info');
        return;
      }
      if (this.model.remaining_qty == '' || this.model.remaining_qty <= 0) {
        this.alertService.showAlert('Warning', 'Stock is not available for selected Warehouse.Please update the stock.', 'info');
        return;
      }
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
        this.saveFormsubmit(this.model);
      } else if (result.isDismissed) {
        this.alertService.showAlert('Cancelled', 'Your stock is not posting.', 'info');
      }
    });
  }

  viewDocument(material_issue_id: any) {
    this.modalService.viewDocument('Material Issue', material_issue_id);

  }

  changeLocation(location_id: any) {
    this.warehouseService.getWarehousesByLocationId(this, location_id);
  }

  changeWareHouse() {
    this.apiService.post('items/getStockByWarehouse', { item_id: this.model.item_id, warehouse_id: this.model.warehouse_id })
      .subscribe(
        data => {
          const response = data;
          if (response.status == 'success') {
            if (response.data) {
              this.model.stock_qty = response.data.stock_available;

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

  viewItem(item: any) {


    this.modalService.viewDocument("Vehicle", item.vehicle_id);

  }

  changeDistributeType(distribute_type) {
    if (distribute_type == "Tanker") {
      this.supplier_required = false;
    }
    else if (distribute_type == "Manual") {
      this.supplier_required = true;
    }
  }

}

