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

@Component({
  selector: 'app-view-fueldistribution',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './view-fueldistribution.component.html',
  styleUrl: './view-fueldistribution.component.scss',
  providers:[DecimalPipe]
})
export class ViewFueldistributionComponent {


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

    fuel_distribute_date: '',
    fuel_distribute_no: '',
    document_date: '',
    prepared_by: '',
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
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;
    if (this.document_id != "") {
      this.getItemData(this.document_id);
    }

    this.getDropdownData();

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
          this.warehouse_list = dataList?.warehouse_list;
        });
  }

  getTypeName(item_id: any): string {
    const uom = this.type_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }

  getLocationName(item_id: any): string {
    const uom = this.location_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }

  getWarehouseName(item_id: any): string {
    const uom = this.warehouse_list?.find(item => item.id == item_id);
    return uom ? uom.name + ' - ' + uom.code : '';
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked; // Update item.is_locked with the new checkbox value
  }
 
  back() {
    this.router.navigateByUrl('maintenance/fuel-distribution');
  }


  toggleItemSelected(event: any, item: any) {

    this.model.items.forEach(warehouse => {
      warehouse.is_selected = false;
    });
    item.is_selected = true; // Update item.is_selected with the new checkbox value

  }


  get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model.items.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

     

  viewDocument(material_issue_id: any) {
    this.modalService.viewDocument('Material Issue', material_issue_id);

  }

  closeModal() {
    this.activeModal.close();
  }

  
}

