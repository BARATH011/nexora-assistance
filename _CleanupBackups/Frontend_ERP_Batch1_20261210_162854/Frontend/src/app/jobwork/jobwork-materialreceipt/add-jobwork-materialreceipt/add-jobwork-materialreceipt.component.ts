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
import { FindJobWorkOrderComponent } from 'src/app/jobwork/job-work-order/find-job-work-order/find-job-work-order.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AlertService } from 'src/app/_services/alert.service';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { Observable, Subscription } from 'rxjs';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
import { AddcaComponent } from 'src/app/masters/accounts/addca/addca.component';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { ViewjournalComponent } from 'src/app/finance/journal-entry/viewjournal/viewjournal.component';
import { TabService } from 'src/app/_services/tab.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FindSalesOrderComponent } from 'src/app/sales/orders/find-sales-order/find-sales-order.component';
import { UsersService } from 'src/app/_services/users.service';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';

import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';

@Component({
  selector: 'app-add-jobwork-materialreceipt',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './add-jobwork-materialreceipt.component.html',
  styleUrl: './add-jobwork-materialreceipt.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})

export class AddJobworkMaterialreceiptComponent {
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

  fileUrl = DattaConfig.fileUrl;
  types = "customer_receipt";
  //title: any = "Add JobWork Material Receipt";
  model: any = {
    id: '',
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', description: '', uom_code: '', remarks: ''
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
  cost_center_list: any;
  tax_group_list: any;
  chartaccount_list: any;
  warehouse_list: any;
  price_list: any;
  is_disabled: boolean = false;

  //private menuId = 4174; // The ID for this menu
  public userPermissions: any = {};
  default_branch_id: string;
  enable_branch: any;
  default_tax_code: string;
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
    private alertService: AlertService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userAccessService: UserAccessService,
    private userService: UsersService,
  ) {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
    this.login_user = this.userService.getEmpDetails();

  }

  // ngOnInit() {


  //   this.subscription = this.iconButtonService.model$.subscribe((data) => {
  //     if (data) {
  //       this.model = data;
  //   this.id = data.id;  // ✅ Now set id from model
  //   alert("Received item.id: " + this.id);
  //       console.log('Received model data in parent:', this.model);
  //     }
  //   });
  //   this.route.params.subscribe(params => {

  //     if (Object.keys(params).length === 0) {
  //       this.id = '';
  //     } else {
  //       this.id = params['id'] || '';
  //     }

  //     console.log("branchId:", params);
  //   //alert(this.id)
  //     if (this.id == "") {

  //       this.title = "Add JobWork Material Receipt";
  //     // this.title = "Add " + this.userPermissions.title;
  //       this.btnName = "Save";
  //       this.getNextItem();

  //       let receipt_date = this.current_date.toISOString().slice(0, 10);
  //       this.model.receipt_date = receipt_date;
  //       this.model.document_date = receipt_date;
  //       this.model.valid_until = this.addOneMonth(this.current_date);
  //       this.model.journal_remark = this.userPermissions.title;
  //     }
  //     else {
  //      // this.title = "Edit " + this.userPermissions.title;
  //              this.title = "Edit JobWork Material Receipt";

  //       this.editMode = true;
  //       this.btnName = "Update";
  //       this.getItemData(this.id);
  //       // setTimeout(() => {
  //       //   this.selectCountry(this.model.country_id);
  //       // }, 2000);
  //     }
  //   });
  //   this.getDropdownData();
  //   this.warehouseService.getLocationList().subscribe(dataList => {
  //     this.location_list = dataList;
  //   });
  //   this.warehouseService.getStateList().subscribe(dataList => {
  //     this.state_list = dataList;
  //   });
  //   this.warehouseService.getSalesempList().subscribe(dataList => {
  //     this.sales_emp_list = dataList;
  //   });
  //   this.warehouseService.getPaymenttermList().subscribe(dataList => {
  //     console.log("Payment term:", dataList);
  //     this.payment_terms_list = dataList;
  //   });
  // }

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

    this.is_disabled = false;
    //this.title = "Add JobWork Material Receipt";
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    let enquiry_date = this.current_date.toISOString().slice(0, 10);
    this.model = {
      status: 'Open',
      receipt_date: enquiry_date,
      company_code: '',
      company_name: '',
      // branch_id: this.default_branch_id,
      // owner_id: this.login_user.id,
      // owner: this.login_user || { last_name: '', first_name: '' },
      // sales_type: 'Project',
      // is_bid: '',
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', description: '', uom_code: '', remarks: '', cost_center_id: ''
      }]
    };


    // this.model.valid_until = this.addOneMonth(this.current_date);
    // this.model.posting_date = enquiry_date;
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
        id: '',
        item_id: '',
        item_no: '',
        quantity: '',
        description: '',
        uom_code: '',
        remarks: ''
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
      let receipt_quantity = this.model.items[index]['receipt_remaining_qty'];
      if (val >= receipt_quantity) {
        this.model.items[index]['receipt_status'] = 2;
      }
      else if (val < receipt_quantity) {
        this.model.items[index]['receipt_status'] = 1;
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
    //alert(itemId)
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
            this.model.material_receiptno = data.data;
          }
          else {
            this.model.material_receiptno = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('jobworkmaterialreceipt/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.material_receiptno = data.data;
    //     }
    //   );
  }

  // getItemData(item_id: any) {
  //   this.apiService.get('jobworkmaterialreceipt/' + item_id)
  //     .subscribe(
  //       data => {
  //         this.model = data.data;

  //         this.addInput('');
  //       }
  //     );
  // }
  getItemData(id: any) {
    this.apiService.get('jobworkmaterialreceipt/' + id).subscribe(data => {
      if (data && data.status === 'success') {
        this.model = data.data;

        // ✅ Ensure 'items' is always an array
        if (!Array.isArray(this.model.items)) {
          this.model.items = [this.model.items];
        }
        this.addInput('');
        console.log('Fetched model from API:', this.model);
      } else {
        this.toastr.error('Failed to fetch data');
      }
    });
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.price_list = dataList?.price_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.location_list = dataList?.location_list;
          this.chartaccount_list = dataList?.chartaccount_list;
          this.warehouse_list = dataList?.warehouse_list;
          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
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

    this.apiService.post('jobworkmaterialreceipt/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.model.items = [{ id: '', item_no: '' }];
            this.toastr.success(data.message, 'Success');
            this.masterService.setJWMRDataList(data.data);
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
    this.apiService.post('jobworkmaterialreceipt/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.model.items = [{ id: '', item_no: '' }];
            this.toastr.success(data.message, 'Success');
            this.masterService.setJWMRDataList(data.data);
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
        this.model.company_code = item.id;
        this.model.company_name = item.name;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
else if (type == "jobworkno") {
  const modalRef = this.mService.open(FindJobWorkOrderComponent, modalOptions);
  modalRef.componentInstance.modalRef = modalRef;

  modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    console.log("✅ Selected Job Work Item:", item.job_work_order_no);

    // Properly map item to your model structure
    this.model.job_workno = item.job_work_order_no; // for the hidden field
    this.model.jobworkno = item; // if you need full object for display

    modalRef.close();
  });
}

    else if (type == "payment_terms") {
      const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    else if (type == "bp_project") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        if (index == undefined || index == "") {
          this.model.bp_project = item;
          this.model.bp_project_id = item.id;
        }
        else {
          this.model.items[index].bp_project = item;
          this.model.items[index].bp_project_id = item.id;
        }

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
    else if (type == "warehouse_item") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindwhseComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);


        this.model.items[index].warehouse = item;
        this.model.items[index].warehouse.name = item.warehouse_code + " - " + item.warehouse_name;
        this.model.items[index].warehouse_id = item.id;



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
      // modalRef.componentInstance.item_listed = 1; //Inventory item
      modalRef.componentInstance.type = "Item_Group_Exclude";
      modalRef.componentInstance.method = "multipleSelect";
      modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        let close_flg = 0;

        let allItemsAdded = true; // Flag to track if all items are added

        selectedFilteredItems.forEach((item) => {
          const itemExists = this.model.items.some(existingItem => existingItem.item_id === item.id);

          if (!itemExists) {
            // Push the item if it does not already exist

            const item_new = {
              item_no: item.item_no,
              item_id: item.id,
              item_name: item.name,
              description: '',
              quantity: 1,

              uom_code: item.uom_group_id, //item master sales tab - p_items_per_unit

              remarks: ''
            }
            item_new['total'] = this.calculateTotal(item_new);
            this.model.items = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');
            // this.getItemgroupAccountdetails(item.item_group_id, 'Inventory offset - Increase Account')
            //   .subscribe(
            //     data => {
            //       const accounts_details = data.data;
            //       item_new['accounts'] = accounts_details;
            //       item_new['inventory_account_id'] = accounts_details.ca_account_id;
            //     },
            //     error => {
            //       console.error('Error fetching account details', error);
            //     }
            //   );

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
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        // this.model.items[index].item_no = item.item_no;
        // this.model.items[index].item_id = item.id;
        // this.model.items[index].quantity = 1;
        // this.model.items[index].unit_price = item.unit_price;
        // this.model.items[index].uom_code = item.uom_group_id;
        // this.model.items[index].tax_code = item.p_tax_group_id;
        // this.model.items[index].discount = 0.00;
        // this.model.items[index].item_no = item.item_no;
        // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
        // this.model.items[index].warehouse_id = item.warehouse_id;
        // this.model.items[index].warehouse = item.warehouse;

        // this.model.items[index].bp_project = this.model.bp_project;
        // this.model.items[index].bp_project_id = this.model.bp_project_id;

        // this.getItemgroupAccountdetails(item.item_group_id, 'Inventory offset - Increase Account')
        //   .subscribe(
        //     data => {
        //       const accounts_details = data.data;
        //       this.model.items[index].accounts = accounts_details;
        //       this.model.items[index].inventory_account_id = accounts_details.ca_account_id;
        //     },
        //     error => {
        //       console.error('Error fetching account details', error);
        //     }
        //   );
        // this.updateGrandTotal();

        // this.addInput('');

        // modalRef.close();
      });
    }
    else if (type == "accounts") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //this.model.accounts[index].account_id = this.model.accounts[index].id;
        this.model.items[index].inventory_account_id = item.id;
        this.model.items[index].accounts = item;


        modalRef.close();
      });
    }
    else if (type == "job_workorder") {
      if (this.model.company_code == "" || this.model.company_code == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Company.", "warning");
        return;
      }

      modalRef = this.mService.open(FindJobWorkOrderComponent, modalOptions);

      modalRef.componentInstance.method = "customer_receipt";
      modalRef.componentInstance.customer_id = this.model.company_code;

      modalRef.componentInstance.selection_type = "Single";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        this.model.job_workorder = item;
        this.model.job_workorder_id = item.id;

        this.getFindItemData(item.id, 'orders')
        modalRef.close();

      });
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
      modalRef = this.mService.open('', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        this.getFindItemData(item, 'quotation')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "orders") {
      modalRef = this.mService.open('', modalOptions);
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
    //this.router.navigateByUrl('material/receipt');
    this.tabService.back('jobwork/jobwork-materialreceipt', this.tabId);
  }

  getFindItemData(item_id: any, type: any) {
    let url = "";
    if (type == "orders") {
      url = 'jobworkorder';
    }

    this.apiService.post(url, { orderId: [item_id], type: 'receipt' })
      .subscribe(
        data => {
          let parentData = data.parentData;
          let res = data.data;
          let id = res.id;
          console.log("res:", res);
          delete res.id;
          let document_no;
          if (type == "orders") {
            document_no = data.doc_no;
          }


          //   this.model = { ...this.model, ...res };
          this.model.items = res;
          this.model.items.forEach(item => {
            item.base_type = "Orders";
            item.base_id = item.order_id;
            item.base_line_id = item.id;
            item.id = '';
            item.receipt_remaining_qty = item.receipt_remaining_qty;
            item.quantity = item.receipt_remaining_qty;
            item.description = item.work_description;
            item.receipt_status = 2;
            item.item_id = item.item_id;
            item.unit_price = item.unit_price;
            item.tax_code = item.tax_code || this.default_tax_code;
            item.tax_rate = this.getTaxRate(item.tax_code || this.default_tax_code);
            item.tax_amount = this.modalService.calculateTaxTotal(item);
            // item.quantity = 1;
            item.total = this.calculateTotal(item);
          });
          //this.model.items.forEach(item =>  item.quantity = 1);
          this.model.remarks = "Based on Sales " + type + " " + document_no + ".\n";
          // this.model.items.push({
          //   id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
          //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', order_quantity: ''
          // });
          //this.model.items.forEach(item =>  item.quantity = 1);

          this.model.items.push({
            id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
            discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', quotation_quantity: ''
          });
          console.log("Final items:", this.model);
          this.updateGrandTotal();
        }
      );
  }

  getUOMName(uom_code: any): string {
    if (uom_code != '' && this.uom_group_list) {
      const uom = this.uom_group_list.find(uom => uom.id == uom_code);
      return uom ? uom.name : '';
    }
    else return '';
  }

  getItemName(item_id: any): string {
    if (item_id != '' && this.item_list) {
      const uom = this.item_list.find(item => item.id == item_id);
      return uom ? uom.name : '';
    }
    else return '';
  }
  getStatus(status: any): string {

    const uom = this.status_list.find(item => item.id == status);
    return uom ? uom.name : '';
  }
  deleteItem(item: any, index: number): void {
    const item_id = item.id;

    if (item_id === "" || item_id === null || item_id === undefined) {
      // Remove the item from the array using splice
      this.model.items.splice(index, 1);
      // Ensure change detection picks up the change
      this.model.items = [...this.model.items];
    } else {
      this.apiService.get('jobworkmaterialreceipt/deleteItem/' + item_id)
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
    this.updateGrandTotal();
  }

  getItemgroupAccountdetails(item_group_id: any, account_type: any): Observable<any> {
    return this.apiService.post('itemgroup/getGroupAccountDetails', { item_group_id, account_type });
  }

  viewItemsDetails(item) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let viewcomp: any = AddcaComponent;

    const modalRef = this.mService.open(viewcomp, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.itemId = item.inventory_account_id;
  }


  findRecord() {
    this.title = "View Material Receipt";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'jobworkmaterialreceipt');
  }

  addNewRecord() {
    this.title = "View Material Receipt";
    this.title = "Add Material Receipt";
    this.iconButtonService.addNewRecord('jobworkmaterialreceipt', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Material Receipt";
    this.iconButtonService.previousRecord(this.model.id, 'jobworkmaterialreceipt');
  }

  nextRecord() {
    this.title = "View Material Receipt";
    this.iconButtonService.nextRecord(this.model.id, 'jobworkmaterialreceipt');
  }

  firstRecord() {
    this.title = "View Material Receipt";
    this.iconButtonService.firstRecord('jobworkmaterialreceipt', this.model.id);
  }

  async lastRecord() {
    this.title = "View Material Receipt";
    await this.iconButtonService.lastRecord(this.model.id, 'jobworkmaterialreceipt');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'jobworkmaterialreceipt');
  }

  async duplicateRecord() {
    this.title = "Add Material Receipt";
    await this.iconButtonService.duplicateRecord('jobworkmaterialreceipt', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'jobworkmaterialreceipt');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'jobworkmaterialreceipt');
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

  viewJournal(journal_id: any) {
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };
    const modalRef = this.mService.open(ViewjournalComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.receipt_id = journal_id;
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
  }

  ViewDocument(type, document_id) {

    this.modalService.viewDocument(type, document_id);
  }

}
