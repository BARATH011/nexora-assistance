

import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren, SimpleChanges } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';
import { TabService } from 'src/app/_services/tab.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { Subscription } from 'rxjs';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AlertService } from 'src/app/_services/alert.service';
import { FindJobOrderComponent } from '../../joborder-amendment/find-job-order/find-job-order.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { UsersService } from 'src/app/_services/users.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

@Component({
  selector: 'app-add-job-order-dc',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-job-order-dc.component.html',
  styleUrls: ['./add-job-order-dc.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddJobOrderDcComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  contextMainMenuOptions = [
    { label: 'Relationship-Map', action: "openRelationshipMap" }
  ];

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;

  print_flg: boolean;
  private subscription: Subscription;
  fileUrl = DattaConfig.fileUrl;

  @Input() itemId: string = '';
  @Input('tabId') tabId!: number;
  @Input() state: any;
  @Input() tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  iconButtonConfig = [
    { name: 'Print', onclickevent: () => this.printRecord() },
    { name: 'Excel', onclickevent: () => this.excelRecord() },
    { name: 'PDF', onclickevent: () => this.viewReport() },
    { name: 'Find', onclickevent: () => this.findRecord() },
    { name: 'Add New', onclickevent: () => this.addNewRecord() },
    { name: 'First Record', onclickevent: () => this.firstRecord() },
    { name: 'Previous Record', onclickevent: () => this.previousRecord() },
    { name: 'Next Record', onclickevent: () => this.nextRecord() },
    { name: 'Last Record', onclickevent: () => this.lastRecord() },
    { name: 'Duplicate', onclickevent: () => this.duplicateRecord() },
    { name: 'Back', onclickevent: () => this.back() }
  ];

  currentItemIndex: number = 0;
  searchIconActive: boolean = false;
  isReadOnly: boolean = true;
  editMode: boolean = false;
  btnName: string = 'Save';
  types = "job_order_dc";
  is_disabled: boolean = false;
  login_user: any;

  model: any = {
    job_order_id: '',
    dc_no: '',
    location_id: '',
    vendor_id: '',
    vendor_name: '',
    job_order_no: '',
    order_date: '',
    dc_date: '',
    posting_date: '',
    status: 'Open',
    owner: { first_name: '', last_name: '' },
    items: [],
    operations: [],
    bom_details: []
  };
  vendorSearchText: string = '';
  loading = false;
  current_date = new Date();
  status_list = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  sales_emp_list: any;
  location_list: any = [];
  state_list: any = [];
  payment_terms_list: any;
  uom_group_list: any;
  cost_center_list: any;
  item_list: any;
  tax_group_list: any;
  warehouse_list: any;
  color_code_list: any = [];
  userPermissions: any = {};
  table_type: any;
  table_index: any;
  emptyBomRows = Array(5).fill(0);
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService,
    private toastr: ToastrService,
    private tabService: TabService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private alertService: AlertService,
    private iconButtonService: IconButtonService,
    private warehouseService: WarehouseService,
    private decimalPipe: DecimalPipe,
    private modalService: ModalService,
    private userService: UsersService,
    private userAccessService: UserAccessService,
  ) {
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);

    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        console.log('Received model data in parent:', this.model);
      }
    });

    if (!this.itemId) {
      this.setupAddMode();
    }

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

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId']) {
      if (this.itemId) {
        this.setupEditMode(this.itemId);
      } else {
        this.setupAddMode();
      }
    }
  }

  private setupAddMode(): void {
    this.editMode = false;
    this.btnName = 'Save';
    this.getNextItem();

    let dc_date = this.current_date.toISOString().slice(0, 10);
    this.model.dc_date = dc_date;
    this.model.posting_date = dc_date;
  }

  private setupEditMode(id: string): void {
    this.editMode = true;
    this.btnName = 'Update';
    this.getItemData(id);
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        item_no: '',
        item_name: '',
        part_no: '',
        part_description: '',
        uom_code: '',
        warehouse_code: '',
        issue_warehouse: '',
        required_qty: null,
        delivered_qty: null,
        job_order_rate: null,
        remarks: '',
        is_selected: false
      });
    }
  }

  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log("Form submitted with dataModel:", dataModel);

    let itemId = dataModel.id;
    let alert_flg = 0;

    dataModel.items.forEach((item: any) => {
      let required_qty = parseFloat(item.required_qty) || 0;
      let delivered_qty = parseFloat(item.delivered_qty) || 0;

      if (delivered_qty > required_qty) {
        alert_flg = 1;
      }
    });

    if (alert_flg) {
      this.alertService.showAlert("Warning!", `Delivered Qty cannot be greater than Required Qty.`, "warning");
      return;
    }

    if (!itemId) {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: this.model.branch_id, menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.dc_no = data.data;
          }
          else {
            this.model.dc_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
            return;
          }
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('joborderdc/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.ensureEmptyRow();
        }
      );
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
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
    this.loading = true;
    this.apiService.post('joborderdc/add', model)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.loading = false;
        },
        error: (error) => {
          this.loading = false;
          this.toastr.error('Failed to save job order DC', 'Error');
        }
      });
  }

  updateItem(model: any) {
    this.loading = true;
    let itemId = model.id;
    this.apiService.post('joborderdc/update/' + itemId, model)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.loading = false;
        },
        error: (error) => {
          this.loading = false;
          this.toastr.error('Failed to update job order DC', 'Error');
        }
      });
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }
 preventNegative(event: KeyboardEvent): void {
       // Prevent input of the '-' key
       if (event.key === '-' || event.key === '+' || event.key === 'e') {
         event.preventDefault();
       }
     }
checkQuantity(item: any, i: number, quantityInput: any) {
  // 1️⃣ Validation: job_order_dc_qty should not exceed job_order_qty
  if (item.job_order_dc_qty > item.job_order_qty) {
    this.alertService.showAlert(
      "Warning!",
      `Job order DC quantity cannot exceed Job Order Qty (${item.job_order_qty}).`,
      "warning"
    );

    // Reset value back or focus the input
    item.job_order_dc_qty = item.job_order_qty;
    if (quantityInput) {
      quantityInput.focus();
    }
    return;
  }

  // 2️⃣ Update bom_details -> plan_dc_qty when wo_id & process_id match
  this.model.bom_details.forEach((bom: any) => {
    if (bom.wo_id === item.wo_id && bom.process_id === item.process_id) {
      // Pass job_order_dc_qty to plan_dc_qty
      bom.plan_dc_qty = item.job_order_dc_qty;

      // 3️⃣ Calculate consume_qty = plan_dc_qty * base_qty
      bom.consume_qty = (bom.plan_dc_qty || 0) * (bom.base_qty || 0);
    }
  });

  console.log("✅ Updated BOM details:", this.model.bom_details);
}


  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }
    addBomDetail(bom: any) {
    // Implementation if needed
  }
   updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }
  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
       let modalRef: any;
    this.currentItemIndex = index;

   if (type === "joborders") {
  const modalRef = this.mService.open(FindJobOrderComponent, modalOptions);

    modalRef.componentInstance.type = 'getPendingList';



  modalRef.componentInstance.selectedJobOrder.subscribe((selectedOrder: any) => {
    console.log("selectedOrder", selectedOrder);

    const formatDate = (dateStr: string): string => {
      return dateStr ? new Date(dateStr).toISOString().split('T')[0] : '';
    };

    this.model.job_order_id = selectedOrder.id || null;
    this.model.job_order_no = selectedOrder.job_order_no || '';
    this.model.order_date = formatDate(selectedOrder.order_date);
    this.model.dc_date = formatDate(selectedOrder.order_date);
    this.model.posting_date = formatDate(selectedOrder.order_date);
    this.model.status = selectedOrder.status || '';
    this.model.vendor_id = selectedOrder.vendor_id || '';
    this.model.vendor_name = selectedOrder.vendor_name || '';
    this.model.location_id = selectedOrder.location_id || '';

    this.apiService.get(`joborder/details/${selectedOrder.id}`).subscribe(
      (response: any) => {
        const details = response.data;

        // ✅ Instead of replacing, push unique rows
   // Push Routing items for selected work order

       details.items?.forEach((route: any) => {
          const exists = this.model.items.some(
            (x: any) => x.wo_id === route.wo_id && x.wo_routings_line_id === route.wo_routings_line_id
          );
          if (!exists) {
            this.model.items.push(route);
          }
        });

        // ✅ Same handling for bom_details if needed
        details.bom_details?.forEach((bom: any) => {
          const exists = this.model.bom_details.some(
            (x: any) => x.id === bom.id && x.wo_id === bom.wo_id
          );
          if (!exists) {
            this.model.bom_details.push(bom);
          }
        });

       
        this.model.remarks = details.header?.remarks || '';
        this.model.id = details.header?.id;

        this.ensureEmptyRow();
      }
    );

    modalRef.close();
  });
}


     else if (type === "vendor") {
          modalRef = this.mService.open(FindpartnerComponent, modalOptions);
          modalRef.componentInstance.partner_type = "supplier_vendor";
          modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
            this.model.vendor_id = item.id;
            this.model.vendor_name = item.name;
            modalRef.close();
          });
        }

    else if (type == "prepared_by" || type == "color_code_by") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (type == "prepared_by") {
          this.model.preparedBy = item;
          this.model.prepared_by = item.id;
        }
        else if (type == "color_code_by") {
          this.model.colorCodeBy = item;
          this.model.color_code_by = item.id;
        }
        modalRef.close();
      });
    }


  }

  back() {
    this.tabService.back('job-order-dc', this.tabId);
  }

  toggleItemsSelected(event: any, item: any) {
    this.model.items.forEach(warehouse => {
      warehouse.is_selected = false;
    });
    item.is_selected = true;
  }

  onRightClick(event: MouseEvent, item: any, table_type: any, index: any): void {
    event.preventDefault();
    this.table_type = table_type;
    this.table_index = index;
    this.contextMenu.show(event, item, this.contextMainMenuOptions);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    this.contextMenu.show(event, '', this.contextMainMenuOptions);
  }

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;
    switch (option.action) {
      case 'delete':
        this.deleteItem(item, this.table_index, this.table_type);
        break;
    }
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'joborderdc');
  }

  excelRecord() {
    this.iconButtonService.excelRecordPurchaseReceipt(this.model, 'joborderdc');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'joborderdc');
  }

  findRecord() {
    this.title = "View Job order DC";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'joborderdc');
  }

  addNewRecord() {
    this.title = "Add Job Order DC";
    this.is_disabled = false;
    this.iconButtonService.addNewRecord('joborderdc', this, this.model.id);
  }

  firstRecord() {
    this.title = "View Job order DC";
    this.iconButtonService.firstRecord('joborderdc', this.model.id);
  }

  previousRecord() {
    this.title = "View Job order DC";
    this.iconButtonService.previousRecord(this.model.id, 'joborderdc');
  }

  nextRecord() {
    this.title = "View Job order DC";
    this.iconButtonService.nextRecord(this.model.id, 'joborderdc');
  }

  async lastRecord() {
    this.title = "View Job order DC";
    await this.iconButtonService.lastRecord(this.model.id, 'joborderdc');
  }

  async duplicateRecord() {
    this.title = "View Job order DC";
    await this.iconButtonService.duplicateRecord('joborderdc', this.model);
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'joborderdc');
    this.addInput('');
    this.isReadOnly = true;
  }

  get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model.items.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  deleteItem(item: any, index: number, table_type: any): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this record?')
      .then((result) => {
        if (result.isConfirmed) {
          const item_id = item.id;
          let url_str: any;
          
          if (table_type == "items") {
            url_str = 'joborderdc/deleteItem/' + item_id;
            this.model.items.splice(index, 1);
            this.ensureEmptyRow();
          }
          
          if(item_id != "" && item_id != undefined) {
            this.apiService.get(url_str)
              .subscribe({
                next: (data) => {
                  const response = data.data;
                  if (response.status == 'success') {
                    this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
                  } else {
                    this.alertService.showAlert('Warning!', response.message, 'error');
                  }
                },
                error: (error) => {
                  this.alertService.showAlert('Error!', 'Failed to delete record.', 'error');
                }
              });
          } else if(item_id == undefined) {
            this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
          }
        }
      });
  }

  ensureEmptyRow(): void {
    const lastRow = this.model.items[this.model.items.length - 1];
    if (!lastRow || lastRow.item_no) {
      this.addInput('');
    }
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index)
    }
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}