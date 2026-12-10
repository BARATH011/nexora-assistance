import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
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
  selector: 'app-view-tranker-fuel',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-tranker-fuel.component.html',
  styleUrl: './view-tranker-fuel.component.scss',
  providers: [DecimalPipe]
})
export class ViewTrankerFuelComponent {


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
    item_no: '',
    vehicle_id: '',
    fuel_type: '',
    location_id: '',
    warehouse_id: '',
    stock_qty: '',
    project_id: '',

    fuel_distribute_date: '',
    document_no: '',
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
  @Input() document_id: any;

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
  btnName: any = "Ok";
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
  private menuId = 2161; // The ID for this menu
  public userPermissions: any = {};
  table_type: any;
  table_index: any;
  originalModel: any;
  disable_flg: boolean = false;
  btn_disable: boolean = false;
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
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;


    if (this.document_id != "") {

      this.getItemData(this.document_id);

    }

    this.getDropdownData();

  }

  closeModal() {
    this.activeModal.close();
  }

  getLocationName(item_id: any): string {
    const uom = this.location_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }

  getWarehouseName(item_id: any): string {
    const uom = this.warehouse_list?.find(item => item.id == item_id);
    return uom ? uom.name + ' - ' + uom.code : '';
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


  }

  getNextItem() {
    this.apiService.get('tankerfueltransfer/getNextItem')
      .subscribe(
        data => {
          this.model.document_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('tankerfueltransfer/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.addInput('');
          if (this.model.status != 'Open') {
            this.disable_flg = true;
          }
          else {
            this.disable_flg = false;
          }
          if (this.model.status == 'Open') {
            this.changeFuelType();
          }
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
      modalRef.componentInstance.method = 'multipleSelect';
      //modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        let close_flg = 0;

        let allItemsAdded = true; // Flag to track if all items are added

        selectedFilteredItems.forEach((item) => {
          const itemExists = this.model.items.some(existingItem => existingItem.vehicle_id === item.id);
          let registration_no = '';
          let description = '';

          registration_no = item.registration_no;
          description = item.vehicle_name;

          if (!itemExists) {
            // Push the item if it does not already exist
            const item_new = {
              vehicle_id: item.id,
              vehicle_name: description,
              registration_no: registration_no,
              driver_name: item.driver_name,
              item_no: item?.items?.item_no,
              warehouse_id: item.warehouse_id,
            }
            console.log("item_new:", item_new)
            this.model.items = this.model.items.filter(existingItem => existingItem.vehicle_id && existingItem.vehicle_id !== '');

            this.model.items.push(item_new);
            close_flg = 1;
          } else {
            this.alertService.showAlert("Warning!", `Item No ${registration_no}, Item name ${description} already exists.`, "warning");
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
          const itemExists = this.model.items.some(existingItem => existingItem.vehicle_id === item.id);
          let registration_no = '';
          let description = '';
          if (selectedItem.type == 3) {
            registration_no = item.registration_no;
            description = item.vehicle_name;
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
            }
            console.log("item_new:", item_new)
            this.model.items = this.model.items.filter(existingItem => existingItem.vehicle_id && existingItem.vehicle_id !== '');

            this.model.items.push(item_new);
            close_flg = 1;
          } else {
            this.alertService.showAlert("Warning!", `Item No ${registration_no}, Item name ${description} already exists.`, "warning");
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

  toggleItemSelected(event: any, item: any) {

    this.model.items.forEach(warehouse => {
      warehouse.is_selected = false;
    });
    item.is_selected = true; // Update item.is_selected with the new checkbox value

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

  calculateTotal() {

    let sub_total = this.model.items.reduce((sum, item) => {
      const itemTotal = parseFloat(item.quantity) || 0;
      console.log(`Item total: ${itemTotal}`);
      return sum + itemTotal;
    }, 0);
    let stating_qty = this.model.stock_qty;
    let remaining_qty = stating_qty - sub_total;
    this.model.total_qty = this.formatNumber(sub_total);

    this.model.remaining_qty = this.formatNumber(remaining_qty);
  }

  changeFuelType() {
    this.apiService.post('items/getStockByFuelType', { fuel_type: this.model.fuel_type })
      .subscribe(
        data => {
          var response = data.data;
          this.model.stock_qty = response.stock_available;
          this.model.item_no = response.item_no;
          this.model.item_id = response.id;
          this.model.warehouse_id = response.warehouse_id;
          this.calculateTotal();
        }
      );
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

  viewDocument(document_id: any) {
    this.modalService.viewDocument('Material Transfer', document_id);

  }

}

