import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren, ChangeDetectorRef } from '@angular/core';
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
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { ViewDownPaymentComponent } from 'src/app/masters/down-payment/view-down-payment/view-down-payment.component';
import { ViewdeliveryComponent } from '../../delivery/viewdelivery/viewdelivery.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
@Component({
  selector: 'app-viewinvoice',
  //standalone: true,
  //imports: [SharedModule],
  templateUrl: './viewinvoice.component.html',
  styleUrl: './viewinvoice.component.scss',
  providers: [DecimalPipe]
})
export class ViewinvoiceComponent {


  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };
  fileUrl = DattaConfig.fileUrl;
  types = "sales_invoice";
  title: any = "Add A/R Invoice";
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
  company_list: any;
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
  warehouse_list: any;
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
  default_branch_id: string;
  enable_branch: any;
  default_tax_code: string;
  login_user: any;
  currency_list: any;
  userbranch_list: any;
  cost_heads_list: any = [];
  cancel_journal_id: any = null;
  cancel_journal_no: any = null;
  branchshowroom_list: any[] = [];
  @Input('tabId') tabId!: number;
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
    private cdr: ChangeDetectorRef

  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit() {
    //this.initializeContextMenus();

    this.route.params.subscribe(params => {

      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }

      console.log("branchId:", params);
      if (this.document_id == "") {
        this.title = "Add Sales Invoice";
        this.btnName = "Save";
        this.getNextItem();

        let invoice_date = this.current_date.toISOString().slice(0, 10);
        this.model.invoice_date = invoice_date;
        // this.model.posting_date = this.addOneMonth(this.current_date);
        this.model.posting_date = invoice_date;
      }
      else {
        this.title = "View Sales Invoice";
        //this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.document_id);
        // setTimeout(() => {
        //   this.selectCountry(this.model.country_id);
        // }, 2000);
      }
    });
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


  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_invoice', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('sales_invoice', this.model);
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    console.log('right click event called')
    if (this.contextMenuOptions) {
      this.contextMenu.show(event, item, this.contextMenuOptions);
    }
  }

  // onMainRightClick(event: MouseEvent): void {
  //   event.preventDefault();
  //   console.log('right click event called')
  //   console.log('right click event called', this.contextMainMenuOptions)
  //   if (this.contextMainMenuOptions) {
  //     console.log('right click event called with contet menu')
  //     this.contextMenu.show(event, '', this.contextMainMenuOptions);
  //   }
  // }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    console.log('right click event called')
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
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
        this.modalService.cancelEntry(this, "salesinvoice", this.model.id, (updatedList) => {
          console.log("updatedList:", updatedList);
          this.masterService.setSinvoiceDataList(updatedList);
        });

        break;
      case 'close':

        this.modalService.closeEntry(this, "salesinvoice", this.model.id, (updatedList) => {
          this.masterService.setSinvoiceDataList(updatedList);
        });
        break;
      case 'viewReport':
        // Handle delete action
        //this.viewReport();
        break;
      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap("sales_invoice", this.model.id, "sales");
        break;
      // Add more cases as needed
    }
  }

  // private actionMap: { [key: string]: (item: any) => void } = {
  //   openRelationshipMap: (item) => this.openRelationshipMap(item),
  //   delete: (item) => this.delete(item),
  //   // Add more actions here
  // };

  // onOptionSelected(data: any): void {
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



  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("sales_invoice", this.model.id, "sales");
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

  getTaxName(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.name : '';
  }

  getContactName(item_id: any): string {
    const uom = this.model.customer?.contactPersons.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }

  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    console.log('items:', value);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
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

  // getMotor_Warranty(status: any): string {
  //   const uom = this.motor_warranty_period_list?.find(item => item.id == status);
  //   return uom ? uom.name : '';
  // }

  // getOther_Parts_Warranty(status: any): string {
  //   const uom = this.other_parts_warranty_period_list?.find(item => item.id == status);
  //   return uom ? uom.name : '';
  // }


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
    this.apiService.get('salesinvoice/getNextItem')
      .subscribe(
        data => {
          this.model.invoice_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('salesinvoice/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
          this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
          this.model.discount = this.formatNumber(this.model.discount || 0);
          this.model.gross_amount = this.formatNumber(this.model.gross_amount || 0);
          this.model.tax = this.formatNumber(this.model.tax || 0);
          this.model.freight = this.formatNumber(this.model.freight || 0);
          this.model.round_off = this.formatNumber(this.model.round_off || 0);
          this.model.total = this.formatNumber(this.model.total || 0);
          // console.log('invoice status:', this.model.status, '| journal_id:', this.model.journal_id);
          this.loadCancelJournal();
          if (this.model.customer_id) {
            this.fetchCustomerDetails(this.model.customer_id);
          } else {
            this.initializeContextMenus();
          }
        }
      );
  }

  fetchCustomerDetails(customerId: string) {
    if (!customerId) return;

    this.apiService.get('businesspartner/' + customerId)
      .subscribe(
        data => {
          if (data.data) {
            this.model.customer = {
              ...this.model.customer,
              ...data.data
            };
            this.cdr.detectChanges();
          }
          this.initializeContextMenus();
        },
        error => {
          console.error('Error fetching customer details:', error);
          this.initializeContextMenus();
        }
      );
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.sales_emp_list = dataList?.sales_emp_list;
          this.employee_list = dataList?.employee_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.currency_list = dataList?.currency_list;
          this.userbranch_list = dataList?.userbranch_list;
          this.company_list = dataList?.company_list;
          this.cost_heads_list = dataList?.cost_heads_list;
          this.branchshowroom_list = dataList?.branchshowroom_list || [];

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

    this.apiService.post('salesinvoice/add', model)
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
    this.apiService.post('salesinvoice/update/' + itemId, model)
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
    else if (type == "delivery") {
      modalRef = this.mService.open(FindorderComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'delivery')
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
    //this.router.navigateByUrl('sales/invoice');
    this.tabService.back('sales/invoice', this.tabId);
    this.closeModel();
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
  closeModel() {
    this.activeModal.close();
  }
  loadCancelJournal() {
    if (!this.model.id) return;

    this.apiService.get('salesinvoice/getCancelJournal/' + this.model.id)
      .subscribe(
        data => {
          if (data.data) {
            this.cancel_journal_id = data.data.id;
            this.cancel_journal_no = data.data.journal_no;
            this.cdr.detectChanges();
          }
        },
        error => console.error('Error fetching cancel journal:', error)
      );
  }
  viewDocument(journal_id: any) {
    this.modalService.viewDocument('Journal Entry', journal_id);

  }
  getCurrencyName(item_id: any): string {
    const uom = this.currency_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }
  getBranchName(branchId: any): string {
    if (!branchId) return '';
    const branch = this.branchshowroom_list?.find(item => item.id == branchId);
    return branch ? branch.name : '';
  }

  getCompanyName(item_id: any): string {
    const uom = this.company_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }

  viewDownPayment(advance_payment: any) {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.mService.open(ViewDownPaymentComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.advance_payment = advance_payment;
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


  // FOR THE BACKEDWARD VIE OF THE SALES DELIVERY

  getParentDeliveryNo(): string {
    if (this.model.order_no) return this.model.order_no;

    if (this.model.remarks) {
      const match = this.model.remarks.match(/DO\/\d+\/\d+/);
      if (match) return match[0];
    }

    const firstItem = this.model.items?.find((item: any) => item.base_id && item.base_type === 'sales_delivery');
    if (firstItem?.order_no) return firstItem.order_no;

    return '';
  }

  getParentDeliveryId(): any {
    if (this.model.delivery_id) return this.model.delivery_id;
    if (this.model.base_id) return this.model.base_id;

    const firstItem = this.model.items?.find((item: any) => item.base_id && item.base_type === 'sales_delivery');
    return firstItem?.base_id || null;
  }

  viewParentDelivery(): void {
    const deliveryId = this.getParentDeliveryId();
    if (!deliveryId) {
      this.toastr.warning('No parent Sales Delivery linked to this invoice.', 'Warning');
      return;
    }

    const modalRef = this.mService.open(ViewdeliveryComponent, {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
    });

    modalRef.componentInstance.document_id = deliveryId;
    modalRef.componentInstance.tabId = this.tabId;
  }



  viewCustomerDetails(): void {
    if (!this.model.customer_id) return;
    const modalRef = this.mService.open(ViewpartnerComponent, {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
    });
    modalRef.componentInstance.title = 'View Business Partner';
    modalRef.componentInstance.itemId = this.model.customer_id;
  }

  // Get customer mobile number
  getCustomerMobile(): string {
    if (!this.model.customer) return '-';

    // Check direct mobile property
    if (this.model.customer.mobile) {
      return this.model.customer.mobile;
    }

    // Check contact persons
    if (this.model.customer.contactPersons && this.model.customer.contactPersons.length > 0) {
      const defaultContact = this.model.customer.contactPersons.find((p: any) => p.is_default === 1);
      if (defaultContact?.mobile) return defaultContact.mobile;
      if (this.model.customer.contactPersons[0]?.mobile) return this.model.customer.contactPersons[0].mobile;
    }

    // Check phone
    if (this.model.customer.phone) {
      return this.model.customer.phone;
    }

    return '-';
  }

  // Get customer city - Simplified
  getCustomerCity(): string {
    if (!this.model.customer) return '-';

    // Check billing_addresses array (from API response)
    if (this.model.customer.billing_addresses && this.model.customer.billing_addresses.length > 0) {
      const addr = this.model.customer.billing_addresses[0];
      if (addr && addr.city) {
        return addr.city;
      }
    }

    // Check billingAddresses array (alternative naming)
    if (this.model.customer.billingAddresses && this.model.customer.billingAddresses.length > 0) {
      const addr = this.model.customer.billingAddresses[0];
      if (addr && addr.city) {
        return addr.city;
      }
    }

    return '-';
  }

  // Get customer state - Simplified
  getCustomerState(): string {
    if (!this.model.customer) return '-';

    if (this.model.customer.billing_addresses && this.model.customer.billing_addresses.length > 0) {
      const addr = this.model.customer.billing_addresses[0];
      if (addr && addr.state_name) {
        return addr.state_name;
      }
      if (addr && addr.state) {
        return addr.state;
      }
    }

    // Check billingAddresses array (alternative naming)
    if (this.model.customer.billingAddresses && this.model.customer.billingAddresses.length > 0) {
      const addr = this.model.customer.billingAddresses[0];
      if (addr && addr.state_name) {
        return addr.state_name;
      }
      if (addr && addr.state) {
        return addr.state;
      }
    }

    return '-';
  }
  getCustomerBillingAddress(): string {
    if (!this.model.customer) return '-';

    if (this.model.customer.billing_addresses && this.model.customer.billing_addresses.length > 0) {
      return this.model.customer.billing_addresses[0].address || '-';
    }

    if (this.model.customer.billingAddresses && this.model.customer.billingAddresses.length > 0) {
      return this.model.customer.billingAddresses[0].address || '-';
    }

    return '-';
  }

  // Helper: Extract city from address string
  private extractCityFromAddress(address: string): string {
    if (!address) return '';
    const parts = address.split(',').map(p => p.trim());
    if (parts.length >= 2) {
      const cityPart = parts[parts.length - 2];
      if (cityPart && !cityPart.match(/^\d{6}$/)) {
        return cityPart;
      }
    }
    if (parts.length >= 3) {
      const cityPart = parts[parts.length - 3];
      if (cityPart && !cityPart.match(/^\d{6}$/)) {
        return cityPart;
      }
    }
    return '';
  }

  // Helper: Extract state from address string
  private extractStateFromAddress(address: string): string {
    if (!address) return '';
    const parts = address.split(',').map(p => p.trim());
    if (parts.length >= 1) {
      let statePart = parts[parts.length - 1];
      statePart = statePart.replace(/\d{6}/g, '').trim();
      if (statePart) return statePart;
    }
    if (parts.length >= 2) {
      let statePart = parts[parts.length - 2];
      statePart = statePart.replace(/\d{6}/g, '').trim();
      if (statePart && !statePart.match(/^\d{6}$/)) {
        return statePart;
      }
    }
    return '';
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

