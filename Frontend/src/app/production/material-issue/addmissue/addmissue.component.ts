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
import { FindPindentComponent } from '../../production-indent/find-pindent/find-pindent.component';
import { AlertService } from 'src/app/_services/alert.service';
import { UsersService } from 'src/app/_services/users.service';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { FindGeneralIndentComponent } from '../../material-requistion/find-general-indent/find-general-indent.component';


@Component({
  selector: 'app-addmissue',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addmissue.component.html',
  styleUrl: './addmissue.component.scss',
  providers: [DecimalPipe]
})
export class AddmissueComponent {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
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
  types = "sales_invoice";

  model: any = {
    location_id: 1, type: "General Indent", stores_status: "Pending",
    from_warehouse_id: '',
    to_warehouse_id: '',
    status: 'Open',
    // owner: { last_name: '', first_name: '' },
    items: []
    // items: [{
    //   // id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
    //   // discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
    // }]
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() itemId: any = { id: '' };
  @Input() state: any;
  // @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  @Input() id: string = '';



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
  //id: any;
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
  warehouse_list: any;
  type_list: any = ["General Indent", "Production Indent"];

  posting_type_list: any = ["Stock Transfer"];
  stores_status_list: any = ['Pending', 'Issued', 'Cancelled'];
  receipt_status_list: any = ['Issued'];
  //iconButtonConfig: { name: string; action: string }[];

  public userPermissions: any = {};

  table_type: any;
  table_index: any;
  is_disabled: boolean = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: any;

  login_user: any;
  disableCompany: boolean;
  default_tax_code: string;
  pagetitle: any;

  emp_list: any;
  from_warehouse_list: any = [];
  to_warehouse_list: any = [];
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
    private tabService: TabService,
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private userAccessService: UserAccessService,
    private userService: UsersService,
  ) {

    this.default_tax_code = this.tabService.getDefaultTaxCode();
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
  }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.pagetitle = this.userPermissions.title;
    this.initializeContextMenus();
    this.initializeSubscription();
    // this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.fetchDropdownData();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      //this.handleItemIdChange()
      if (this.itemId != 0) this.setupEditMode(this.itemId)
    }

  }

  handleItemIdChange() {
    this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  initializeContextMenus() {
    // this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('purchase_order');
    // this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('purchase_order');
  }

  initializeSubscription() {

    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.disableCompany = false;
        this.is_disabled = this.model.status == "Closed";
        this.model.sub_total = this.formatNumber(this.model.sub_total);
        this.model.discount = this.formatNumber(this.model.discount);
        this.model.tax = this.formatNumber(this.model.tax);
        this.model.gross_amount = this.formatNumber(this.model.gross_amount);
        this.model.freight = this.formatNumber(this.model.freight);
        this.model.round_off = this.formatNumber(this.model.round_off);
        this.model.total = this.formatNumber(this.model.total);
      }
    });

  }

  initializeRouteParams() {
    this.route.params.subscribe((params) => {
      this.itemId = params['id'] || '';
      this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
    });
  }

  setupAddMode() {
    //  this.title = `Add ${this.pagetitle}`;
    this.btnName = "Save";
    this.getNextItem();
    this.status_list = ['Planned']
    this.stores_status_list = ['Pending'];

    this.initializeNewModel();
    this.editMode = true;


  }

  setupEditMode(id: any) {
    // this.title = `Edit ${this.pagetitle}`;
    // this.title = "Edit Purchase Order";

    this.stores_status_list = ['Pending', 'Issued', 'Cancelled'];
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(id);

  }

  initializeNewModel() {
    this.model = {
      id: '',
      location_id: 1,
      type: "General Indent",
      stores_status: "Pending",
      status: 'Open',
      issued_by: this.login_user.id,
      issuedBy: this.login_user || { last_name: '', first_name: '' },

      items: [],

    };
    this.is_disabled = false;

    let invoice_date = this.current_date.toISOString().slice(0, 10);
    this.model.invoice_date = invoice_date;
    // this.model.posting_date = this.addOneMonth(this.current_date);
    this.model.posting_date = invoice_date;
    this.model.document_date = invoice_date;
    this.model.issue_date = this.current_date;
  }

  fetchDropdownData() {
    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe(dataList => this.location_list = dataList);
    this.warehouseService.getStateList().subscribe(dataList => this.state_list = dataList);
    this.warehouseService.getSalesempList().subscribe(dataList => this.sales_emp_list = dataList);
  }


  //   preventOverInput(event: KeyboardEvent, item: any): void {
  //   const allowedKeys = ['Backspace', 'ArrowLeft', 'ArrowRight', 'Tab', 'Delete'];
  //   const inputChar = event.key;


  //   if (allowedKeys.includes(inputChar)) return;

  //   const currentValue = item.issue_qty?.toString() ?? '';
  //   const nextValue = currentValue + inputChar;

  //   const parsedNextValue = parseFloat(nextValue);
  //   const pending_qty = parseFloat(item.pending_qty);

  //   if (!isNaN(pending_qty) && parsedNextValue > pending_qty) {
  //     event.preventDefault();
  //   }
  // }

  preventOverInput(event: KeyboardEvent, item: any, target: EventTarget | null): void {
    const input = target as HTMLInputElement;

    const allowedKeys = ['Backspace', 'ArrowLeft', 'ArrowRight', 'Tab', 'Delete'];
    const inputChar = event.key;

    if (allowedKeys.includes(inputChar)) return;

    const currentValue = item.issue_qty?.toString() ?? '';
    const nextValue = currentValue + inputChar;

    const parsedNextValue = parseFloat(nextValue);
    const pending_qty = parseFloat(item.pending_qty);

    if (!isNaN(pending_qty) && parsedNextValue > pending_qty) {
      this.alertService
        .showAlert("Warning!", `Issue Qty must be <= Pending Qty.`, "warning")
        .then(() => {
          item.issue_qty = null; // Clear the value from model
        });

      event.preventDefault();
    }
  }

  onTypeChange(value: string): void {
    let status = '1';

    if (value === "Production Issue") {
      // this.apiService.post('productionindent/getItemDetails', { status: status })
      //   .subscribe(
      //     (response: any) => {
      //       // assuming response.data contains an array of items
      //       if (response && response.data) {
      //         this.model.items = []; // clear old items if needed
      //         this.model.items.push(...response.data); // push all items into the model
      //         console.log('Items updated in model:', this.model.items);
      //       }
      //     },
      //     error => {
      //       console.error('Error fetching items:', error);
      //     }
      //   );
    } else {
      this.model.items = [];
    }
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

  getWarehoseBylocationId(location_id, list_type) {
    this.apiService.get('warehouses/getByLocationId/' + location_id)
      .subscribe(
        data => {
          if (list_type == "from_warehouse")
            this.from_warehouse_list = data.data;
          else if (list_type == "to_warehouse")
            this.to_warehouse_list = data.data;
        }
      );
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
    this.apiService.get('productionmaterialissue/getNextItem')
      .subscribe(
        data => {
          this.model.issue_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('productionmaterialissue/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);

          // this.getWarehoseBylocationId(this.model.from_location_id, 'from_warehouse');
          // this.getWarehoseBylocationId(this.model.to_location_id, 'to_warehouse');
          // this.model.items.push({
          //   id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
          //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
          // });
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
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.emp_list = dataList?.emp_list;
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

    this.apiService.post('productionmaterialissue/add', model)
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
    this.apiService.post('productionmaterialissue/update/' + itemId, model)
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

  allowNumbersWithDecimal(event: KeyboardEvent, item: any): boolean {
    const inputChar = event.key;
    const currentValue = (event.target as HTMLInputElement).value;

    // Allow digits
    if (/\d/.test(inputChar)) {
      return true;
    }

    // Allow one dot (.) if it’s not already present
    if (inputChar === '.' && !currentValue.includes('.')) {
      return true;
    }

    // Prevent all other keys
    event.preventDefault();
    return false;
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "product") {
      const modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.item_listed = 2; //sales item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.product = item;
        this.model.product_id = item.id;
        this.model.description = item.name;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "production_indent") {
      const modalRef = this.mService.open(FindPindentComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;

      const getWOID = this.model.wo_id;
      let passWOID: string;
      //alert(getOppID)
      if (getWOID == "" || getWOID == undefined) {
        passWOID = '0';
      } else {
        passWOID = this.model.wo_id;
      }
      modalRef.componentInstance.wo_id = passWOID;//this.model.operation_id;
      modalRef.componentInstance.item_listed = 'DUMMY';//

      modalRef.componentInstance.type = "getPIndent_details";



      modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        console.log("item:", selectedItems);
        let close_flg = 0;
        selectedItems.forEach((item) => {
          const itemExists = this.model.items.some(
            existingItem => existingItem.PID == item.PID);

          if (!itemExists) {
            //alert(item.WONO_set)
            item.pid_line_no = item.WONO_set;
            item.indent_id = item.IndentID;
            item.item_no = item.ItemCode;
            item.item_name = item.ItemName;
            item.uom_code = '';
            item.indent_qty = item.IndentQty;
            item.issue_qty = item.BalanceQty;
            item.net_wgt = '';

            item.puepose = '';
            item.pending_qty = item.BalanceQty;
            item.excess_qty = '';
            item.to_warehouse_id = '';
            item.to_warehouse_binno = '';
            item.multi_to_bin = '';
            item.from_warehouse_id = '';
            item.from_warehouse_binno = '';
            item.multi_from_bin = '';
            item.stock = '';
            item.item_cost = '';
            item.issued_qty = '';
            item.serial_batch_issue_method = '';
            item.alt_item_name = '';
            item.issue_packing_uom = '';
            item.show_wo_allocated_batches = '';
            item.tax_code = '';
            item.weight = '';
            item.selected_serial_batch_qty = '';
            item.project_stock = '';
            item.reason_for_not_issued = '';
            item.remarks = '';
            item.st_ref_no = '';
            item.gr_ref_no = '';
            item.gl_ref_no = '';
            item.insp_qty = '';
            item.accept_qty = '';
            item.no_of_rolls = '';
            item.rejected_qty = '';
            item.rework_qty = '';
            item.nc_qty = '';
            item.inhouse_rew_in_qty = '';
            item.inhouse_rew_out_qty = '';
            item.length = '';
            item.width = '';
            item.width1 = '';
            item.height = '';
            item.height1 = '';
            item.diameter = '';
            item.thickness = '';




            // Push the item if it does not already exist
            this.model.items.push(item);
            close_flg = 1;
          } else {
            //alert(`Item with WO Item id ${item.wo_line_id} already exists.`);
            this.alertService.showAlert("Warning!", `Item with Production Indent No ${item.PID} already exists.`, "warning");
            return;
          }
        });

        if (close_flg == 1)
          modalRef.close();
      });
    }
    else if (type == "general_indent") {
      // NEW: General Indent modal
      const modalRef = this.mService.open(FindGeneralIndentComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      const getWOID = this.model.wo_id;
      let passWOID: string;
      //alert(getOppID)
      if (getWOID == "" || getWOID == undefined) {
        passWOID = '0';
      } else {
        passWOID = this.model.wo_id;
      }
      modalRef.componentInstance.wo_id = passWOID;

      modalRef.componentInstance.item_listed = 'GENERAL_INDENT';
      modalRef.componentInstance.type = "getGeneralIndent_details";


      modalRef.componentInstance.selectedIndent.subscribe((selectedItems: any) => {

        let close_flg = 0;
        console.log("General Indent items:", selectedItems);
        selectedItems.forEach((item: any) => {
          const itemExists = this.model.items.some(

            (existingItem: any) => existingItem.indent_id == item.wo_line_id
          );


          if (!itemExists) {

            const newItem = {
              indent_id: item.wo_line_id,
              PID: item.mrg_id,
              pid_line_no: item.wo_line_id,
              indent_date: item.IndentDate,
              product_code: item.ProductCode,
              product_name: item.ProductName,
              operation_id: item.OperationID,
              operation_name: item.OperationName,
              item_no: item.ItemCode,
              item_name: item.ItemName,
              base_qty: item.BaseQty,
              indent_qty: item.IndentQty,
              issue_qty: item.BalanceQty,
              balance_qty: item.BalanceQty,

              uom_code: '',
              net_wgt: '',
              purpose: '',
              pending_qty: item.BalanceQty,

            };

            this.model.items.push(newItem);
            console.log("additems", this.model.items);

            close_flg = 1;
          } else {
            this.alertService.showAlert("Warning!", `Item with General Indent No ${item.wo_line_id} already exists.`, "warning");
            return;
          }
        });

        if (close_flg == 1)
          modalRef.close();
      });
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
      modalRef.componentInstance.item_listed = 2;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log("selectedItem", item);
        const row = this.model.items[index];

        row.alt_item_id = item.id || item.item_id;   // use whichever is correct
        row.alt_item_code = item.item_no;            // from payload
        row.alt_item_name = item.name;               // from payload


        row.alt_item_uom = item.uom_name;
        row.alt_item_whs = item.warehouse_name;


        // this.updateGrandTotal();

        // this.addInput('');

        modalRef.close();
      });
    }
    else if (type == "orders") {
      modalRef = this.mService.open('FindorderComponent', modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'orders')
      });
    }
    else if (type == "delivery") {
      modalRef = this.mService.open('FinddeliveryComponent', modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'delivery')
      });
    }
    else if (type == "freight_charges") {
      console.log("this.model.freight_charges:", this.model.freight_charges)
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        console.log('freight charges:', item);
        this.model.freight_charges = item;

        let freight_amount = this.model.freight_charges.reduce((sum, item) => {
          const itemTotal = parseFloat(item.net_amount) || 0;
          console.log(`Item total: ${itemTotal}`);
          return sum + itemTotal;
        }, 0);

        this.model.freight = freight_amount;
        this.updateGrandTotal();
      });
    }
    else if (type == "workorder") {
      modalRef = this.mService.open(FindWoComponent, modalOptions);

      modalRef.componentInstance.item_listed = '';//
      modalRef.componentInstance.operation_id = '';//this.model.operation_id;


      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('WorkOrderID:', item);
        //alert(item.WOID)
        this.model.workorder = item;
        this.model.wo_id = item.WOID;
        modalRef.close();
      });



    }

    else if (type == "from_warehouse" || type == "to_warehouse" || type == "from_warehouse_item" || type == "to_warehouse_item") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindwhseComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        if (type == "from_warehouse") {
          this.model.from_warehouse = item;
          this.model.from_warehouse.name = item.warehouse_code + " - " + item.warehouse_name;
          this.model.from_warehouse_id = item.id;
          this.alertService.showConfirm('Are you sure?', 'Do you want update the "From Warehouse" value for existing lines with this new value?')
            .then((result) => {
              if (result.isConfirmed) {
                this.model.items.forEach(item => {
                  item.from_warehouse = this.model.from_warehouse;
                  item.from_warehouse_id = this.model.from_warehouse_id;

                });

              } else if (result.isDismissed) {
                // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
              }
            });
        }
        else if (type == "to_warehouse") {
          this.model.to_warehouse = item;
          this.model.to_warehouse.name = item.warehouse_code + " - " + item.warehouse_name;
          this.model.to_warehouse_id = item.id;
          this.alertService.showConfirm('Are you sure?', 'Do you want update the "To Warehouse" value for existing lines with this new value?')
            .then((result) => {
              if (result.isConfirmed) {
                this.model.items.forEach(item => {

                  item.to_warehouse = this.model.to_warehouse;
                  item.to_warehouse_id = this.model.to_warehouse_id;
                });

              } else if (result.isDismissed) {
                // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
              }
            });
        }
        else if (type == "from_warehouse_item") {
          this.model.items[index].from_warehouse = item;
          this.model.items[index].from_warehouse.name = item.warehouse_code + " - " + item.warehouse_name;
          this.model.items[index].from_warehouse_id = item.id;
        }
        else if (type == "to_warehouse_item") {
          this.model.items[index].to_warehouse = item;
          this.model.items[index].to_warehouse.name = item.warehouse_code + " - " + item.warehouse_name;
          this.model.items[index].to_warehouse_id = item.id;
        }


        modalRef.close();
      });
    }

    else if (type == "issued_by" || type == "received_by"
    ) {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // if (type == "prepared_by") {
        //   this.model.preparedBy = item;
        //   this.model.prepared_by = item.id;
        // } 
        // else if (type == "buyer") {
        //   this.model.buyer = item;
        //   this.model.sales_emp_id = item.id;
        // } 
        // else if (type == "approved_by") {
        //   this.model.approvedBy = item;
        //   this.model.approved_by = item.id;
        // }
        if (type == "issued_by") {
          this.model.issuedBy = item;
          this.model.issued_by = item.id;
        }
        else if (type == "received_by") {
          this.model.receivedBy = item;
          this.model.received_by = item.id;
        }

        modalRef.close();
      });
    }

    // else if(type =="emp_status")
    // {
    //   modalRef = this.mService.open(EmpstatusComponent, modalOptions);
    // }

    //  modalRef.componentInstance.modalRef = modalRef;
  }

  openIndentModal() {
    if (this.model.type === 'Production Indent') {
      this.openAddModal('production_indent');
    } else if (this.model.type === 'General Indent') {
      this.openAddModal('general_indent');
    } else {
      console.warn('No indent type selected');
    }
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
    this.tabService.back('productions/material-issue', this.tabId);
    //this.router.navigateByUrl('productions/material-issue');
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
            item.base_id = item.delivery_id;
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


  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    // console.log("right click")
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

    const action = this.actionMap[option.action];
    if (action) {
      action(item);
    } else {
      console.error(`Action '${option.action}' is not defined in the action map`);
    }
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("sales_invoice", this.model.id, "sales");
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
  }



  findRecord() {
    this.title = "View Sales Invoice";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'productionmaterialissue');
  }

  addNewRecord() {

    this.title = "Add Sales Invoice";
    this.iconButtonService.addNewRecord('productionmaterialissue');
  }

  previousRecord() {
    this.title = "View Sales Invoice";
    this.iconButtonService.previousRecord(this.findNo, 'productionmaterialissue');
  }

  nextRecord() {
    this.title = "View Sales Invoice";
    this.iconButtonService.nextRecord(this.findNo, 'productionmaterialissue');
  }

  firstRecord() {
    this.title = "View Sales Invoice";
    this.iconButtonService.firstRecord('productionmaterialissue');
  }

  async lastRecord() {
    this.title = "View Sales Invoice";
    await this.iconButtonService.lastRecord(this.findNo, 'productionmaterialissue');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'productionmaterialissue');
  }

  async duplicateRecord() {
    this.title = "Add Sales Invoice";
    await this.iconButtonService.duplicateRecord('productionmaterialissue', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'productionmaterialissue');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'productionmaterialissue');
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
  get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model.items.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }
}

