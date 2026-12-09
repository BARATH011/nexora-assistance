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
import { FinduserComponent } from 'src/app/masters/users/finduser/finduser.component';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { DecimalPipe } from '@angular/common';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

@Component({
  selector: 'purchase-addrequest',

  templateUrl: './addrequest.component.html',
  styleUrl: './addrequest.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddrequestComponent {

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

  fileUrl = DattaConfig.fileUrl;
  types = "purchase_request";
  // title: any = "Add Purchase Request";
  model: any = {
    id: '',
    status: 'Open', requester_type: 'User',
    owner: { last_name: '', first_name: '' },
    items: [{
      id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: ''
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
  cost_center_list: any = [];
  uom_group_list: any = [];
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
  cost_center_id = 3;
  grandTotal: any;
  item_list: any;
  tax_group_list: any;
  branch_list: any;
  department_list: any;
  warehouse_list: any;
  is_disabled: boolean = false;
  userbranch_list: any;
  default_branch_id: any;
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
    public alertService: AlertService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.default_tax_code = this.tabService.getDefaultTaxCode('purchase') || '';
  }

  ngOnInit() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        if (this.model.status != "Open") {
          this.is_disabled = true;
        }
        else {
          this.is_disabled = false;
        }
      }
    });
    this.route.params.subscribe(params => {

      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }
      this.getDropdownData();
      console.log("branchId:", params);
      if (this.id == "") {
        // this.title = "Add Purchase Request";
        this.btnName = "Save";
        this.getNextItem();
        this.editMode = true;
        this.model.branch_id = this.default_branch_id;
        let request_date = this.current_date.toISOString().slice(0, 10);
        this.model.request_date = request_date;
        this.model.valid_until = this.addOneMonth(this.current_date);
        this.model.posting_date = request_date;
      }
      else {
        // this.title = "Edit Purchase Request";
        this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.id);
        // setTimeout(() => {
        //   this.selectCountry(this.model.country_id);
        // }, 2000);
      }
    });

    this.warehouseService.getLocationList().subscribe(dataList => {
      this.location_list = dataList;
    });
    this.warehouseService.getStateList().subscribe(dataList => {
      this.state_list = dataList;
    });
    this.warehouseService.getSalesempList().subscribe(dataList => {
      this.sales_emp_list = dataList;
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
  checkItemTypes(item: any): void {

    if (typeof item === 'string') {
      console.log('item_no is a string');
    }

    if (typeof item === 'number') {
      console.log('quantity is a number:', item);
    }


  }
  getUOMName(uom_code: any): string {
    const uom = this.uom_group_list.find(uom => uom.id == uom_code);
    return uom ? uom.name : '';
  }

  getItemName(item_id: any): string {
    if (!item_id) {
      return '';
    }
    if (!this.item_list || this.item_list.length === 0) {
      return 'Item list is empty';
    }
    const uom = this.item_list.find(item => item.id === item_id);
    return uom ? uom.name : 'Item not found';
  }

  onInputChange(event: any, index: number, field: string) {
    this.model.items[index][field] = event.target.value;

    console.log('items:', this.model.items);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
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
    this.modalService.updateGrandTotal(this);
    // let sub_total = this.model.items.reduce((sum, item) => {
    //   const itemTotal = parseFloat(item.total) || 0;
    //   console.log(`Item total: ${itemTotal}`);
    //   return sum + itemTotal;
    // }, 0);
    // console.log(this.model);

    // let tax_amount = this.model.items.reduce((sum, item) => {
    //   const taxTotal = parseFloat(item.tax_amount) || 0;
    //   console.log(`Item total: ${taxTotal}`);
    //   return sum + taxTotal;
    // }, 0);


    // let round_off = parseFloat(this.model.round_off) || 0;
    // let discount_percent = parseFloat(this.model.discount_percent) || 0;
    // let discount = sub_total * (discount_percent / 100);
    // let grandTotal = sub_total - discount + tax_amount - round_off;
    // this.model.sub_total = this.formatNumber(sub_total);
    // this.model.tax = this.formatNumber(tax_amount);
    // this.model.discount = this.formatNumber(discount);
    // this.model.total = this.formatNumber(grandTotal);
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


    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  getNextItem() {
    this.apiService.get('purchaserequest/getNextItem')
      .subscribe(
        data => {
          this.model.request_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('purchaserequest/' + item_id)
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
            if (this.model.payment_term_id) {
          this.calculateDueDate();
        }
          this.model.items.push({
            id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
            discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: ''
          });
        }
      );
  }

  getDropdownData() {
    this.apiService.get('purchaserequest/getDropdownData')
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
          this.branch_list = dataList?.branch_list;
          this.department_list = dataList?.department_list;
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

  saveItem(model: any) {

    this.apiService.post('purchaserequest/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPrequestDataList(data.data);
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
    this.apiService.post('purchaserequest/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setPrequestDataList(data.data);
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

  openAddModal(type: string, index: any = ''): void {
    console.log("type:", type)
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
        this.model.requester = item;
        this.model.requester_id = item.id;
        this.model.name = item.name;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        this.model.items[index].vendor_id = item.id;
        this.model.items[index].vendor = item;

        modalRef.close();
      });
    }
    else if (type == "User") {
      const modalRef = this.mService.open(FinduserComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "User";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.requester = item;
        this.model.requester_id = item.id;
        this.model.name = item.name;
        this.model.department_id = item.department_id;
        this.model.branch_id = item.branch_id;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        //this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "Employee") {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Employee";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.requester = item;
        this.model.requester_id = item.id;
        this.model.name = item.first_name + "," + item.last_name;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        // this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "payment_terms") {
      const modalRef = this.mService.open(AddpaytermsComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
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
      modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        // this.model.items[index].name = item.name;
        this.model.items[index].vendor_id = item.p_prefered_vendor_id;
        this.model.items[index].vendor = item.prefered_vendor;
        this.model.items[index].tax_code = item.p_tax_group_id;
        this.model.items[index].quantity = 1;
        this.model.items[index].uom_code = item.uom_group_id;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].discount = 0.00;
        //this.model.items[index].item_no = item.item_no;
        this.model.items[index].total = this.calculateTotal(this.model.items[index]);
        console.log("this.model:", this.model);
        this.updateGrandTotal();
        this.addInput('');
        modalRef.close();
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
    //this.router.navigateByUrl('purchase/request');
    this.tabService.back('purchase/request', this.tabId);
  }

  deleteItem(item: any, index: number): void {
    const item_id = item.id;

    if (item_id === "" || item_id === null || item_id === undefined) {
      // Remove the item from the array using splice
      this.model.items.splice(index, 1);
      // Ensure change detection picks up the change
      this.model.items = [...this.model.items];
    } else {
      this.apiService.get('purchaserequest/deleteItem/' + item_id)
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
        this.modalService.cancelEntry(this, "purchaserequest", this.model.id);
        break;
      case 'openRelationshipMap':
        // Handle openRelationshipMap action
        this.modalService.openRelationshipMap("purchase_indent", this.model.id, "purchase");
        break;
      // Add more cases as needed
    }
  }

  findRecord() {
    this.title = "View Purchase Request";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'purchaserequest');
  }

  addNewRecord() {
    this.title = "View Purchase Request";
    this.title = "Add Purchase Request";
    this.iconButtonService.addNewRecord('purchaserequest', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Purchase Request";
    this.iconButtonService.previousRecord(this.model.id, 'purchaserequest');
  }

  nextRecord() {
    this.title = "View Purchase Request";
    this.iconButtonService.nextRecord(this.model.id, 'purchaserequest');
  }

  firstRecord() {
    this.title = "View Purchase Request";
    this.iconButtonService.firstRecord('purchaserequest', this.model.id);
  }

  async lastRecord() {
    this.title = "View Purchase Request";
    await this.iconButtonService.lastRecord(this.model.id, 'purchaserequest');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'purchaserequest');
  }

  async duplicateRecord() {
    this.title = "Add Purchase Request";
    await this.iconButtonService.duplicateRecord('purchaserequest', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'purchaserequest');
  }

  viewReport() {
    //this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'purchaserequest');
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

  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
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
