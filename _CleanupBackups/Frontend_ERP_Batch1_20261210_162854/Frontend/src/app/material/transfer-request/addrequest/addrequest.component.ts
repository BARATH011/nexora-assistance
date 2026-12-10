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
import { FinduserComponent } from 'src/app/masters/users/finduser/finduser.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { AlertService } from 'src/app/_services/alert.service';
import { Subscription } from 'rxjs';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { UserAccessService } from 'src/app/_services/user-access.service';

@Component({
  selector: 'app-addrequest',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addrequest.component.html',
  styleUrl: './addrequest.component.scss'
})
export class AddrequestComponent {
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
  types = "material_transfer_request";
  // title: any = "Add Material Transfer Request";
  model: any = {
    status: 'Open', vendor_id: '',
    journal_remarks: 'Material Transfer Request -',
    items: [{
      id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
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
  price_list: any;
  is_disabled: boolean = false;
  disable_flg: boolean;
  btn_disable: boolean;

  public userPermissions: any = {};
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
    private userAccessService: UserAccessService,
    private tabService: TabService,
  ) { }

  ngOnInit() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    // this.title = this.userPermissions.title;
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
        this.btn_disable = this.model.status !== "Open";
        this.disable_flg = this.model.status !== "Open";;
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
    this.disable_flg = false;
    this.is_disabled = false;
    this.btnName = "Save";
    // this.title = "Add Material Transfer Request";
    this.btnName = "Save";
    this.getNextItem();
    this.model = {
      status: 'Open', vendor_id: '',
      journal_remarks: 'Material Transfer Request -',
      items: [{
        id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
        discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: ''
      }]
    };
    let request_date = this.current_date.toISOString().slice(0, 10);
    this.model.request_date = request_date;
    this.model.document_date = request_date;
    this.model.due_date = this.addOneMonth(this.current_date);

  }

  setupEditMode(itemId) {
    this.disable_flg = true;
    // this.title = "Edit Material Transfer Request";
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

    const itemsData = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

    if (itemsData.length == 0) {
      this.alertService.showAlert("Warning!", `Item should not be left empty.`, "warning");
      return;
    }

    const invalidItems = this.model.items.filter(item => {

      return item.item_id !== '' && !item.quantity;
    });

    if (invalidItems.length > 0) {

      this.alertService.showAlert("Warning!", `Quantity is required.111`, "warning");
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
    this.apiService.get('materialtransferrequest/getNextItem')
      .subscribe(
        data => {
          this.model.request_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('materialtransferrequest/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
          this.addInput('');
        }
      );
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.price_list = dataList?.price_list;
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

    this.apiService.post('materialtransferrequest/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.model.items = [{ id: '', item_no: '' }];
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
    this.apiService.post('materialtransferrequest/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.model.items = [{ id: '', item_no: '' }];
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
    console.log("type:", type)
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.vendor = item;
        this.model.vendor_id = item.id;
        this.model.name = item.name;
        this.model.journal_remarks = "Material Transfer Request - " + item.code;
        // this.contact_person_list = item.contactPersons;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    // else if(type =="vendor")
    //   {
    //     const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    //     modalRef.componentInstance.modalRef = modalRef;
    //     modalRef.componentInstance.partner_type = "Vendor";
    //     modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
    //       // Check if warehouse with the same id already exists in selected_whse
    //       this.model.items[index].vendor_id = item.id;
    //       this.model.items[index].vendor = item;
    //       this.model.name = item.name ;
    //       this.setDefaultContactPerson();
    //       modalRef.close();
    //     });
    //   }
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
    else if (type == "from_warehouse" || type == "to_warehouse" || type == "from_warehouse_item" || type == "to_warehouse_item") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindwhseComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        if (type == "from_warehouse") {
          this.model.from_warehouse = item;
          this.model.from_warehouse.name = item.warehouse_code + " - " + item.warehouse_name;
          this.model.from_warehouse_id = item.id;
          this.alertService.showConfirm('Are you sure?', 'Do you want update the "From Warehouse" value for existing lines with this new value?')
            .then((result) => {
              if (result.isConfirmed) {
                this.model.items.forEach(item => {
                  item.from_warehouse = this.model.from_warehouse;
                  item.from_warehouse_id = this.model.from_warehouse_id;

                });

              } else if (result.isDismissed) {
                // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
              }
            });
        }
        else if (type == "to_warehouse") {
          this.model.to_warehouse = item;
          this.model.to_warehouse.name = item.warehouse_code + " - " + item.warehouse_name;
          this.model.to_warehouse_id = item.id;
          this.alertService.showConfirm('Are you sure?', 'Do you want update the "To Warehouse" value for existing lines with this new value?')
            .then((result) => {
              if (result.isConfirmed) {
                this.model.items.forEach(item => {

                  item.to_warehouse = this.model.to_warehouse;
                  item.to_warehouse_id = this.model.to_warehouse_id;
                });

              } else if (result.isDismissed) {
                // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
              }
            });
        }
        else if (type == "from_warehouse_item") {
          this.model.items[index].from_warehouse = item;
          this.model.items[index].from_warehouse.name = item.warehouse_code + " - " + item.warehouse_name;
          this.model.items[index].from_warehouse_id = item.id;
        }
        else if (type == "to_warehouse_item") {
          this.model.items[index].to_warehouse = item;
          this.model.items[index].to_warehouse.name = item.warehouse_code + " - " + item.warehouse_name;
          this.model.items[index].to_warehouse_id = item.id;
        }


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
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);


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
              //required_date: this.current_date.toISOString().slice(0, 10),
              //commitment_date: this.addNoOfDays(this.model.document_date, this.lead_time),
              from_warehouse: this.model.from_warehouse,
              from_warehouse_id: this.model.from_warehouse_id,
              to_warehouse: this.model.to_warehouse,
              to_warehouse_id: this.model.to_warehouse_id,

              unit_price: item.unit_price,
              uom_code: item.uom_group_id, //item master sales tab - s_item_per_unit
              tax_code: item.p_tax_group_id,
              cost_center_id: item.cost_center_id,
              item_cost: item.item_cost,
              stock_available: item.stock_available,
              bp_project: this.model.bp_project,
              bp_project_id: this.model.bp_project_id,
              discount: 0.00,
              remarks: ''
            }
            item_new['total'] = this.calculateTotal(item_new);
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
        // this.model.items[index].item_no = item.item_no;
        // this.model.items[index].item_id = item.id;
        // // this.model.items[index].name = item.name;
        // this.model.items[index].from_warehouse = this.model.from_warehouse;
        // this.model.items[index].from_warehouse_id = this.model.from_warehouse_id;
        // this.model.items[index].to_warehouse = this.model.to_warehouse;
        // this.model.items[index].to_warehouse_id = this.model.to_warehouse_id;

        // this.model.items[index].quantity = 1;
        // this.model.items[index].uom_code = item.uom_group_id;
        // this.model.items[index].unit_price = item.unit_price;

        // this.model.items[index].bp_project = this.model.bp_project;
        // this.model.items[index].bp_project_id = this.model.bp_project_id;

        // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
        // console.log("this.model:", this.model);
        // this.updateGrandTotal();
        // this.addInput('');
        // modalRef.close();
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
    const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
  }
  back() {
    //this.router.navigateByUrl('material/transfer-request');
    this.tabService.back('material/transfer-request', this.tabId);
  }

  deleteItem(item: any, index: number): void {
    const item_id = item.id;

    if (item_id === "" || item_id === null || item_id === undefined) {
      // Remove the item from the array using splice
      this.model.items.splice(index, 1);
      // Ensure change detection picks up the change
      this.model.items = [...this.model.items];
    } else {
      this.apiService.get('materialtransferrequest/deleteItem/' + item_id)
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
  findRecord() {
    this.title = "View Material Transfer Request";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'materialtransferrequest');
  }

  addNewRecord() {
    this.title = "View Material Transfer Request";
    this.title = "Add Material Transfer Request";
    this.iconButtonService.addNewRecord('materialtransferrequest', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Material Transfer Request";
    this.iconButtonService.previousRecord(this.model.id, 'materialtransferrequest');
  }

  nextRecord() {
    this.title = "View Material Transfer Request";
    this.iconButtonService.nextRecord(this.model.id, 'materialtransferrequest');
  }

  firstRecord() {
    this.title = "View Material Transfer Request";
    this.iconButtonService.firstRecord('materialtransferrequest', this.model.id);
  }

  async lastRecord() {
    this.title = "View Material Transfer Request";
    await this.iconButtonService.lastRecord(this.model.id, 'materialtransferrequest');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'materialtransferrequest');
  }

  async duplicateRecord() {
    this.title = "Add Material Transfer Request";
    await this.iconButtonService.duplicateRecord('materialtransferrequest', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'materialtransferrequest');
  }

//     excelRecord() {
//   // Pass everything that might be needed
//   const excelContext = {
//     model: this.model,
//     uomList: this.uom_group_list,
//     contactPersons: this.model.vendor?.contactPersons || []
//   };

//   this.iconButtonService.excelRecordMaterialTransfer(excelContext, 'materialtransferrequest');
// }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'materialtransferrequest');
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

  preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }


  changeIssuetype(issue_type: any) {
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
}

