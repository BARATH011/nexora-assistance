import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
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
import { FindenquiryComponent } from '../../enquiry/findenquiry/findenquiry.component';
import { FindorderComponent } from '../../orders/findorder/findorder.component';
import { DecimalPipe } from '@angular/common';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { AlertService } from 'src/app/_services/alert.service';
import { AddinvoiceComponent } from '../../ar-invoice/addinvoice/addinvoice.component';
import { VieworderComponent } from '../../orders/vieworder/vieworder.component';
import { ViewLogsComponent } from 'src/app/projectmanangement/job-costing/view-logs/view-logs.component';
@Component({
  selector: 'app-viewdelivery',
  // standalone:true,
  // imports:[SharedModule],
  templateUrl: './viewdelivery.component.html',
  styleUrl: './viewdelivery.component.scss',
  providers: [DecimalPipe]
})
export class ViewdeliveryComponent {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };
  fileUrl = DattaConfig.fileUrl;
  types = "sales_delivery";
  title: any = "Add Sales Delivery";
  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    items: [{
      id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: ''
    }]
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() document_id: any = '';

  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  state_list: any = [];
  errors: Array<string> = [];
  motor_warranty_period_list: any = [
    { id: 1, name: 'N/A' },
    { id: 2, name: '6 Months' },
    { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' },
    { id: 5, name: '3 Year' },
    { id: 6, name: '4 Year' },
    { id: 7, name: '5 Year' }
  ];
  other_parts_warranty_period_list: any = [
    { id: 1, name: 'N/A' },
    { id: 2, name: '6 Months' },
    { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' },
    { id: 5, name: '3 Year' },
    { id: 6, name: '4 Year' },
    { id: 7, name: '5 Year' }
  ];
  consumable_warranty_period_list: any = [
    { id: 1, name: 'N/A' },
    { id: 2, name: '6 Months' },
    { id: 3, name: '1 Year' },
    { id: 4, name: '2 Year' },
    { id: 5, name: '3 Year' },
    { id: 6, name: '4 Year' },
    { id: 7, name: '5 Year' }
  ];
  item_service_type_list: any = [{ id: 'Item', name: 'Item' }, { id: 'Service', name: 'Service' },]
    ;
  fileExt: string = "JPG, GIF, PNG, PDF";
  maxFiles: number = 5;
  maxSize: number = 5; // 5MB
  editMode: boolean = false;
  accountData: any;
  sales_emp_list: any;
  location_list: any = [];
  warehouse_list: any;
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
    { id: 2, name: 'Closed' }
  ];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  employee_list: any;
  default_branch_id: string;
  default_tax_code: string;
  login_user: any;
  enable_branch: any;
  currency_list: any;
  userbranch_list: any;
  branchshowroom_list: any = [];
  cost_heads_list: any = [];
  selectedSalesEmployee: any = null;
  sales_emp_display_name: string = '';
  salesInvoiceMenuId: number = 40;
  // tax_group_list: any = [];
  company_list: any;
  cancel_journal_id: any = null;
  cancel_journal_no: any = null;

  @Input('tabId') tabId!: number;
  @Input() revision_id: any = '';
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
    public activeModal: NgbActiveModal,
    private tabService: TabService,
    private userService: UsersService,
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit() {

    this.initializeContextMenus();
    this.getDropdownData();
    if (this.document_id == "") {
      this.title = "Add Sales Delivery";
      this.btnName = "Save";
      this.getNextItem();

      let delivery_date = this.current_date.toISOString().slice(0, 10);
      this.model.delivery_date = delivery_date;
      // this.model.posting_date = this.addOneMonth(this.current_date);
      this.model.posting_date = delivery_date;
    }
    else {
      this.title = "View Sales Delivery";
      this.editMode = false;
      this.btnName = "View Download PDF";
      if (
        this.revision_id === 0 ||
        (this.revision_id && this.revision_id !== '')
      ) {
        this.getRevisionData(this.document_id, this.revision_id);
      } else {
        this.getItemData(this.document_id);
      }
    }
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

  initializeContextMenus() {
    // this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('sales_delivery');
    // this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('sales_delivery');
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_delivery', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_delivery', this.model);
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    if (this.contextMenuOptions) {
      this.contextMenu.show(event, item, this.contextMenuOptions);
    }
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
  }

  private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
    delete: (item) => this.delete(item),
    // Add more actions here
  };

  //   onOptionSelected(data: any): void {
  //   const option = data.option;
  //   const item = data.item;
  //   console.log('Option selected item:', item);

  //   const action = this.actionMap[option.action];
  //   if (action) {
  //     action(item);
  //   } else {
  //     console.error(`Action '${option.action}' is not defined in the action map`);
  //   }
  // }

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
        // Cancelling a Sales Delivery reverses its journal entry (same
        // journal_id, debit/credit swapped) and reverses its stock movement
        // server-side, so a cancellation reason is required.
        this.modalService.cancelEntryWithReason(this, "salesdelivery", this.model.id, (updatedList) => {
          this.masterService.setSdeliveryDataList(updatedList);
          this.getItemData(this.model.id);
        });

        break;
      case 'close':

        this.modalService.closeEntry(this, "salesdelivery", this.model.id, (updatedList) => {
          this.masterService.setSdeliveryDataList(updatedList);
        });
        break;
      case 'viewReport':
        // Handle delete action
        //this.viewReport();
        break;
      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap("sales_delivery", this.model.id, "sales");
        break;
      // Add more cases as needed
    }
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("sales_delivery", this.model.id, "sales");
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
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
      this.updateGrandTotal();
    }
  }


  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
    if (field == "quantity") {
      let order_quantity = this.model.items[index]['order_quantity'];
      if (val >= order_quantity) {
        this.model.items[index]['order_status'] = 2;
      }
      else if (val < order_quantity) {
        this.model.items[index]['order_status'] = 1;
      }
    }
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }


  getPaymenttermName(item_id: any):
    string {
    if (item_id != "") {
      const uom = this.payment_terms_list?.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }

  getWarehouseName(item_id: any): string {
    if (item_id != "") {
      const uom = this.warehouse_list?.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }

  getCostcenterName(item_id: any): string {
    if (item_id != "") {
      const uom = this.cost_center_list?.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }

  getsalesEmp(sales_emp_id: any): string {
    let item;
    if (sales_emp_id != "") {
      item = this.employee_list?.find(item => item.id === sales_emp_id);
    }
    return item ? item.name : '';
  }

  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    console.log('items:', value);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
  }

  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.unit_price) || 0;
    const discount = parseFloat(item.discount) || 0;
    const tax_rate = parseFloat(item.tax_rate) || 0;
    let sub_total_amount = (quantity * unit_price);
    const tax_amount = sub_total_amount * tax_rate / 100;
    item.tax_amount = tax_amount;
    let total_amount = sub_total_amount - discount;
    return total_amount;
  }

  updateGrandTotal(): void {
    let sub_total = this.model.items.reduce((sum, item) => {
      const itemTotal = parseFloat(item.total) || 0;
      console.log(`Item total: ${itemTotal}`);
      return sum + itemTotal;
    }, 0);
    console.log(this.model);

    let tax_amount = this.model.items.reduce((sum, item) => {
      const taxTotal = parseFloat(item.tax_amount) || 0;
      console.log(`Item total: ${taxTotal}`);
      return sum + taxTotal;
    }, 0);


    let round_off = parseFloat(this.model.round_off) || 0;
    let discount_percent = parseFloat(this.model.discount_percent) || 0;
    let discount = sub_total * (discount_percent / 100);
    let grandTotal = sub_total - discount + tax_amount - round_off;
    this.model.sub_total = this.formatNumber(sub_total);
    this.model.tax = this.formatNumber(tax_amount);
    this.model.discount = this.formatNumber(discount);
    this.model.total = this.formatNumber(grandTotal);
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


    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  getNextItem() {
    this.apiService.get('salesdelivery/getNextItem')
      .subscribe(
        data => {
          this.model.delivery_no = data.data;
        }
      );
  }

  getRevisionData(document_id: any, revision_id: any) {
    this.apiService
      .post('salesdelivery/getRevisionData', { document_id, revision_id })
      .subscribe((data) => {
        this.model = data.data;
        this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
        this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
        this.model.discount = this.formatNumber(this.model.discount || 0);
        this.model.gross_amount = this.formatNumber(this.model.gross_amount || 0);
        this.model.tax = this.formatNumber(this.model.tax || 0);
        this.model.freight = this.formatNumber(this.model.freight || 0);
        this.model.round_off = this.formatNumber(this.model.round_off || 0);
        this.model.total = this.formatNumber(this.model.total || 0);
        this.model.items = (this.model.items || []).filter(
          (existingItem: any) => existingItem.item_id && existingItem.item_id !== '',
        );
        this.initializeWarehouseStockForItems();
        this.initializeContextMenus();
        this.fetchCustomerMobile(this.model.customer_id);
      });
  }

  ViewRevision(document_id: any) {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg',
    };
    const modalRef = this.mService.open(ViewLogsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = document_id;
    modalRef.componentInstance.document_type = 'sales_delivery';
  }

  getItemData(item_id: any) {
    console.log('Fetching sales delivery data for item_id:', item_id);
    this.apiService.get('salesdelivery/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.loadCancelJournal();
          this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
          this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
          this.model.discount = this.formatNumber(this.model.discount || 0);
          this.model.gross_amount = this.formatNumber(this.model.gross_amount || 0);
          this.model.tax = this.formatNumber(this.model.tax || 0);
          this.model.freight = this.formatNumber(this.model.freight || 0);
          this.model.round_off = this.formatNumber(this.model.round_off || 0);
          this.model.total = this.formatNumber(this.model.total || 0);
          // REMOVED: No need to fetch branches separately

          // Populate selected_warehouse_stock/selected_warehouse_name (and
          // warehouse_name fallback) for each item so the Warehouse/Overall
          // Stock columns render, same as adddelivery does after its load.
          this.initializeWarehouseStockForItems();

          // Rebuild context menu now that model.id/status are populated,
          // so Cancel/Close show up (menu was first built in ngOnInit
          // against the empty placeholder model).
          this.initializeContextMenus();
          this.fetchCustomerMobile(this.model.customer_id);
        },
        error => {
          console.error('Error fetching sales delivery:', error);
          this.toastr.error('Unable to load this Sales Delivery.', 'Error');
        }
      );
  }



  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(data => {
        var dataList = data.data;
        this.employee_list = dataList?.employee_list;
        this.sales_emp_list = dataList?.sales_emp_list;
        this.payment_terms_list = dataList?.payment_terms_list;
        this.uom_group_list = dataList?.uom_group_list;
        this.location_list = dataList?.location_list;
        this.cost_center_list = dataList?.cost_center_list;
        this.item_list = dataList?.item_list;
        this.tax_group_list = dataList?.tax_group_list || dataList?.output_taxgroup_list || [];
        this.currency_list = dataList?.currency_list;
        this.userbranch_list = dataList?.userbranch_list || [];
        this.branchshowroom_list = dataList?.branchshowroom_list || dataList?.showroom_list || [];
        this.cost_heads_list = dataList?.cost_heads_list;
        this.company_list = dataList?.company_list;
      });
  }



  selectCountry(country_id: any) {

    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;

      }
    }
  }

  saveItem(model: any) {

    this.apiService.post('salesdelivery/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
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
    this.apiService.post('salesdelivery/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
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
    if (type == "customer") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Customer";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.customer = item;
        this.model.customer_id = item.id;
        this.model.name = item.name;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "payment_terms") {
      const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    else if (type == "owner") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.owner = item;
        this.model.owner_id = item.id;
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
        this.model.items[index].total = this.calculateTotal(this.model.items[index]);

        this.updateGrandTotal();

        this.addInput('');

        modalRef.close();
      });
    }
    else if (type == "orders") {
      modalRef = this.mService.open(FindorderComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'orders')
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
    // this.router.navigateByUrl('sales/delivery');
    this.tabService.back('sales/delivery', this.tabId);
    this.closeModel();
  }
  fetchCustomerMobile(customerId: any) {
    if (!customerId) return;
    this.apiService.get('businesspartner/' + customerId).subscribe(
      (data) => {
        if (data?.data && this.model?.customer) {
          this.model.customer = {
            ...this.model.customer,
            mobile: data.data.mobile || data.data.phone || this.model.customer.mobile,
          };
        }
      },
      (error) => {
        console.error('Error fetching customer mobile:', error);
      },
    );
  }
  closeModel() {
    this.activeModal.close();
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
            item.base_type = "Orders";
            item.base_id = item.order_id;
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

  getMotor_Warranty(status: any): string {
    const uom = this.motor_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  getOther_Parts_Warranty(status: any): string {
    const uom = this.other_parts_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  getConsumable_Warranty(status: any): string {
    const uom = this.consumable_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  getInvoiceLineStatusText(item: any): string {
    if (!item || !item.item_id) return '';

    const quantity = parseFloat(item.quantity) || 0;
    const remaining = (item.remaining_qty !== null && item.remaining_qty !== undefined)
      ? parseFloat(item.remaining_qty)
      : quantity;

    if (item.status === 2 || item.status === '2') {
      return 'Closed';
    }
    if (remaining < quantity) {
      return 'Partial';
    }
    return 'Open';
  }

  getInvoiceOpenQty(item: any): number {
    if (!item || !item.item_id) return null;

    if (item.remaining_qty !== null && item.remaining_qty !== undefined && item.remaining_qty !== '') {
      return parseFloat(item.remaining_qty);
    }
    return parseFloat(item.quantity) || 0;
  }


  closeModal() {
    this.activeModal.close();
  }

  viewReport() {
    const url = this.router.serializeUrl(
      this.router.createUrlTree(['/reports/delivery-order', this.document_id])
    );
    window.open(url, '_blank');
  }
  loadCancelJournal() {
    if (!this.model.id) return;
    this.apiService.get('salesdelivery/getCancelJournal/' + this.model.id)
      .subscribe(
        data => {
          if (data.data) {
            this.cancel_journal_id = data.data.id;
            this.cancel_journal_no = data.data.ref1 || data.data.journal_no;
          }
        },
        error => console.error('Error fetching cancel journal:', error)
      );
  }
  viewDocument(journal_id: any) {
    this.modalService.viewDocument('Journal Entry', journal_id);

  }

  getContactName(item_id: any): string {
    const uom = this.model.customer?.contactPersons.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }
  getCurrencyName(item_id: any): string {
    const uom = this.currency_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }

  getCompanyName(item_id: any): string {
    const company = this.company_list?.find((x: any) => x.id == item_id);
    return company ? company.name : '';
  }


  getCostHeadKey(costHeadId: number): string {
    return `cost_head_${costHeadId}`;
  }

  getCostHeadCode(costHeadId: number): string {
    return `cost_head_${costHeadId}_code`;
  }

  getCostHeadType(costHeadId: number): string {
    return `cost_head_${costHeadId}_type`;
  }
  viewCustomerDetails() {
    if (!this.model.customer_id) {
      return;
    }

    const modalRef = this.mService.open(ViewpartnerComponent, {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
    });

    modalRef.componentInstance.title = 'View Business Partner';
    modalRef.componentInstance.itemId = this.model.customer_id;
  }

  getParentOrderNo(): string {
    // Try header-level field first
    if (this.model.order_no) return this.model.order_no;

    // Fall back to parsing from remarks
    if (this.model.remarks) {
      const match = this.model.remarks.match(/SO\/\d+\/\d+/);
      if (match) return match[0];
    }

    // Fall back to first item's base reference
    const firstItem = this.model.items?.find((item: any) => item.base_id && item.base_type === 'Orders');
    if (firstItem?.order_no) return firstItem.order_no;

    return '';
  }

  getParentOrderId(): any {
    // Try header-level field first
    if (this.model.base_id) return this.model.base_id;

    // Fall back to first item's base_id
    const firstItem = this.model.items?.find((item: any) => item.base_id && item.base_type === 'Orders');
    return firstItem?.base_id || null;
  }

  viewParentOrder(): void {
    const orderId = this.getParentOrderId();
    if (!orderId) {
      this.toastr.warning('No parent Sales Order linked to this delivery.', 'Warning');
      return;
    }

    const modalRef = this.mService.open(VieworderComponent, {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
    });

    modalRef.componentInstance.document_id = orderId;
    modalRef.componentInstance.tabId = this.tabId;
  }

  private consumeCopyFromDeliveryQueryParam(): void {
    this.route.queryParams.subscribe(params => {
      const storageKey = params['copyFromDelivery'];
      if (storageKey) {
        const storedData = sessionStorage.getItem(storageKey);
        if (storedData) {
          try {
            const copyData = JSON.parse(storedData);
            if (copyData.data && copyData.source === 'sales_delivery') {
              setTimeout(() => {
                this.processCopiedDeliveryData(copyData.data);
              }, 500);
            }
            sessionStorage.removeItem(storageKey);
          } catch (e) {
            console.error('Error parsing copy data:', e);
            this.alertService.showAlert('Error', 'Failed to copy data. Please try again.', 'error');
          }
        }
      }
    });
  }
  private processCopiedDeliveryData(deliveryData: any): void {
    console.log('Processing copied delivery data:', deliveryData);

    this.model = {
      ...this.model,
      ...deliveryData,
      id: '',
      invoice_no: '',
      status: 'Open'
    };

    this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
    this.model.discount = this.formatNumber(this.model.discount || 0);
    this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
    this.model.tax = this.formatNumber(this.model.tax || 0);
    this.model.freight = this.formatNumber(this.model.freight || 0);
    this.model.freight_tax_amount = this.model.freight_tax_amount || 0;
    this.model.special_discount = this.formatNumber(this.model.special_discount || 0);
    this.model.special_discount_percent = this.formatNumber(this.model.special_discount_percent || 0);
    this.model.round_off = this.formatNumber(this.model.round_off || 0);
    this.model.total = this.formatNumber(this.model.total || 0);
    this.model.gross_amount = this.formatNumber(this.model.gross_amount || 0);

    if (this.model.sales_emp_id && this.sales_emp_list) {
      const found = this.sales_emp_list.find((emp: any) => emp.id == this.model.sales_emp_id);
      if (found) {
        this.selectedSalesEmployee = found;
        this.sales_emp_display_name = found.name;
      }
    }

    if (this.model.customer_id && !this.model.customer) {
      this.loadCustomerDetails(this.model.customer_id);
    }

    this.initializeWarehouseStockForItems();

    this.getNextItem();

    this.updateGrandTotal();

    this.model = { ...this.model };

    this.toastr.success(`Copied from Sales Delivery #${this.model.order_no || 'N/A'}`, 'Data Copied Successfully');
  }

  private loadCustomerDetails(customerId: number): void {
    this.apiService.get(`businesspartner/${customerId}`).subscribe({
      next: (response) => {
        if (response.status === 'success') {
          this.model.customer = response.data;
          this.model.name = response.data.name;
          if (this.model.customer.contactPersons) {
            const defaultContact = this.model.customer.contactPersons.find((p: any) => p.is_default === 1);
            if (defaultContact && !this.model.contact_person_id) {
              this.model.contact_person_id = defaultContact.id;
            }
          }
          this.model = { ...this.model };
        }
      },
      error: (error) => {
        console.error('Error loading customer details:', error);
      }
    });
  }

  private consumeCopyToInvoiceSeedIfAny(): void {
    const seed = this.masterService.getCopyToInvoiceSeed();
    if (seed && seed.sourceDeliveryId && seed.data) {
      this.masterService.clearCopyToInvoiceSeed();
      this.processCopiedDeliveryData(seed.data);
      this.toastr.success(`Copied from Sales Delivery #${seed.sourceDeliveryNo}`, 'Data Copied');
      return;
    }

    this.apiService.post('salesdelivery', { deliveryId: seed.sourceDeliveryId }).subscribe({
      next: (data: any) => {
        const parentData = data.parentData;
        const items = data.data;

        if (items && items.length > 0) {
          const mappedItems = items.map((item: any) => {
            const quantity = parseFloat(item.remaining_qty) || parseFloat(item.quantity) || 1;
            const soldPrice = parseFloat(item.sold_price) ||
              parseFloat(item.total_after_discount) / quantity || 0;
            const totalAfterDiscount = quantity * soldPrice;
            const taxRate = parseFloat(this.getTaxRate(item.tax_code || this.default_tax_code)) || 0;
            const taxAmount = (totalAfterDiscount * taxRate) / 100;

            return {
              ...item,
              id: '',
              quantity: quantity,
              sold_price: soldPrice,
              total_after_discount: totalAfterDiscount,
              tax_amount: taxAmount,
              total: totalAfterDiscount + taxAmount,
              sub_total: totalAfterDiscount,
              base_type: "sales_delivery",
              base_id: parentData.id,
              base_line_id: item.id
            };
          });

          const deliveryData = {
            customer_id: parentData.customer_id,
            name: parentData.name,
            customer: parentData.customer,
            customer_order_no: parentData.customer_order_no || '',
            customer_ref_no: parentData.customer_ref_no || '',
            contact_person_id: parentData.contact_person_id,
            delivery_id: parentData.id,
            order_no: parentData.delivery_no,
            invoice_date: parentData.delivery_date || new Date().toISOString().slice(0, 10),
            posting_date: new Date().toISOString().slice(0, 10),
            payment_term_id: parentData.payment_term_id,
            due_date: parentData.due_date,
            bp_project_id: parentData.bp_project_id,
            bp_project: parentData.bp_project,
            project_name: parentData.project_name || '',
            sales_type: parentData.sales_type || 'Sales',
            sales_emp_id: parentData.sales_emp_id,
            branch_id: parentData.branch_id,
            branch_showroom_id: parentData.branch_showroom_id,
            narration: parentData.narration || '',
            remarks: `Based on Sales Delivery ${parentData.delivery_no}.\n${parentData.remarks || ''}`,
            sub_total: this.formatNumber(parentData.sub_total || 0),
            discount_percent: parentData.discount_percent || 0,
            discount: parentData.discount || 0,
            gross_amount: this.formatNumber(parentData.gross_amount || 0),
            freight: parentData.freight || 0,
            freight_tax_amount: parentData.freight_tax_amount || 0,
            freight_charges: parentData.freight_charges || [],
            tax: parentData.tax || 0,
            special_discount_percent: parentData.special_discount_percent || 0,
            special_discount: parentData.special_discount || 0,
            round_off: parentData.round_off || 0,
            total: this.formatNumber(parentData.total || 0),
            currency_id: parentData.currency_id,
            currency_type: parentData.currency_type || 'Local Currency',
            exchange_rate: parentData.exchange_rate || 1,
            status: 'Open',
            items: mappedItems,
            attachments_list: parentData.attachments_list || [],
            _copiedFromDelivery: true,
            _sourceDeliveryId: parentData.id,
            _sourceDeliveryNo: parentData.delivery_no
          };

          this.processCopiedDeliveryData(deliveryData);
          this.toastr.success(`Copied from Sales Delivery #${seed.sourceDeliveryNo}`, 'Data Copied');
        } else {
          this.alertService.showAlert('Warning', 'No open items available for this delivery.', 'warning');
        }
      },
      error: (error) => {
        console.error('Error fetching delivery data:', error);
        this.alertService.showAlert('Error', 'Failed to load sales delivery data.', 'error');
      }
    });
  }

  // copyToSalesInvoice(): void {
  //     if (!this.model.id || !this.model.customer_id) {
  //         this.alertService.showAlert('Cannot Copy', 'Please save the Sales Delivery first before copying.', 'warning');
  //         return;
  //     }

  //     if (this.model.status !== 'Open') {
  //         this.alertService.showAlert('Cannot Copy', 'Only Open Sales Deliveries can be copied to Invoice.', 'warning');
  //         return;
  //     }

  //     const activeItemsToCheck = (this.model.items || []).filter((item: any) => item.item_id && item.item_id !== '');
  //     if (activeItemsToCheck.length === 0) {
  //         this.alertService.showAlert('Cannot Copy', 'No items found in this Sales Delivery.', 'warning');
  //         return;
  //     }

  //     this.alertService.showConfirm(
  //         'Copy to Sales Invoice',
  //         `Are you sure you want to create a Sales Invoice from Delivery #${this.model.delivery_no}?`
  //     ).then((result) => {
  //         if (!result.isConfirmed) return;

  //         const deliveryData = this.prepareDeliveryDataForInvoice();
  //         const storageKey = 'copy_to_invoice_data_' + Date.now();

  //         sessionStorage.setItem(storageKey, JSON.stringify({
  //             data: deliveryData,
  //             timestamp: Date.now(),
  //             source: 'sales_delivery',
  //             sourceDeliveryId: this.model.id,
  //             sourceDeliveryNo: this.model.delivery_no,
  //             menuId: 40 // Explicitly set menu ID 40
  //         }));

  //         console.log('=== COPY TO SALES INVOICE ===');
  //         console.log('Storage Key:', storageKey);
  //         console.log('Menu ID: 40');
  //         console.log('Delivery Data:', deliveryData);

  //         this.closeModel();

  //         // Use router navigation with query params
  //         this.router.navigate(['/sales/invoice/add'], {
  //             queryParams: {
  //                 copyFromDelivery: storageKey,
  //                 menuId: 40 // Pass menu ID 40
  //             }
  //         }).then(success => {
  //             console.log('Navigation success:', success);
  //             if (success) {
  //                 this.toastr.success(`Copied from Sales Delivery #${this.model.delivery_no}`, 'Data Copied');
  //             }
  //         });
  //     });
  //   }
  copyToSalesInvoice(): void {
    if (!this.model.id || !this.model.customer_id) {
      this.alertService.showAlert('Cannot Copy', 'Please save the Sales Delivery first before copying.', 'warning');
      return;
    }

    if (this.model.status !== 'Open' && this.model.status !== 'Partially Invoiced') {
      this.alertService.showAlert('Cannot Copy', 'Only Open or Partially Invoiced Sales Deliveries can be copied to Invoice.', 'warning');
      return;
    }

    const activeItemsToCheck = (this.model.items || []).filter((item: any) => item.item_id && item.item_id !== '');
    if (activeItemsToCheck.length === 0) {
      this.alertService.showAlert('Cannot Copy', 'No items found in this Sales Delivery.', 'warning');
      return;
    }

    this.alertService.showConfirm(
      'Copy to Sales Invoice',
      `Are you sure you want to create a Sales Invoice from Delivery #${this.model.delivery_no}?`
    ).then((result) => {
      if (!result.isConfirmed) return;

      const deliveryData = this.prepareDeliveryDataForInvoice();

      this.masterService.setCopyToInvoiceSeed({
        data: deliveryData,
        sourceDeliveryId: this.model.id,
        sourceDeliveryNo: this.model.delivery_no
      });

      console.log('=== COPY TO SALES INVOICE ===');
      console.log('Menu ID: 40');
      console.log('Delivery Data:', deliveryData);

      this.closeModel();

      this.tabService.changeMenuType(
        'Add Sales Invoice',
        AddinvoiceComponent,
        'sales/invoice/add',
        0,
        this.salesInvoiceMenuId
      );
    });
  }

  private prepareDeliveryDataForInvoice(): any {
    const today = new Date().toISOString().slice(0, 10);

    const items = (this.model.items || [])
      .filter(item => item.item_id && item.item_id !== '')
      .map(item => {
        const orderQuantity = parseFloat(item.order_quantity) || parseFloat(item.quantity) || 0;
        const invoicedQuantity = parseFloat(item.invoiced_quantity) || 0;
        const remainingQuantity = orderQuantity - invoicedQuantity;
        const invoiceQuantity = remainingQuantity > 0 ? remainingQuantity : (parseFloat(item.quantity) || 1);
        const soldPrice = parseFloat(item.sold_price) || parseFloat(item.unit_price) || 0;
        const totalAfterDiscount = invoiceQuantity * soldPrice;
        const taxRate = parseFloat(this.getTaxRate(item.tax_code || this.default_tax_code)) || 0;
        const taxAmount = (totalAfterDiscount * taxRate) / 100;

        return {
          id: '',
          item_id: item.item_id,
          item_no: item.item_no,
          item_name: item.item_name,
          quantity: invoiceQuantity,
          order_quantity: orderQuantity,
          invoiced_quantity: invoicedQuantity,
          remaining_qty: remainingQuantity,
          delivery_remaining_qty: remainingQuantity,
          uom_code: item.uom_code,
          mrp_unit_price: item.mrp_unit_price || 0,
          selling_price: item.selling_price || 0,
          approval_price: item.approval_price || 0,
          dealer_price: item.dealer_price || 0,
          sold_price: soldPrice,
          unit_price: soldPrice,
          total_after_discount: totalAfterDiscount,
          tax_code: item.tax_code || this.default_tax_code,
          tax_rate: item.tax_rate || this.getTaxRate(item.tax_code || this.default_tax_code),
          tax_amount: taxAmount,
          total: totalAfterDiscount + taxAmount,
          sub_total: totalAfterDiscount,
          discount: item.discount || 0,
          discount_percent: item.discount_percent || 0,
          discount_amount: item.discount_amount || item.discount || 0,
          warehouse_id: item.warehouse_id,
          warehouse_stocks: (item.warehouse_stocks && item.warehouse_stocks.length)
            ? item.warehouse_stocks
            : (item.warehouse_id ? [{
              warehouse_id: item.warehouse_id,
              warehouse_name: item.warehouse_name || item.selected_warehouse_name || 'Unknown',
              warehouse_code: item.warehouse_code || '',
              stock_available: item.selected_warehouse_stock || item.stock_available || 0,
              is_default: 0,
              item_cost: null
            }] : []),
          stock_available: item.stock_available || 0,
          selected_warehouse_stock: item.selected_warehouse_stock || item.stock_available || 0,
          selected_warehouse_name: item.selected_warehouse_name || item.warehouse_name || '',
          remarks: item.remarks || '',
          cost_center_id: item.cost_center_id,
          manage_itemby_id: item.manage_itemby_id,
          base_type: "sales_delivery",
          base_id: item.delivery_id || this.model.id,
          base_line_id: item.id,
          order_status: 2,
          project_details: item.project_details || '',
          mailestone: item.mailestone || '',
          cost_head_1: item.cost_head_1,
          cost_head_2: item.cost_head_2,
          cost_head_3: item.cost_head_3,
          cost_head_4: item.cost_head_4,
          cost_head_5: item.cost_head_5,
          cost_head_1_type: item.cost_head_1_type,
          cost_head_2_type: item.cost_head_2_type,
          cost_head_3_type: item.cost_head_3_type,
          cost_head_4_type: item.cost_head_4_type,
          cost_head_5_type: item.cost_head_5_type,
          cost_head_1_code: item.cost_head_1_code,
          cost_head_2_code: item.cost_head_2_code,
          cost_head_3_code: item.cost_head_3_code,
          cost_head_4_code: item.cost_head_4_code,
          cost_head_5_code: item.cost_head_5_code
        };
      });

    let subTotal = 0;
    items.forEach(item => {
      subTotal += parseFloat(item.total_after_discount) || 0;
    });

    return {
      customer_id: this.model.customer_id,
      name: this.model.name,
      customer: this.model.customer,
      customer_order_no: this.model.customer_order_no || '',
      customer_ref_no: this.model.customer_ref_no || '',
      contact_person_id: this.model.contact_person_id,
      order_date_id: this.model.id,
      order_no: this.model.delivery_no,
      delivery_id: this.model.id,
      invoice_date: this.model.delivery_date || today,
      posting_date: today,
      payment_term_id: this.model.payment_term_id,
      due_date: this.model.due_date,
      bp_project_id: this.model.bp_project_id,
      bp_project: this.model.bp_project,
      project_name: this.model.project_name || '',
      sales_type: this.model.sales_type || 'Sales',
      sales_emp_id: this.model.sales_emp_id,
      branch_id: this.model.branch_id,
      branch_showroom_id: this.model.branch_showroom_id,
      narration: this.model.narration || '',
      remarks: `Based on Sales Delivery ${this.model.delivery_no}.\n${this.model.remarks || ''}`,
      sub_total: this.formatNumber(subTotal),
      discount_percent: this.model.discount_percent || 0,
      discount: this.model.discount || 0,
      gross_amount: this.formatNumber(subTotal - (this.model.discount || 0)),
      freight: this.model.freight || 0,
      freight_tax_amount: this.model.freight_tax_amount || 0,
      freight_charges: this.model.freight_charges || [],
      tax: this.model.tax || 0,
      special_discount_percent: this.model.special_discount_percent || 0,
      special_discount: this.model.special_discount || 0,
      round_off: this.model.round_off || 0,
      total: this.model.total || 0,
      currency_id: this.model.currency_id,
      currency_type: this.model.currency_type || 'Local Currency',
      exchange_rate: this.model.exchange_rate || 1,
      status: 'Open',
      items: items,
      attachments_list: this.model.attachments_list || [],
      so_attachments_list: this.model.attachments_list || [],
      _copiedFromDelivery: true,
      _sourceDeliveryId: this.model.id,
      _sourceDeliveryNo: this.model.delivery_no
    };
  }
  private initializeWarehouseStockForItems(): void {
    this.model.items.forEach((item: any) => {
      // If we already have a warehouse_stocks array with entries, the dropdown
      // already has options to match against — nothing more to do.
      if (item.warehouse_stocks?.length) {
        if (item.warehouse_id) {
          const stockData = item.warehouse_stocks.find((s: any) => s.warehouse_id == item.warehouse_id);
          if (stockData) {
            item.selected_warehouse_stock = stockData.stock_available;
            item.selected_warehouse_name = stockData.warehouse_name;
          }
        } else {
          const firstStock = item.warehouse_stocks[0];
          item.warehouse_id = firstStock.warehouse_id;
          item.selected_warehouse_stock = firstStock.stock_available;
          item.selected_warehouse_name = firstStock.warehouse_name;
        }
        return;
      }

      // No warehouse_stocks array came back (e.g. from the plain getByDeliveryId
      // fetch on edit) — synthesize a single-entry list from the item's own
      // flat warehouse fields so the <select> has a matching <option>.
      if (item.warehouse_id) {
        item.warehouse_stocks = [{
          warehouse_id: item.warehouse_id,
          warehouse_name: item.warehouse_name || item.selected_warehouse_name || 'Unknown',
          warehouse_code: item.warehouse_code || '',
          stock_available: item.selected_warehouse_stock || item.stock_available || 0,
          is_default: 0,
          item_cost: null
        }];
        item.selected_warehouse_stock = item.selected_warehouse_stock || item.stock_available || 0;
        item.selected_warehouse_name = item.warehouse_name || item.selected_warehouse_name || '';
      }
    });
  }
  getBranchDisplayName(branch_id: any): string {
    const finalBranchId =
      this.model?.branch_showroom_id ||
      this.model?.showroom_id ||
      this.model?.branchId ||
      this.model?.branch_id ||
      branch_id;

    const branch =
      this.branchshowroom_list?.find((x: any) => x.id == finalBranchId) ||
      this.userbranch_list?.find((x: any) => x.id == finalBranchId);

    return branch ? branch.branch_name || branch.name || '' : '';
  }
  get totalQuantity(): number {
    return this.model.items?.reduce((sum: number, item: any) => {
      if (!item.item_no) return sum;
      return sum + (parseFloat(item.quantity) || 0);
    }, 0) || 0;
  }

  get totalMRP(): number {
    return this.model.items?.reduce((sum: number, item: any) => {
      if (!item.item_no) return sum;
      const mrp = parseFloat(item.mrp_unit_price || item.unit_price) || 0;
      const qty = parseFloat(item.quantity) || 0;
      return sum + (mrp * qty);
    }, 0) || 0;
  }

  get totalDiscount(): number {
    return this.model.items?.reduce((sum: number, item: any) => {
      if (!item.item_no) return sum;
      return sum + (parseFloat(item.discount) || 0);
    }, 0) || 0;
  }

  get totalSoldPrice(): number {
    return this.model.items?.reduce((sum: number, item: any) => {
      if (!item.item_no) return sum;
      const total = parseFloat(item.total) ||
        (parseFloat(item.quantity) * (parseFloat(item.sold_price || item.unit_price) || 0)) || 0;
      return sum + total;
    }, 0) || 0;
  }
}