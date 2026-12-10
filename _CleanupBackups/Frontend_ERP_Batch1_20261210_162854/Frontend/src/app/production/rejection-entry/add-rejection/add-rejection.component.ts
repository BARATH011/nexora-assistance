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
import { AlertService } from 'src/app/_services/alert.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FindbomComponent } from '../../bill-of-materials/findbom/findbom.component';
import { FindBomitemsComponent } from '../../bill-of-materials/find-bomitems/find-bomitems.component';
import { FindOpertaionComponent } from 'src/app/masters/operations/find-opertaion/find-opertaion.component';
import { FindorderComponent } from 'src/app/sales/orders/findorder/findorder.component';
import { FindSalesOrderComponent } from 'src/app/sales/orders/find-sales-order/find-sales-order.component';
import { FindWoComponent } from '../../workorder/find-wo/find-wo.component';
import { FindShiftComponent } from 'src/app/masters/shift/find-shift/find-shift.component';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { UsersService } from 'src/app/_services/users.service';

@Component({
  selector: 'app-add-rejection',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-rejection.component.html',
  styleUrl: './add-rejection.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddRejectionComponent {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions = [
    // { label: 'Edit', action: 'edit' },
    // { label: 'Relationship-Map', action: "openRelationshipMap" },
    //  { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
    //  { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },
    { label: 'Delete', action: 'delete' }
  ];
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
  types = "work_order";
  // title: any = "Add Bill of Materials";
  model: any = {
    location_id: '1',
    type: 'Regular',
    rejection_no: '',
    document_date: '',
    prepared_by: '',
    status: '',
    items: [],
    item_id: '',
    item_no: '',
    item_description: ''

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
  id: any;
  contact_person_list: any;
  grandTotal: any;
  item_list: any;
  // status_list: any = [
  //   { id: 1, name: 'Open' },
  //   { id: 2, name: 'Closed' }
  // ];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  type_list: any = ['In-Between', 'Regular'];
  filterby_list: any = ['Process'];
  print_source_list: any = [];
  status_list: any = ['Draft']
  //iconButtonConfig: { name: string; action: string }[];
  formChanged: any = false;
  chartaccount_list: any;
  pagetitle: 'Rejection Entry';
  public userPermissions: any = {};
  table_type: any;
  table_index: any;
  login_user: any;
  //emptyrows : any= [];
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: WarehousesComponent,
    private toastr: ToastrService,
    private tabService: TabService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private userAccessService: UserAccessService,
    private userService: UsersService,
  ) {
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
  }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.pagetitle = this.userPermissions.title;

    if (!this.model.document_date) {

      const today = new Date();
      this.model.document_date = today.toISOString().split('T')[0];
    }

    if (!this.model.prod_date) {
      const today = new Date();
      this.model.prod_date = today.toISOString().split('T')[0];
    }
    this.initializeContextMenus();
    this.initializeSubscription();
    // this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.fetchDropdownData();
  }

  ngOnChanges(changes: SimpleChanges) {
    //alert(this.itemId)
    if (changes['itemId'] || changes['itemId'] == undefined) {
      //this.handleItemIdChange()
      if (this.itemId && this.itemId != 0) {
        // Edit mode
        this.setupEditMode(this.itemId);
      } else {
        // Add mode
        this.setupAddMode();
      }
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
        //this.disableCompany = false;
        //this.is_disabled = this.model.status == "Closed";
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
  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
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
    // else {

    //   if (item.quantity > item.quotation_quantity) {
    //     this.alertService.showAlert('Warning', 'Quantity should not greater than open Quantity.', 'info')
    //       .then(() => {
    //         input.focus(); // Focus the input element after dismissing the alert
    //       });
    //     return;
    //   }
    // }
  }

  setupAddMode() {
    // this.title = `Add ${this.pagetitle}`;
    this.btnName = "Save";
    this.getNextItem();
    this.status_list = ['Planned']
    let invoice_date = this.current_date.toISOString().slice(0, 10);
    this.model.invoice_date = invoice_date;
    // this.model.posting_date = this.addOneMonth(this.current_date);
    this.model.posting_date = invoice_date;
    // this.title = "Add Purchase Order";
    // this.btnName = "Save";
    // this.editMode = true;
    // this.disableCompany = false;
    // this.initializeNewModel();
    // this.getNextItem();

  }

  setupEditMode(id: any) {
    //  this.title = `Edit WIP`;
    // this.title = "Edit Purchase Order";
    // this.editMode = true;
    // this.disableCompany = true;
    // this.btnName = "Update";
    // this.getItemData(id);
    //this.status_list = ['Planned', 'Released', 'Closed']
    //  this.title = "Edit Bill of Materials";
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(id);
    // setTimeout(() => {
    //   this.selectCountry(this.model.country_id);
    // }, 2000);
  }

  initializeNewModel() {
    this.model = {
      id: '',
      location_id: 1,
      status: 'Open',
      sales_emp_id: this.login_user.id,
      buyer: this.login_user || { last_name: '', first_name: '' },
      owner: { last_name: '', first_name: '' },
      approvedBy: [],
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', base_type: '',
      }],
      // branch_id: this.default_branch_id,
    };
    //this.is_disabled = false;
    const order_date = this.current_date.toISOString().slice(0, 10);
    this.model.order_date = order_date;
    this.model.valid_until = order_date;
    //this.model.valid_until = this.addOneMonth(this.current_date);
  }

  fetchDropdownData() {
    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe(dataList => this.location_list = dataList);
    this.warehouseService.getStateList().subscribe(dataList => this.state_list = dataList);
    this.warehouseService.getSalesempList().subscribe(dataList => this.sales_emp_list = dataList);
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
      // this.updateGrandTotal();
    }
  }


  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }


  getItemData(item_id: any) {
    this.apiService.get('productionrejectionentry/' + item_id)
      .subscribe(data => {
        this.model = data.data;

        // Ensure items is always an array
        if (this.model.items && !Array.isArray(this.model.items)) {
          this.model.items = [this.model.items];
        }

        // Trim type field
        this.model.type = this.model.type?.trim() || '';

        // Set preparedBy object for display in input
        // If you don't have employee details, just show the ID as placeholder
        //  this.model.preparedBy = { id: this.model.prepared_by, name: `ID: ${this.model.prepared_by}` };
      });
  }





  setNumberFormat(value: any, key: any): void {
    this.model[key] = this.formatNumber(value);
  }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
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
    // 1️⃣ Validate item_no
    if (!this.model.item_no || this.model.item_no.trim() === '') {
      this.alertService.showAlert('Warning!', 'Item No is required.', 'warning');
      return;
    }

    // 2️⃣ Validate prepared_by
    if (!this.model.prepared_by) {
      this.alertService.showAlert('Warning!', 'Prepared By is required.', 'warning');
      return;
    }

    // 3️⃣ Validate at least one item in model.items
    const hasItem = this.model.items.some(item => item.item_code && item.item_code.trim() !== '');
    if (!hasItem) {
      this.alertService.showAlert('Warning!', 'At least one item must be selected in Items tab.', 'warning');
      return;
    }


    // 4️⃣ Calculate rejected_qty = scrap_qty + salvage_qty
    for (const item of this.model.items) {
      const scrap = parseFloat(item.scrap_qty) || 0;
      const salvage = parseFloat(item.salvage_qty) || 0;
      const expectedRejected = scrap + salvage;
      const actualRejected = parseFloat(item.rejected_qty) || 0;

      if (expectedRejected !== actualRejected) {
        this.alertService.showAlert(
          'Warning!',
          `Rejected Qty mismatch in item ${item.item_no || ''}. Expected ${expectedRejected}, but found ${actualRejected}.`,
          'warning'
        );
        return; // 🚫 stop form submission
      }
    }

    // Decide to save or update
    if (!this.model.id) {
      this.saveItem(this.model);
    } else {
      this.updateItem(this.model);
    }
  }


  getNextItem() {
    this.apiService.get('productionrejectionentry/getNextItem')
      .subscribe(
        data => {
          this.model.rejection_no = data.data;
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
        });
  }

  selectCountry(country_id: any) {

    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;

      }
    }
  }

  onModelChange(value: string): void {
    console.log('Model changed:', value);
    // this.formChanged = true;
  }


  saveItem(model: any) {
    model.rejection_no = model.rejection_no?.toString();
    this.apiService.post('productionrejectionentry/add', model)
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
    this.apiService.post('productionrejectionentry/update/' + itemId, model)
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

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }
  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "bomitems") {

      if (this.model.order_for == "" || this.model.order_for == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Order Type.", "warning");
        return;
      }
      if (this.model.order_for == "Assembly" || this.model.order_for == "Production") {
        modalRef = this.mService.open(FindBomitemsComponent, modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
        modalRef.componentInstance.item_listed = this.model.order_for;
        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          // Check if warehouse with the same id already exists in selected_whse
          //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
          this.model.bom = item;
          this.model.item_no = item.item_no;
          this.model.item_id = item.id;
          this.model.item_description = item.item_description;
          this.model.uom_group = item.uom_group_id;
          this.model.total_bom_qty = item.qty;
          //this.model.items.push(...item.bom_items)
          //this.model.routings.push(...item.routing);
          this.model.items = item.bom_items;
          this.model.routings = item.routing;
          modalRef.close();
        });
      }
      else if (this.model.order_for == 'Special') {
        modalRef = this.mService.open(FinditemComponent, modalOptions);
        modalRef.componentInstance.item_listed = 2; //sales item
        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          // Check if warehouse with the same id already exists in selected_whse
          //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
          this.model.bom = item;
          this.model.item_no = item.item_no;
          this.model.item_id = item.id;
          this.model.item_description = item.item_description;
          this.model.uom_group = item.uom_group_id;
          this.model.total_bom_qty = item.qty;
          //this.model.items.push(...item.bom_items)
          //this.model.routings.push(...item.routing);
          this.model.items = [{ id: '', item_id: '' }];
          this.model.routings = item.routing;


          modalRef.close();
        });
      }
    }
    else if (type == "operations") {
      modalRef = this.mService.open(FindOpertaionComponent, modalOptions);
      // modalRef.componentInstance.overall_amount = this.model.total;
      //modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('paymentMeans:', item);
        this.model.operations = item;
        this.model.operation_id = item.id;
        modalRef.close();
      });
    }
    else if (type == "workorder_item") {

      const modalRef = this.mService.open(FindWoComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      //modalRef.componentInstance.method = "multipleSelectItems";
      modalRef.componentInstance.type = "workorder_item";

      modalRef.componentInstance.selectedWarehouse.subscribe((items: any[]) => {
        if (items && items.length > 0) {
          const item = items[0]; // take the first one (or loop if multiple)

          this.model.item_no = item.ItemCode;
          this.model.item_id = item.item_id; // use correct field
          this.model.item_description = item.ItemName;
        }

        modalRef.close();
      });

    }
    else if (type == "items_scrap") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 0; //for get all ITEMS
      modalRef.componentInstance.type = "GetAllItemDetails";

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index].scrap_item_no = item.item_no;
        this.model.items[index].scrap_item_id = item.id;
        this.model.items[index].scrap_item_name = item.name;
        this.model.items[index].scrap_qty = 0.000;
        //this.model.items[index].unit_price = item.unit_price;
        // this.model.items[index].uom_code = item.uom_code;
        // this.model.items[index].discount = 0.00;
        //this.model.items[index].item_no = item.item_no;
        // this.model.items[index].base = item.item_no;
        //this.model.items[index].total = this.calculateTotal(this.model.items[index]);



        modalRef.close();
      });
    }

    else if (type == "items_salvage") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 0; //for get all ITEMS
      modalRef.componentInstance.type = "GetAllItemDetails";

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index].salvage_item_no = item.item_no;
        this.model.items[index].salvage_item_id = item.id;
        this.model.items[index].salvage_item_name = item.name;
        this.model.items[index].salvage_qty = 0.000;
        //this.model.items[index].unit_price = item.unit_price;
        // this.model.items[index].uom_code = item.uom_code;
        // this.model.items[index].discount = 0.00;
        //this.model.items[index].item_no = item.item_no;
        // this.model.items[index].base = item.item_no;
        //this.model.items[index].total = this.calculateTotal(this.model.items[index]);



        modalRef.close();
      });
    }

    else if (type == "work_orderdetails_basedItemID") {

      //alert(this.model.item_id)
      if (this.model.item_id == "" || this.model.item_id == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Item No.", "warning");
        return;
      }

      modalOptions = {
        keyboard: false,
        size: 'xl'
      };
      const modalRef = this.mService.open(FindWoComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.type = "work_orderdetails_basedItemID";

      const ItemID = this.model.item_id;

      modalRef.componentInstance.item_listed = 'Released';//
      modalRef.componentInstance.opp_id = ItemID;//this.model.operation_id;

      //alert(getOppID)


      modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
        console.log("Work Orders Selected from Modal:", selectedItems);

        if (!Array.isArray(selectedItems)) {
          selectedItems = [selectedItems]; // fallback in case only one selected
        }

        // Map and push each selected work order into model.items
        selectedItems.forEach(itemData => {
          const newItem = {
            wo_id: itemData.WorkOrderID,


            item_id: itemData.item_id,
            item_code: itemData.ItemCode,
            item_name: itemData.ItemName,
            uom_code: itemData.uom || '',   // default or from API
            rejected_qty: 0.000,                 // default input value
          };

          // ✅ Prevent duplicate push
          // const exists = this.model.items.some(x => x.wo_line_id === newItem.wo_line_id);
          //if (!exists) {
          this.model.items.push(newItem);
          //}
        });

        modalRef.close();
      });



    }
    else if (type == "last_modified_by" || type == "approved_by" || type == "prepared_by") {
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
        else if (type == "last_modified_by") {
          this.model.last_modifiedBy = item;
          this.model.last_modified_by = item.id;
        }
        // this.model.owner.name = item.last_name+' '+item.first_name;
        modalRef.close();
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
    this.tabService.back('productions/rejection-entry', this.tabId);
    //this.router.navigateByUrl('productions/rejection-entry');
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

  toggleOrderSelected(event: any, item: any) {

    this.model.order_details.forEach(warehouse => {
      warehouse.is_selected = false;
    });
    item.is_selected = true; // Update item.is_selected with the new checkbox value

  }

  onRightClick(event: MouseEvent, item: any, table_type: any, index: any): void {
    event.preventDefault();
    // console.log("right click")
    this.table_type = table_type;
    this.table_index = index;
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
    // Handle the option action (edit/delete/etc.)
    switch (option.action) {
      case 'edit':
        // Handle edit action
        break;
      case 'delete':
        // Handle delete action

        this.deleteItem(item, this.table_index, this.table_type);


        break;

      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap("purchase_invoice", this.model.id, "purchase");
        break;
      // Add more cases as needed
    }
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("sales_invoice", this.model.id, "sales");
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
  }


  deleteItem(item: any, index: number, table_type: any): void {
    this.alertService.showConfirm('Are you sure?', 'Do you want to delete this record?')
      .then((result) => {
        if (result.isConfirmed) {

          const item_id = item.id;
          let url_str: any;
          if (table_type == "order_details") {
            url_str = 'wo/deleteItem/' + item_id;
            this.model.order_details.splice(index, 1);
          }

          if (item_id != "" && item_id != undefined) {
            this.apiService.get(url_str)
              .subscribe(
                data => {
                  const response = data.data;
                  if (response.status == 'success') {
                    this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
                    // this.calculteRejectQty();
                  }
                  else {
                    this.alertService.showAlert('Warning!', response.message, 'error');
                  }
                }
              );
          }
          else if (item_id == undefined) {
            this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
            //  this.calculteRejectQty();
          }
          // Ensure change detection picks up the change
          // this.model.items = [...this.model.items];
          // this.updateGrandTotal();

        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });




  }


  findRecord() {
    this.title = "View Work In Progress";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'productionrejectionentry');
  }

  addNewRecord() {

    this.title = "Add Work In Progress";
    this.iconButtonService.addNewRecord('productionrejectionentry');
  }

  previousRecord() {
    this.title = "View Work In Progress";
    this.iconButtonService.previousRecord(this.findNo, 'productionrejectionentry');
  }

  nextRecord() {
    this.title = "View Work In Progress";
    this.iconButtonService.nextRecord(this.findNo, 'productionrejectionentry');
  }

  firstRecord() {
    this.title = "View Work In Progress";
    this.iconButtonService.firstRecord('productionrejectionentry');
  }

  async lastRecord() {
    this.title = "View Work In Progress";
    await this.iconButtonService.lastRecord(this.findNo, 'productionrejectionentry');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'productionrejectionentry');
  }

  async duplicateRecord() {
    this.title = "Add Work In Progress";
    await this.iconButtonService.duplicateRecord('productionrejectionentry', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'productionrejectionentry');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'productionrejectionentry');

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


}

