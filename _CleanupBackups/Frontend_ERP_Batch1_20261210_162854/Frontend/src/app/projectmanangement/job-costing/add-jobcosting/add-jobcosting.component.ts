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
import { FindJobtransmittalComponent } from '../../job-transmittal-sheet/find-jobtransmittal/find-jobtransmittal.component';
import { FindcostcenterComponent } from 'src/app/masters/costcenter/findcostcenter/findcostcenter.component';
import { TabService } from 'src/app/_services/tab.service';
import { ViewLogsComponent } from '../view-logs/view-logs.component';
import { UsersService } from 'src/app/_services/users.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

@Component({
  selector: 'app-add-jobcosting',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-jobcosting.component.html',
  styleUrl: './add-jobcosting.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddJobcostingComponent {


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
    jts_id: '',
    jts_no: '',
    jobcost_no: '',
    jts_date: '',
    document_date: '',
    customer_id: '',
    customer_code: '',
    customer_name: '',
    contract_refno: '',
    project_manager_id: '',
    project_id: '',
    project_code: '',
    project_name: '',
    proposal_by: '',
    task: '',
    contract_value: '',
    duration: '',
    total_indirect_cost: '',
    total_direct_cost: '',
    total_cost: '',
    remarks: '',
    prepared_by: '',
    approved_by: '',
    indirect_cost: [{ id: '', costcenter_id: '', costcenter_code: '', costcenter_name: '', unit: '', quantity: '', unit_price: '', total_cost: '', remarks: '', revised_total_cost: '' }],
    direct_cost: [{ id: '', costcenter_id: '', costcenter_code: '', costcenter_name: '', unit: '', quantity: '', unit_price: '', total_cost: '', remarks: '', revised_total_cost: '' }],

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
  emp_list: any;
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
  approval_list: any = ['Yes', 'No'];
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
  //private menuId = 2147; // The ID for this menu
  public userPermissions: any = {};
  table_type: any;
  table_index: any;
  delete_item: any;
  default_branch_id: string;
  is_disabled: boolean = false;
  userbranch_list: any;
  revision_list: any = [
    { id: 1, name: 'Revision 1' },
    { id: 2, name: 'Revision 2' },
    { id: 3, name: 'Revision 3' },
    { id: 4, name: 'Revision 4' },
    { id: 5, name: 'Revision 5' }
  ];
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
    // this.title = "Add " + this.titlename;
    this.btnName = "Save";
    this.getNextItem();
    // this.status_list = ['Open']

    this.editMode = true;
    this.model = {
      jts_id: '',
      jts_no: '',
      jobcost_no: '',
      jts_date: '',
      document_date: '',
      customer_id: '',
      customer_code: '',
      customer_name: '',
      contract_refno: '',
      project_manager_id: '',
      project_id: '',
      project_code: '',
      project_name: '',
      proposal_by: '',
      task: '',
      contract_value: '',
      duration: '',
      total_indirect_cost: '',
      total_direct_cost: '',
      total_cost: '',
      remarks: '',
      prepared_by: this.login_user.id,
      preparedBy: this.login_user || { name: '' },
      approved_by: '',
      revision_id: 1,
      indirect_cost: [{ id: '', costcenter_id: '', costcenter_code: '', costcenter_name: '', unit: '', quantity: '', unit_price: '', total_cost: '', remarks: '', revised_total_cost: '' }],
      direct_cost: [{ id: '', costcenter_id: '', costcenter_code: '', costcenter_name: '', unit: '', quantity: '', unit_price: '', total_cost: '', remarks: '', revised_total_cost: '' }],

      branch_id: this.default_branch_id,
    };
    let document_date = this.current_date.toISOString().slice(0, 10);
    this.model.document_date = document_date;
  }

  setupEditMode(itemId) {
    // this.title = "Edit " + this.titlename;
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
    // this.warehouseService.getSalesempList().subscribe(dataList => {
    //   this.sales_emp_list = dataList;
    // });
    this.warehouseService.getPaymenttermList().subscribe(dataList => {

      this.payment_terms_list = dataList;
    });
  }





  addDirectInput(item: any) {
    const allItemsHaveIds = this.model.direct_cost.every(item => item.costcenter_id != '');
    if (allItemsHaveIds) {
      this.model.direct_cost.push({
        id: '', costcenter_id: '', costcenter_code: '', costcenter_name: '', unit: '', quantity: '', unit_price: '', total_cost: '', remarks: '', revised_total_cost: ''
      });

      // Update the grand total
      // this.updateGrandTotal();
    }
  }
  addInDirectInput(item: any) {
    const allItemsHaveIds = this.model.indirect_cost.every(item => item.costcenter_id != '');
    if (allItemsHaveIds) {
      this.model.indirect_cost.push({
        id: '', costcenter_id: '', costcenter_code: '', costcenter_name: '', unit: '', quantity: '', unit_price: '', total_cost: '', remarks: '', revised_total_cost: ''
      });

      // Update the grand total
      // this.updateGrandTotal();
    }
  }


  onDirectInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.direct_cost[index][field] = val;

    console.log('items:', this.model.direct_cost);
    this.model.direct_cost[index].total_cost = this.calculateTotal(this.model.direct_cost[index]);
    this.updateTotal();
  }

  onInDirectInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.indirect_cost[index][field] = val;

    console.log('items:', this.model.indirect_cost);
    this.model.indirect_cost[index].total_cost = this.calculateTotal(this.model.indirect_cost[index]);
    this.updateTotal();
  }



  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.unit_price) || 0;

    let total_amount = (quantity * unit_price);

    return total_amount;
  }

  updateTotal(): void {

    let total_direct_cost = this.model.direct_cost.reduce((sum, item) => {
      const itemTotal = parseFloat(item.total_cost) || 0;

      return sum + itemTotal;
    }, 0);



    let total_indirect_cost = this.model.indirect_cost.reduce((sum, item) => {
      const itemTotal = parseFloat(item.total_cost) || 0;

      return sum + itemTotal;
    }, 0);

    this.model.total_direct_cost = this.formatNumber(total_direct_cost);
    this.model.total_indirect_cost = this.formatNumber(total_indirect_cost);
    let total_cost = total_indirect_cost + total_direct_cost;
    this.model.total_cost = this.formatNumber(total_cost);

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
  async saveFormsubmit(f: NgForm) {

    let dataModel = this.model;
    console.log("dataModel:", dataModel)
    let itemId = dataModel.id;
    let alert_flg = 0;
    const itemsIndirect = this.model.indirect_cost.filter(existingItem => existingItem.costcenter_id && existingItem.costcenter_id !== '');

    if (itemsIndirect.length == 0) {
      this.alertService.showAlert("Warning!", `In-Direct Cost should not be left empty.`, "warning");
      return;
    }

    const idinvalidItems = this.model.indirect_cost.filter(item => {

      return item.costcenter_id !== '' && !item.quantity;
    });
    if (idinvalidItems.length > 0) {

      this.alertService.showAlert("Warning!", `In-Direct Cost - Quantity is required.`, "warning");
      return;
    }

    const idinvalidItems1 = this.model.indirect_cost.filter(item => {

      return item.costcenter_id !== '' && item.quantity <= 0;
    });


    if (idinvalidItems1.length > 0) {

      this.alertService.showAlert("Warning!", `In-Direct Cost - Quantity should be minimum 1.`, "warning");
      return;
    }

    const idinvalidUPItems = this.model.indirect_cost.filter(item => {

      return item.costcenter_id !== '' && !item.unit_price;
    });
    if (idinvalidUPItems.length > 0) {

      this.alertService.showAlert("Warning!", `In-Direct Cost - Unit Price is required.`, "warning");
      return;
    }

    const itemsDirect = this.model.direct_cost.filter(existingItem => existingItem.costcenter_id && existingItem.costcenter_id !== '');

    if (itemsDirect.length == 0) {
      this.alertService.showAlert("Warning!", `Direct Cost should not be left empty.`, "warning");
      return;
    }

    const invalidItems = this.model.direct_cost.filter(item => {

      return item.costcenter_id !== '' && !item.quantity;
    });
    if (invalidItems.length > 0) {

      this.alertService.showAlert("Warning!", `Direct Cost - Quantity is required.`, "warning");
      return;
    }

    const invalidItems1 = this.model.direct_cost.filter(item => {

      return item.costcenter_id !== '' && item.quantity <= 0;
    });


    if (invalidItems1.length > 0) {

      this.alertService.showAlert("Warning!", `Direct Cost - Quantity should be minimum 1.`, "warning");
      return;
    }

    const invalidUPItems = this.model.direct_cost.filter(item => {

      return item.costcenter_id !== '' && !item.unit_price;
    });
    if (invalidUPItems.length > 0) {

      this.alertService.showAlert("Warning!", `Direct Cost - Unit Price is required.`, "warning");
      return;
    }

    let contract_value = this.model.contract_value;
    let total_cost = this.model.total_cost;
    if (contract_value < total_cost) {
      this.alertService.showAlert("Warning!", `Total Cost not exceeds Contract value.Please check`, "warning");
      return;
    }
    // const invalidcontract = this.model.job_details.filter(item => {
    //   return item.division_id !== '' && !item.contract_value;
    // });
    // if (invalidcontract.length > 0) {

    //   this.alertService.showAlert("Warning!", `Contract value is required.`, "warning");
    //   return;
    // }

    try {
      const result = await this.alertService.showConfirm(
        'Are you sure?',
        'You want to update the Revision this document. Continue?'
      );

      if (result.isConfirmed) {
        let next_revision_id = (dataModel.revision_id + 1) || '';
        this.alertService.promptForInput('Update Revision No', 'Please update next Revision No:', (next_revision_id || ''), true)
          .then((inputResult) => {
            if (inputResult.isConfirmed) {
              //const comments = inputResult.inputValue || 'No comments'; // Default to 'No comments' if input is empty
              const nex_revision_id = inputResult.value;

              if (nex_revision_id && nex_revision_id.trim() !== '') {
                // Proceed with the comments
                console.log('nex_revision_id:', nex_revision_id);
                dataModel.revision_id = nex_revision_id;
                // Make the API call to update the item
                if (itemId == "" || itemId == undefined) {
                  this.saveItem(dataModel);
                }
                else {

                  this.updateItem(dataModel);
                }
              } else {
                // Handle the case where no comments were provided
                console.log('No comments provided');
                // this.alertService.showAlert('Error', 'Comments are required!', 'error');
              }

            } else if (inputResult.isDismissed) {
              // Handle case where the user dismisses the input prompt
              this.alertService.showAlert('Cancelled', 'Operation cancelled.', 'info');
            }
          })
          .catch((err) => {
            // Handle any errors from the promptForInput service
            console.error('Error displaying input prompt:', err);
            this.alertService.showAlert('Error', 'There was an issue displaying the input prompt. Please try again.', 'error');
          });

      } else if (result.isDismissed) {
        console.log("Action dismissed by the user.");
        if (itemId == "" || itemId == undefined) {
          this.saveItem(dataModel);
        }
        else {

          this.updateItem(dataModel);
        }
      }
    } catch (error) {
      console.error("An error occurred during the save process:", error);
    }

  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.jobcost_no = data.data;
          }
          else {
            this.model.jobcost_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('jobcosting/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.jobcost_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('jobcosting/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.direct_cost.forEach(item => {
            item.unit_price = this.formatNumber(item.unit_price);
            item.total_cost = this.formatNumber(item.total_cost);
          })
          this.model.indirect_cost.forEach(item => {
            item.unit_price = this.formatNumber(item.unit_price);
            item.total_cost = this.formatNumber(item.total_cost);
          })
          this.model.contract_value = this.formatNumber(this.model.contract_value);
          this.model.total_indirect_cost = this.formatNumber(this.model.total_indirect_cost);
          this.model.total_direct_cost = this.formatNumber(this.model.total_direct_cost);
          this.model.total_cost = this.formatNumber(this.model.total_cost);
          this.addDirectInput('');
          this.addInDirectInput('');
          // this.model.sub_total = this.formatNumber(this.model.sub_total);
          // this.model.discount = this.formatNumber(this.model.discount);
          // this.model.tax = this.formatNumber(this.model.tax);
          // this.model.round_off = this.formatNumber(this.model.round_off);
          // this.model.total = this.formatNumber(this.model.total);
          // this.updateTotal();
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
          this.emp_list = dataList?.emp_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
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

    this.apiService.post('jobcosting/add', model)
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
    this.apiService.post('jobcosting/update/' + itemId, model)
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
        this.model.customer_code = item.code;
        this.model.customer_name = item.name;
        // this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "direct_costcenter" || type == "indirect_costcenter") {
      const modalRef = this.mService.open(FindcostcenterComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = "multipleSelect";
      if (type == "direct_costcenter") {
        modalRef.componentInstance.costcenter_type = "DIRECT COST";
      }
      else {
        modalRef.componentInstance.costcenter_type = "INDIRECT COST";
      }

      modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {


        let close_flg = 0;

        let allItemsAdded = true; // Flag to track if all items are added

        selectedFilteredItems.forEach((item) => {
          if (type == "direct_costcenter") {
            // this.model.direct_cost[index].costcenter = item;
            // this.model.direct_cost[index].costcenter_id = item.id;
            // this.model.direct_cost[index].costcenter_name = item.name;
            // this.model.direct_cost[index].costcenter_code = item.cost_center;

            let itemExists = this.model.direct_cost.some(existingItem => existingItem.costcenter_id === item.id);
            if (!itemExists) {
              let indirect_item = {
                costcenter: item,
                costcenter_id: item.id,
                costcenter_name: item.name,
                costcenter_code: item.cost_center,
                quantity:1
              }
              this.model.direct_cost = this.model.direct_cost.filter(existingItem => existingItem.costcenter_id && existingItem.costcenter_id !== '');

              this.model.direct_cost.push(indirect_item);
              this.addDirectInput('');
            } else {
              this.alertService.showAlert("Warning!", `Cost Center code ${item.cost_center}, Cost Center name ${item.name} already exists.`, "warning");
              allItemsAdded = false; // Set flag to false if any item already exists
            }
          }
          else if (type == "indirect_costcenter") {
            // this.model.indirect_cost[index].costcenter = item;
            // this.model.indirect_cost[index].costcenter_id = item.id;
            // this.model.indirect_cost[index].costcenter_name = item.name;
            // this.model.indirect_cost[index].costcenter_code = item.cost_center;
            let itemExists = this.model.indirect_cost.some(existingItem => existingItem.costcenter_id === item.id);
            if (!itemExists) {
              let indirect_item = {
                costcenter: item,
                costcenter_id: item.id,
                costcenter_name: item.name,
                costcenter_code: item.cost_center,
                quantity:1
              }
              this.model.indirect_cost = this.model.indirect_cost.filter(existingItem => existingItem.costcenter_id && existingItem.costcenter_id !== '');

              this.model.indirect_cost.push(indirect_item);
              this.addInDirectInput('');
            } else {
              this.alertService.showAlert("Warning!", `Cost Center code ${item.cost_center}, Cost Center name ${item.name} already exists.`, "warning");
              allItemsAdded = false; // Set flag to false if any item already exists
            }
          }


        });
        modalRef.close();
      });
    }
    else if (type == "jobtransmittal") {
      const modalRef = this.mService.open(FindJobtransmittalComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        this.model.jts = item;
        this.model.jts_id = item.id;
        this.model.jts_no = item.jts_no;
        this.model.jts_date = item.document_date;
        this.model.project_id = item.job_id;
        this.model.project_code = item.job_code;
        this.model.project_name = item.job_name;
        this.model.customer_id = item.client_id;
        this.model.customer_code = item.client_code;
        this.model.customer_name = item.client_name;
        this.model.proposal_by = item.estimated_by;
        this.model.proposalBy = item.estimatedBy;
        this.model.contract_value = item.contract_value;
        this.model.duration = item.contract_duration;
        this.model.contract_refno = item.sales_order?.order_no;
        this.model.project_manager_id = item.project_manager_id;
        this.model.project_manager = item.project_manager;
        this.model.contract_refno = item.sales_order?.order_no;

        // this.model.owner.name = item.last_name+' '+item.first_name;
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
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.project = item;
        this.model.project_id = item.id;
        this.model.project_code = item.code;
        this.model.project_name = item.name;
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
        // this.model.items[index].base = item.item_no;
        //this.model.items[index].total = this.calculateTotal(this.model.items[index]);
        // this.addInput('');

        modalRef.close();
      });
    }
    else if (type == "orders") {
      if (this.model.item_id == "" || this.model.item_id == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Item No.", "warning");
        return;
      }
      modalRef = this.mService.open(FindSalesOrderComponent, modalOptions);
      modalRef.componentInstance.item_id = this.model.item_id;
      modalRef.componentInstance.method = "WorkOrder";
      modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        // this.getFindItemData(item, 'orders')
        console.log("orderitem:", selectedFilteredItems)
        //this.model.order_details.push(...selectedFilteredItems);

        let close_flg = 0;
        selectedFilteredItems.forEach((item) => {
          const itemExists = this.model.order_details.some(existingItem => existingItem.order_no === item.order_no && existingItem.item_id === item.item_id);

          if (!itemExists) {
            // Push the item if it does not already exist
            this.model.order_details.push(item);
            close_flg = 1;
          } else {
            //alert(`Item with WO Item id ${item.wo_line_id} already exists.`);
            this.alertService.showAlert("Warning!", `Item with Sales order Item id ${item.item_id} already exists.`, "warning");
            return;
          }
        });

        if (close_flg == 1)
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
    const defaultContact = this.model.customer.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }
  back() {
    //this.router.navigateByUrl('projectmanage/job-costing');
    this.tabService.back('projectmanage/job-costing', this.tabId);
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

  toggleDirectSelected(event: any, item: any) {

    this.model.direct_cost.forEach(warehouse => {
      warehouse.is_selected = false;
    });
    item.is_selected = true; // Update item.is_selected with the new checkbox value

  }

  toggleIndirectSelected(event: any, item: any) {

    this.model.indirect_cost.forEach(warehouse => {
      warehouse.is_selected = false;
    });
    item.is_selected = true; // Update item.is_selected with the new checkbox value

  }

  onRightClick(event: MouseEvent, item: any, table_type: string, index: number): void {
    event.preventDefault();

    // Check if item exists and has a cost_center_id
    if (item?.costcenter_id) {
      this.table_type = table_type;
      this.table_index = index;

      // Only show context menu if it's available and has options
      if (this.contextMenu?.show && this.contextMenuOptions) {
        this.contextMenu.show(event, item, this.contextMenuOptions);
        this.delete_item = item;
      }
    }
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    //console.log("right click")
    //this.contextMenu.show(event, '', this.contextMainMenuOptions);
  }

  private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
    delete: (item) => this.delete(item),
    // Add more actions here
  };

  onOptionSelected(data: any): void {

    const option = data.option;
    const item = data.item;
    console.log('Option selected item:', this.delete_item);
    // Handle the option action (edit/delete/etc.)
    switch (option.action) {
      case 'edit':
        // Handle edit action
        break;
      case 'delete':
        // Handle delete action

        this.deleteItem(this.delete_item, this.table_index, this.table_type);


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
          if (table_type == "direct_cost") {
            url_str = 'jobcosting/deleteDirectItem/' + item_id;
            this.model.direct_cost.splice(index, 1);
          }
          if (table_type == "indirect_cost") {
            url_str = 'jobcosting/deleteIndirectItem/' + item_id;
            this.model.indirect_cost.splice(index, 1);
          }

          if (item_id != "" && item_id != undefined) {
            this.apiService.get(url_str)
              .subscribe(
                data => {
                  const response = data;

                  if (response.status == 'success') {
                    this.alertService.showAlert('Deleted!', 'Record has been deleted.', 'success');
                    this.updateTotal();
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
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'jobcosting');
  }

  addNewRecord() {

    this.title = "Add " + this.titlename;
    this.iconButtonService.addNewRecord('jobcosting', this.model.id);
  }

  previousRecord() {
    this.title = "View " + this.titlename;
    this.iconButtonService.previousRecord(this.model.id, 'jobcosting');
  }

  nextRecord() {
    this.title = "View " + this.titlename;
    this.iconButtonService.nextRecord(this.model.id, 'jobcosting');
  }

  firstRecord() {
    this.title = "View " + this.titlename;
    this.iconButtonService.firstRecord('jobcosting', this.model.id);
  }

  async lastRecord() {
    this.title = "View W" + this.titlename;
    await this.iconButtonService.lastRecord(this.model.id, 'jobcosting');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'jobcosting');
  }

  async duplicateRecord() {
    this.title = "Add Work Order";
    await this.iconButtonService.duplicateRecord('jobcosting', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordJobCosting(this.model, 'jobcosting');
  }

  viewReport() {
   // alert(1)
    //this.iconButtonService.viewReport(this.model, '/reports/jobcosting');
        this.iconButtonService.downloadPdf(this.model, 'job_casting');

  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'jobcosting');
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

  get emptyDirectRows() {
    const minRows = 7;
    const itemsLength = this.model.direct_cost.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  get emptyInDirectRows() {
    const minRows = 7;
    const itemsLength = this.model.indirect_cost.length;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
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

  ViewRevision(document_id: any) {
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    const modalRef = this.mService.open(ViewLogsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = document_id;
    modalRef.componentInstance.document_type = "jobcosting";
  }
}

