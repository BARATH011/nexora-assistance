import { Component, ElementRef, EventEmitter, Input, Output, QueryList, SimpleChanges, ViewChild, ViewChildren } from '@angular/core';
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
import { FindquoteComponent } from '../../quotation/findquote/findquote.component';
import { FindorderComponent } from '../../orders/findorder/findorder.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';


import { FindSalesOrderComponent } from 'src/app/sales/orders/find-sales-order/find-sales-order.component';
import { FindMcarriedoutComponent } from 'src/app/maintenance/maintenance-carriedout/find-mcarriedout/find-mcarriedout.component';
import { FindJobCardComponent } from 'src/app/maintenance/job-card/find-job-card/find-job-card.component';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';
import { FindcostcenterComponent } from 'src/app/masters/costcenter/findcostcenter/findcostcenter.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { FindenquiryComponent as FindSalesEnquiry } from 'src/app/sales/enquiry/findenquiry/findenquiry.component';

@Component({
  selector: 'purchase-addindent',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './addindent.component.html',
  styleUrl: './addindent.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddindentComponent {
  @ViewChildren('quantityInput') quantityInputs!: QueryList<ElementRef>;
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
  //   { label: 'Cancel', action: 'cancel' }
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

  //private menuId = 42; // The ID for this menu

  public userPermissions: any = {};
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;
  itemsToDelete: any[] = [];
  fileUrl = DattaConfig.fileUrl;
  types = "purchase_indent";
  type_list = [
    { id: 'Purchase', value: 'Trading' },
    { id: 'Project', value: 'Service' },
    { id: 'Internal Purchase', value: 'Internal Purchase' }
  ];

  //title: any = "Add Purchase Indent";
  model: any = {
    id: '',
    indent_for: 'Purchase',
    purchase_type: 'Trading',
    status: 'Open',
    sales_order_id: '',
    sales_order: {},
    requestedBy: { last_name: '', first_name: '' },
    preferedBy: { last_name: '', first_name: '' },
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', required_date: '', committment_date: "",
      rfq: "", cash_purchase: '', purchase_order: '', remarks: ''
    }],
    attachment_list: []
  };
  purchase_type_list: any = ["Direct", "Maintenance Carriedout", "Jobcard"];
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  //@Input() itemId: any = { id: '' };
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title: string;
  @Input('menuId') menuId!: number;
  userbranch_list: any = [];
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
  uom_group_list: any;
  item_list: any;
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  department_list: any;
  indentfor_list: any = [
    { id: 'Purchase', name: 'Purchase' },
    // { id: 'Sales', name: 'Sales' },
  ];
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  lead_time: any = 0;
  isPurchaseTypeDisabled: boolean = false;
  private isAlertVisible: boolean = false;
  is_disabled: boolean = false;
  editSupplier: boolean = false;
  setdefaultBranch: boolean = true;
  default_branch_id: string;
  login_user: any;

  default_tax_code: string;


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
    //  public activeModal: NgbActiveModal,
    private loadingService: LoadingService,
    private alertService: AlertService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private contextMenuService: ContextmenuService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
    this.default_tax_code = this.tabService.getDefaultTaxCode('purchase') || '';

  }

  ngOnInit() {

    // this.initializeContextMenus();
    this.initializeSubscription();
    //this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.loadDropdownData();
    this.loadWarehouseData();
  }

  ngOnChanges(changes: SimpleChanges) {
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
        // if (!this.model.id) {
        //   this.setDefaultModelValues();
        // }
        this.initializeContextMenus()
      }
    });
  }

  initializeRouteParams() {
    this.route.params.subscribe((params) => {
      this.id = params['id'] || '';
      if (!this.id) {
        this.setupAddMode();
      } else {
        this.setupEditMode(this.id);
      }
    });
  }

  loadDropdownData() {
    this.getDropdownData();
  }

  loadWarehouseData() {
    this.warehouseService.getLocationList().subscribe((data) => this.location_list = data);
    this.warehouseService.getStateList().subscribe((data) => this.state_list = data);
    this.warehouseService.getSalesempList().subscribe((data) => this.sales_emp_list = data);
    this.warehouseService.getPaymenttermList().subscribe((data) => {
      console.log("Payment term:", data);
      this.payment_terms_list = data;
    });
  }


  setupAddMode() {
    this.setdefaultBranch = true;
    // this.title = "Add Purchase Indent";
    this.btnName = "Save";
    this.getNextItem();
    this.is_disabled = false;
    this.setDefaultModelValues();
    this.editMode = true;
    this.editSupplier = false;
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    this.setdefaultBranch = false;
    //  this.title = "Edit Purchase Indent";
    this.btnName = "Update";
    this.editMode = true;
    this.editSupplier = true;
    this.getItemData(itemId);
  }

  setDefaultModelValues() {
    const currentDate = this.current_date.toISOString().slice(0, 10);
    this.model = {
      id: '',
      location_id: 1,
      indent_for: 'Purchase',
      purchase_type: 'Direct',
      status: 'Open',
      sales_order_id: '',
      sales_order: {},
      requestedBy: { last_name: '', first_name: '' },
      prefered_by: this.login_user.id,
      preferedBy: this.login_user || { last_name: '', first_name: '' },
      //preferedBy: { last_name: '', first_name: '' },
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', required_date: '', committment_date: "",
        rfq: "", cash_purchase: '', purchase_order: '', remarks: ''
      }],
      attachment_list: [],
      document_date: currentDate,
      posting_date: currentDate,
      mrs_date: '',
      branch_id: this.default_branch_id,
    };
  }

  handleItemIdChange() {
    if (!this.itemId) {
      this.setupAddMode();
    } else {
      this.setupEditMode(this.itemId);
    }
  }

  initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_indent', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_indent', this.model);
  }



  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        item_id: '',
        item_no: '',
        quantity: '',
        required_date: '',
        committed_date: '',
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


  onInputChange(event: any, index: number, field: string) {
    if (field == "rfq" || field == 'cash_purchase' || field == "purchase_order") {
      let val = event.target.checked;
      this.model.items[index][field] = val;

      if (field === 'rfq') {
        this.model.items[index].cash_purchase = false;
        this.model.items[index].purchase_order = false;
      } else if (field === 'cash_purchase') {
        this.model.items[index].rfq = false;
        this.model.items[index].purchase_order = false;
      } else if (field === 'purchase_order') {
        this.model.items[index].rfq = false;
        this.model.items[index].cash_purchase = false;
      }
      // console.log('rfq:',val);
    }
    else if (field == "required_date") {
      let commitment_date: any;
      let val = event.target.value;
      this.model.items[index][field] = val;
      if (this.lead_time != 0 || this.lead_time != "") {
        let docDate = this.model.document_date;
        const d = new Date(docDate); // Create a copy of the given date
        d.setDate(d.getDate() + this.lead_time); // Add the number of days

        commitment_date = d.toISOString().slice(0, 10); // Return the date in 'YYYY-MM-DD' format
      }
      else {
        commitment_date = val.toISOString().slice(0, 10);;
      }

      this.model.items[index].commitment_date = commitment_date;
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

  addNoOfDays(docDate: Date, leadDays: number): string {

    const d = new Date(docDate); // Create a copy of the given date
    d.setDate(d.getDate() + leadDays); // Add the number of days

    return d.toISOString().slice(0, 10); // Return the date in 'YYYY-MM-DD' format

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

    // const invalidItems = this.model.items.filter(item => {
    //   console.log(item.item_id + " !== '' && " + !item.required_date)
    //   return item.item_id !== '' && !item.required_date;
    // });

    // if (invalidItems.length > 0) {

    //   this.alertService.showAlert("Warning!", `Required date is required.Please fill required date for all Selected Items`, "warning");
    //   return;
    // }

    const invalidWH = this.model.items.filter(item => {

      return item.item_id !== '' && !item.warehouse_id;
    });

    if (invalidWH.length > 0) {

      this.alertService.showAlert("Warning!", `Warehouse is required.`, "warning");
      return;
    }

    const invalidRFQ = this.model.items.filter(item => {
      return item.item_id !== '' && !item.rfq && !item.purchase_order;
    });

    if (invalidRFQ.length > 0) {
      this.alertService.showAlert("Warning!", "Select either RFQ or Purchase Order in the selected item.", "warning");
      return;
    }

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  async getNextItem() {
    // let response = await this.iconButtonService.getNextDocumentNo('purchaseindent', '');
    // let document_no = response?.next_new_document_no;
    // if (document_no != '') {
    //   this.model.indent_no = document_no;
    // }
    // else {
    //   this.model.indent_no = '';
    //   this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

    //   return;
    // }
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.indent_no = data.data;
          }
          else {
            this.model.indent_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('purchaseindent/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.indent_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('purchaseindent/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
          this.model.discount_percent = this.formatNumber(this.model.discount_percent || 0);
          this.model.discount = this.formatNumber(this.model.discount || 0);
          this.model.tax = this.formatNumber(this.model.tax || 0);
          this.model.freight = this.formatNumber(this.model.freight || 0);
          this.model.round_off = this.formatNumber(this.model.round_off || 0);
          this.model.total = this.formatNumber(this.model.total || 0);
          this.addInput('');
          if (this.model.payment_term_id) {
            this.calculateDueDate();
          }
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
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.department_list = dataList?.department_list;
          this.warehouse_list = dataList?.warehouse_list;

          this.userbranch_list = dataList?.userbranch_list;
          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
          // const defaultBranch = this.userbranch_list.find(item => item.is_default);
          // if (defaultBranch && this.setdefaultBranch) {
          //   this.model.branch_id = defaultBranch.id;
          // }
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

    this.apiService.post('purchaseindent/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPindentDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  // updateItem(model: any) {

  //   let itemId = model.id;
  //   this.apiService.post('purchaseindent/update/' + itemId, model)
  //     .subscribe(
  //       data => {
  //         if (data.status == "success") {
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setPindentDataList(data.data);
  //           this.back();
  //           //this.modalService.close();
  //           // this.activeModal.close();
  //         } else {
  //           this.toastr.error(data.message, 'Error');
  //         }
  //       });
  // }

  updateItem(model: any) {
    this.loadingService.show();
    let itemId = model.id;

    const updateData = {
      ...model,
      items_to_delete: this.itemsToDelete
    };

    this.apiService.post('purchaseindent/update/' + itemId, updateData)
      .subscribe({
        next: (data) => {
          if (data.status == "success") {

            this.model.items = this.model.items.filter(item =>
              !item.is_deleted || !this.itemsToDelete.includes(item.id)
            );


            this.itemsToDelete = [];

            this.toastr.success(data.message, 'Success');
            this.masterService.setPindentDataList(data.data);
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating purchase indent:', error);
        },
        complete: () => {
          this.loadingService.hide();
        }
      });
  }

  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  toggleLock(event: any, item: any) {
    item = event.target.checked; // Update item.is_locked with the new checkbox value
  }
  updateExistingItemsTaxCode(): void {
    console.log("🔄 Updating existing items tax code...");
    console.log("Current tax_applicable:", this.model.tax_applicable);

    if (!this.model.items || this.model.items.length === 0) {
      console.log("No items to update");
      return;
    }

    // Determine the new tax code based on tax_applicable
    let newTaxCode = '';

    if (this.model.tax_applicable === 'No' || this.model.tax_applicable === false || this.model.tax_applicable === 'no') {
      // Find NIL/zero tax code
      const nilTax = this.tax_group_list?.find(t => {
        const rate = parseFloat(t.rate_percentage);
        return rate === 0;
      });
      newTaxCode = nilTax ? nilTax.id : '';
      console.log("✅ Setting NIL tax code:", newTaxCode);
    } else {
      // Use default sales tax code
      newTaxCode = this.default_tax_code || localStorage.getItem('default_tax_code') || '';
      console.log("✅ Setting default tax code:", newTaxCode);
    }

    if (!newTaxCode) {
      console.warn("⚠️ No tax code determined, skipping update");
      return;
    }

    // Update only items that have item_id (real items, not empty rows)
    let updatedCount = 0;
    this.model.items.forEach((item: any) => {
      if (item.item_id && item.item_id !== '') {
        const oldTaxCode = item.tax_code;
        item.tax_code = newTaxCode;
        item.tax_rate = this.getTaxRate(newTaxCode);

        // Recalculate the item totals
        // this.calculateTotal(item);

        updatedCount++;
        console.log(`📝 Updated item ${item.item_name}: ${oldTaxCode} → ${newTaxCode}`);
      }
    });

    console.log(`✅ Updated ${updatedCount} items`);

    // Update the grand total
    this.updateGrandTotal();
  }
  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "supplier_vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        console.log("🔄 Vendor selected:", item.name);
        console.log("Vendor tax_applicable:", item.tax_applicable);

        // Store previous tax_applicable
        const previousTaxApplicable = this.model.tax_applicable;
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.supplier = item;
        this.model.supplier_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.lead_time = item.lead_time;

        this.model.tax_applicable = item.tax_applicable;

        console.log("Previous tax_applicable:", previousTaxApplicable);
        console.log("New tax_applicable:", this.model.tax_applicable);

        // ✅ Update existing items if tax_applicable changed
        if (previousTaxApplicable !== this.model.tax_applicable) {
          console.log("🔄 Tax applicability changed, updating existing items...");
          this.updateExistingItemsTaxCode();
        } else {
          console.log("ℹ️ Tax applicability unchanged, no update needed");
        }


        this.modalService.resetItems(this);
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
    else if (type == "requestedBy" || type == "preferedBy") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        if (type == "requestedBy") {
          this.model.requestedBy = item;
          this.model.requested_by = item.id;
        }
        else if (type == "preferedBy") {
          this.model.preferedBy = item;
          this.model.prefered_by = item.id;
        }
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
    else if (type == "sales_order") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindSalesOrderComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'purchase_indent'; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        // this.model.sales_order = selecteditem;
        // this.model.sales_order_id = selecteditem.id;
        let selectedItemsIds = selecteditem.map((item: any) => item.id);
        console.log('item:', selectedItemsIds);

        this.getFindItemData(selectedItemsIds, 'sales_order')
        modalRef.close();
      });
    }
    else if (type == "sales_enquiry") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindSalesEnquiry, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'purchase_indent'; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        // this.model.sales_order = selecteditem;
        // this.model.sales_order_id = selecteditem.id;
        // let selectedItemsIds = selecteditem.map((item: any) => item.id);
        //console.log('item:', selectedItemsIds);

        this.getFindItemData(item, 'sales_enquiry')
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
      modalRef.componentInstance.method = "multipleSelect";
      modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {


        let close_flg = 0;

        let allItemsAdded = true; // Flag to track if all items are added

        selectedFilteredItems.forEach((item) => {
          const itemExists = this.model.items.some(existingItem => existingItem.item_id === item.id);

          if (!itemExists) {
            // Push the item if it does not already exist
            const item_new = {
              item_no: item.item_no,
              item_id: item.item_id,
              item_name: item.name,
              quantity: 1,
              required_date: this.current_date.toISOString().slice(0, 10),
              // commitment_date: this.addNoOfDays(this.model.document_date, this.lead_time),
              commitment_date: '',
              rfq: true,
              unit_price: item.unit_price,
              uom_code: item.uom_group_id,
              tax_code: item.p_tax_group_id,
              warehouse_id: item.warehouse_id,
              cost_center_id: item?.cost_center_id,
              cost_center_name: item?.cost_center_name,
              cost_center_code: item?.cost_center_code,
              discount: 0.00,
              remarks: ''
            }
            // item_new['total'] = this.calculateTotal(item_new);
            this.model.items = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

            this.model.items.push(item_new);
            close_flg = 1;
          } else {
            this.alertService.showAlert("Warning!", `Item No ${item.item_no}, Item name ${item.name} already exists.`, "warning");
            allItemsAdded = false; // Set flag to false if any item already exists
          }
        });

        // Call `addInput` only after all items are processed
        if (close_flg === 1) {
          this.addInput('');
          this.updateGrandTotal();
        }
      });
      // modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      //   // Check if warehouse with the same id already exists in selected_whse
      //   //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      //   this.model.items[index].item_no = item.item_no;
      //   this.model.items[index].item_id = item.id;
      //   this.model.items[index].quantity = 1;
      //   this.model.items[index].unit_price = item.unit_price;
      //   this.model.items[index].uom_code = item.uom_group_id;
      //   this.model.items[index].tax_code = item.p_tax_group_id;
      //   this.model.items[index].discount = 0.00;
      //   this.model.items[index].item_no = item.item_no;
      //   this.model.items[index].total = this.calculateTotal(this.model.items[index]);

      //   this.updateGrandTotal();

      //   this.addInput('');

      //   modalRef.close();
      // });
    }
    else if (type == "enquiry") {
      modalRef = this.mService.open('', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'enquiry')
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
    else if (type == "cost_center") {

      modalRef = this.mService.open(FindcostcenterComponent, modalOptions);

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('cost_center:', item);
        let cost_center_id = item.id;
        let project_id = this.model.bp_project_id;
        this.model.items[index].cost_center = item;
        this.model.items[index].cost_center_id = cost_center_id;
        this.model.items[index].cost_center_code = item.cost_center;
        this.model.items[index].cost_center_name = item.name;

        modalRef.close();
      });
    }
    else if (type == "item_details") {

      if (this.model.purchase_type == "Maintenance Carriedout") {
        modalRef = this.mService.open(FindMcarriedoutComponent, modalOptions);
      }
      else if (this.model.purchase_type == "Jobcard") {
        modalRef = this.mService.open(FindJobCardComponent, modalOptions);
      }
      modalRef.componentInstance.type = "OPEN_EXCLUDE_PINDENT";
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        let selectedItemsIds = selecteditem.map((item: any) => item.id);
        console.log('item:', selectedItemsIds);
        if (this.model.purchase_type == "Maintenance Carriedout") {
          this.getFindItemData(selectedItemsIds, 'maintenance_carriedout')
        }
        else if (this.model.purchase_type == "Jobcard") {
          this.getFindItemData(selectedItemsIds, 'job_card')
        }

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
    //this.router.navigateByUrl('purchase/indent');
    // this.tabService.closeTab(this.tabId);
    this.tabService.back('purchase/indent', this.tabId);
  }

  getFindItemData(item_id: any, type: any) {
    let url = "";
    let remarks = "";
    let name = '';
    if (type == "enquiry") {
      // url = 'purchaseenquiry/'+item_id;
      url = 'purchaseenquiry';
      remarks = "Against on Purchase " + type + " " + item_id + ".\n";
    }
    else if (type == "quotation") {
      url = 'purchasequotation';
      remarks = "Against on Purchase " + type + " " + item_id + ".\n";
    }
    else if (type == "orders") {
      url = 'purchaseorder';
      remarks = "Against on Purchase " + type + " " + item_id + ".\n";
    }
    else if (type == "maintenance_carriedout") {
      url = 'maintenancecarriedout';
      remarks = "Against on Maintenance Carried Out " + item_id + ".\n";
      name = "Maintenance Carried Out";
    }
    else if (type == "job_card") {
      url = 'jobcard';
      remarks = "Against on Job Card " + item_id + ".\n";
      name = "Job Card";
    }
    else if (type == "sales_order") {
      url = 'salesorder';
      remarks = "Against on Sales Order " + item_id + ".\n";
      name = "Sales Order";
    }
    else if (type == "sales_enquiry") {
      url = 'salesenquiry';
      remarks = "Against on Sales Enquiry " + item_id + ".\n";
      name = "Sales Enquiry";
    }

    this.apiService.post(url, item_id)
      .subscribe(
        data => {
          let res = data.data;
          let parentData = data.parentData;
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

          if (type == "sales_enquiry") {
           let document_no = parentData.enquiry_no;
            remarks = "Against on Sales Enquiry " + document_no + ".\n";

          }

          if (res.length == 0) {
            this.alertService.showAlert("Warning!", `Selected ${name} no items available.`, "warning");
            return;
          }
          //   this.model = { ...this.model, ...res };
          this.model.items = res;
          this.model.items.forEach(item => {
            item.base_type = type;
            let base_id;

            if (type == "maintenance_carriedout") {
              base_id = item.mcarriedout_id
            }
            else if (type == "job_card") {
              base_id = item.jobcard_id
            }
            else if (type == "sales_order") {
              base_id = item.order_id
            }
            else if (type == "sales_enquiry") {
              base_id = item.enquiry_id
            }
            item.base_id = base_id;
            item.base_line_id = item.id;
            item.id = '';
            //item.quantity = 1;
          });
          if (type == "sales_order") {

            remarks = "Against on Sales Order " + data.doc_no + ".\n";

          }
          //this.model.items.forEach(item =>  item.quantity = 1);
          this.model.remarks = remarks;
          this.addInput('');
          console.log("Final items:", this.model);
        }
      );
  }

  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list?.find(uom => uom.id == uom_code);
    return uom ? uom.name : '';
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

    const uom = this.status_list.find(item => item.id == status);
    return uom ? uom.name : '';
  }

  markForDeletion(item: any, index: number): void {
    if (item.id && item.id !== '') {

      item.is_deleted = true;

      if (!this.itemsToDelete.includes(item.id)) {
        this.itemsToDelete.push(item.id);
      }
    } else {

      this.model.items.splice(index, 1);
    }


    this.model.items = [...this.model.items];
    this.updateGrandTotal();
  }
  deleteItem(item: any, index: number): void {
    const item_id = item.id;

    if (item_id === "" || item_id === null || item_id === undefined) {

      this.model.items.splice(index, 1);

      this.model.items = [...this.model.items];
    } else {
      this.apiService.get('purchaseindent/deleteItem/' + item_id)
        .subscribe(
          data => {
            if (data.status == 'success') {
              this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
              this.model.items.splice(index, 1);
              this.model.items = [...this.model.items];
            }
            else {
              this.alertService.showAlert('Warning!', data.message, 'error');
            }
          },
          error => {

            console.error('Error deleting item:', error);
            this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
          }
        );
    }
  }

  restoreItem(item: any): void {
    item.is_deleted = false;
    const index = this.itemsToDelete.indexOf(item.id);
    if (index > -1) {
      this.itemsToDelete.splice(index, 1);
    }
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
        this.modalService.cancelEntry(this, "purchaseindent", this.model.id);

        break;
      case 'close':

        this.modalService.closeEntry(this, "purchaseindent", this.model.id);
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
  //     case 'cancel':
  //       // Handle delete action
  //       this.modalService.cancelEntry(this, "purchaseindent", this.model.id);
  //       break;
  //     case 'openRelationshipMap':
  //       // Handle openRelationshipMap action
  //       this.modalService.openRelationshipMap("purchase_indent", this.model.id, 'purchase');
  //       break;
  //     // Add more cases as needed
  //   }
  // }

  findRecord() {
    this.title = "View Purchase Indent";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchaseindent');
    this.addInput('')
  }

  addNewRecord() {
    this.title = "View Purchase Indent";
    this.title = "Add Purchase Indent";
    this.iconButtonService.addNewRecord('purchaseindent', this, this.model.id);
    // this.router.navigateByUrl('purchase/indent/add');
    this.addInput('')
    // const defaultBranch = this.userbranch_list.find(item => item.is_default);
    // if (defaultBranch && this.setdefaultBranch) {
    //   this.model.branch_id = defaultBranch.id;
    // }
  }

  previousRecord() {
    this.title = "View Purchase Indent";
    this.iconButtonService.previousRecord(this.model.id, 'purchaseindent');
    this.addInput('')
  }

  nextRecord() {
    this.title = "View Purchase Indent";
    this.iconButtonService.nextRecord(this.model.id, 'purchaseindent');
    this.addInput('')
  }

  firstRecord() {
    this.title = "View Purchase Indent";
    this.iconButtonService.firstRecord('purchaseindent', this.model.id);
    this.addInput('')
  }

  async lastRecord() {
    this.title = "View Purchase Indent";
    await this.iconButtonService.lastRecord(this.model.id, 'purchaseindent');
    this.addInput('')
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchaseindent');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Indent";
    await this.iconButtonService.duplicateRecord('purchaseindent', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordPurchaseIndent(this.model, 'purchaseindent');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/purchase-indent');
    this.iconButtonService.downloadPdf(this.model, 'purchase_indent');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchaseindent');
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

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
    console.log('Updated Attachments List:', this.model.attachments_list);
  }

  changeLocation(location_id: any) {
    this.warehouseService.getWarehousesByLocationId(this, location_id);


  }

  changeIndentfor(indent_type: any) {
    if (indent_type === "Sales") {
      this.model.purchase_type = "Direct";
      this.isPurchaseTypeDisabled = true; // Disable the field
    } else {
      this.isPurchaseTypeDisabled = false; // Enable the field for other cases
    }
    this.modalService.resetItems(this);
  }

  changePurchasetype(purchase_type: any) {
    this.modalService.resetItems(this);
  }

  checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    // If an alert is already visible, return early to avoid recursion
    if (item.quantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => {
          input.focus(); // Focus the input element after dismissing the alert
        });
    }
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }

  public resetModel() {

    this.is_disabled = false;
    this.model = {};
  }


  onPaymentTermChange() {
    this.calculateDueDate();
  }

  calculateDueDate() {
    if (!this.model.payment_term_id) {
      return;
    }

    const selectedPaymentTerm = this.payment_terms_list.find(term => term.id == this.model.payment_term_id);
    console.log("selectedPaymentTerm", selectedPaymentTerm);


    if (!selectedPaymentTerm || selectedPaymentTerm.no_of_days === undefined) {
      return;
    }

    let baseDate;

    switch (selectedPaymentTerm.due_date_based_on) {
      case 'Document Date':
        if (!this.model.document_date) {
          console.warn('Document Date is not set');
          return;
        }
        baseDate = new Date(this.model.document_date);
        break;

      case 'Posting Date':
        if (!this.model.posting_date) {
          console.warn('Posting Date is not set');
          baseDate = this.model.document_date ? new Date(this.model.document_date) : new Date();
        } else {
          baseDate = new Date(this.model.posting_date);
        }
        break;

      case 'System Date':
        baseDate = new Date();
        break;

      default:
        baseDate = new Date();
        break;
    }

    let dueDate = new Date(baseDate);


    const name = selectedPaymentTerm.name ? selectedPaymentTerm.name.toLowerCase() : '';

    if (name.includes('cash') || selectedPaymentTerm.no_of_days === 0) {

    } else {

      dueDate.setDate(baseDate.getDate() + selectedPaymentTerm.no_of_days);
    }

    this.model.due_date = dueDate.toISOString().split('T')[0];
  }

  onDocumentDateChange() {
    if (this.model.payment_term_id) {
      this.calculateDueDate();
    }
  }

}

