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
import { FindquoteComponent } from '../../quotation/findquote/findquote.component';
import { ViewquoteComponent } from '../../quotation/viewquote/viewquote.component';
import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { ViewLogsComponent } from 'src/app/projectmanangement/job-costing/view-logs/view-logs.component';
// import { ViewLogsComponent } from '../../quotation/addquotation/view-logs/view-logs.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';

@Component({
  selector: 'app-vieworder',
  // standalone: true,
  // imports: [],
  templateUrl: './vieworder.component.html',
  styleUrl: './vieworder.component.scss',
  providers: [DecimalPipe],
})
export class VieworderComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back(),
  };

  iconButtonConfig = [
    {
      name: 'Print',
      onclickevent: () => this.printRecord(),
    },
    {
      name: 'Excel',
      onclickevent: () => this.excelRecord(),
    },
    // {
    //   name: 'Word',
    //   onclickevent: () => void()
    // },
    {
      name: 'PDF',
      onclickevent: () => this.viewReport(),
    },

    {
      name: 'Find',
      onclickevent: () => this.findRecord(),
    },
    {
      name: 'Add New',
      onclickevent: () => this.addNewRecord(),
    },
    {
      name: 'First Record',
      onclickevent: () => this.firstRecord(),
    },
    {
      name: 'Previous Record',
      onclickevent: () => this.previousRecord(),
    },
    {
      name: 'Next Record',
      onclickevent: () => this.nextRecord(),
    },

    {
      name: 'Last Record',
      onclickevent: () => this.lastRecord(),
    },
    {
      name: 'Duplicate',
      onclickevent: () => this.duplicateRecord(),
    },
    {
      name: 'Back',
      onclickevent: () => this.back(),
    },
  ];

  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;

  fileUrl = DattaConfig.fileUrl;
  types = 'sales_order';
  title: any = 'Add Sales Order';
  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    items: [
      {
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
      },
    ],
  };
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  @Input() document_id: any = '';
  @Input() revision_id: any = '';
  @ViewChild('fileInput') fileInput!: ElementRef;
  @ViewChild('f') ngForm: NgForm;
  country_list: any;
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  state_list: any = [];
  errors: Array<string> = [];
  item_service_type_list: any = [
    { id: 'Item', name: 'Item' },
    { id: 'Service', name: 'Service' },
  ];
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
  fileExt: string = 'JPG, GIF, PNG, PDF';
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
    { id: 2, name: 'Closed' },
  ];
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  default_branch_id: string;
  enable_branch: any;
  default_tax_code: string;
  login_user: any;
  currency_list: any;
  userbranch_list: any;
  company_list: any = [];
  branchshowroom_list: any = [];
  @Input('tabId') tabId!: number;

  cost_heads_list: any = [];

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
    public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
    this.login_user = this.userService.getEmpDetails();
  }
  ngOnInit() {
    // this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('sales_order');
    // this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('sales_order');
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        console.log('Received model data in parent:', this.model);
      }
    });

    if (this.document_id == '') {
      this.title = 'Add Sales Order';
      this.btnName = 'Save';
      this.getNextItem();

      let order_date = this.current_date.toISOString().slice(0, 10);
      this.model.order_date = order_date;
      this.model.valid_until = this.addOneMonth(this.current_date);
    } else {
      this.title = 'View Sales Order';

      this.btnName = 'Update';
      if (
        this.revision_id === 0 ||
        (this.revision_id && this.revision_id !== '')
      ) {
        this.getRevisionData(this.document_id, this.revision_id);
      } else {
        this.getItemData(this.document_id);
      }
    }

    this.getDropdownData();
    this.warehouseService.getLocationList().subscribe((dataList) => {
      this.location_list = dataList;
    });
    this.warehouseService.getStateList().subscribe((dataList) => {
      this.state_list = dataList;
    });
    this.warehouseService.getSalesempList().subscribe((dataList) => {
      this.sales_emp_list = dataList;
    });
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(
      (item) => item.item_no != '',
    );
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
      });

      // Update the grand total
      // this.updateGrandTotal();
    }
  }
  initializeContextMenus() {
    const filterCancel = (opts: any[]) =>
      (opts || []).filter(
        (o: any) => o.action !== 'cancel' || this.canCancelOrder(),
      );

    this.contextMenuOptions = filterCancel(
      this.contextMenuService.getContextMenuOptions1('sales_order', this.model),
    );
    this.contextMainMenuOptions = filterCancel(
      this.contextMenuService.getContextMenuOptions1('sales_order', this.model),
    );
  }
  getPaymenttermName(item_id: any): string {
    if (item_id != '') {
      const uom = this.payment_terms_list?.find((item) => item.id == item_id);
      return uom ? uom.name : '';
    } else {
      return '';
    }
  }

  getWarehouseName(item_id: any): string {
    if (item_id != '') {
      const uom = this.warehouse_list?.find((item) => item.id == item_id);
      return uom ? uom.name : '';
    } else {
      return '';
    }
  }

  getCostcenterName(item_id: any): string {
    if (item_id != '') {
      const uom = this.cost_center_list?.find((item) => item.id == item_id);
      return uom ? uom.name : '';
    } else {
      return '';
    }
  }

  getsalesEmp(sales_emp_id: any): string {
    let item;
    if (sales_emp_id != '') {
      item = this.item_list?.find((item) => item.id === sales_emp_id);
    }
    return item ? item.name : '';
  }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value;
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);
    // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    // this.updateGrandTotal();
    if (field == 'quantity') {
      let quotation_quantity = this.model.items[index]['quotation_quantity'];
      if (val >= quotation_quantity) {
        this.model.items[index]['quotation_status'] = 2;
      } else if (val < quotation_quantity) {
        this.model.items[index]['quotation_status'] = 1;
      }
    }
  }
  getTaxRate(code: any): string {
    const uom = this.tax_group_list?.find((item) => item.id == code);
    return uom ? uom.rate_percentage : '';
  }

  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    console.log('items:', value);
    // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    // this.updateGrandTotal();
  }

  calculateTotal(item: any): number {
    const quantity = parseFloat(item.quantity) || 0;
    const unit_price = parseFloat(item.unit_price) || 0;
    const discount = parseFloat(item.discount) || 0;
    const tax_rate = parseFloat(item.tax_rate) || 0;
    let sub_total_amount = quantity * unit_price;
    const tax_amount = (sub_total_amount * tax_rate) / 100;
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
  send() {
    this.ngForm.onSubmit(undefined);
  }
  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log('dataModel:', dataModel);
    let itemId = dataModel.id;

    if (itemId == '' || itemId == undefined) {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  getNextItem() {
    this.apiService.get('salesorder/getNextItem').subscribe((data) => {
      this.model.order_no = data.data;
    });
  }

  getRevisionData(document_id: any, revision_id: any) {
    this.apiService
      .post('salesorder/getRevisionData', { document_id, revision_id })
      .subscribe((data) => {
        this.model = data.data;
        this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
        this.model.discount_percent = this.formatNumber(
          this.model.discount_percent || 0,
        );
        this.model.discount = this.formatNumber(this.model.discount || 0);
        this.model.gross_amount = this.formatNumber(
          this.model.gross_amount || 0,
        );
        this.model.tax = this.formatNumber(this.model.tax || 0);
        this.model.freight = this.formatNumber(this.model.freight || 0);
        this.model.round_off = this.formatNumber(this.model.round_off || 0);
        this.model.total = this.formatNumber(this.model.total || 0);

        if (!this.model.attachments_list || this.model.attachments_list.length === 0) {
          if (this.model.so_attachments_list && this.model.so_attachments_list.length > 0) {
            this.model.attachments_list = this.model.so_attachments_list;
          } else if (data.data.attachments_list && data.data.attachments_list.length > 0) {
            this.model.attachments_list = data.data.attachments_list;
          } else {
            this.model.attachments_list = [];
          }
        }

        if (!this.model.so_attachments_list || this.model.so_attachments_list.length === 0) {
          if (this.model.attachments_list && this.model.attachments_list.length > 0) {
            this.model.so_attachments_list = this.model.attachments_list;
          }
        }

        this.model.items = this.model.items.filter(
          (existingItem) => existingItem.item_id && existingItem.item_id !== '',
        );
        this.resolveParentQuotation();
        this.initializeContextMenus();
        this.fetchCustomerMobile(this.model.customer_id);
      });
  }

  getItemData(item_id: any) {
    this.apiService.get('salesorder/' + item_id).subscribe((data) => {
      this.model = data.data;
      this.model.sub_total = this.formatNumber(this.model.sub_total || 0);
      this.model.discount_percent = this.formatNumber(
        this.model.discount_percent || 0,
      );
      this.model.discount = this.formatNumber(this.model.discount || 0);
      this.model.gross_amount = this.formatNumber(this.model.gross_amount || 0);
      this.model.tax = this.formatNumber(this.model.tax || 0);
      this.model.freight = this.formatNumber(this.model.freight || 0);
      this.model.round_off = this.formatNumber(this.model.round_off || 0);
      this.model.total = this.formatNumber(this.model.total || 0);

      if (!this.model.attachments_list || this.model.attachments_list.length === 0) {
        if (this.model.so_attachments_list && this.model.so_attachments_list.length > 0) {
          this.model.attachments_list = this.model.so_attachments_list;
        } else if (data.data.attachments_list && data.data.attachments_list.length > 0) {
          this.model.attachments_list = data.data.attachments_list;
        } else {
          this.model.attachments_list = [];
        }
      }
      if (!this.model.so_attachments_list || this.model.so_attachments_list.length === 0) {
        if (this.model.attachments_list && this.model.attachments_list.length > 0) {
          this.model.so_attachments_list = this.model.attachments_list;
        }
      }

      // ... rest of your code
      this.model.items.forEach((item, i) => {
        this.onchangeTaxcode(item.tax_code, i, 'tax_code');
      });
      this.resolveParentQuotation();
      this.initializeContextMenus();
      this.fetchCustomerMobile(this.model.customer_id);
    });
  }

  // getItemData(item_id: any) {
  //   this.apiService.get('salesorder/' + item_id)
  //     .subscribe(
  //       data => {

  //         if (data.status === 'success') {

  //           const cleanData = JSON.parse(JSON.stringify(data.data));

  //           const newData = cleanData;

  //           console.log('Clean model from parsed JSON:', this.model);
  //           console.log('Clean tax value:', newData.tax, 'Type:', typeof this.model.tax);
  //           console.log('Clean total value:', newData.total, 'Type:', typeof this.model.total);

  //           this.model.sub_total = parseFloat(this.model.sub_total) || 0;
  //           this.model.discount_percent = parseFloat(this.model.discount_percent) || 0;
  //           this.model.discount = parseFloat(this.model.discount) || 0;
  //           this.model.gross_amount = parseFloat(this.model.gross_amount) || 0;
  //           this.model.tax = newData.tax;
  //           console.log("this.model.tax ", this.model.tax);

  //           this.model.freight = parseFloat(this.model.freight) || 0;
  //           this.model.round_off = parseFloat(this.model.round_off) || 0;
  //           this.model.total = parseFloat(this.model.total) || 0;

  //           this.model.items.forEach((item, i) => {
  //             item.sub_total = parseFloat(item.sub_total) || 0;
  //             item.discount = parseFloat(item.discount) || 0;
  //             item.tax_amount = parseFloat(item.tax_amount) || 0;
  //             item.total = parseFloat(item.total) || 0;
  //             this.onchangeTaxcode(item.tax_code, i, 'tax_code');
  //           });

  //           this.initializeContextMenus();
  //         }
  //       },
  //       error => {
  //         console.error('Error loading data:', error);
  //       }
  //     );
  // }

  getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe((data) => {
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
      this.currency_list = dataList?.currency_list;
      this.userbranch_list = dataList?.userbranch_list;
      this.company_list = dataList?.company_list || [];
      this.branchshowroom_list = dataList?.branchshowroom_list || [];

      this.currency_list = dataList?.currency_list;
      this.cost_heads_list = dataList?.cost_heads_list;
    });
  }

  getCompanyDisplayName(company_id: any): string {
    const company = this.company_list?.find((x: any) => x.id == company_id);
    return company ? company.company_name || company.name || '' : '';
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

  ViewRevision(document_id: any) {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg',
    };

    const modalRef = this.mService.open(ViewLogsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = document_id;
    modalRef.componentInstance.document_type = 'sales_order';
  }

  selectCountry(country_id: any) {
    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;
      }
    }
  }

  saveItem(model: any) {
    this.apiService.post('salesorder/add', model).subscribe((data) => {
      if (data.status == 'success') {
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

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService
      .post('salesorder/update/' + itemId, model)
      .subscribe((data) => {
        if (data.status == 'success') {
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
      size: 'lg',
    };
    let modalRef: any;
    if (type == 'customer') {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = 'Customer';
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
    } else if (type == 'payment_terms') {
      const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    } else if (type == 'owner') {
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
    } else if (type == 'bp_project') {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg',
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.bp_project = item;
        this.model.bp_project_id = item.id;

        modalRef.close();
      });
    } else if (type == 'sales_emp') {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl',
      };
      modalRef = this.mService.open(SalesempComponent, modalOptions);
    } else if (type == 'items') {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg',
      };
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 2; //sales item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        this.model.items[index].quantity = 1;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].uom_code = item.uom_group_id;
        this.model.items[index].tax_code = item.p_tax_group_id;
        this.model.items[index].discount = 0.0;
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].total = this.calculateTotal(
          this.model.items[index],
        );

        this.updateGrandTotal();

        this.addInput('');

        modalRef.close();
      });
    } else if (type == 'enquiry') {
      modalRef = this.mService.open(FindenquiryComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'enquiry');
      });
    } else if (type == 'quotation') {
      modalRef = this.mService.open(FindquoteComponent, modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        this.getFindItemData(item, 'quotation');
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    } else if (type == 'freight_charges') {
      console.log('this.model.freight_charges:', this.model.freight_charges);
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges =
        this.model.freight_charges || [];
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        console.log('freight charges:', item);
        this.model.freight_charges = item;

        let freight_amount = this.model.freight_charges.reduce((sum, item) => {
          const itemTotal = parseFloat(item.net_amount) || 0;
          console.log(`Item total: ${itemTotal}`);
          return sum + itemTotal;
        }, 0);

        this.model.freight = freight_amount;
        // this.updateGrandTotal();
      });
    }

    //  modalRef.componentInstance.modalRef = modalRef;
  }
  openAddLocationeModal(): void {
    const modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
    };

    const modalRef = this.mService.open(LocationComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }
  openAddStatesModal(country_id: any): void {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
    };

    const modalRef = this.mService.open(StatesComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.country_id = country_id;
  }
  setDefaultContactPerson(): void {
    const defaultContact = this.model.customer.contactPersons.find(
      (person: any) => person.is_default === 1,
    );
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }
  back() {
    // this.router.navigateByUrl('sales/orders');
    this.tabService.back('sales/orders', this.tabId);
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
    let url = '';
    if (type == 'enquiry') {
      // url = 'salesenquiry/'+item_id;
      url = 'salesenquiry';
    } else if (type == 'quotation') {
      url = 'salesquotation';
    }

    this.apiService.post(url, item_id).subscribe((data) => {
      let res = data.data;
      let id = res.id;
      console.log('res:', res);
      delete res.id;
      if (type == 'enquiry') {
        delete res.enquiry_no;
        delete res.enquiry_date;
      } else if (type == 'quotation') {
        delete res.quotaion_no;
        delete res.quotaion_date;
      }

      //   this.model = { ...this.model, ...res };

      this.model.items = res;
      this.model.items.forEach((item) => {
        item.base_type = 'Quotation';
        item.base_id = item.quotation_id;
        item.base_line_id = item.id;
        item.id = '';
        item.quantity = 1;
      });
      //this.model.items.forEach(item =>  item.quantity = 1);
      this.model.remarks = 'Based on Sales ' + type + ' ' + item_id + '.\n';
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
      console.log('Final items:', this.model);
    });
  }

  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list?.find((uom) => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {
    const uom = this.item_list?.find((item) => item.id == item_id);
    return uom ? uom.name : '';
  }
  getStatus(status: any): string {
    const uom = this.status_list?.find((item) => item.id == status);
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

  getconsumable_Warranty(status: any): string {
    const uom = this.consumable_warranty_period_list?.find(item => item.id == status);
    return uom ? uom.name : '';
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
    viewReport: (item) => this.viewReport(),
    // Add more actions here
  };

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
        if (!this.canCancelOrder()) {
          this.toastr.warning(
            'This Sales Order cannot be cancelled because items are already (partially) delivered.',
            'Warning',
          );
          break;
        }
        this.modalService.cancelEntry(
          this,
          'salesorder',
          this.model.id,
          (updatedList) => {
            console.log('updatedList:', updatedList);
            this.masterService.setSdeliveryDataList(updatedList);
            // refresh the view so status and context menu update
            this.getItemData(this.model.id);
          },
        );
        break;
      case 'close':
        this.modalService.closeEntry(
          this,
          'salesorder',
          this.model.id,
          (updatedList) => {
            this.masterService.setSdeliveryDataList(updatedList);
          },
        );
        break;
      case 'viewReport':
        // Handle delete action
        //this.viewReport();
        break;
      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap(
          'sales_order',
          this.model.id,
          'sales',
        );
        break;
      // Add more cases as needed
    }
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap(
      'sales_order',
      this.model.id,
      'sales',
    );
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
  }

  // viewReport(){
  //   const url = this.router.serializeUrl(
  //     this.router.createUrlTree(['/reports/sales-order', this.id])
  //   );
  //   window.open(url, '_blank');
  // }

  findRecord() {
    this.title = 'View Sales Order';
    this.isReadOnly = false;
    this.iconButtonService.findRecord(
      this.findNo,
      this.iconButtonService.model,
      'salesorder',
    );
  }

  addNewRecord() {
    this.title = 'View Sales Order';
    this.title = 'Add Sales Order';
    this.iconButtonService.addNewRecord('salesorder');
  }

  previousRecord() {
    this.title = 'View Sales Order';
    this.iconButtonService.previousRecord(this.findNo, 'salesorder');
  }

  nextRecord() {
    this.title = 'View Sales Order';
    this.iconButtonService.nextRecord(this.findNo, 'salesorder');
  }

  firstRecord() {
    this.title = 'View Sales Order';
    this.iconButtonService.firstRecord('salesorder');
  }

  async lastRecord() {
    this.title = 'View Sales Order';
    await this.iconButtonService.lastRecord(this.findNo, 'salesorder');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'salesorder');
  }

  async duplicateRecord() {
    this.title = 'Add Sales Order';
    await this.iconButtonService.duplicateRecord('salesorder', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'salesorder');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/sales-order');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'salesorder');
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
      event.preventDefault(); // Prevent the default tab behavior if needed
      this.openAddModal(modelType, index);
    }
  }

  getContactName(item_id: any): string {
    const uom = this.model.customer?.contactPersons.find(
      (item) => item.id == item_id,
    );
    return uom ? uom.name : '';
  }
  getCurrencyName(item_id: any): string {
    const uom = this.currency_list?.find((item) => item.id == item_id);
    return uom ? uom.code : '';
  }

  getCompanyName(item_id: any): string {
    const uom = this.userbranch_list?.find((item) => item.id == item_id);
    return uom ? uom.name : '';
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

  getParentQuotationNo(): string {
    // 1. Try header-level quotation_no
    if (this.model.quotation_no) return this.model.quotation_no;

    // 2. Try first item's quotation_no
    const firstItemWithNo = this.model.items?.find((item: any) => item.quotation_no);
    if (firstItemWithNo?.quotation_no) return firstItemWithNo.quotation_no;

    // 3. Fall back to parsing from remarks
    if (this.model.remarks) {
      const match = this.model.remarks.match(/(?:SQ|QT)\/(?:[A-Za-z0-9\/-]+)/i) || this.model.remarks.match(/Quotation\s*#?\s*([A-Za-z0-9\/-]+)/i);
      if (match) return match[1] || match[0];
    }

    return '';
  }

  getParentQuotationId(): any {
    // 1. Try header-level quotation_id or base_id
    if (this.model.quotation_id) return this.model.quotation_id;
    if (this.model.base_id) {
      return Array.isArray(this.model.base_id) ? this.model.base_id[0] : this.model.base_id;
    }

    // 2. Fall back to first item's quotation reference
    const firstItem = this.model.items?.find((item: any) => (item.base_type === 'Quotation' && item.base_id) || item.quotation_id);
    const rawId = firstItem?.quotation_id || (firstItem?.base_type === 'Quotation' ? firstItem.base_id : null);
    if (rawId) {
      return Array.isArray(rawId) ? rawId[0] : rawId;
    }

    return null;
  }

  viewParentQuotation(): void {
    const quotationId = this.getParentQuotationId();
    if (quotationId) {
      this.openQuotationModal(quotationId);
      return;
    }

    const quotationNo = this.getParentQuotationNo();
    if (quotationNo) {
      this.apiService.post('salesquotation/searchDocumentNo', { document_no: quotationNo }).subscribe({
        next: (res: any) => {
          if (res?.data?.id) {
            this.model.quotation_id = res.data.id;
            this.openQuotationModal(res.data.id);
          } else {
            this.toastr.warning('Parent Sales Quotation not found.', 'Warning');
          }
        },
        error: () => {
          this.toastr.warning('Could not open parent Sales Quotation.', 'Warning');
        }
      });
      return;
    }

    this.toastr.warning('No parent Sales Quotation linked to this order.', 'Warning');
  }

  private openQuotationModal(quotationId: any): void {
    const modalRef = this.mService.open(ViewquoteComponent, {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
    });

    modalRef.componentInstance.document_id = quotationId;
    modalRef.componentInstance.tabId = this.tabId;
  }

  resolveParentQuotation(): void {
    if (this.getParentQuotationNo()) return;

    const quotationId = this.getParentQuotationId();
    if (quotationId) {
      this.apiService.get('salesquotation/' + quotationId).subscribe({
        next: (res: any) => {
          if (res?.data?.quotation_no) {
            this.model.quotation_no = res.data.quotation_no;
            if (!this.model.quotation_id) {
              this.model.quotation_id = res.data.id;
            }
          }
        },
        error: (err) => console.log('Could not fetch parent quotation:', err)
      });
    }
  }


  getDeliveryLineStatusText(item: any): string {
    if (!item || !item.item_id) return '';

    const quantity = parseFloat(item.quantity) || 0;
    const remaining = (item.delivery_remaining_qty !== null && item.delivery_remaining_qty !== undefined)
      ? parseFloat(item.delivery_remaining_qty)
      : quantity;

    if (item.delivery_status === 2 || item.delivery_status === '2') {
      return 'Closed';
    }
    if (remaining < quantity) {
      return 'Partial';
    }
    return 'Open';
  }

  getDeliveryOpenQty(item: any): number {
    if (!item || !item.item_id) return null;

    if (item.delivery_remaining_qty !== null && item.delivery_remaining_qty !== undefined && item.delivery_remaining_qty !== '') {
      return parseFloat(item.delivery_remaining_qty);
    }
    return parseFloat(item.quantity) || 0;
  }

  // True if any line is partially or fully converted to a Sales Delivery
  hasDeliveryStarted(): boolean {
    return (this.model?.items || []).some((item: any) => {
      if (!item || !item.item_id) return false;
      const status = this.getDeliveryLineStatusText(item);
      return status === 'Partial' || status === 'Closed';
    });
  }

  canCancelOrder(): boolean {
    if (!this.model?.id) return false;
    const st = (this.model.status || '').toString().toLowerCase();
    if (st === 'cancelled' || st === 'canceled' || st === 'closed') return false;
    return !this.hasDeliveryStarted();
  }

  getDocumentTypeName(documentType: string): string {
    if (!documentType) return '-';

    const documentTypes: { [key: string]: string } = {
      'gst': 'GST Certificate',
      'pan': 'PAN Card',
      'rental_agreement': 'Rental Agreement'
    };

    return documentTypes[documentType] || documentType;
  }

  // ---- Footer totals for the items table (view only) ----
  private get footerItems(): any[] {
    return (this.model?.items || []).filter(
      (i: any) => i && i.item_id && i.item_id !== '',
    );
  }

  get totalQuantity(): number {
    return this.footerItems.reduce(
      (sum, i) => sum + (parseFloat(i.quantity) || 0), 0);
  }

  get totalMRP(): number {
    return this.footerItems.reduce(
      (sum, i) =>
        sum + (parseFloat(i.mrp_unit_price) || 0) * (parseFloat(i.quantity) || 0), 0);
  }

  get totalDiscount(): number {
    return this.footerItems.reduce(
      (sum, i) =>
        sum + (parseFloat(i.discount_amount) || parseFloat(i.discount) || 0), 0);
  }

  get totalSoldPrice(): number {
    return this.footerItems.reduce(
      (sum, i) =>
        sum + (parseFloat(i.total) || parseFloat(i.total_after_discount) || 0), 0);
  }
}

