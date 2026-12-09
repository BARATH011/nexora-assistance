import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  QueryList,
  ViewChild,
  ViewChildren,
  SimpleChanges,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { TabService } from 'src/app/_services/tab.service';

import { MasterdataService } from 'src/app/_services/masterdata.service';

import {
  NgbActiveModal,
  NgbModal,
  NgbModalOptions,
} from '@ng-bootstrap/ng-bootstrap';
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
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FindWoComponent } from '../../workorder/find-wo/find-wo.component';
import { AlertService } from 'src/app/_services/alert.service';
import { FindOpertaionComponent } from 'src/app/masters/operations/find-opertaion/find-opertaion.component';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { FindmachineComponent } from 'src/app/masters/machines/findmachine/findmachine.component';

@Component({
  selector: 'app-add-dailyplan',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-dailyplan.component.html',
  styleUrl: './add-dailyplan.component.scss',
  providers: [DecimalPipe],
})
export class AddDailyplanComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back(),
  };

  iconButtonConfig = [
    {
      name: 'Print',
      onclickevent: () => this.printRecord(),
    },
    {
      name: 'Excel',
      onclickevent: () => this.excelRecord(),
    },
    {
      name: 'PDF',
      onclickevent: () => this.viewReport(),
    },
    {
      name: 'Find',
      onclickevent: () => this.findRecord(),
    },
    {
      name: 'Add New',
      onclickevent: () => this.addNewRecord(),
    },
    {
      name: 'First Record',
      onclickevent: () => this.firstRecord(),
    },
    {
      name: 'Previous Record',
      onclickevent: () => this.previousRecord(),
    },
    {
      name: 'Next Record',
      onclickevent: () => this.nextRecord(),
    },
    {
      name: 'Last Record',
      onclickevent: () => this.lastRecord(),
    },
    {
      name: 'Duplicate',
      onclickevent: () => this.duplicateRecord(),
    },
    {
      name: 'Back',
      onclickevent: () => this.back(),
    },
  ];

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;
  price_list: any = [];
  bom_type_list: any = [
    { id: 'Assembly', name: 'Assembly' },
    { id: 'Production', name: 'Production' },
  ];
  fileUrl = DattaConfig.fileUrl;
  types = 'daily_plan';
  model: any = {
    status: 'Open',
    location_id: 1,
    owner: { last_name: '', first_name: '' },
    items: [
      {
        id: '',
        wo_no: '',
        order_type: '',
        item_no: '',
        item_name: '',
        oper_code: '',
        oper_name: '',
        sequence: '',
        wo_qty: '',
        plan_qty: '',
        machine_code: '',
        machine_name: '',
        operator_code: '',
        operator_name: '',
        from_time: '',
        to_time: '',
        remarks: '',
      },
    ],
  };
  loading = false;
  is_disabled: boolean = false;
  today = new Date();
  returnUrl: string | undefined;
  @Input() itemId: any = { id: '' };
  @Input() state: any;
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
  item_service_type_list: any = [
    { id: 'Item', name: 'Item' },
    { id: 'Service', name: 'Service' },
  ];
  fileExt: string = 'JPG, GIF, PNG, PDF';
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
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' },
  ];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  public userPermissions: any = {};
  table_type: any;
  table_index: any;
  pagetitle: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: WarehousesComponent,
    private toastr: ToastrService,
    private alertService: AlertService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private decimalPipe: DecimalPipe,
    private tabService: TabService,
    private contextMenuService: ContextmenuService,
    private iconButtonService: IconButtonService,
    private userAccessService: UserAccessService,
  ) {}

  ngOnInit() {
    console.log('menuID', this.menuId);

    this.userPermissions = this.userAccessService.getPermissionForMenu(
      this.menuId,
    );
    this.pagetitle = this.userPermissions.title;

    if (!this.model.document_date) {
      const today = new Date();
      this.model.document_date = today.toISOString().split('T')[0];
    }

    this.initializeContextMenus();
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.fetchDropdownData();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      this.handleItemIdChange();
    }
  }

  handleItemIdChange() {
    this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  initializeContextMenus() {
    this.contextMenuOptions =
      this.contextMenuService.getContextMenuOptions('daily_plan');
    this.contextMainMenuOptions =
      this.contextMenuService.getContextMenuOptions('daily_plan');
  }

  initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status == 'Closed';
      }
    });
  }

  fetchDropdownData() {
    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe((dataList) => {
      this.location_list = dataList;
    });
    this.warehouseService.getStateList().subscribe((dataList) => {
      this.state_list = dataList;
    });
    this.warehouseService.getSalesempList().subscribe((dataList) => {
      this.sales_emp_list = dataList;
    });
  }

  setupAddMode() {
    this.title = `Add ${this.pagetitle}`;
    this.btnName = 'Save';
    this.getNextItem();
    this.status_list = ['Planned'];

    let document_date = this.current_date.toISOString().slice(0, 10);
    this.model.document_date = document_date;
  }

  setupEditMode(id: any) {
    this.title = `Edit Daily Plan`;
    this.editMode = true;
    this.btnName = 'Update';
    this.getItemData(id);
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(
      (item) => item.item_no != '',
    );
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        wo_no: '',
        order_type: '',
        item_no: '',
        item_name: '',
        oper_code: '',
        oper_name: '',
        sequence: '',
        wo_qty: '',
        plan_qty: '',
        machine_code: '',
        machine_name: '',
        operator_code: '',
        operator_name: '',
        from_time: '',
        to_time: '',
        remarks: '',
      });
    }
  }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value;
    this.model.items[index][field] = val;
  }

  send() {
    this.ngForm.onSubmit(undefined);
  }

  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log('dataModel:', dataModel);
    let itemId = dataModel.id;

    if (itemId == '' || itemId == undefined) {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  getNextItem() {
    this.apiService.get('dailyplan/getNextItem').subscribe((data) => {
      this.model.document_no = data.data;
    });
  }

  // getItemData(item_id: any) {
  //   this.apiService.get('dailyplan/' + item_id).subscribe((data) => {
  //     this.model = data.data;
  //   });
  // }
  getItemData(item_id: any) {
  this.apiService.get('dailyplan/' + item_id).subscribe((data) => {
    const model = data.data;

    if (model.items && model.items.length) {
      model.items = model.items.map(item => {
        const fromTime = new Date(item.from_time);
        const toTime = new Date(item.to_time);

        return {
          ...item,
          from_time: fromTime.toTimeString().split(' ')[0], 
          to_time: toTime.toTimeString().split(' ')[0]     
        };
      });
    }

    this.model = model;
  });
}


  getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe((data) => {
      var dataList = data.data;
      this.sales_emp_list = dataList?.sales_emp_list;
      this.payment_terms_list = dataList?.payment_terms_list;
      this.uom_group_list = dataList?.uom_group_list;
      this.location_list = dataList?.location_list;
      this.cost_center_list = dataList?.cost_center_list;
      this.item_list = dataList?.item_list;
      this.tax_group_list = dataList?.tax_group_list;
      this.warehouse_list = dataList?.warehouse_list;
    });
  }

  saveItem(model: any) {
    this.apiService.post('dailyplan/add', model).subscribe((data) => {
      if (data.status == 'success') {
        this.toastr.success(data.message, 'Success');
        this.masterService.setDataList(data.data);
        this.back();
      } else {
        this.toastr.success(data.message, 'Error');
      }
    });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService
      .post('dailyplan/update/' + itemId, model)
      .subscribe((data) => {
        if (data.status == 'success') {
          this.toastr.success(data.message, 'Success');
          this.masterService.setDataList(data.data);
          this.back();
        } else {
          this.toastr.success(data.message, 'Error');
        }
      });
  }

  toggleSelected(event: any, item: any) {
    if (item.process_id != '') {
      this.model.items.forEach((warehouse) => {
        warehouse.is_selected = false;
      });
      item.is_selected = true;
    }
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  formatTime(value: string): string {
  if (!value) return value;

  return value.length === 5 ? value + ':00' : value;
}


  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg',
    };
    let modalRef: any;

    if (type == 'work_order') {
      modalOptions = {
        keyboard: false,
        size: 'xl',
      };
      const modalRef = this.mService.open(FindWoComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.type = 'released_only_wo';

      const getOppID = this.model.operation_id;
      let passoppID: string;
      //alert(getOppID)
      if (getOppID == '' || getOppID == undefined) {
        passoppID = '0';
      } else {
        passoppID = this.model.operation_id;
      }
      modalRef.componentInstance.item_listed = 'Released';
      modalRef.componentInstance.opp_id = passoppID;

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('Work Order Selected from Modal:', item);

        this.apiService
          .post('workorder/getByWorkOrderIndentDetails/', item)
          .subscribe((res) => {
            console.log('BOM API response:', res);
            if (res.status === 'success') {
              this.model.items = res.data.map(
                (itemData: any, index: number) => ({
                  wo_item_code: itemData.WO_Item_code,

                  wo_item: itemData.WO_Item,
                  wo_no: itemData.WO_NO,
                  wo_line_id: itemData.wo_line_id,
                  wo_id: itemData.WO_ID,
                  process_id: itemData.Operation_Code,
                  process_name: itemData.Operation_Name,
                  item_no: itemData.Item_Code,
                  item_id: itemData.item_id,
                  item_name: itemData.Item_Name,
                  base_qty: itemData.Planned_Qty,
                  wo_qty: itemData.Balance_qty,
                  plan_qty: itemData.Balance_qty,
                  oper_code: itemData.Operation_Code,
                  oper_name: itemData.Operation_Name,
                  sequence_no: '',
                  uom_code: item.uom_code,
                  warehouse_code: '',
                  issue_warehouse: 0,

                  operation_qty: itemData.wo_qty,
                }),
              );
            }
          });

        this.model.workorder = item;
        this.model.wo_id = item.id;

        let document_date = item.document_date?.slice(0, 10);
        this.model.wo_date = document_date;

        // this.getWOItemData(item.id);

        modalRef.close();

        // Ensure item.id exists
        if (item?.id) {
          //  this.onIndentTypeChange('Work Order', item.id);
        } else {
          console.warn('No work order ID found');
        }
      });
    } else if (type == 'work_center') {
      modalRef = this.mService.open(FindwhseComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (index !== undefined) {
          this.model.work_center_id = item.id;
          this.model.work_center = item.warehouse_name;
        }
        modalRef.close();
      });
    } else if (type == 'operator') {
      modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (index !== undefined) {
          this.model.items[index].operator_code = item.emp_code;
          this.model.items[index].operator_name = item.name;
        }
        modalRef.close();
      });
    } else if (
      type == 'last_modified_by' ||
      type == 'engg' ||
      type == 'prepared_by'
    ) {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        if (type == 'prepared_by') {
          this.model.preparedBy = item;
          this.model.prepared_by = item.id;
        } else if (type == 'engg' && index !== undefined) {
          this.model.items[index].engg_code = item.emp_code;
          this.model.items[index].engg_name = item.name;
          this.model.items[index].engg_id = item.id;
        } else if (type == 'last_modified_by') {
          this.model.last_modifiedBy = item;
          this.model.last_modified_by = item.id;
        }
        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
      });
    } else if (type == 'operations') {
      modalOptions = {
        keyboard: false,
        size: 'lg',
      };

      modalRef = this.mService.open(FindOpertaionComponent, modalOptions);
      modalRef.componentInstance.item_listed = '';

      modalRef.componentInstance.selectedWarehouse.subscribe(
        async (item: any) => {
          let close_flg = 0;
          this.model.operation_id = item.id;
          this.model.operations_description = item.item_name;
          console.log('selectedoperation', item);

          if (close_flg == 1) {
            modalRef.close();
          }
        },
      );
    }
    //  else if (type == 'machines') {
    //   this.modalService.selectMultipleItems_Machine(this);
    // }
     else if (type == 'machines') {
  modalOptions = {
    keyboard: false,
    size: 'xl'
  };
  
  modalRef = this.mService.open(FindmachineComponent, modalOptions);
  modalRef.componentInstance.method = 'Single'; 
  
  modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    if (index !== undefined) {
     
     this.model.items[index].machine_id = item.id;
     
     this.model.items[index].machine_no = item.item_no;
      this.model.items[index].machine_name = item.description;
    }
    modalRef.close();
  });
}
  }

  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
    };
    const modalRef = this.mService.open(LocationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }

  back() {
    this.tabService.back('productions/daily-plan', this.tabId);
  }

  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list.find((uom) => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {
    const uom = this.item_list.find((item) => item.id == item_id);
    return uom ? uom.name : '';
  }

  getStatus(status: any): string {
    const uom = this.status_list.find((item) => item.id == status);
    return uom ? uom.name : '';
  }

  onRightClick(
    event: MouseEvent,
    item: any,
    table_type: any,
    index: any,
  ): void {
    event.preventDefault();
    this.table_type = table_type;
    this.table_index = index;
    this.contextMenu.show(event, item, this.contextMenuOptions);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    this.contextMenu.show(event, '', this.contextMainMenuOptions);
  }

  private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
    delete: (item) => this.delete(item),
  };

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;
    console.log('Option selected item:', item);

    const action = this.actionMap[option.action];
    if (action) {
      action(item);
    } else {
      console.error(
        `Action '${option.action}' is not defined in the action map`,
      );
    }
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap(
      'daily_plan',
      this.model.id,
      'productions',
    );
  }

  delete(item: any): void {
    console.log('Delete action for item:', item);
  }

  findRecord() {
    this.title = 'View Daily Plan';
    this.isReadOnly = false;
    this.iconButtonService.findRecord(
      this.findNo,
      this.iconButtonService.model,
      'dailyplan',
    );
  }

  addNewRecord() {
    this.title = 'Add Daily Plan';
    this.iconButtonService.addNewRecord('dailyplan');
  }

  previousRecord() {
    this.title = 'View Daily Plan';
    this.iconButtonService.previousRecord(this.findNo, 'dailyplan');
  }

  nextRecord() {
    this.title = 'View Daily Plan';
    this.iconButtonService.nextRecord(this.findNo, 'dailyplan');
  }

  firstRecord() {
    this.title = 'View Daily Plan';
    this.iconButtonService.firstRecord('dailyplan');
  }

  async lastRecord() {
    this.title = 'View Daily Plan';
    await this.iconButtonService.lastRecord(this.findNo, 'dailyplan');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'dailyplan');
  }

  async duplicateRecord() {
    this.title = 'Add Daily Plan';
    await this.iconButtonService.duplicateRecord('dailyplan', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'dailyplan');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/daily-plan');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'dailyplan');
    this.isReadOnly = true;
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  ngOnDestroy() {
    this.model = null;
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
