import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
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
import { TreeNode } from 'src/app/_interface/tree-node';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { Subscription } from 'rxjs';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { AlertService } from 'src/app/_services/alert.service';
// import { FindJobWorkOrderComponent } from '../find-job-work-order/find-job-work-order.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { FindJobWorkOrderComponent } from '../../job-work-order/find-job-work-order/find-job-work-order.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { UsersService } from 'src/app/_services/users.service';


@Component({
  selector: 'app-add-job-work-delivery',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-job-work-delivery.component.html',
  styleUrls: ['./add-job-work-delivery.component.scss'],
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddJobWorkDeliveryComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions = [
    { label: 'Delete', action: 'delete' }
  ];
  contextMainMenuOptions: Array<{ label: string; action: string }>;
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };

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

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;
  fileUrl = DattaConfig.fileUrl;
  types = "job_work_delivery";
  //title: string = "Add Job Work Delivery";
  sales_emp_list: any;
  vendor_list: any[] = [];
  location_list: any;
  model: any = {
    company_code: '',
    company_name: '',
    job_work_no: '',
    job_delivery_no: '',
    delivery_date: '',
    status: 'Open',
    // footer section
    prepared_by: '',
    additional_remarks: '',
    items: [{
      item_no: '',
      item_name: '',
      sac_code: '',
      work_description: '',
      uom_code: '',
      job_work_rate: null,
      base_amount: null,
      discount_amount: null,
      price_after_discount: null,
      tax_code: '',
      tax_amount: null,
      total_amount: null,
      remarks: '',
      is_selected: false
    }],
    bom_details: [{
      item_id: '',
      item_no: '',
      description: '',
      process_id: '',
      uom_group_id: '',
      quantity: '',
      warehouse_id: '',
      remarks: '',
      selected: false
    }]
  };
  loading = false;
  is_disabled: boolean = false;
  returnUrl: string | undefined;
  @Input('itemId') itemId!: number;
  @Input() state: any;
  @Input() tabId!: number;
  @Input() tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @ViewChild('f') ngForm: NgForm;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  errors: Array<string> = [];
  editMode: boolean = false;
  // sales_emp_list: any;

  btnName: string;
  searchIconActive: boolean;
  current_date = new Date();
  id: any;

  //private menuId = 3020; 
  public userPermissions: any = {};
  table_type: any;
  table_index: any;

  emptyOperationRows = Array(5).fill(0);
  emptyBomRows = Array(5).fill(0);
  currentItemIndex: number = 0;
  taxCodes: any[] = [];
  tax_group_list: any = [];
  default_tax_code: any;
  login_user: any;
   status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  uom_group_list: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    private tabService: TabService,
    private iconButtonService: IconButtonService,
    private userAccessService: UserAccessService,
    private userService: UsersService,
  ) {
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit() {
    // this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('sales_enquiry');
    // this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('sales_enquiry');
    this.initializeSubscription();
    //this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    //this.fetchAdditionalData();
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
    this.btnName = "Save";
    this.getNextItem();
    this.model.prepared_by = this.login_user.id;
    this.model.preparedBy = this.login_user || { last_name: '', first_name: '' };
    let delivery_date = this.current_date.toISOString().slice(0, 10);
    this.model.delivery_date = delivery_date;
    this.model.posting_date = delivery_date;
  }


  setupEditMode(itemId) {
    // this.title = "Edit JobWork Material Receipt";
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);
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
        required_qty: null,
        delivered_qty: null,
        job_work_rate: null,
        remarks: '',
        is_selected: false
      });
    }
  }

  getBomDetailsForItem(itemId: string | undefined): any[] {
    if (!itemId) return [];
    return this.model.bom_details.filter((bom: any) => bom.item_id === itemId);
  }

  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    let itemId = dataModel.id;
    let alert_flg = 0;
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
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.job_delivery_no = data.data;
          }
          else {
            this.model.job_delivery_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('jobworkdelivery/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.delivery_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('jobworkdelivery/' + item_id)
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
          var dataList = data.data;
          this.sales_emp_list = dataList?.sales_emp_list;
          this.location_list = dataList?.location_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.vendor_list = dataList?.vendor_list || [];
          this.uom_group_list = dataList?.uom_group_list;
          // if (dataList?.tax_group_list) {
          //   this.taxCodes = dataList.tax_group_list.map((taxGroup: any) => ({
          //     code: taxGroup.code,
          //     name: taxGroup.name,
          //     rate: taxGroup.rate_percentage
          //   }));
          // }
        });
  }

  toggleOperationsSelected(event: any, op: any) {
    this.model.operations.forEach((operation: any) => {
      operation.is_selected = false;
    });
    op.is_selected = true;
  }

  addOperation(op: any) {
    const allOperationsHaveIds = this.model.operations.every((operation: any) => operation.operation_id != '');
    if (allOperationsHaveIds) {
      this.model.operations.push({
        operation_id: '',
        process_name: '',
        work_center: '',
        machine_no: '',
        setup_time: null,
        cycle_time: null,
        qty_per_hr: null,
        is_selected: false
      });
    }
  }

  // For BOM Details tab
  toggleBomSelected(event: any, bom: any) {
    this.model.bom_details.forEach((bomItem: any) => {
      bomItem.is_selected = false;
    });
    bom.is_selected = true;
  }




  saveItem(model: any) {
    this.apiService.post('jobworkdelivery/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setJWdDataList(data.data);
            this.back();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService.post('jobworkdelivery/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setJWdDataList(data.data);
            this.back();
          } else {
            this.toastr.success(data.message, 'Error');
          }
        });
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;


    if (type === "job_workorder") {
      modalRef = this.mService.open(FindJobWorkOrderComponent, modalOptions);


      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        this.model.job_workorder = item;
        this.model.job_work_order_id = item.id;

        this.getFindItemData(item.id, 'orders')
        modalRef.close();

      });
    } else if (type === "sales_emp") {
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
        this.model.company_code = item.id;
        this.model.company_name = item.name;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
  }


  getFindItemData(item_id: any, type: any) {
    let url = "";
    if (type == "orders") {
      url = 'jobworkorder';
    }

    this.apiService.post(url, { orderId: [item_id], type: 'delivery' })
      .subscribe(
        data => {
          let parentData = data.parentData;
          let res = data.data;
          let id = res.id;
          console.log("res:", res);
          delete res.id;
          let document_no;
          if (type == "orders") {
            document_no = parentData.job_work_order_no;
          }


          //   this.model = { ...this.model, ...res };
          this.model.items = res;
          this.model.items.forEach(item => {
            item.base_type = "Orders";
            item.base_id = item.order_id;
            item.base_line_id = item.id;
            item.id = '';
            item.delivery_remaining_qty = item.delivery_remaining_qty;
            item.quantity = item.delivery_remaining_qty;
            item.work_description = item.work_description;
            item.delivery_status = 2;
            item.item_id = item.item_id;
            item.job_work_rate = item.job_rate;
            item.tax_code = item.tax_code || this.default_tax_code;
            item.tax_rate = this.getTaxRate(item.tax_code || this.default_tax_code);
            item.tax_amount = this.modalService.calculateTaxTotal(item);
            // item.quantity = 1;
            item.total = this.calculateTotal(item);
          });

          this.model.remarks = "Based on Sales " + type + " " + document_no + ".\n";

          //this.addInput('')
          console.log("Final items:", this.model);
          //this.updateGrandTotal();
        }
      );
  }

  setDefaultContactPerson(): void {
    const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }

  mapApiResponseToModel(apiResponse: any): any {

    console.log("apiResponse", apiResponse);

    return {
      company_code: apiResponse.companycode || '',
      company_name: apiResponse.companyName || '',
      job_work_no: apiResponse.job_work_order_no || '',
      job_delivery_no: '',
      delivery_date: '',
      status: apiResponse.status || 'Open',
      // footer section
      prepared_by: apiResponse.prepared_by_details?.name || '',
      additional_remarks: apiResponse.additional_remarks || '',
      items: apiResponse.items?.map(item => ({
        item_no: item.item_no || '',
        item_name: item.item_name || '',
        sac_code: item.sac_code || '',
        work_description: item.work_description || '',
        uom_code: item.uom_code || '',
        job_work_rate: item.job_rate || null,
        base_amount: item.base_amount || null,
        discount_amount: item.discount_amount || null,
        price_after_discount: item.price_after_discount || null,
        tax_code: item.tax_code || '',
        tax_amount: item.tax_amount || null,
        total_amount: item.total_amount || null,
        remarks: item.remarks || '',
        is_selected: false // Default value
      })) || [],
      bom_details: apiResponse.bom_items?.map(bomItem => ({
        item_id: bomItem.item_id || '',
        item_no: bomItem.item_no || '',
        description: bomItem.description || '',
        process_id: bomItem.process_id || '',
        uom_group_id: bomItem.uom_group_id || '',
        quantity: bomItem.quantity || '',
        warehouse_id: bomItem.warehouse_id || '',
        remarks: bomItem.remarks || '',
        selected: false // Default value
      })) || []
    };
  }

  back() {
    this.tabService.back('productions/job-work-delivery', this.tabId);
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
    }
  }

  findRecord() {
    this.title = "View Job Work Delivery";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'jobworkdelivery');
  }

  addNewRecord() {
    this.title = "Add Job Work Delivery";
    this.iconButtonService.addNewRecord('jobworkdelivery');
  }

  previousRecord() {
    this.title = "View Job Work Delivery";
    this.iconButtonService.previousRecord(this.findNo, 'jobworkdelivery');
  }

  nextRecord() {
    this.title = "View Job Work Delivery";
    this.iconButtonService.nextRecord(this.findNo, 'jobworkdelivery');
  }

  firstRecord() {
    this.title = "View Job Work Delivery";
    this.iconButtonService.firstRecord('jobworkdelivery');
  }

  async lastRecord() {
    this.title = "View Job Work Delivery";
    await this.iconButtonService.lastRecord(this.findNo, 'jobworkdelivery');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'jobworkdelivery');
  }

  async duplicateRecord() {
    this.title = "Add Job Work Delivery";
    await this.iconButtonService.duplicateRecord('jobworkdelivery', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'jobworkdelivery');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/job-work-delivery');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'jobworkdelivery');
    this.model.items.push({
      item_no: '',
      item_name: '',
      part_no: '',
      part_description: '',
      uom_code: '',
      warehouse_code: '',
      required_qty: null,
      delivered_qty: null,
      job_work_rate: null,
      remarks: '',
      is_selected: false
    });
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
            url_str = 'jobworkdelivery/deleteItem/' + item_id;
            this.model.items.splice(index, 1);
          }

          if (item_id != "" && item_id != undefined) {
            this.apiService.get(url_str)
              .subscribe(
                data => {
                  const response = data.data;
                  if (response.status == 'success') {
                    this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
                  } else {
                    this.alertService.showAlert('Warning!', response.message, 'error');
                  }
                }
              );
          } else if (item_id == undefined) {
            this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
          }
        }
      });
  }

  ngOnDestroy() {
    this.model = null;
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index)
    }
  }

  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.job_work_rate) || 0;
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

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }

  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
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

  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    console.log('items:', value);
    //this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    ///this.updateGrandTotal();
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
      let quotation_quantity = this.model.items[index]['delivery_remaining_qty'];
      if (val >= quotation_quantity) {
        this.model.items[index]['delivery_status'] = 2;
      }
      else if (val < quotation_quantity) {
        this.model.items[index]['delivery_status'] = 1;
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

  getStatus(status: any): string {

    const uom = this.status_list.find(item => item.id == status);
    return uom ? uom.name : '';
  }
}