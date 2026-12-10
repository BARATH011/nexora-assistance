import { Component, ElementRef, EventEmitter, Input, Output, OnInit, OnChanges, QueryList, ViewChild, ViewChildren, SimpleChanges } from '@angular/core';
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
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { FindreceiptComponent } from '../../goodsreceipt/findreceipt/findreceipt.component';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';
import { ExchangeRateService } from 'src/app/_services/exchange-rate.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { FindCostProfitCenterComponent } from 'src/app/masters/cost-profit-centers/find-cost-profit-center/find-cost-profit-center.component';
import { AddPurchaseReasonComponent } from 'src/app/masters/purchase-reason/add-purchase-reason/add-purchase-reason.component';

import { ContextmenuService } from 'src/app/_services/contextmenu.service';

@Component({
  selector: 'purchase-addreturn',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './addreturn.component.html',
  styleUrl: './addreturn.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddreturnComponent implements OnInit, OnChanges {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions = [
    // { label: 'Edit', action: 'edit' },
    { label: 'Relationship-Map', action: "openRelationshipMap" },
    //  { label: 'Serial Number Transcations Report', action: 'serialno_transcation' },
    //  { label: 'Batch Number Transcations Report', action: 'batchno_transcation' },
    { label: 'Delete', action: 'delete' }
  ];

  contextMainMenuOptions = [
    { label: 'Relationship-Map', action: "openRelationshipMap" },
    { label: 'Cancel', action: 'cancel' }
    //  { label: 'Delete', action: 'delete' }
  ];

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
  private exchangeRateRequestId = 0;
  private exchangeRateInFlightKey: string | null = null;
 itemsToDelete: any[] = [];

  fileUrl = DattaConfig.fileUrl;
  types = "purchase_return";
  // title: any = "Add Goods Return";
  model: any = {
    id: '',
    status: 'Open',
    buyer: { last_name: '', first_name: '' },
    owner: { last_name: '', first_name: '' },
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: ''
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
  reason_list: any;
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
  warehouse_list: any;
  dateError: string = '';
  is_disabled: boolean = false;
  userbranch_list: any;
  default_branch_id: any;
  default_tax_code: string;
  login_user: any;
  currency_type_list: any = ['BP Currency', 'Local Currency'];
  bp_currency_id: any;
  currency_list: any;
  cost_heads_list: any = [];
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: WarehousesComponent,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private loadingService: LoadingService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private alertService: AlertService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
    private exchangeRateService: ExchangeRateService,
        private contextMenuService: ContextmenuService,

  ) {
    this.default_tax_code = this.tabService.getDefaultTaxCode('purchase') || '';
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
  }


  ngOnInit() {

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
    this.itemId != 0 ? this.setupEditMode(this.itemId) : this.setupAddMode();
  }

  setupAddMode() {

    this.title = "Add Goods Return";
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;

    this.model = {
      id: '',
      status: 'Open',
      currency_type: 'BP Currency',
      sales_emp_id: this.login_user.id,
      buyer: this.login_user || { last_name: '', first_name: '' },
      owner: { last_name: '', first_name: '' },
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: ''
      }],
      branch_id: this.default_branch_id,
    };
    let return_date = this.current_date.toISOString().slice(0, 10);
    this.model.return_date = return_date;
    this.model.valid_until = this.addOneMonth(this.current_date);
    this.model.posting_date = return_date;
    this.contextMenuOptions = [];
    this.contextMainMenuOptions = [];
  }

  setupEditMode(itemId) {
    this.title = "Edit Goods Return";
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(this.itemId);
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
        this.masterService.getPurchaseReasonDataList().subscribe(dataList => {
      this.reason_list = dataList;
    });
    this.warehouseService.getPaymenttermList().subscribe(dataList => {

      this.payment_terms_list = dataList;
    });
  }



  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        id: '',
        item_id: '',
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


  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    //console.log('items:', this.model.items);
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
    } else if (field == "discount") {

      this.validateDiscount(this.model.items[index]);
    }
  }

  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  validateDiscount(item: any) {
    this.modalService.validateDiscount(this, item);

  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list.find(item => item.id == code);
    return uom ? uom.rate_percentage : '';
  }



  onchangeTaxcode(value: any, index: number, field: string) {
    //console.log('items:', value);
    this.model.items[index]['tax_rate'] = this.getTaxRate(value);

    //console.log('items:', value);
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
    this.modalService.updateGrandTotal(this);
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
    //console.log("dataModel:", dataModel)
    let itemId = dataModel.id;

    const itemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
      return;
    }

    const unitpriceData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.unit_price !== '' && existingItem.unit_price !== 0);

    if (unitpriceData.length == 0) {
      this.alertService.showAlert("Warning!", `Unit Price is required`, "warning");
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
    this.apiService.get('purchasereturn/getNextItem')
      .subscribe(
        data => {
          this.model.return_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('purchasereturn/' + item_id)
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
                this.initializeContextMenus()

        }
      );
  }

    initializeContextMenus() {

    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_return', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('purchase_return', this.model);
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.sales_emp_list = dataList?.sales_emp_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.reason_list = dataList?.reason_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.userbranch_list = dataList?.userbranch_list;
          this.currency_list = dataList?.currency_list;
          this.cost_heads_list = dataList?.cost_heads_list;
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

    this.apiService.post('purchasereturn/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPreturnDataList(data.data);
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
  //   this.apiService.post('purchasereturn/update/' + itemId, model)
  //     .subscribe(
  //       data => {
  //         if (data.status == "success") {
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setPreturnDataList(data.data);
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

    this.apiService.post('purchasereturn/update/' + itemId, updateData)
        .subscribe({
            next: (data) => {
                if (data.status == "success") {

                    this.model.items = this.model.items.filter(item =>
                        !item.is_deleted || !this.itemsToDelete.includes(item.id)
                    );


                    this.itemsToDelete = [];

                    this.toastr.success(data.message, 'Success');
                    this.masterService.setPreturnDataList(data.data);
                    this.back();
                } else {
                    this.toastr.error(data.message, 'Error');
                }
            },
            error: (error) => {
                console.error('Error updating purchase return:', error);
            },
            complete: () => {
                this.loadingService.hide();
            }
        });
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
      openAddPurchaseReasonModal(): void {
      const modalOptions: NgbModalOptions = {
        // backdrop: 'static',
        keyboard: false
      };

      const modalRef = this.mService.open(AddPurchaseReasonComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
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
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);

              console.log("🔄 Vendor selected:", item.name);
        console.log("Vendor tax_applicable:", item.tax_applicable);

        // Store previous tax_applicable
        const previousTaxApplicable = this.model.tax_applicable;

        this.model.vendor = item;
        this.model.vendor_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.model.currency_id = item.currency_id;
        this.bp_currency_id = item.currency_id;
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

        this.getExchangeRate();
        // this.lead_time = item.lead_time;
        this.modalService.resetItems(this);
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
    else if (type == "owner" || type == "buyer") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (type == "owner") {
          this.model.owner = item;
          this.model.owner_id = item.id;
        }
        else if (type == "buyer") {
          this.model.buyer = item;
          this.model.sales_emp_id = item.id;
        }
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
      // this.modalService.selectMultipleItems(this);

          console.log("Opening items modal with current tax_applicable:", this.model.tax_applicable);

    // ✅ First, make sure existing items are updated with current tax_applicable
    this.updateExistingItemsTaxCode();

    // Then open modal for new items
    this.modalService.selectMultipleItems(this, 3, '', this.model.tax_applicable);



      // modalOptions = {
      //   // backdrop: 'static',
      //   keyboard: false,
      //   size: 'lg'
      // };
      // modalRef = this.mService.open(FinditemComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 3; //purchase item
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
        //console.log('item:', item);

        this.getFindItemData(item, 'quotation')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "orders") {
      modalRef = this.mService.open(FindorderComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        //console.log('item:', item);

        this.getFindItemData(item, 'orders')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "receipt") {
      modalRef = this.mService.open(FindreceiptComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        //console.log('item:', item);

        this.getFindItemData(item, 'receipt')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
      });
    }
    else if (type == "freight_charges") {
      //console.log("this.model.freight_charges:", this.model.freight_charges)
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        //console.log('freight charges:', item);
        this.model.freight_charges = item;

        let freight_amount = this.model.freight_charges.reduce((sum, item) => {
          const itemTotal = parseFloat(item.net_amount) || 0;
          //console.log(`Item total: ${itemTotal}`);
          return sum + itemTotal;
        }, 0);

        this.model.freight = freight_amount;
        this.updateGrandTotal();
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
    //this.router.navigateByUrl('purchase/return');
    this.tabService.back('purchase/return', this.tabId);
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
    else if (type == "receipt") {
      url = 'purchasereceipt';
    }

    this.apiService.post(url, item_id)
      .subscribe(
        data => {
          let res = data.data;
          let parent = data.parentData;
          let id = res.id;
          console.log("remarks:", res);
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
            if (type == "orders") {
              item.base_type = "Orders";
              item.base_id = item.order_id;
            }
            else if (type == "receipt") {
              item.base_type = "Receipt";
              item.base_id = item.receipt_id;
            }

            item.base_line_id = item.id;
            item.id = '';
            item.quantity = 1;
          });
          //this.model.items.forEach(item =>  item.quantity = 1);
          this.model.remarks = "Against Purchase " + type + " " + parent.receipt_no + ".\n" + parent.remarks;
          this.model.items.push({
            id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
            discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', quotation_quantity: ''
          });
          this.updateGrandTotal();
          //console.log("Final items:", this.model);
        }
      );
  }

  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list?.find(uom => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {
    const uom = this.item_list?.find(item => item.id == item_id);
    return uom ? uom.name : '';
  }
  getStatus(status: any): string {

    const uom = this.status_list?.find(item => item.id == status);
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
      // Remove the item from the array using splice
      this.model.items.splice(index, 1);
      // Ensure change detection picks up the change
      this.model.items = [...this.model.items];
    } else {
      this.apiService.get('purchasereturn/deleteItem/' + item_id)
        .subscribe(
          data => {
            // Optionally handle successful deletion here
            //console.log('Item successfully deleted:', data);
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


   restoreItem(item: any): void {
    item.is_deleted = false;
    const index = this.itemsToDelete.indexOf(item.id);
    if (index > -1) {
      this.itemsToDelete.splice(index, 1);
    }
  }
 openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("sales_invoice", this.model.id, "sales");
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
 //   delete: (item) => this.delete(item),

      cancel: (item) => this.cancelAdvance(item),
  close: (item) => this.closeAdvance(item)
    // Add more actions here
  };

 onOptionSelected(data: any): void {
  const option = data.option;
  const item = data.item;

  console.log('Option selected item:', item);
  //alert('Action clicked: ' + option.action); // ✅ DEBUG (remove later)

  const action = this.actionMap[option.action];

  if (action) {
    action(item);
  } else {
    console.error(`Action '${option.action}' is not defined in the action map`);
  }
}

cancelAdvance(item: any) {

  const item_id = this.model.return_no;

  //alert(this.model.return_no)

  if (!item_id) {
    alert('Document number not found');
    return;
  }

  if (!confirm('Are you sure you want to cancel this Advance?')) {
    return;
  }

this.apiService.get('purchasereturn/cancel/' + item_id)
    .subscribe({
      next: () => {
        alert('Advance cancelled successfully');
        item.status = 'Cancelled';
      },
      error: err => {
        console.error(err);
        alert('Cancel failed');
      }
    });
}

closeAdvance(item: any) {
  const item_id = this.model.return_no;

  if (!item_id) {
    alert('Document number not found');
    return;
  }

  if (!confirm('Are you sure you want to close this Advance?')) {
    return;
  }

  this.apiService.get('purchasereturn/close/' + item_id)
    .subscribe({
      next: () => {
        alert('Advance closed successfully');
        item.status = 'Closed';
      },
      error: err => {
        console.error('Close failed', err);
        alert('Failed to close advance');
      }
    });
}



  findRecord() {
    this.title = "View Purchase Return";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchasereturn');
  }

  addNewRecord() {
    this.title = "View Purchase Return";
    this.title = "Add Purchase Return";
    this.iconButtonService.addNewRecord('purchasereturn', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Purchase Return";
    this.iconButtonService.previousRecord(this.model.id, 'purchasereturn');
  }

  nextRecord() {
    this.title = "View Purchase Return";
    this.iconButtonService.nextRecord(this.model.id, 'purchasereturn');
  }

  firstRecord() {
    this.title = "View Purchase Return";
    this.iconButtonService.firstRecord('purchasereturn', this.model.id);
  }

  async lastRecord() {
    this.title = "View Purchase Return";
    await this.iconButtonService.lastRecord(this.model.id, 'purchasereturn');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchasereturn');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Return";
    await this.iconButtonService.duplicateRecord('purchasereturn', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecordPurchaseReturn(this.model, 'purchasereturn');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
    this.iconButtonService.downloadPdf(this.model, 'purchase_return');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchasereturn');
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
    //console.log('Updated Attachments List:', this.model.attachments_list);
  }

  checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    // If an alert is already visible, return early to avoid recursion
    if (item.quantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => {
          input.focus(); // Focus the input element after dismissing the alert
        });
    }
    else {

      if (item.quantity > item.order_quantity) {
        this.alertService.showAlert('Warning', 'Quantity should not greater than open Quantity.', 'info')
          .then(() => {
            input.focus(); // Focus the input element after dismissing the alert
          });
        return;
      }
    }
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }

  viewDocument(journal_id: any) {
    this.modalService.viewDocument('Journal Entry', journal_id);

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
  getDefaultCurrencyId(): number | null {
    try {
      const localCurrencyStr = localStorage.getItem('localCurrency');
      if (localCurrencyStr) {
        const localCurrency = JSON.parse(localCurrencyStr);
        return localCurrency.id;
      }
    } catch (e) {
      console.error('Error parsing localCurrency:', e);
    }
    return null;
  }
  

  // getExchangeRate() {

  //   this.exchangeRateService.getConvertRate(this.model.currency_id, this.model.return_date)
  //     .subscribe(exchange_rate => {
  //       this.model.exchange_rate = exchange_rate;
  //     });
  // }
  getExchangeRate() {
    const requestKey = `${this.model.currency_id}_${this.model.return_date}`;
    if (this.exchangeRateInFlightKey === requestKey) return; // a lookup for this exact currency+date is already running

    const localCurrencyId = this.getDefaultCurrencyId();
    if (this.model.currency_id && localCurrencyId && +this.model.currency_id === +localCurrencyId) {
        this.model.exchange_rate = 1;
        return;
    }

    this.exchangeRateInFlightKey = requestKey;
    const requestId = ++this.exchangeRateRequestId;

    this.exchangeRateService.getConvertRate(
      this.model.currency_id,
      this.model.return_date,
      () => {
        this.exchangeRateInFlightKey = null;
        this.getExchangeRate(); // re-fetch once a new rate is saved via the "Add Exchange Rate" modal
      }
    ).subscribe({
        next: (exchange_rate) => {
          this.exchangeRateInFlightKey = null;
          if (requestId !== this.exchangeRateRequestId) return;
          this.model.exchange_rate = exchange_rate;
        },
        error: () => {
          this.exchangeRateInFlightKey = null;
        }
      });
  }
  onCurrencyChange(currencyId: number) {
    if (currencyId && this.model.return_date) {
      this.getExchangeRate();
    }
  }
  

  changeCurrencyType(currency_type: any) {
    let currency_id = 0;
    if (currency_type == "BP Currency") {
      currency_id = this.bp_currency_id;

    }
    else if (currency_type == "Local Currency") {
      let local_currency = this.userService.getLocalCurrency();
      currency_id = local_currency.id;
    }
    this.model.currency_id = currency_id;
  }

  openCostProfitModal(type: string, cost_head_id: any, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "cost_profit_center") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindCostProfitCenterComponent, modalOptions);
      modalRef.componentInstance.cost_head_id = cost_head_id;
      modalRef.componentInstance.method_type = 'costprofit_distribution';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index][this.getCostHeadKey(cost_head_id)] = item.id
        this.model.items[index][this.getCostHeadCode(cost_head_id)] = item.code;
        this.model.items[index][this.getCostHeadType(cost_head_id)] = item.type;
        // this.model.items[index][this.getCostHeadKey(cost_head_id)].name = item.name;
        modalRef.close();
      });


    }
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
      if (!this.model.return_date) {
        console.warn('Document Date is not set');
        return;
      }
      baseDate = new Date(this.model.return_date);
      break;

    case 'Posting Date':
      if (!this.model.posting_date) {
        console.warn('Posting Date is not set');
        baseDate = this.model.return_date ? new Date(this.model.return_date) : new Date();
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
  if (this.model.currency_id && this.model.return_date) this.getExchangeRate();
}

}

