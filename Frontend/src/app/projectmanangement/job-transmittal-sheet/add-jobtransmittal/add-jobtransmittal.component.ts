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
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';

import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { Subscription } from 'rxjs';
import { AlertService } from 'src/app/_services/alert.service';
import { UserAccessService } from 'src/app/_services/user-access.service';

import { FindOpertaionComponent } from 'src/app/masters/operations/find-opertaion/find-opertaion.component';
import { FindorderComponent } from 'src/app/sales/orders/findorder/findorder.component';
import { FindSalesOrderComponent } from 'src/app/sales/orders/find-sales-order/find-sales-order.component';
import { FindDivisionComponent } from 'src/app/masters/divisions/find-division/find-division.component';
import { FindJobestimateComponent } from '../../job-estimate/find-jobestimate/find-jobestimate.component';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { ViewLogsComponent } from '../../job-costing/view-logs/view-logs.component';

@Component({
  selector: 'app-add-jobtransmittal',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-jobtransmittal.component.html',
  styleUrl: './add-jobtransmittal.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddJobtransmittalComponent {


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
  //title: any = "Add Bill of Materials";
  titlename: any = '';
  model: any = {
    id: '',
    location_id: 1,
    job_id: '',
    job_code: '',
    job_name: '',
    client_id: '',
    client_name: '',
    department_id: '',
    main_contractor_id: '',
    main_contractor_name: '',
    main_contact_person_id: '',
    consultant_id: '',
    consultant_name: '',
    consultant_contact_person: '',
    enquiry_no: '',
    estimate_no: '',
    proposal_ref: '',
    estimated_by: '',
    estimatedby_name: '',
    payment_terms_id: '',
    jts_no: '',
    document_date: '',
    project_manager_id: '',
    project_manager_name: '',
    other_dept_involved: '',
    contract_ref: '',
    contract_value: '',
    status: 'Open',
    start_date: '',
    end_date: '',
    contract_duration: '',
    finialized_by: '',
    planned_engineer_id: '',
    planned_engineer_name: '',
    terms_conditions: '',

    job_details: [{ id: '', division_id: '', division_code: '', department_id: '', contract_value: '', estimate_value: '', remarks: '' }],
    scope_of_work: '',
    special_conditions: '',
    remarks: '',
    prepared_by: '',
    noted_by: '',
    approved_by: '',
    is_approval: '',
    sales_order_revision: []
  };


  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'order_no', display: 'Order No' },
    //{ key: 'item_no', display: 'Item Code' },
    // { key: 'item_name', display: 'Item Name' },
    { key: 'project_code', display: 'Project Code' },
    { key: 'project_name', display: 'Project Name' },
    { key: 'name', display: 'Customer' },
    //{ key: 'qty', display: 'Base Qty' },
    { key: 'order_date', display: 'Order Date', format: 'dateFormat' },
    { key: 'revision_name', display: 'Revision' },
    // {key:'product_std_cost', display:'Product Std Cost'},
    //  {key:'product_price', display:'Product Price'},
    // {key:'status', display:'Activity Tool Cost'},
    // {key:'total', display:'Total Cost'},
    // {key:'status', display:'Status'},
  ];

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
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  grandTotal: any;
  item_list: any;
  emp_list: any = [];
  department_list: any = [];
  approval_list: any = ['Yes', 'No'];
  // status_list: any = [
  //   { id: 1, name: 'Open' },
  //   { id: 2, name: 'Closed' }
  // ];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  orderfor_list: any = ['Assembly', 'Production', 'Special'];
  wip_tracking_list: any = [];
  print_source_list: any = [];
  status_list: any = ['Open', 'Closed']
  //iconButtonConfig: { name: string; action: string }[];
  formChanged: any = false;
  chartaccount_list: any;
  //private menuId = 2146; // The ID for this menu
  public userPermissions: any = {};
  table_type: any;
  table_index: any;
  division_list: any = [];
  default_branch_id: string;
  is_disabled: boolean = false;
  userbranch_list: any;
  login_user: any;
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
    private contextMenuService: ContextmenuService,
    private alertService: AlertService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
    private userService: UsersService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title;
    this.titlename = this.userPermissions.title;
    this.initializeSubscription();
    //this.initializeRouteParams();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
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

    this.is_disabled = false;
    this.title = "Add " + this.titlename;
    this.btnName = "Save";
    this.getNextItem();
    // this.status_list = ['Open']

    this.editMode = true;
    this.model = {
      id: '',
      location_id: 1,
      job_id: '',
      job_code: '',
      job_name: '',
      client_id: '',
      client_name: '',
      department_id: '',
      main_contractor_id: '',
      main_contractor_name: '',
      main_contact_person_id: '',
      consultant_id: '',
      consultant_name: '',
      consultant_contact_person: '',
      enquiry_no: '',
      estimate_no: '',
      proposal_ref: '',
      estimated_by: '',
      estimatedby_name: '',
      payment_terms_id: '',
      jts_no: '',
      document_date: '',
      project_manager_id: '',
      project_manager_name: '',
      other_dept_involved: '',
      contract_ref: '',
      contract_value: '',
      status: 'Open',
      start_date: '',
      end_date: '',
      contract_duration: '',
      finialized_by: '',
      planned_engineer_id: '',
      planned_engineer_name: '',
      terms_conditions: '',

      job_details: [{ id: '', division_id: '', division_code: '', department_id: '', contract_value: '', estimate_value: '', remarks: '' }],
      scope_of_work: '',
      special_conditions: '',
      remarks: '',

      prepared_by: this.login_user.id,
      preparedBy: this.login_user || { name: '' },
      noted_by: '',
      approved_by: '',
      is_approval: '',
      branch_id: this.default_branch_id,
      sales_order_revision_id: [],
      sales_order_revision: []
    };
    let document_date = this.current_date.toISOString().slice(0, 10);
    this.model.document_date = document_date;
  }

  setupEditMode(itemId) {
    this.title = "Edit " + this.titlename;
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
    this.warehouseService.getPaymenttermList().subscribe(dataList => {

      this.payment_terms_list = dataList;
    });
  }



  handleEnter(event: any): void {
    const keyboardEvent = event as KeyboardEvent;
    keyboardEvent.preventDefault(); // Prevent the form submission
    this.addInput(null);            // Call the addInput function
  }

  addInput(item: any) {

    const allItemsHaveIds = this.model.job_details.every(item => item.division_id != '');
    if (allItemsHaveIds) {
      this.model.job_details.push({

        id: '', division_id: '', division_code: '', department_id: '', contract_value: '', estimate_value: '', remarks: ''
      });

      // Update the grand total
      // this.updateGrandTotal();
    }
  }


  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);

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

  updateTotal(): void {

    let total_bom_qty = this.model.items.reduce((sum, item) => {
      const itemTotal = parseFloat(item.quantity) || 0;
      console.log(`Item total: ${itemTotal}`);
      return sum + itemTotal;
    }, 0);
    this.model.total_bom_qty = total_bom_qty;

    //  let total_plan_qty = this.model.items.reduce((sum, item) => {
    //   const itemTotal = parseFloat(item.plan_qty) || 0;
    //   console.log(`plan_qty total: ${itemTotal}`);
    //   return sum + itemTotal;
    // }, 0);

    // this.model.make_order_qty  = total_plan_qty;
  }

  updateGrandTotal(): void {
    let total_contract_value = this.model.job_details.reduce((sum, item) => {
      const contractTotal = parseFloat(item.contract_value) || 0;
      console.log(`Item total: ${contractTotal}`);
      return sum + contractTotal;
    }, 0);
    console.log(this.model);

    let total_estimate_value = this.model.job_details.reduce((sum, item) => {
      const estimateTotal = parseFloat(item.estimate_value) || 0;
      console.log(`Item total: ${estimateTotal}`);
      return sum + estimateTotal;
    }, 0);
    this.model.total_contract_value = this.formatNumber(total_contract_value);
    this.model.total_estimate_value = this.formatNumber(total_estimate_value);
    this.model.revision_flg = 1;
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

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;
    let alert_flg = 0;
    const itemsData = this.model.job_details.filter(existingItem => existingItem.division_id && existingItem.division_id !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Job details should not be left empty.`, "warning");
      return;
    }

    const invalidcontract = this.model.job_details.filter(item => {
      return item.division_id !== '' && !item.contract_value;
    });
    if (invalidcontract.length > 0) {

      this.alertService.showAlert("Warning!", `Contract value is required.`, "warning");
      return;
    }
    // const invalidestimate = this.model.job_details.filter(item => {
    //   return item.division_id !== '' && !item.estimate_value;
    // });
    // if (invalidestimate.length > 0) {

    //   this.alertService.showAlert("Warning!", `Estimate value is required.`, "warning");
    //   return;
    // }

    let contract_value = parseFloat(this.model.contract_value || 0);
    let total_estimate_value = parseFloat(this.model.total_estimate_value || 0);
    let total_contract_value = parseFloat(this.model.total_contract_value || 0);
    // if(total_contract_value < total_estimate_value)
    // {
    //     this.alertService.showAlert("Warning!", `Total Estimate Value not exceeds Total Contract value.Please check`, "warning");
    //    return;
    // }
    if (contract_value < total_contract_value) {
      this.alertService.showAlert("Warning!", `Total Contract Value not exceeds Contract value.Please check`, "warning");
      return;
    }

    const revisionsitemsData = this.model.job_details.filter(existingItem => existingItem.division_id && existingItem.division_id !== '' && existingItem.revision_flg == 1);

    if (revisionsitemsData.length > 0) {
      let old_revision_id = this.model.revision_id;
      let revision_id = old_revision_id + 1;
      this.model.revision_id = revision_id;
      this.model.revision_flg = 1;
      this.model.old_revision_id = old_revision_id;
      this.model.job_details.forEach(item => {
        item.revision_id = revision_id;
      });
    }

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.jts_no = data.data;
          }
          else {
            this.model.jts_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('jobtransmittal/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.jts_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('jobtransmittal/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.contract_value = this.formatNumber(this.model.contract_value);
          this.model.estimate_value = this.formatNumber(this.model.estimate_value);
          this.model.total_contract_value = this.formatNumber(this.model.total_contract_value);
          this.model.total_estimate_value = this.formatNumber(this.model.total_estimate_value);

          this.model.job_details.forEach(item => {
            item.contract_value = this.formatNumber(item.contract_value);
            item.estimate_value = this.formatNumber(item.estimate_value);
          })

          this.addInput('');
          // this.setDefaultContactPerson();

        }
      );
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.emp_list = dataList?.emp_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.department_list = dataList?.department_list;
          this.division_list = dataList?.division_list;
          this.userbranch_list = dataList?.userbranch_list;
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

    this.apiService.post('jobtransmittal/add', model)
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
    this.apiService.post('jobtransmittal/update/' + itemId, model)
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

  changeDate() {
    if (!this.model.start_date || !this.model.end_date) {
      this.model.contract_duration = 0;
      return;
    }

    const startDate = new Date(this.model.start_date);
    const endDate = new Date(this.model.end_date);

    // Check if dates are valid
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      this.model.contract_duration = 0;
      return;
    }

    // Swap dates if end is before start
    const effectiveStart = startDate < endDate ? startDate : endDate;
    const effectiveEnd = startDate < endDate ? endDate : startDate;

    const monthsBetween = this.monthDiff(effectiveStart, effectiveEnd);
    this.model.contract_duration = monthsBetween;
  }

  // Month difference calculation method
  monthDiff(dateFrom, dateTo) {
    return (
      dateTo.getMonth() -
      dateFrom.getMonth() +
      12 * (dateTo.getFullYear() - dateFrom.getFullYear())
    );
  }


  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "jobestimate") {

      modalRef = this.mService.open(FindJobestimateComponent, modalOptions);
      modalRef.componentInstance.item_listed = 2; //sales item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.estimate = item;
        this.model.estimate_id = item.id;
        this.model.estimate_no = item.jobestimate_no;


        modalRef.close();
      });

    }
    else if (type == "division") {
      const modalRef = this.mService.open(FindDivisionComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        this.model.job_details[index].division = item;
        this.model.job_details[index].division_id = item.id;
        this.model.job_details[index].division_code = item.code;
        this.model.job_details[index].division_name = item.name;
        this.model.job_details[index].revision_flg = 1;
        this.addInput('');
        modalRef.close();
      });
    }
    else if (type == "client") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Customer";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.client = item;
        this.model.client_id = item.id;
        this.model.client_name = item.name;

        // this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "main_contractor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Customer";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.main_contractor = item;
        this.model.main_contractor_id = item.id;
        this.model.main_contractor_name = item.name;
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "project") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      //  modalRef.componentInstance.method = "Include_SalesOrder"
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.job = item;
        this.model.job_id = item.id;
        this.model.job_name = item.name;
        this.model.job_code = item.code;
        this.model.start_date = item.valid_from;
        this.model.end_date = item.valid_to;

        const monthsBetween = this.monthDiff(
          new Date(this.model.start_date),
          new Date(this.model.end_date)
        );
        this.model.contract_duration = monthsBetween;
        modalRef.close();
      });
    }

    else if (type == "consultant" || type == "estimatedBy" || type == "project_manager" || type == "planned_engineer" || type == "prepared_by" || type == "approved_by" || type == "noted_by") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        if (type == "consultant") {
          this.model.consultant = item;
          this.model.consultant_id = item.id;
          // this.model.consultant_name = item.last_name + " " + item.first_name;
        }
        else if (type == "estimatedBy") {
          this.model.estimatedBy = item;
          this.model.estimated_by = item.id;
          //this.model.estimatedby_name = item.last_name + " " + item.first_name;
        }
        else if (type == "project_manager") {
          this.model.project_manager = item;
          this.model.project_manager_id = item.id;
          //this.model.project_manager_name = item.last_name + " " + item.first_name;
        }
        else if (type == "planned_engineer") {
          this.model.planned_engineer = item;
          this.model.planned_engineer_id = item.id;
          //this.model.planned_engineer_name = item.last_name + " " + item.first_name;
        }
        else if (type == "prepared_by") {
          this.model.preparedBy = item;
          this.model.prepared_by = item.id;
        }
        else if (type == "approved_by") {
          this.model.approvedBy = item;
          this.model.approved_by = item.id;
        }
        else if (type == "noted_by") {
          this.model.notedBy = item;
          this.model.noted_by = item.id;
        }

        modalRef.close();
      });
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
        this.model.items[index].item_name = item.name;
        this.model.items[index].quantity = 1;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].uom_code = item.uom_code;
        // this.model.items[index].discount = 0.00;
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].revision_flg = 1,
          // this.model.items[index].base = item.item_no;
          //this.model.items[index].total = this.calculateTotal(this.model.items[index]);
          this.addInput('');

        modalRef.close();
      });
    }
    else if (type == "sales_order") {
      if (this.model.job_id == "" || this.model.job_id == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Project.", "warning");
        return;
      }
      if (this.model.client_id == "" || this.model.client_id == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Customer.", "warning");
        return;
      }
      modalRef = this.mService.open(FindSalesOrderComponent, modalOptions);
      modalRef.componentInstance.client_id = this.model.client_id;
      modalRef.componentInstance.method = "JobTransmittal";
      modalRef.componentInstance.project_id = this.model.job_id;
      modalRef.componentInstance.sales_order_id = this.model.sales_order_id;
      modalRef.componentInstance.sales_order_revision_id = this.model.sales_order_revision_id;
      modalRef.componentInstance.selection_type = "Single";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        // this.getFindItemData(item, 'orders')
        //console.log("orderitem:", selectedFilteredItems)
        //this.model.order_details.push(...selectedFilteredItems);
        this.model.sales_order = item;
        this.model.sales_order_id = item.id;
        this.model.contract_value = item.gross_amount;
        this.model.enquiry_no = item.enquiry_no;
        this.model.revision_flg = 1;
        this.model.sales_order_revision_id.push(item.revision_id);
        // let close_flg = 0;
        // selectedFilteredItems.forEach((item) => {
        //   const itemExists = this.model.order_details.some(existingItem => existingItem.order_no === item.order_no && existingItem.item_id === item.item_id);

        //   if (!itemExists) {
        //     // Push the item if it does not already exist
        //     this.model.order_details.push(item);
        //     close_flg = 1;
        //   } else {
        //     //alert(`Item with WO Item id ${item.wo_line_id} already exists.`);
        //     this.alertService.showAlert("Warning!", `Item with Sales order Item id ${item.item_id} already exists.`, "warning");
        //     return;
        //   }
        // });

        // if (close_flg == 1)
        modalRef.close();

      });
    }
    else if (type == "operations") {
      modalRef = this.mService.open(FindOpertaionComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        // this.getFindItemData(item, 'delivery')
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
    else if (type == "payment_means") {
      modalRef = this.mService.open(PaymentMeansComponent, modalOptions);
      modalRef.componentInstance.overall_amount = this.model.total;
      modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.paymentMeans.subscribe((item: any) => {
        console.log('paymentMeans:', item);
        this.model.payment_means = item;
        this.model.applied_amount = item.paid_amount;
        this.updateGrandTotal();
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
    const defaultContact = this.model.main_contractor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.main_contact_person_id = defaultContact.id;
    }
  }
  back() {
    //this.router.navigateByUrl('projectmanage/job-transmittal');
    this.tabService.back('projectmanage/job-transmittal', this.tabId);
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

                  }
                  else {
                    this.alertService.showAlert('Warning!', response.message, 'error');
                  }
                }
              );
          }
          else if (item_id == undefined) {
            this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');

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
    this.title = "View " + this.titlename;
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'jobtransmittal');
  }

  addNewRecord() {

    this.title = "Add " + this.titlename;
    this.iconButtonService.addNewRecord('jobtransmittal', this, this.model.id);
  }

  previousRecord() {
    this.title = "View " + this.titlename;
    this.iconButtonService.previousRecord(this.model.id, 'jobtransmittal');
  }

  nextRecord() {
    this.title = "View " + this.titlename;
    this.iconButtonService.nextRecord(this.model.id, 'jobtransmittal');
  }

  firstRecord() {
    this.title = "View " + this.titlename;
    this.iconButtonService.firstRecord('jobtransmittal', this.model.id);
  }

  async lastRecord() {
    this.title = "View " + this.titlename;
    await this.iconButtonService.lastRecord(this.model.id, 'jobtransmittal');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'jobtransmittal');
  }

  async duplicateRecord() {
    this.title = "Add " + this.titlename;
    await this.iconButtonService.duplicateRecord('jobtransmittal', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordJobTransmittal(this.model, 'jobtransmittal');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
    this.iconButtonService.downloadPdf(this.model, 'jobtransmittal');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'jobtransmittal');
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
    const itemsLength = this.model.job_details.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  changeApprovedStatus() {
    if (this.model.is_approval == "Yes") {
      this.model.status = "Closed";
    }
    else {
      this.model.status = "Open";
    }
  }

  ViewDocument(type, document_id) {

    this.modalService.viewDocument(type, document_id);
  }

  ViewRevision(document_id: any) {
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    const modalRef = this.mService.open(ViewLogsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = document_id;
    modalRef.componentInstance.document_type = "jobtransmittal";
  }

  toggleJobSelected(event: any, item: any) {

    this.model.job_details.forEach(warehouse => {
      warehouse.is_selected = false;
    });
    item.is_selected = true; // Update item.is_selected with the new checkbox value

  }
}

