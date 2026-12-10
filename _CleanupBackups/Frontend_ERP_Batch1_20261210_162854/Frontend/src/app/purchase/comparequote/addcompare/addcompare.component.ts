import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';

import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';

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
import { FindquoteComponent } from '../../quotation/findquote/findquote.component';
import { FindorderComponent } from '../../orders/findorder/findorder.component';
import { FindrequestComponent } from '../../request/findrequest/findrequest.component';
import { FindenquiryComponent } from '../../enquiry/findenquiry/findenquiry.component';
import { AddquoteComponent } from '../../quotation/addquote/addquote.component';
import { ViewquoteComponent } from '../../quotation/viewquote/viewquote.component';
import { VieworderComponent } from '../../orders/vieworder/vieworder.component';
import { AlertService } from 'src/app/_services/alert.service';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { Subscription } from 'rxjs';
import { TabService } from 'src/app/_services/tab.service';
import { DecimalPipe } from '@angular/common';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { AddIncoTermsComponent } from 'src/app/masters/inco-terms/add-inco-terms/add-inco-terms.component';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { UsersService } from 'src/app/_services/users.service';

interface Supplier {
  supplier_id: number;
  quoted_qty: number;
  unit_price: number;
  total: number;
  is_lowest_price: string;
  is_approved?: boolean;
  quotation_id?: string;
  // Add other supplier properties you use
}

@Component({
  selector: 'purchase-addcompare',
  //standalone:true,
  //imports:[SharedModule],
  templateUrl: './addcompare.component.html',
  styleUrl: './addcompare.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddcompareComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  // contextMenuOptions = [
  //   // { label: 'Edit', action: 'edit' },
  //   { label: 'Relationship-Map', action: "openRelationshipMap" },
  //   //  { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
  //   //  { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },
  //   { label: 'Delete', action: 'delete' }
  // ];

  // contextMainMenuOptions = [
  //   { label: 'Relationship-Map', action: "openRelationshipMap" },
  //   //  { label: 'Delete', action: 'delete' }
  // ];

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
  fileUrl = DattaConfig.fileUrl;
  types = "purchase_comparequote";
  type_list = [
    { id: 'Purchase', value: 'Trading' },
    { id: 'Project', value: 'Service' },
    { id: 'Internal Purchase', value: 'Internal Purchase' }
  ];
  //title: any = "Compare Quotation";
  model: any = {
    status: 'Open',
    location_id: 1,
    requestedBy: { last_name: '', first_name: '' },
    currency_id: '',
    items: [
      {
        id: '', vendor_id: '', quotation_no: '', supplier_name: '', quantity: '', required_date: '', committment_date: "",
        rfq: "", cash_purchase: '', purchase_order: '', remarks: ''
      }]
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() state: any;
  @Input('itemId') itemId!: number;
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
  incoterm_list: any = [];
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  grandTotal: any;
  uom_group_list: any;
  item_list: any;
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  department_list: any;
  indentfor_list: any = [
    { id: 'Purchase', name: 'Purchase' },
    { id: 'Sales', name: 'Sales' },
  ];
  cost_center_list: any;
  tax_group_list: any;
  purchaseorderFlg: any = false;
  //iconButtonConfig: { name: string; action: string }[];
  is_disabled: boolean = false;
  currency_list: any;
  userbranch_list: any;
  default_branch_id: string;
  objectKeys = Object.keys;
  enquiry_suppliers: any;
  enquiryQuotation: any;
  selectedCompareCount: number = 0;
  maxCompareLimit = 3; // Define this as a class property
  local_currency: any;
  login_user: any;

  //objectEntries = Object.entries;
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
    private alertService: AlertService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
     private exchangeRateService: ExchangeRateService,
    private contextMenuService: ContextmenuService,
     private usersService: UsersService,

  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
     this.local_currency = this.usersService.getLocalCurrency();
      this.login_user = this.usersService.getEmpDetails();
  }

  ngOnInit() {
    // this.initializeContextMenus();

    this.initializeSubscription();
    //this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
  }

  ngOnChanges(changes: SimpleChanges) {

    if (changes['itemId'] || changes['itemId'] == undefined) {
      //this.handleItemIdChange();
      if (this.itemId != 0) this.setupEditMode(this.itemId)
    }
  }

  objectEntries(obj: any): [string, any][] {
    return obj ? Object.entries(obj) : [];
  }
  initializeSubscription() {

    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status !== "Open";
        this.initializeContextMenus();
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
    this.itemId ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }
  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_comparequotation', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_comparequotation', this.model);
  }
  setupAddMode() {
    //this.title = "Add Compare Quotation";
    this.btnName = "Save";
    this.is_disabled = false;
    this.getNextItem();
    this.model = {
      id: '',
      location_id: 1,
      comparequote_no: '',
      enquiry_id: '',
      currency_id : this.local_currency.id,
     
      enquiry: { enquiry_no: '' },
      status: 'Open',
      document_date: '',
      enquiry_date: '',
      prefered_by:  this.login_user.id || '' ,
      preferedBy: this.login_user || { name: '', first_name: '' },
      requested_by: '',
      requestedBy: { name: '', first_name: '' },
      items: [
        {
          id: '', vendor_id: '', quotation_no: '', supplier_name: '', quantity: '', required_date: '', committment_date: "",
          rfq: "", cash_purchase: '', purchase_order: '', remarks: ''
        }],
      branch_id: this.default_branch_id,
    };
    let document_date = this.current_date.toISOString().slice(0, 10);
    this.model.document_date = document_date
    this.model.posting_date = document_date;
     this.model.exchange_rate = this.getExchangeRate();
  }

  setupEditMode(itemId) {
    //this.title = "Edit Compare Quotation";
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);
  }

  fetchAdditionalData() {
    this.warehouseService.getLocationList().subscribe(dataList => {
      this.location_list = dataList;
    });
    this.warehouseService.getStateList().subscribe(dataList => {
      this.state_list = dataList;
    });
    this.warehouseService.getSalesempList().subscribe(dataList => {
      this.sales_emp_list = dataList;
    });
    this.warehouseService.getIncoTermsDataList().subscribe(dataList => {
      this.incoterm_list = dataList;
    });
    this.warehouseService.getPaymenttermList().subscribe(dataList => {
      console.log("Payment term:", dataList);
      this.payment_terms_list = dataList;
    });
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
        uom_code: '',
        remarks: ''
      });

      // Update the grand total
      this.updateGrandTotal();
    }
  }

  // onQuoteApprovalChange(itemIndex: number, supplierIndex: number, event: Event) {
  //   const isApproved = (event.target as HTMLInputElement).checked;
  //   // Get the item
  //   const item = this.model.items[itemIndex];

  //   // Reset all approvals for this item first
  //   Object.keys(item.supplier).forEach(key => {
  //     item.supplier[key].is_approved = false;
  //   });

  //   // Get the specific supplier key
  //   const supplierKey = Object.keys(item.supplier)[supplierIndex];

  //   // Set the approval status
  //   item.supplier[supplierKey].is_approved = isApproved;

  //   // Update the item's approved_quote flag
  //   item.approved_quote = isApproved;

  //   // If you need to trigger change detection
  //   this.model.items = [...this.model.items];
  // }

  onInputChange(event: any, index: number, field: string) {
    if (field == "approved_quote") {
      //this.model.items.forEach(i => i.approved_quote = false);
      let val = event.target.checked;
      this.model.items[index][field] = val;
      console.log('rfq:', val);
    }
    else {
      let val = event.target.value
      this.model.items[index][field] = val;


      this.model.items[index].total = this.calculateTotal(this.model.items[index]);
      this.updateGrandTotal();
      if (field == "quantity") {
        let quotation_quantity = this.model.items[index]['order_quantity'];
        if (val >= quotation_quantity) {
          this.model.items[index]['order_status'] = 2;
        }
        else if (val < quotation_quantity) {
          this.model.items[index]['order_status'] = 1;
        }
      }
    }
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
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
    let sub_total_amount = (quantity * unit_price) - discount;
    const tax_amount = sub_total_amount * tax_rate / 100;
    item.tax_amount = tax_amount;
    let total_amount = sub_total_amount;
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

    const itemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
      return;
    }


    if (this.compareLimitReached) {
      this.alertService.showAlert("Warning!", ` Maximum of ${this.maxCompareLimit} quotations can be compared at once.`, "warning");
      return;
    }


    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  getNextItem() {
    this.apiService.get('purchasecomparequote/getNextItem')
      .subscribe(
        data => {
          this.model.comparequote_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('purchasecomparequote/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
          this.purchaseorderFlg = this.model.items.some(item => item.purchase_order_id != null && item.purchase_order_id !== "");
          this.is_disabled = this.model.status !== "Open";
          this.initializeContextMenus();
          // this.model.items.push({ id: '', quotation_id:'', vendor_id:'', name: '.', quantity:'', unit_price:'',cog_distr_rule: "",
          // discount: 0.00,   distr_rule:'' ,    tax_code:'',    total:'',    uom_code:'', remarks:'', cost_center_id:'', quotation_quantity:''});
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
          this.department_list = dataList?.department_list;
          this.currency_list = dataList?.currency_list;
          this.userbranch_list = dataList?.userbranch_list;
          this.incoterm_list = dataList?.incoterm_list;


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

    this.apiService.post('purchasecomparequote/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPcomparequoteDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('purchasecomparequote/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPcomparequoteDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }


  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked; // Update item.is_locked with the new checkbox value
  }
  openAddIncoTermModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false
    };

    const modalRef = this.mService.open(AddIncoTermsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }
  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "request") {
      const modalRef = this.mService.open(FindrequestComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Supplier";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.request = item;
        this.model.request_id = item.id;
        this.model.name = item.name;
        this.items_list = item.items;
        // console.log('contact_person_list:', this.contact_person_list);
        //this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Supplier";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.supplier = item;
        this.model.supplier_id = item.id;
        this.model.name = item.name;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        //this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "payment_terms") {
      const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    else if (type == "requestedBy") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.requestedBy = item;
        this.model.requested_by = item.id;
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
      modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        this.model.items[index].quantity = 1;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].uom_code = item.uom_group_id;
        this.model.items[index].tax_code = item.p_tax_group_id;
        this.model.items[index].discount = 0.00;
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].total = this.calculateTotal(this.model.items[index]);

        this.updateGrandTotal();

        this.addInput('');

        modalRef.close();
      });
    }
    else if (type == "enquiry") {
      modalRef = this.mService.open(FindenquiryComponent, modalOptions);
      modalRef.componentInstance.vendor_id = 'All';
      modalRef.componentInstance.method = 'Single';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log("enquiry:", item)
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        //this.getFindItemData(item, 'enquiry')

        this.model.enquiry = item;
        this.model.enquiry_id = item.id;
        this.model.enquiry_date = item.enquiry_date;

        this.getFindQuotation(item.id)
        //   this.model.name = item.name ;
        // this.items_list = item.items;
      });
    }
    else if (type == "quotation") {
      modalRef = this.mService.open(FindquoteComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        this.getFindItemData(item, 'quotation')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "orders") {
      modalRef = this.mService.open(FindorderComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        this.getFindItemData(item, 'orders')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }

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
    const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }
  back() {
    //this.router.navigateByUrl('purchase/comparequotation');
    this.tabService.back('purchase/comparequotation', this.tabId);
  }

  getCommonItems() {
    if (!this.model.enquiryQuotation || this.model.enquiryQuotation.length === 0) {
      return [];
    }

    // Assuming all quotes have the same items in the same order
    // Return items from the first quotation as the common items
    return this.model.enquiryQuotation[0].items || [];
  }
  // getItemInQuote(quote: any, itemId: number) {
  //   return quote.items.find((item: any) => item.id === itemId);
  // }

  getItemInQuote(quote: any, commonItem: any) {
    return quote.items.find(i =>
      i.item_id === commonItem.item_id &&
      i.base_line_id === commonItem.base_line_id
    );
  }

  // selectedItems: { [itemId: number]: number } = {}
  // onQuoteApprovalChange(itemId: number, quoteId: number, event: Event) {
  //   const isChecked = (event.target as HTMLInputElement).checked;

  //   if (isChecked) {
  //     // Uncheck all other quotes for this item
  //     this.enquiryQuotation.forEach(quote => {
  //       quote.items.forEach(item => {
  //         if (item.id === itemId) {
  //           item.is_approved = (item.quotation_id === quoteId);
  //         }
  //       });
  //     });

  //     // Update our tracking object
  //     this.selectedItems[itemId] = quoteId;
  //   } else {
  //     delete this.selectedItems[itemId];
  //   }
  // }

  getFindQuotation(enquiry_id) {
    this.apiService.get('purchasequotation/getByBaseId/enquiry/' + enquiry_id)
      .subscribe(
        data => {
          let res = data.data;
          // this.model = ...res;
          let id = res.id;
          console.log("res:", res);
          delete res.id;

          //this.model = { ...this.model, ...res };
          this.model.items = res?.items;
          this.enquiry_suppliers = res?.suppliers;
          this.model.purchase_type = res?.purchase_type;
          this.model.enquiryQuotation = data.purchaseQuotation;
          this.model.mrs_no = res?.mrs_no;
          this.model.mrs_date = res?.mrs_date;
          // this.model.items.forEach(item => {
          //   item.base_type = "qutotaion";

          //   item.base_line_id = item.id;
          //   item.id = '';
          //   enquiry_id = item.base_id
          //   item.base_id = item.quotation_id;
          //   //  item.quantity = 1;
          // });
          //    //this.model.items.forEach(item =>  item.quantity = 1);
          //    this.model.remarks = "Based on Purchase "+type+" "+item_id+".\n";
          //       this.model.items.push({ id: '',item_id:'', item_no: '', quantity:'', unit_price:'',cog_distr_rule: "",
          //       discount: 0.00,   distr_rule:'' ,    tax_code:'',    total:'',    uom_code:'', remarks:'', cost_center_id:'', quotation_quantity:'' });
          //       console.log("Final items:", this.model);
        }
      );

  }

  getFindItemData(item_id: any, type: any) {
    let url = "";
    if (type == "enquiry") {
      // url = 'purchaseenquiry/'+item_id;
      url = 'purchaseenquiry';
    }
    else if (type == "quotation") {
      url = 'purchasequotation';
    }
    else if (type == "orders") {
      url = 'purchaseorder';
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
          this.model.remarks = "Based on Purchase " + type + " " + item_id + ".\n";
          this.model.items.push({
            id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
            discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', quotation_quantity: ''
          });
          console.log("Final items:", this.model);
        }
      );
  }



  getIncommName(uom_code: any): string {
    const uom = this.incoterm_list?.find(uom => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list?.find(uom => uom.id == uom_code);
    return uom ? uom.name : '';
  }
  getTaxcodeName(item_id: any): string {
    if (item_id != "") {
      const uom = this.tax_group_list?.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }
  getItemName(item_id: any): string {
    if (item_id != "") {
      const uom = this.item_list?.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else {
      return '';
    }

  }
  getStatus(status: any): string {

    const uom = this.status_list?.find(item => item.id == status);
    return uom ? uom.name : '';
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
  changeItemCode(item: any) {
    let item_name = this.getItemName(item.item_id);
    this.model.item_name = item_name;
    this.model.items = item;
  }
  viewOrder(order_id: any) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.mService.open(VieworderComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = order_id;
  }
  viewQuotation(quotation_id: any) {

    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.mService.open(ViewquoteComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = quotation_id;
  }
  deleteItem(item: any, index: number): void {
    const item_id = item.id;

    if (item_id === "" || item_id === null || item_id === undefined) {
      // Remove the item from the array using splice
      this.model.items.splice(index, 1);
      // Ensure change detection picks up the change
      this.model.items = [...this.model.items];
    } else {
      this.apiService.get('purchasecompatequote/deleteItem/' + item_id)
        .subscribe(
          data => {
            // Optionally handle successful deletion here
            console.log('Item successfully deleted:', data);
            // Remove the item from the array
            this.model.items.splice(index, 1);
            // Ensure change detection picks up the change
            this.model.items = [...this.model.items];
          },
          error => {
            // Handle error scenario
            console.error('Error deleting item:', error);
          }
        );
    }
  }

  generatePurchaseOrder(model: any) {

    // Check if at least one item is approved across all quotations
    const hasApprovedItems = this.model.enquiryQuotation?.some(quotation =>
      quotation.items?.some(item => item.is_approved === true)
    );

    if (!hasApprovedItems) {
      this.alertService.showAlert('Warning', 'Please select at least one item as approved.', 'warning');
      return;
    }


    // console.log(model);
    this.alertService.showConfirm('Are you sure?', 'Do you want to generate Purchase Order for selected items?')
      .then((result) => {
        if (result.isConfirmed) {
          this.apiService.post('purchaseorder/generateOrderByCompareQuote', model)
            .subscribe(
              data => {
                this.toastr.success(data.message, 'Success');
                this.model.items = data.data;
                // Optionally handle successful deletion here
                console.log('Purchase order generated successfully :');
                this.back();
                // const hasApprovedItems = this.model.enquiryQuotation?.some(quotation =>
                //   quotation.items?.some(item => item.purchase_order_id)
                // );
                // this.purchaseorderFlg = hasApprovedItems;

              },
              error => {
                // Handle error scenario
                console.error('Error generate PO item:', error);
              }
            );
          //this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });
    // let approved_quote_items = model.items.filter(item => item.approved_quote == true);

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
        this.modalService.cancelEntry(this, "purchasecomparequote", this.model.id);

        break;
      case 'close':

        this.modalService.closeEntry(this, "purchasecomparequote", this.model.id);
        break;
      case 'viewReport':
        // Handle delete action
        this.viewReport();
        break;
      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap("purchase_indent", this.model.id, "purchase");
        break;
      // Add more cases as needed
    }
  }


  // onOptionSelected(data: any): void {
  //   const option = data.option;
  //   const item = data.item;
  //   console.log('Option selected item:', item);
  //   // Handle the option action (edit/delete/etc.)
  //   switch (option.action) {
  //     case 'edit':
  //       // Handle edit action
  //       break;
  //     case 'delete':
  //       // Handle delete action
  //       break;

  //     case 'openRelationshipMap':
  //       // Handle openRelationshipMap action
  //       this.modalService.openRelationshipMap("purchase_indent", this.model.id, "purchase");
  //       break;
  //     // Add more cases as needed
  //   }
  // }

  findRecord() {
    this.title = "View Compare Quotation";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchasecomparequote');
  }

  addNewRecord() {
    this.title = "View Compare Quotation";
    this.title = "Add Compare Quotation";
    this.iconButtonService.addNewRecord('purchasecomparequote', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Compare Quotation";
    this.iconButtonService.previousRecord(this.model.id, 'purchasecomparequote');
  }

  nextRecord() {
    this.title = "View Compare Quotation";
    this.iconButtonService.nextRecord(this.model.id, 'purchasecomparequote');
  }

  firstRecord() {
    this.title = "View Compare Quotation";
    this.iconButtonService.firstRecord('purchasecomparequote', this.model.id);
  }

  async lastRecord() {
    this.title = "View Compare Quotation";
    await this.iconButtonService.lastRecord(this.model.id, 'purchasecomparequote');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchasecomparequote');
  }

  async duplicateRecord() {
    this.title = "Add Compare Quotation";
    await this.iconButtonService.duplicateRecord('purchasecomparequote', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordPurchaseCompareQuotation(this.model, 'purchasecomparequote');
  }

  viewReport() {
    // this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
    this.iconButtonService.downloadPdf(this.model, 'purchase_compare_quotation');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchasecomparequote');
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


  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    // Check if the Tab key is pressed and the input field is empty
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();  // Prevent the default tab behavior if needed
      this.openAddModal(modelType, index)
    }

  }


  // Then update your methods with proper typing
  getSupplierTotal(supplierId: number): number {
    let total = 0;
    this.model.items.forEach(item => {
      const supplier = Object.values(item.supplier).find((s: any) => (s as Supplier).supplier_id === supplierId) as Supplier;
      if (supplier) {
        total += supplier.total || 0;
      }
    });
    return total;
  }

  getVatPercentage(supplierId: number): number {
    // Implement your actual logic to get VAT percentage for supplier
    return 18; // Example default value
  }

  getVatAmount(supplierId: number): number {
    return this.getSupplierTotal(supplierId) * (this.getVatPercentage(supplierId) / 100);
  }

  getGrandTotal(supplierId: number): number {
    return this.getSupplierTotal(supplierId) + this.getVatAmount(supplierId);
  }
  // In your component.ts file

  // Function to select all items for a specific supplier
  selectAllForSupplier(supplierId: number) {
    // First clear all selections across all suppliers
    this.clearAllSelections();

    // Then select all items for the chosen supplier
    const supplier = this.model.enquiryQuotation.find(q => q.id === supplierId);
    if (supplier) {
      supplier.items.forEach(item => {
        if (item.unit_price) { // Only select items that have a price
          item.is_approved = true;
        }
      });
    }
  }

  // Helper function to clear all selections
  clearAllSelections() {
    this.model.enquiryQuotation.forEach(quote => {
      quote.items.forEach(item => {
        item.is_approved = false;
      });
    });
  }

  // Function to check if all items for a supplier are selected
  isSupplierFullySelected(supplierId: number): boolean {
    const supplier = this.model.enquiryQuotation.find(q => q.id === supplierId);
    if (!supplier) return false;

    const pricedItems = supplier.items.filter(item => item.unit_price);

    // If no priced items, return false
    if (pricedItems.length === 0) return false;

    // Return true only if all priced items are selected
    return pricedItems.every(item => item.is_approved);
  }

  // Modify your existing item selection handler
  onQuoteApprovalChange(itemId: number, base_line_id: number, quoteId: number, event: any) {
    // First clear all selections for this item across all suppliers
    this.model.enquiryQuotation.forEach(quote => {
      quote.items.forEach(item => {
        if (item.item_id === itemId) {
          item.is_approved = false;
        }
      });
    });

    // Then set the selected item
    const quote = this.model.enquiryQuotation.find(q => q.id === quoteId);
    if (quote) {
      const item = quote.items.find(i => i.item_id === itemId);
      if (item) {
        item.is_approved = true;
      }
    }
  }

  onCompareSupplierChange(quoteId: number, event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;
    const quote = this.model.enquiryQuotation.find(q => q.id === quoteId);
    if (quote) {
      quote.is_compare = isChecked;
      // Add any additional logic you need when compare status changes
      // this.selectedCompareCount += isChecked ? 1 : -1;
    }
  }

  get compareLimitReached(): boolean {
    if (!this.model?.enquiryQuotation) return false;
    return this.model.enquiryQuotation.filter(q => q.is_compare).length > this.maxCompareLimit;
  }

  getExchangeRate() {

    this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.document_date)
      .subscribe(exchange_rate => {
        this.model.exchange_rate = exchange_rate;
      });
  }
}

