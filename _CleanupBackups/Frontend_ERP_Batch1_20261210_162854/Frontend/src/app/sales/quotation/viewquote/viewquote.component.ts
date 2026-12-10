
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
import { AuthService } from 'src/app/_services/auth.service';
//import { DecimalPipe } from '@angular/common';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { ViewLogsComponent } from 'src/app/projectmanangement/job-costing/view-logs/view-logs.component';
import { ViewenquiryComponent } from '../../enquiry/viewenquiry/viewenquiry.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { AlertService } from 'src/app/_services/alert.service';
@Component({
  selector: 'app-viewquote',

  templateUrl: './viewquote.component.html',
  styleUrl: './viewquote.component.scss',
})
export class ViewquoteComponent {
  unsavedChanges: boolean = false;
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
  types = 'sales_quotation';
  title: any = 'Add Sales Quotation';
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
        remarks: '',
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
  cost_center_list: any;
  item_list: any;
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' },
  ];
  isDataLoaded: boolean = false;
  tax_group_list: any;
  warehouse_list: any;
  currency_list: any;
  userbranch_list: any;
  branch_list: any[] = [];
  company_list: any = [];
  branchshowroom_list: any[] = [];
  default_branch_id: string;
  enable_branch: any;
  login_user: any;
  default_tax_code: string;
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
    private authService: AuthService,
    //private decimalPipe: DecimalPipe,
    private contextMenuService: ContextmenuService,
    public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private alertService: AlertService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('sales') || '';
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit() {
    this.initializeContextMenus();
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        console.log('Received model data in parent:', this.model);
      }
    });
    this.authService.checkToken();

    if (this.document_id == '') {
      this.title = 'Add Sales Quotation';
      this.btnName = 'Save';
      this.getNextItem();

      let quotation_date = this.current_date.toISOString().slice(0, 10);
      this.model.quotation_date = quotation_date;
      this.model.valid_until = this.addOneMonth(this.current_date);
    } else {
      this.title = 'View Sales Quotation';
      //this.editMode = true;
      this.btnName = 'Update';
      //  this.getItemData(this.document_id);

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
      this.updateGrandTotal();
    }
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
    this.model.items[index].total = this.calculateTotal(
      this.model.items[index],
    );
    this.updateGrandTotal();
    if (field == 'quantity') {
      let enquiry_quantity = this.model.items[index]['enquiry_quantity'];
      if (val >= enquiry_quantity) {
        this.model.items[index]['enquiry_status'] = 2;
      } else if (val < enquiry_quantity) {
        this.model.items[index]['enquiry_status'] = 1;
      }
    }
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find((item) => item.id == code);
    return uom ? uom.rate_percentage : '';
  }

  onchangeTaxcode(value: any, index: number, field: string) {
    console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    console.log('items:', value);
    this.model.items[index].total = this.calculateTotal(
      this.model.items[index],
    );
    this.updateGrandTotal();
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
      return parseFloat(value).toFixed(3);
      //return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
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
  send() {
    this.ngForm.onSubmit(undefined);
  }
  saveFormsubmit(f: NgForm) {
    let dataModel = this.model;
    console.log('dataModel:', dataModel);
    let itemId = dataModel.id;

    this.unsavedChanges = false;
    if (itemId == '' || itemId == undefined) {
      this.saveItem(dataModel);
    } else {
      this.updateItem(dataModel);
    }
  }

  getNextItem() {
    this.apiService.get('salesquotation/getNextItem').subscribe((data) => {
      this.model.quotation_no = data.data;
    });
  }

  getRevisionData(document_id: any, revision_id: any) {
    this.apiService
      .post('salesquotation/getRevisionData', { document_id, revision_id })
      .subscribe((data) => {
        this.model = data.data;
        console.log('FULL REVISION MODEL:', this.model);
        console.log('branch_id:', this.model.branch_id);
        console.log('company_branch_id:', this.model.company_branch_id);
        console.log('branch_name:', this.model.branch_name);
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
        this.model.items = this.model.items.filter(
          (existingItem) => existingItem.item_id && existingItem.item_id !== '',
        );
        this.fetchCustomerMobile(this.model.customer_id);
      });
  }
  getItemData(item_id: any) {
    this.apiService.get('salesquotation/' + item_id).subscribe((data) => {
      this.model = data.data;
      if (this.model?.customer) {
        const candidates = [this.model.customer?.level2_group_name, this.model.customer?.level1_group_name, this.model.customer?.group_name].filter(Boolean);
        this.isDealerCustomer = candidates.some((name: string) => name.toString().trim().toLowerCase().includes('dealer'));
      }

      console.log('FULL VIEW MODEL:', this.model);
      console.log('branch_id:', this.model.branch_id);
      console.log('company_branch_id:', this.model.company_branch_id);
      console.log('branch_name:', this.model.branch_name);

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
      this.setCompanyNameFromBranch(this.model.branch_id);
      this.fetchCustomerMobile(this.model.customer_id);
    });
  }
  setCompanyNameFromBranch(branchId: any) {
    if (!branchId) return;

    // First try to find in branch_list
    const branch = this.branch_list?.find((x: any) => x.id == branchId);
    if (branch && branch.company_id) {
      const company = this.company_list?.find((x: any) => x.id == branch.company_id);
      if (company) {
        this.model.company_display_name = company.company_name || company.name || '';
        return;
      }
    }

    // Fallback
    const branchShowroom = this.branchshowroom_list?.find((x: any) => x.id == branchId);
    if (branchShowroom) {
      this.model.company_display_name = branchShowroom.name || branchShowroom.branch_name || '';
    }
  }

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
      this.branchshowroom_list = dataList?.branchshowroom_list || [];
      this.company_list = dataList?.company_list || [];
      this.branch_list =
        dataList?.branch_list ||
        dataList?.company_branch_list ||
        dataList?.userbranch_list ||
        [];
      this.cost_heads_list = dataList?.cost_heads_list;
      this.isDataLoaded = true;
      this.model = { ...this.model };
    });
    console.log('branch_list:', this.branch_list);
    console.log('model branch id:', this.model.branch_id);
  }

  ViewRevision(document_id: any) {
    const modalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg',
    };
    const modalRef = this.mService.open(ViewLogsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.document_id = document_id;
    modalRef.componentInstance.document_type = 'sales_quotation';
  }

  selectCountry(country_id: any) {
    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;
      }
    }
  }

  initializeContextMenus() {
    // this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('sales_quotation');
    // this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('sales_quotation');
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1(
      'sales_quotation',
      this.model,
    );
    this.contextMainMenuOptions =
      this.contextMenuService.getContextMenuOptions1(
        'sales_quotation',
        this.model,
      );
  }

  saveItem(model: any) {
    this.apiService.post('salesquotation/add', model).subscribe({
      next: (data) => {
        if (data.status == 'success') {
          this.toastr.success(data.message, 'Success');
          this.masterService.setDataList(data.data);
          this.back();
          //this.modalService.close();
          // this.activeModal.close();
        } else {
          this.alertService.showAlert('Error', data.message, 'error');
        }
      },
      error: (err) => {
        const msg = err?.error?.message || 'Failed to create sales quotation.';
        this.alertService.showAlert('Error', msg, 'error');
      }
    });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService
      .post('salesquotation/update/' + itemId, model)
      .subscribe({
        next: (data) => {
          if (data.status == 'success') {
            this.toastr.success(data.message, 'Success');
            this.masterService.setDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          } else {
            this.alertService.showAlert('Error', data.message, 'error');
          }
        },
        error: (err) => {
          const msg = err?.error?.message || 'Error updating sales quotation';
          this.alertService.showAlert('Error', msg, 'error');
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
        // this.model.items[index].name = item.name;
        this.model.items[index].quantity = 1;
        this.model.items[index].uom_code = item.uom_group_id;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].tax_code = item.s_tax_group_id;
        this.model.items[index].discount = 0.0;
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
        console.log('item:', item);
        this.getFindItemData(item, 'enquiry');
      });
    } else if (type == 'view_enquiry') {
      modalOptions = {
        keyboard: false,
        size: 'xl',
      };

      modalRef = this.mService.open(ViewenquiryComponent, modalOptions);

      if (modalRef?.componentInstance) {
        modalRef.componentInstance.document_id = index;
      }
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
    // this.router.navigateByUrl('sales/quotation');
    this.tabService.back('sales/quotation', this.tabId);
    this.closeModel();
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
      //let id = res.id;
      console.log('res:', res);
      //delete res.id;
      if (type == 'enquiry') {
      } else if (type == 'quotation') {
      }

      this.model.items = res;
      this.model.items.forEach((item) => {
        item.base_type = 'Enquiry';
        item.base_id = item.enquiry_id;
        item.base_line_id = item.id;
        item.id = '';
        item.quantity = 1;
      });
      this.model.remarks = 'Based on Sales ' + type + ' ' + item_id + '.\n';
      this.model.items.push({
        id: '',
        item_no: '',
        quantity: '',
        unit_price: '',
        cog_distr_rule: '',
        discount: 0.0,
        distr_rule: '',
        tax_code: '',
        total: '',
        uom_code: '',
        enquiry_quantity: '',
        remarks: '',
        cost_center_id: '',
      });

      console.log('Final items:', this.model);
    });
  }

  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list.find((uom) => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {
    const uom = this.item_list.find((item) => item.id == item_id);
    return uom ? uom.name : '';
  }
  getStatus(status: any): string {
    const uom = this.status_list.find((item) => item.id == status);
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
        break;
      case 'cancel':
        // Handle delete action
        this.modalService.cancelEntry(
          this,
          'salesquotation',
          this.model.id,
          (updatedList) => {
            this.masterService.setSquoteDataList(updatedList);
          },
        );

        break;
      case 'close':
        this.modalService.closeEntry(
          this,
          'salesquotation',
          this.model.id,
          (updatedList) => {
            this.masterService.setSquoteDataList(updatedList);
          },
        );
        break;
      case 'viewReport':
        // Handle delete action
        this.viewReport();
        break;
      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap(
          'sales_quotation',
          this.model.id,
          'sales',
        );
        break;
      // Add more cases as needed
    }
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap(
      'sales_quotation',
      this.model.id,
      'sales',
    );
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
  }

  findRecord() {
    this.title = 'View Sales Quotation';
    this.isReadOnly = false;
    this.iconButtonService.findRecord(
      this.findNo,
      this.iconButtonService.model,
      'salesquotation',
    );
  }

  addNewRecord() {
    this.title = 'View Sales Quotation';
    this.title = 'Add Sales Quotation';
    this.iconButtonService.addNewRecord('salesquotation');
  }

  previousRecord() {
    this.title = 'View Sales Quotation';
    this.iconButtonService.previousRecord(this.findNo, 'salesquotation');
  }

  nextRecord() {
    this.title = 'View Sales Quotation';
    this.iconButtonService.nextRecord(this.findNo, 'salesquotation');
  }

  firstRecord() {
    this.title = 'View Sales Quotation';
    this.iconButtonService.firstRecord('salesquotation');
  }

  async lastRecord() {
    this.title = 'View Sales Quotation';
    await this.iconButtonService.lastRecord(this.findNo, 'salesquotation');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'salesquotation');
  }

  async duplicateRecord() {
    this.title = 'Add Sales Quotation';
    await this.iconButtonService.duplicateRecord('salesquotation', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'salesquotation');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/sales-quotation');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(
      event,
      this.findNo,
      'salesquotation',
    );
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

  markUnsavedChanges() {
    this.unsavedChanges = true;
  }

  // Implementation of canDeactivate method
  canDeactivate(): boolean {
    if (this.unsavedChanges) {
      return confirm(
        'You have unsaved changes! Are you sure you want to leave?',
      );
    }
    return true;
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
  // ── ADD THESE TWO METHODS ──────────────────────────────────
  getLineStatusText(item: any): string {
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

  getOpenQty(item: any): number {
    if (!item || !item.item_id) return null;

    if (item.remaining_qty !== null && item.remaining_qty !== undefined && item.remaining_qty !== '') {
      return parseFloat(item.remaining_qty);
    }
    return parseFloat(item.quantity) || 0;
  }
  // ────────────────────────────────────────────────────────────

  getCompanyDisplayName(branchId: any): string {
    if (!branchId) return '';

    // Only try to get company name if data is loaded
    if (!this.isDataLoaded) {
      return '';
    }

    // First try: Check if company_list has data
    if (this.company_list && this.company_list.length > 0) {
      // Try to find company by branch_id (if branch_id matches company_id)
      const company = this.company_list.find((x: any) => x.id == branchId);
      if (company) {
        return company.name || company.company_name || '';
      }
    }

    // Second try: Check if model has BranchName
    if (this.model.BranchName && this.model.BranchName !== 'TE') {
      return this.model.BranchName;
    }

    // Third try: Check if model has company data
    if (this.model.company && this.model.company.company_name) {
      return this.model.company.company_name;
    }

    // Fourth try: Hardcoded mapping for your known companies
    const companyMap: { [key: string]: string } = {
      '2': 'TRINETHRAN ENTERPRISES',
      '1': 'ENERGY FITNESS AND SPORTS'
    };

    if (companyMap[branchId]) {
      return companyMap[branchId];
    }

    // Final fallback: Return the branch ID or empty
    return '';
  }

  getBranchDisplayName(branchId: any): string {
    if (!branchId) return '';

    const branch = this.branchshowroom_list?.find((x: any) => x.id == branchId);

    return branch?.name || branch?.branch_name || branch?.showroom_name || '';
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
  get activeItems() {
    if (!this.model?.items) return [];
    return this.model.items.filter((item: any) => item.is_deleted !== 1 && item.is_deleted !== true);
  }

  isDealerCustomer: boolean = false;

  isItemBelowList(item: any): boolean {
    if (!item || !item.item_id || item.item_id === '' || item.is_deleted) return false;
    const soldPrice = parseFloat(item.sold_price) || (item.quantity > 0 ? (parseFloat(item.total_after_discount) || 0) / parseFloat(item.quantity) : 0);
    const listPrice = this.getItemListPrice(item);
    return listPrice > 0 && soldPrice < listPrice;
  }

  getItemListPrice(item: any): number {
    if (!item) return 0;
    return this.isDealerCustomer
      ? (parseFloat(item.dealer_price) || 0)
      : (parseFloat(item.selling_price) || 0);
  }

  getBelowListPriceCount(): number {
    return (this.activeItems || []).filter((item: any) => this.isItemBelowList(item)).length;
  }
}