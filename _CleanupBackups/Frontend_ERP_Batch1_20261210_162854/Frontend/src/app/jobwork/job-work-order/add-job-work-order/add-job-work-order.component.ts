import { Component, ElementRef, Input, ViewChild, ViewChildren, QueryList, SimpleChanges, Injectable } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { TabService } from 'src/app/_services/tab.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { DecimalPipe } from '@angular/common';
import { AlertService } from 'src/app/_services/alert.service';
import { NgForm } from '@angular/forms';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ModalService } from 'src/app/_services/modal.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { DattaConfig } from 'src/app/app-config';
import { Subscription } from 'rxjs';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import * as XLSX from 'xlsx';
import { HttpClient } from '@angular/common/http';
import { JsonConversionService } from 'src/app/_services/json-conversion.service';

@Component({
  selector: 'app-add-job-work-order',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-job-work-order.component.html',
  styleUrls: ['./add-job-work-order.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddJobWorkOrderComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;

  contextMainMenuOptions = [
    { label: 'Relationship-Map', action: "openRelationshipMap" },
    //{ label: 'Cancel', action: 'cancel' }
    //  { label: 'Delete', action: 'delete' }
  ];

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;

  print_flg: boolean;
  private subscription: Subscription;

  fileUrl = DattaConfig.fileUrl;
  file: File | null = null;

  @ViewChild('fileInput', { static: false }) fileInput!: ElementRef<HTMLInputElement>;
  loading = false;
  formSubmitted: boolean = false;

  // @Input() itemId: any = { id: '' };
  @Input() itemId: string = '';
  @Input('tabId') tabId!: number;
  @Input() state: any;
  @Input() tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  emptyOperationRows = Array(5).fill(0);
  emptyBomRows = Array(5).fill(0);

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

  workOrderSearchText: string = '';
  currentItemIndex: number = 0;
  searchIconActive: boolean = false;
  selectedItems: any[] = [];
  showEmptyRow: boolean = true;
  sales_emp_list: any;
  current_date = new Date();
  location_list: any;

  model: any = {
    id: '',
    status: 'Open',
    activity_type: '',
    document_no: '',
    type: '',
    subject: '',
    items: [{ id: '', item_id: '', item_name: '' }],

    bp_code_id: '',
    bp_code: '',
    bp_name: '',
    contact_person: '',
    telephone: '',


    assigned_to_id: '',
    assigned_to_name: '',
    assigned_by_id: '',
    assigned_by_name: '',


    general: [{
      remarks: '',
      start_time: '',
      end_time: '',
      priority: '',
      meeting_location: '',
      recurrence: '',
      remainder: ''
    }],


    linked_document: [{
      link_draft: false,
      document_type: '',
      source_object_type: '',
      document_number: '',
      source_object_no: '',
      show_bp_documents: false,
      previous_activity_location: ''
    }],

    // Content Tab - array of content items
    content: [{}],


    is_active: 1,


    attachments_list: [{}]
  };

  taxCodes: any[] = [];
  color_code_list: any[] = [];
  vendor_list: any[] = [];
  filteredVendorList: any[] = [];
  vendorSearchText: string = '';
  showVendorDropdown: boolean = false;

  isReadOnly = false;
  editMode = false;
  btnName = 'Save';
  //title = 'Add Job Work Order';
  types = "job_work_order";

  contextMenuOptions = [{ label: 'Delete', action: 'delete' }];
  table_type: any;
  table_index: any;
  is_disabled: boolean = false;
  uom_group_list: any;
  login_user: any;
  tax_group_list: any;
  warehouse_list: any;
  default_tax_code: string;
  selectedBomDetails: any;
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
    private jsonConvertService: JsonConversionService,

  ) {
    this.login_user = this.userService.getEmpDetails();
    this.default_tax_code = this.tabService.getDefaultTaxCode();
  }



  ngOnInit() {

    if (!this.itemId) {
      this.setupAddMode();
    }

    this.getDropdownData();

    this.warehouseService.getSalesempList().subscribe(dataList => {
      this.sales_emp_list = dataList;
    });
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId']) {
      if (this.itemId) {
        console.log("this.itemId", this.itemId);

        this.setupEditMode(this.itemId);
      } else {
        this.setupAddMode();
      }
    }
  }

  private setupAddMode(): void {
    this.editMode = true;
    this.btnName = 'Save';
    this.model.prepared_by = this.login_user.id;
    this.model.preparedBy = this.login_user || { last_name: '', first_name: '' };

    let order_date = this.current_date.toISOString().slice(0, 10);
    this.model.order_date = order_date;
    this.getNextItem();
    this.ensureEmptyRow();
  }

  private setupEditMode(id: string | number): void {
    this.editMode = true;
    this.btnName = 'Update';
    this.getJobWorkOrderData(id.toString());
  }

  // Item Search Functionality
  onKeyDown(event: KeyboardEvent, modelType: string, index: any = ''): void {
    const inputElement = event.target as HTMLInputElement;

    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }

    if (event.key === 'Enter' && this.model.items[index].item_no) {
      event.preventDefault();
      this.addInput(this.model.items[index]);
    }
  }

  toggleSearchIcon(active: boolean): void {
    this.searchIconActive = active;
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    this.currentItemIndex = index;

    if (type === "items" && index !== '') {
      //this.modalService.selectMultipleItems_product(this);


      const modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 1; // 3 - purchase, 2 - sales, 1 - inventory
      modalRef.componentInstance.method = "multipleSelect";

      modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any[]) => {
        let close_flg = 0;
        let allItemsAdded = true;

        selectedFilteredItems.forEach(item => {
          const itemExists = this.model.items.some(existingItem => existingItem.item_id === item.id);

          if (!itemExists) {
            const tax_rate = this.getTaxRate(this.default_tax_code);

            const item_new = {
              item_no: item.item_no,
              item_id: item.id,

              item_name: item.name,
              quantity: 1,
              unit_price: item.unit_price,
              uom_code: item.uom_group_id,
              tax_code: this.default_tax_code,
              tax_rate: tax_rate,
              warehouse_id: item.warehouse_id,
              inventory_account_id: item?.inventory_account_id,
              discount: 0.00,
              remarks: '',
              base_type: ''
            };

            item_new['tax_amount'] = this.calculateTotal(item_new);
            item_new['product_price'] = this.calculateTotal(item_new);

            this.model.items = this.model.items.filter(
              existingItem => existingItem.item_id && existingItem.item_id !== ''
            );
            console.log("item_new:", item_new);
            this.model.items.push(item_new);
            this.getBOMDetails(item.id, this.model?.items?.length - 1);
            close_flg = 1;
          } else {
            allItemsAdded = false;
            this.alertService.showAlert(
              "Warning!",
              `Item No ${item.item_no}, Item name ${item.name} already exists.`,
              "warning"
            );
          }
        });

        if (close_flg === 1 && allItemsAdded) {
          this.addInput('');
          this.updateGrandTotal();
          console.log("items:", this.model.items);
          // let itemIds = this.model.items
          //   .filter(existingItem => existingItem.item_id && existingItem.item_id !== '')
          //   .map(item => item.item_id);
          //this.getBOMDetails(itemIds);
        }
      });
    }
    else if (type === "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.partner_type = "Vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.vendor_id = item.id;
        this.vendorSearchText = item.name;
        modalRef.close();
      });
    }
    else if (type == "prepared_by" || type == "buyer") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (type == "prepared_by") {
          this.model.preparedBy = item;
          this.model.prepared_by = item.id;
        }
        else if (type == "buyer") {
          this.model.buyer = item;
          this.model.sales_emp_id = item.id;
        }
        modalRef.close();
      });
    }
    else if (type === "sales_emp") {
      const modalRef = this.mService.open(SalesempComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.prepared_by = item.id;
        modalRef.close();
      });
    } else if (type == "customer") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Customer";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.customer = item;
        console.log("bppartner", item);

        this.model.company_code = item.id;
        this.model.company_name = item.name;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
  }

  setDefaultContactPerson(): void {
    const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }

  fillItemDetails(selectedItems: any[]): void {
    if (!selectedItems || selectedItems.length === 0) return;


    let emptyRowIndex = this.model.items.findIndex(item => !item.item_no);


    if (emptyRowIndex === -1) {
      emptyRowIndex = this.model.items.length;
      this.addEmptyItemRow();
    }

    selectedItems.forEach((item, i) => {
      if (emptyRowIndex + i < this.model.items.length) {
        this.fillSingleItem(emptyRowIndex + i, item);
      } else {
        this.addNewItemRow(item);
      }
    });


    this.ensureEmptyRow();
    this.updateGrandTotal();
  }

  private fillSingleItem(index: number, item: any): void {
    this.model.items[index] = {
      ...this.model.items[index],
      item_no: item.item_no,
      item_name: item.name,
      item_id: item.id,
      quantity: item.quantity || 1,
      uom_code: item.uom_group_id || item.uom_code || '',
      job_rate: item.unit_price,
      tax_code: item.s_tax_group_id,
      base_amount: 0,
      discount_amount: 0,
      price_after_discount: 0,
      tax_amount: 0,
      total_amount: 0,
      remarks: item.remarks || '',
      sac_code: item.sac_code || '',
      work_description: item.description || ''
    };

    this.calculateRowAmounts(index);
  }

  private addNewItemRow(item?: any): void {
    const newItem = {
      id: '',
      item_id: item?.id || '',
      item_no: item?.item_no || '',
      item_name: item?.name || '',
      quantity: item?.quantity || 1,
      uom_code: item?.uom_group_id || item?.uom_code || '',
      job_rate: item?.unit_price || 0,
      tax_code: item?.s_tax_group_id || '',
      base_amount: 0,
      discount_amount: 0,
      price_after_discount: 0,
      tax_amount: 0,
      total_amount: 0,
      remarks: item?.remarks || '',
      sac_code: item?.sac_code || '',
      work_description: item?.description || ''
    };

    this.model.items.push(newItem);

    if (item) {
      this.calculateRowAmounts(this.model.items.length - 1);
    }
  }

  private ensureEmptyRow(): void {
    const lastRow = this.model.items[this.model.items.length - 1];
    if (!lastRow || lastRow.item_no) {
      this.addNewItemRow();
    }
  }

  private addEmptyItemRow(): void {
    this.addNewItemRow(); //
  }

  calculateRowAmounts(index: number): void {
    const item = this.model.items[index];
    const quantity = Number(item.quantity) || 0;
    const jobRate = parseFloat(item.job_rate) || 0;
    const discount = parseFloat(item.discount_amount) || 0;


    item.base_amount = quantity * jobRate;


    item.price_after_discount = item.base_amount - discount;

    // Calculate tax if tax code is selected
    if (item.tax_code) {
      const taxRate = this.getTaxRate(item.tax_code);
      item.tax_amount = item.price_after_discount * (taxRate / 100);
    } else {
      item.tax_amount = 0;
    }

    // Calculate total amount
    item.total_amount = item.price_after_discount + item.tax_amount;

    this.updateGrandTotal();
  }

  private getTaxRate(taxCode: string): number {
    const tax = this.taxCodes.find(t => t.code === taxCode);
    return tax ? tax.rate : 0;
  }

  updateGrandTotal(): void {
    let subTotal = 0;
    let totalTax = 0;

    // Only calculate for rows that have items
    this.model.items.forEach((item: any) => {
      if (item.item_no) {
        subTotal += parseFloat(item.base_amount) || 0;
        totalTax += parseFloat(item.tax_amount) || 0;
      }
    });

    this.model.sub_total = this.formatNumber(subTotal);
    this.model.tax = this.formatNumber(totalTax);
    this.model.total = this.formatNumber(subTotal + totalTax);
  }

  formatNumber(value: any): string {
    return value !== null && value !== undefined ? parseFloat(value).toFixed(3) : '0.000';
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

  deleteItem(item: any, index: number): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this item?')
      .then((result) => {
        if (result.isConfirmed) {
          if (item.id) {
            this.apiService.get('jobworkorder/deleteItem/' + item.id)
              .subscribe(data => {
                if (data.status === 'success') {
                  this.model.items.splice(index, 1);
                  this.ensureEmptyRow();
                  this.toastr.success('Item deleted successfully', 'Success');
                  this.updateGrandTotal();
                } else {
                  this.toastr.error(data.message, 'Error');
                }
              });
          } else {
            this.model.items.splice(index, 1);
            this.ensureEmptyRow();
            this.updateGrandTotal();
          }
        }
      });
  }

  toggleOperationSelected(event: MouseEvent, operation: any) {
    event.stopPropagation();
    operation.is_selected = !operation.is_selected;
  }

  addOperation(operation: any) {

  }

  getBomDetailsForItem(item_id: number = 0): any[] {
    if (!item_id) {
      return this.model?.items?.filter((bom: any) => bom.is_selected === true).map(item => item.bom_details);
    }
    else {
      return this.model?.items?.filter((bom: any) => bom.item_id = item_id && bom.is_selected === true).map(item => item.bom_details);
    }

  }

  addBomDetail(bom: any) {

  }

  addOneWeek(date: Date): string {
    const d = new Date(date);
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(data => {
        const dataList = data.data;
        this.location_list = dataList?.location_list || [];
        this.sales_emp_list = dataList?.sales_emp_list || [];
        this.color_code_list = dataList?.color_code_list || [];
        this.vendor_list = dataList?.vendor_list || [];
        this.uom_group_list = dataList?.uom_group_list;
        this.tax_group_list = dataList?.tax_group_list;
        this.warehouse_list = dataList?.warehouse_list;
        if (dataList?.tax_group_list) {
          this.taxCodes = dataList.tax_group_list.map((taxGroup: any) => ({
            code: taxGroup.code,
            name: taxGroup.name,
            rate: taxGroup.rate_percentage
          }));
        }

      });
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.job_work_order_no = data.data;
          }
          else {
            this.model.job_work_order_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('jobworkorder/getNextJobWorkOrderNo')
    //   .subscribe(data => {
    //     this.model.job_work_order_no = data.data;
    //   });
  }

  getJobWorkOrderData(job_work_order_id: string) {
    this.apiService.get('jobworkorder/' + job_work_order_id)
      .subscribe(data => {
        this.model = data.data;

        this.addEmptyItemRow();

      });
  }

  filterVendors() {
    if (this.vendorSearchText) {
      this.filteredVendorList = this.vendor_list.filter(vendor =>
        vendor.name.toLowerCase().includes(this.vendorSearchText.toLowerCase()) ||
        vendor.code.toLowerCase().includes(this.vendorSearchText.toLowerCase())
      );
    } else {
      this.filteredVendorList = [...this.vendor_list];
    }
  }

  selectVendor(vendor: any) {
    this.model.vendor_id = vendor.id;
    this.vendorSearchText = vendor.name;
    this.showVendorDropdown = false;
  }

  hideVendorDropdown() {
    setTimeout(() => {
      this.showVendorDropdown = false;
    }, 200);
  }

  checkIndentQty(item: any) {
    const baseQty = parseFloat(item.base_qty) || 0;
    const indentQty = parseFloat(item.indent_qty) || 0;

    if (indentQty > baseQty) {
      this.alertService.showAlert("Warning!", "Indent Qty cannot be greater than Base Qty", "warning");
      item.indent_qty = baseQty;
    }
  }

  toggleItemsSelected(event: any, item: any) {
    this.model.items.forEach((i: any) => {
      i.is_selected = false;
    });
    item.is_selected = true;

    this.selectedBomDetails = item.bom_details;
  }

  getOperationsForItem(itemId: string | undefined): any[] {
    if (!itemId) return [];
    return this.model.operations.filter((op: any) => op.item_id === itemId);
  }

  saveFormsubmit(f: NgForm) {
    this.formSubmitted = true;   // ✅ mark as submitted

    this.model.vendor_id = this.vendorSearchText;

    const payload = {
      ...this.model,
    };

    console.log('✅ Final Payload:', payload);
    const itemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
      return;
    }

    const invalidItems = this.model.items.filter(item => {

      return item.item_id !== '' && !item.quantity;
    });
    if (invalidItems.length > 0) {

      this.alertService.showAlert("Warning!", `Quantity is required.`, "warning");
      return;
    }

    const invalidItems1 = this.model.items.filter(item => {

      return item.item_id !== '' && item.quantity <= 0;
    });


    if (invalidItems1.length > 0) {

      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning");
      return;
    }
    if (!this.itemId) {
      this.saveJobWorkOrder();
    } else {
      this.updateJobWorkOrder();
    }
  }

  saveJobWorkOrder() {
    this.loading = true;
    this.apiService.post('jobworkorder/add', this.model)
      .subscribe({
        next: (data) => {
          if (data.status === "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setJWODataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.loading = false;
        },
        error: () => {
          this.loading = false;
          this.toastr.error('Failed to save job work order', 'Error');
        }
      });
  }

  updateJobWorkOrder() {
    this.loading = true;
    this.apiService.post('jobworkorder/update/' + this.itemId, this.model)
      .subscribe({
        next: (data) => {
          if (data.status === "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setJWODataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
          this.loading = false;
        },
        error: () => {
          this.loading = false;
          this.toastr.error('Failed to update job work order', 'Error');
        }
      });
  }

  onRightClick(event: MouseEvent, item: any, table_type: any, index: any): void {
    event.preventDefault();
    this.table_type = table_type;
    this.table_index = index;
    this.contextMenu.show(event, item, this.contextMenuOptions);
  }

  back() {
    this.tabService.back('jobwork/job-work-order', this.tabId);
  }

  get emptyRows() {
    const minRows = 5;
    const itemsLength = this.model.items.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  trackByFn(index: number, item: any): number {
    return index;
  }




  // onRightClick(event: MouseEvent, item: any): void {
  //   event.preventDefault();
  //   // console.log("right click")
  //   this.contextMenu.show(event, item, this.contextMenuOptions);
  // }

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
        break;
      case 'cancel':
        // Handle delete action
        this.modalService.cancelEntry(this, "purchasereceipt", this.model.id);
        break;

      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap("purchase_receipt", this.model.id, 'purchase');
        break;
      // Add more cases as needed
    }
  }

  findRecord() {
    this.title = "View Purchase Receipt";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchasereceipt');
  }

  addNewRecord() {
    this.title = "View Purchase Receipt";
    this.title = "Add Purchase Receipt";
    this.is_disabled = false;
    this.iconButtonService.addNewRecord('purchasereceipt', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Purchase Receipt";
    this.iconButtonService.previousRecord(this.model.id, 'purchasereceipt');
  }

  nextRecord() {
    this.title = "View Purchase Receipt";
    this.iconButtonService.nextRecord(this.model.id, 'purchasereceipt');
  }

  firstRecord() {
    this.title = "View Purchase Receipt";
    this.iconButtonService.firstRecord('purchasereceipt', this.model.id);
  }

  async lastRecord() {
    this.title = "View Purchase Receipt";
    await this.iconButtonService.lastRecord(this.model.id, 'purchasereceipt');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchasereceipt');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Receipt";
    await this.iconButtonService.duplicateRecord('purchasereceipt', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordPurchaseReceipt(this.model, 'purchasereceipt');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
    this.iconButtonService.downloadPdf(this.model, 'purchase_receipt');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchasereceipt');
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


  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }

  changeLocation(location_id: any) {
    this.warehouseService.getWarehousesByLocationId(this, location_id);
  }

  checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    // If an alert is already visible, return early to avoid recursion
    if (item.quantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => {
          input.focus(); // Focus the input element after dismissing the alert
        });
    }
    else {

      if (item.quantity > item.order_quantity) {
        this.alertService.showAlert('Warning', 'Quantity should not greater than open Quantity.', 'info')
          .then(() => {
            input.focus(); // Focus the input element after dismissing the alert
          });
        return;
      }
    }
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }

  calculateUnitPrice(item) {
    let quantity = parseFloat(item.quantity);
    let total = parseFloat(item.total);
    let unit_price = total / quantity;
    item.unit_price = this.formatNumber(unit_price);
    item.sub_total = quantity * unit_price;
    this.updateGrandTotal();
    //item.total = this.formatNumber(total);
  }

  viewDocument(journal_id: any) {
    this.modalService.viewDocument('Journal Entry', journal_id);

  }

  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }
  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    console.log('items:', value);
    //this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
  }


  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    // console.log('items:', this.model.items);
    // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    if (field == "job_work_rate") {
      this.calculateTotal(this.model.items[index]);
    }

    else if (field == "discount_percent") {
      // this.validateDiscount(this.model.items[index]);
      // let discount_amount = this.calculateDiscountAmount(this.model.items[index]);
      // //let sub_total = this.model.items[index].sub_total;
      // this.model.items[index].discount = discount_amount;
      //this.model.items[index].total_after_discount = sub_total - discount_amount;
    }
    else if (field == "quantity") {
      let quotation_quantity = this.model.items[index]['order_quantity'];
      if (val >= quotation_quantity) {
        this.model.items[index]['order_status'] = 2;
      }
      else if (val < quotation_quantity) {
        this.model.items[index]['order_status'] = 1;
      }

      this.calculateTotal(this.model.items[index]);
    }
    else if (field == "discount") {
      // this.validateDiscount(this.model.items[index]);
      // let discount_percent = this.calculateDiscountPercent(this.model.items[index]);
      this.calculateTotal(this.model.items[index]);
      // this.model.items[index].discount_percent = discount_percent;

    }
    //this.updateGrandTotal();
  }

  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.job_rate) || 0;
    const discount = parseFloat(item.discount_amount) || 0;
    const tax_rate = parseFloat(item.tax_rate) || 0;
    let sub_total_amount = (quantity * unit_price);

    let total_amount = sub_total_amount - discount;
    item.base_amount = sub_total_amount;
    const tax_amount = total_amount * tax_rate / 100;
    item.tax_amount = tax_amount;
    item.price_after_discount = total_amount;
    item.total_amount = total_amount + tax_amount
    return total_amount;
  }

  getBOMDetails(itemIds: any, index: number) {
    let url = "billmaterials";


    this.apiService.post(url, { product_ids: [itemIds], bom_type: 'Job Work' })
      .subscribe(
        data => {
          // let parentData = data.parentData;
          let res = data.data;
          let id = res.id;
          console.log("res:", res);
          delete res.id;
          res.forEach(item => {
            item.process_id = itemIds
          })
          this.model.items[index].bom_details = res;
          //  return res;
          // let document_no;
          // if (type == "orders") {
          //   document_no = parentData.job_work_order_no;
          // }


          //   this.model = { ...this.model, ...res };
          //this.model.bom_details = res;
          // this.model.items.forEach(item => {
          //   item.base_type = "Orders";
          //   item.base_id = item.order_id;
          //   item.base_line_id = item.id;
          //   item.id = '';

          //   item.quantity = item.quantity;
          //   item.work_description = item.work_description;

          //   item.item_id = item.item_id;
          //   item.job_work_rate = item.job_rate;
          //   item.tax_code = item.tax_code || this.default_tax_code;
          //   item.tax_rate = this.getTaxRate(item.tax_code || this.default_tax_code);
          //   item.tax_amount = this.modalService.calculateTaxTotal(item);
          //   // item.quantity = 1;
          //   item.total = this.calculateTotal(item);
          // });

          // this.model.remarks = "Based on Sales " + type + " " + document_no + ".\n";

          //this.addInput('')
          console.log("Final items:", this.model);
          //this.updateGrandTotal();
        }
      );
  }


  //For Excel
  // get(endpoint: string, options?: any) {
  //   return this.http.get(`${this.baseUrl}/${endpoint}`, options);
  // }

  downloadSample() {
    this.loading = true;

    this.apiService.post('settings/downloadsample', {}, { responseType: 'blob' })
      .subscribe({
        next: (res: Blob) => {
          const url = window.URL.createObjectURL(res);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'sampleitemmaster.xlsx';
          a.click();
          window.URL.revokeObjectURL(url);

          this.toastr.success('Sample file downloaded successfully', 'Success');
          this.loading = false;
        },
        error: (err) => {
          console.error('Download error:', err);
          this.toastr.error('Failed to download sample file', 'Error');
          this.loading = false;
        }
      });
  }




  openFilePicker() {
    if (this.fileInput) {
      this.fileInput.nativeElement.click();
    } else {
      console.error("❌ fileInput is not available yet");
    }
  }


  onFileSelected(event: any) {
    const target: DataTransfer = <DataTransfer>(event.target);
    if (target.files.length !== 1) {
      this.toastr.error('Please select only one file');
      return;
    }
    this.file = target.files[0];
    this.upload();
  }

  upload() {
    const tableNameupload = 'items';

    if (!this.file) {
      this.toastr.error('No file selected. Please choose a file to upload.');
      return;
    }

    this.loading = true;

    // const reader: FileReader = new FileReader();
    // reader.onload = (e: any) => {
    //   const bstr: string = e.target.result;
    //   const wb: XLSX.WorkBook = XLSX.read(bstr, { type: 'binary' });

    //   if (!wb.SheetNames.length) {
    //     this.toastr.error('The file is empty. Please upload a valid file with data.');
    //     this.loading = false;
    //     return;
    //   }

    //   const wsname: string = wb.SheetNames[0];
    //   const ws: XLSX.WorkSheet = wb.Sheets[wsname];

    //   const data: any[] = XLSX.utils.sheet_to_json(ws, { defval: '', blankrows: false });
    //   if (!data.length) {
    //     this.toastr.error('No valid data found in Excel.');
    //     this.loading = false;
    //     return;
    //   }

    //   // Find Status column index
    //   const headers = XLSX.utils.sheet_to_json(ws, { header: 1 })[0] as string[];
    //   const statusCol = headers.findIndex(h => h.toLowerCase() === 'status');
    //   if (statusCol === -1) {
    //     this.toastr.error('Excel file must contain a "Status" column');
    //     this.loading = false;
    //     return;
    //   }
    const formData = new FormData();
    formData.append('file', this.file, this.file.name);

    //this.jsonConvertService.getPDFConvertJson( this.file )
    // .subscribe({
    //   next: (res: any) => {
    //     {
    this.apiService.post('upload/getPDFConvertJson', formData)
      .subscribe({
        next: (res: any) => {
          if (res.status == 'success') {
            const line_items = res.data.line_items;
            console.log("res:", res.data.line_items);
            this.model.items = [];
            const customer = res.data?.customer;
            this.model.customer_id = customer?.id;
            this.model.company_code = customer?.id;
            this.model.company_name = customer?.name;
            this.model.customer = customer;

            // Push function
            const pushToModel = (row: any, item_id?: any) => {
              const newItem = {
                id: '',
                item_id: row.item_id,
                item_no: row.part_number || '',
                item_name: row.description || '',
                sac_code: row.hsn_code || '',
                work_description: row.work_description || '',
                uom_code: row.uom_code,
                quantity: this.formatNumber(row.quantity || 1),
                job_rate: this.formatNumber(row.price || 0),
                base_amount: 0,
                discount_amount: 0,
                price_after_discount: 0,
                tax_code: this.default_tax_code,
                tax_rate: this.getTaxRate(this.default_tax_code),
                tax_amount: 0,
                total_amount: 0,
                remarks: row.item_listed || '',
                status: 'Valid' // treat duplicates as valid
              };
              this.calculateTotal(newItem);
              this.model.items.push(newItem);
            };

            line_items.forEach(s => {
              // Skip truly invalid rows

              pushToModel(s, s.item_id);
            });

            console.log('✅ Final model.items:', this.model.items);
            this.loading = false;
          }
        },
        error: (err) => {
          console.error('Error uploading data:', err);
          this.toastr.error('Failed to upload data');
          this.loading = false;
        }
      });

    // Send to backend
    // this.apiService.post('settings/uploadexcelnew', { data, tableName: tableNameupload })
    //   .subscribe({
    //     next: (res: any) => {
    //       const inserted = res.result?.insertedItems || [];
    //       const skipped = res.result?.skippedItems || [];

    //       this.model.items = [];

    //       // Push function
    //       const pushToModel = (row: any, item_id?: any, item_name?:any, uom_group_id?: any) => {
    //         const newItem = {
    //           id: item_id || '',
    //           item_id: item_id || '',
    //           item_no: row.item_no || '',
    //           item_name:  item_name || '',
    //           sac_code: row.sac_code || '',
    //           work_description: row.work_description || '',
    //           uom_code: uom_group_id ? String(uom_group_id) : '',
    //           quantity: row.quantity || 1,
    //           job_rate: row.job_rate || 0,
    //           base_amount: 0,
    //           discount_amount: 0,
    //           price_after_discount: 0,
    //           tax_code: this.default_tax_code,
    //           tax_rate: this.getTaxRate(this.default_tax_code),
    //           tax_amount: 0,
    //           total_amount: 0,
    //           remarks: row.item_listed || '',
    //           status: 'Valid' // treat duplicates as valid
    //         };
    //         this.calculateTotal(newItem);
    //         this.model.items.push(newItem);
    //       };

    //       // Inserted items
    //      // inserted.forEach(item => pushToModel(item, item.item_id, item.item_name, item.uom_group_id));

    //       // Skipped items
    //       skipped.forEach(s => {
    //         // Skip truly invalid rows
    //         if (s.status === 'Item_no Invalid') return;

    //         const row = { ...s.row };
    //         pushToModel(row, s.item_id, s.item_name, s.uom_group_id);
    //       });

    //       // Update Excel Status column
    //       data.forEach((row, index) => {
    //         const cellAddress = XLSX.utils.encode_cell({ c: statusCol, r: index + 1 });
    //         const skippedRow = skipped.find(s => s.row['item_no'] === row['item_no']);
    //         if (skippedRow) {
    //           ws[cellAddress] = { t: 's', v: skippedRow.status }; // Excel shows "Duplicate Entry" or "Item_no Invalid"
    //         } else {
    //           ws[cellAddress] = { t: 's', v: 'Valid' };
    //         }
    //       });

    //       const updatedFileName = 'updated_' + this.file.name;
    //       XLSX.writeFile(wb, updatedFileName);
    //       this.toastr.info(`Excel updated with Status column: ${updatedFileName}`);

    //       console.log('✅ Final model.items:', this.model.items);
    //       this.loading = false;
    //     },
    //     error: (err) => {
    //       console.error('Error uploading data:', err);
    //       this.toastr.error('Failed to upload data');
    //       this.loading = false;
    //     }
    //   });
  };

  // reader.readAsBinaryString(this.file);
  // }





  // Example validation function
  // isValidItemNo(itemNo: string): boolean {
  //   // Replace this with actual backend check or cached item list
  //   const validItemNos = ['BT-001', 'BT-002', 'BT-003'];
  //   return validItemNos.includes(itemNo);
  // }




  // const formattedData = rows
  //   .filter(row => row.some(cell => cell !== undefined && cell !== null && cell !== '')) // 🚀 skip empty rows
  //   .map(row => {
  //     const obj: any = {};
  //     headers.forEach((header, index) => {
  //       obj[header] = row[index];
  //     });
  //     return obj;
  //   });



}
