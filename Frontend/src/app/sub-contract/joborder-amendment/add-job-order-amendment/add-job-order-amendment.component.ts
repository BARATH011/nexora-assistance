

import { Component, ElementRef, Input, ViewChild, ViewChildren, QueryList, SimpleChanges, OnChanges } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { TabService } from 'src/app/_services/tab.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { DecimalPipe } from '@angular/common';
import { AlertService } from 'src/app/_services/alert.service';
import { NgForm } from '@angular/forms';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { DattaConfig } from 'src/app/app-config';
import { Subscription } from 'rxjs';
import { UsersService } from 'src/app/_services/users.service';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindJobOrderComponent } from '../find-job-order/find-job-order.component';
import { ItemConversionComponent } from 'src/app/production/item-conversion/item-conversion.component';

@Component({
  selector: 'app-add-job-order-amendment',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-job-order-amendment.component.html',
  styleUrls: ['./add-job-order-amendment.component.scss'],
  providers: [DecimalPipe]
})
export class AddJobOrderAmendmentComponent implements OnChanges {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef;

  contextMainMenuOptions = [
    { label: 'Relationship-Map', action: "openRelationshipMap" }
  ];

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

  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };

  fileUrl = DattaConfig.fileUrl;
  print_flg: boolean;
  private subscription: Subscription;
  currentItemIndex: number = 0;
  searchIconActive: boolean = false;

  model: any = {
    job_order_id: '',
    amendment_no: '',
    location_id: '',
    vendor_id: '',
    vendor_name: '',
    job_order_no: '',
    order_date: '',
    document_date: '',
    posting_date: '',
    status: 'Open',
    owner: { first_name: '', last_name: '' },
    items: [{
      item_no: '',
      item_name: '',
      part_no: '',
      part_description: '',
      uom_code: '',
      warehouse_code: '',
      issue_warehouse: '',
      required_qty: null,
      old_rate: null,
      new_rate: null,
      remarks: '',
      is_selected: false
    }],
    operations: [{
      job_order_operation_id: '',
      job_order_id: '',
      item_id: '',
      process_id: '',
      process_name: '',
      sequence_no: '',
      work_place: '',
      work_center: '',
      sp_oper_code: '',
      sp_oper_name: '',
      machine_no: '',
      machine_description: '',
      setup_time: '',
      cycle_time: '',
      qty_per_hr: '',
      created_by: '',
      created_at: ''
    }],
    bom_details: [{
      job_order_bom_detail_id: '',
      job_order_id: '',
      item_id: '',
      process_id: '',
      bom_id: '',
      item_no: '',
      description: '',
      uom_group_id: '',
      quantity: '',
      warehouse_id: '',
      issue_method: '',
      last_purchase_price: '',
      remarks: '',
      created_by: '',
      created_at: ''
    }]
  };

  loading = false;
  isReadOnly = false;
  editMode = false;
  btnName = 'Save';
  types = "job_order_amendment";
  is_disabled: boolean = false;

  @Input() itemId: string = '';
  @Input('tabId') tabId!: number;
  @Input() state: any;
  @Input() tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  contextMenuOptions = [{ label: 'Delete', action: 'delete' }];
  table_type: any;
  table_index: any;
  login_user: any;
  current_date = new Date();
  location_list: any = [];
  state_list: any = [];
  sales_emp_list: any = [];
  uom_group_list: any;
  tax_group_list: any;
  warehouse_list: any;
  item_list: any;
  status_list = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  vendorSearchText: string = '';
  filteredVendorList: any[] = [];
  showVendorDropdown: boolean = false;
    public userPermissions: any = {};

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
    private userAccessService: UserAccessService
  ) {
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    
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
    this.model.document_date = this.current_date.toISOString().slice(0, 10);
    this.getNextItem();
    this.ensureEmptyRow();
  }

  private setupEditMode(id: string): void {
    this.editMode = true;
    this.btnName = 'Update';
    this.getItemData(id);
  }

 

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(data => {
         const dataList = data.data;
      this.sales_emp_list = dataList?.sales_emp_list;
      this.uom_group_list = dataList?.uom_group_list;
      this.item_list = dataList?.item_list;
      this.tax_group_list = dataList?.tax_group_list;
      this.warehouse_list = dataList?.warehouse_list;
      this.location_list = dataList?.location_list || []; 
      });
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: this.model.branch_id, menu_id: this.menuId })
      .subscribe(data => {
        if (data.data != '') {
          this.model.amendment_no = data.data;
        } else {
          this.model.amendment_no = '';
          this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");
        }
      });
  }

  getItemData(item_id: string) {
    this.apiService.get('joborderamendment/' + item_id)
      .subscribe(data => {
        this.model = data.data;
         this.model.vendor_id = data.data.vendor_id ;
      this.model.vendor_name = data.data.vendor_name || data.data.vendor?.name || '';
        this.formatNumericFields();
        this.ensureEmptyRow();
      });
  }

  private formatNumericFields(): void {
    this.model.sub_total = this.formatNumber(this.model.sub_total);
    this.model.discount = this.formatNumber(this.model.discount);
    this.model.tax = this.formatNumber(this.model.tax);
    this.model.round_off = this.formatNumber(this.model.round_off);
    this.model.total = this.formatNumber(this.model.total);
  }

  saveFormsubmit(f: NgForm) {
    if (this.validateForm()) {
      if (!this.itemId) {
        this.saveItem();
      } else {
        this.updateItem();
      }
    }
  }

  private validateForm(): boolean {
    const itemsWithData = this.model.items.filter(item => item.item_no);
    if (itemsWithData.length === 0) {
      this.alertService.showAlert("Warning!", "At least one item is required.", "warning");
      return false;
    }

    const invalidItems = itemsWithData.filter(item => !item.required_qty || item.required_qty <= 0);
    if (invalidItems.length > 0) {
      this.alertService.showAlert("Warning!", "Quantity must be greater than 0 for all items.", "warning");
      return false;
    }

    return true;
  }

  saveItem() {
    this.loading = true;
    this.apiService.post('joborderamendment/add', this.model)
      .subscribe({
        next: (data) => {
          if (data.status === "success") {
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
          this.toastr.error('Failed to save job order amendment', 'Error');
        }
      });
  }

  updateItem() {
    this.loading = true;
    this.apiService.post('joborderamendment/update/' + this.itemId, this.model)
      .subscribe({
        next: (data) => {
          if (data.status === "success") {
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
          this.toastr.error('Failed to update job order amendment', 'Error');
        }
      });
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    this.currentItemIndex = index;

    if (type === "joborders") {
      const modalRef = this.mService.open(FindJobOrderComponent, modalOptions);
      modalRef.componentInstance.selectedJobOrder.subscribe((selectedOrder: any) => {
        this.populateJobOrderData(selectedOrder);
        modalRef.close();
      });
    } 
    else if (type === "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.partner_type = "supplier_vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
           this.model.vendor_id = item.id;
            this.model.vendor_name = item.name;
        modalRef.close();
      });
    }
    else if (type === "items") {
      const modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 1;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.fillItemDetails(index, item);
        modalRef.close();
      });
    }
    else if (type === "owner") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.owner = item;
        this.model.owner_id = item.id;
        modalRef.close();
      });
    }
  }

  private populateJobOrderData(selectedOrder: any): void {
    const formatDate = (dateStr: string): string => {
      return dateStr ? new Date(dateStr).toISOString().split('T')[0] : '';
    };

    this.model.job_order_id = selectedOrder.id || null;
    this.model.job_order_no = selectedOrder.job_order_no || '';
    this.model.order_date = formatDate(selectedOrder.order_date);
    this.model.document_date = formatDate(selectedOrder.order_date);
    this.model.posting_date = formatDate(selectedOrder.order_date);
    this.model.status = selectedOrder.status || '';
    this.model.vendor_id = selectedOrder.vendor_id || '';
    this.model.vendor_name = selectedOrder.vendor_name || '';
    this.model.location_id = selectedOrder.location_id || '';

    this.apiService.get(`joborder/details/${selectedOrder.id}`).subscribe(
      (response: any) => {
        const details = response.data;
        this.model.items = details.items.map((item: any) => ({
          id: item.item_id,
          item_no: item.item_no,
          item_name: item.item_name,
          part_no: item.part_no,
          part_description: item.part_description,
          uom_code: item.uom_code,
          warehouse_code: item.warehouse_code,
          issue_warehouse: item.issue_warehouse,
          required_qty: item.required_qty,
          old_rate: item.old_rate || null,
          new_rate: item.new_rate || null,
          remarks: item.remarks || '',
          is_selected: false
        }));

        this.model.operations = details.operations || [];
        this.model.bom_details = details.bom_details || [];
        this.model.remarks = details.header?.remarks || '';
      }
    );
  }

  private fillItemDetails(index: number, item: any): void {
    this.model.items[index] = {
      ...this.model.items[index],
      item_no: item.item_no,
      item_id: item.id,
      item_name: item.name,
      uom_code: item.uom_group_id,
      warehouse_code: item.warehouse_id,
      required_qty: 1,
      old_rate: item.unit_price,
      new_rate: item.unit_price,
      remarks: item.remarks || ''
    };

    this.addInput('');
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = ''): void {
    const inputElement = event.target as HTMLInputElement;

    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  toggleSearchIcon(active: boolean): void {
    this.searchIconActive = active;
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every((i: any) => i.item_no !== '');

    if (allItemsHaveIds) {
      this.addEmptyItemRow();
    } else {
      const emptyRowIndex = this.model.items.findIndex((i: any) => !i.item_no);
      if (emptyRowIndex !== -1) {
        setTimeout(() => {
          const inputElements = this.inputFields.toArray();
          if (inputElements.length > emptyRowIndex) {
            inputElements[emptyRowIndex].nativeElement.focus();
          }
        });
      }
    }
  }

  private addEmptyItemRow(): void {
    this.model.items.push({
      item_no: '',
      item_name: '',
      part_no: '',
      part_description: '',
      uom_code: '',
      warehouse_code: '',
      issue_warehouse: '',
      required_qty: null,
      old_rate: null,
      new_rate: null,
      remarks: '',
      is_selected: false
    });
  }

  private ensureEmptyRow(): void {
    const lastRow = this.model.items[this.model.items.length - 1];
    if (!lastRow || lastRow.item_no) {
      this.addEmptyItemRow();
    }
  }

  deleteItem(item: any, index: number, table_type: any): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this item?')
      .then((result) => {
        if (result.isConfirmed) {
          if (item.id) {
            let url_str = '';
            if (table_type === "items") {
              url_str = 'joborderamendment/deleteItem/' + item.id;
            }

            if (url_str) {
              this.apiService.get(url_str)
                .subscribe(data => {
                  if (data.status === 'success') {
                    this.model.items.splice(index, 1);
                    this.ensureEmptyRow();
                    this.toastr.success('Item deleted successfully', 'Success');
                  } else {
                    this.toastr.error(data.message, 'Error');
                  }
                });
            } else {
              this.model.items.splice(index, 1);
              this.ensureEmptyRow();
            }
          } else {
            this.model.items.splice(index, 1);
            this.ensureEmptyRow();
          }
        }
      });
  }

  toggleItemsSelected(event: any, item: any) {
    this.model.items.forEach(i => {
      i.is_selected = false;
    });
    item.is_selected = true;
  }

  onRightClick(event: MouseEvent, item: any, table_type: any, index: any): void {
    event.preventDefault();
    this.table_type = table_type;
    this.table_index = index;
    this.contextMenu.show(event, item, this.contextMenuOptions);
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
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap("job_order_amendment", this.model.id, "jobwork");
        break;
    }
  }

  back() {
    this.tabService.back('joborder-amendment', this.tabId);
  }

  formatNumber(value: any): string {
    return value !== null && value !== undefined ? parseFloat(value).toFixed(2) : '0.00';
  }

  // Icon button functions
  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'joborderamendment');
  }

  excelRecord() {
    this.iconButtonService.excelRecordPurchaseReceipt(this.model, 'joborderamendment');
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'job_order_amendment');
  }

  findRecord() {
    this.title = "View Job Order Amendment";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'joborderamendment');
  }

  addNewRecord() {
    this.title = "Add Job Order Amendment";
    this.is_disabled = false;
    this.iconButtonService.addNewRecord('joborderamendment', this, this.model.id);
  }

  firstRecord() {
    this.title = "View Job Order Amendment";
    this.iconButtonService.firstRecord('joborderamendment', this.model.id);
  }

  previousRecord() {
    this.title = "View Job Order Amendment";
    this.iconButtonService.previousRecord(this.model.id, 'joborderamendment');
  }

  nextRecord() {
    this.title = "View Job Order Amendment";
    this.iconButtonService.nextRecord(this.model.id, 'joborderamendment');
  }

  lastRecord() {
    this.title = "View Job Order Amendment";
    this.iconButtonService.lastRecord(this.model.id, 'joborderamendment');
  }

  duplicateRecord() {
    this.title = "View Job Order Amendment";
    this.iconButtonService.duplicateRecord('joborderamendment', this.model);
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'joborderamendment');
    this.isReadOnly = true;
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  get emptyRows() {
    const minRows = 5;
    const itemsLength = this.model.items.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  trackByFn(index: number, item: any): number {
    return index;
  }
}