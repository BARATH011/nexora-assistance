import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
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
import { FindrequestComponent } from '../../transfer-request/findrequest/findrequest.component';
import { Observable, Subscription, forkJoin, of } from 'rxjs';
import { catchError, shareReplay } from 'rxjs/operators';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { ViewItemComponent } from 'src/app/masters/items/view-item/view-item.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { SapMultiPasteData } from 'src/app/_directive/sap-multi-paste.directive';
import * as XLSX from 'xlsx';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';

@Component({
  selector: 'app-addtransfer',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addtransfer.component.html',
  styleUrl: './addtransfer.component.scss'
})
export class AddtransferComponent {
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
  types = "material_transfer";
  // title: any = "Add Material Transfer";
  model: any = {
    status: 'Open', vendor_id: '',
    journal_remarks: 'Material Transfer -',
    items: [{
      id: '', item_id:'', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', base_type:''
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
  chartaccount_list: any = [];
  price_list: any;
  is_disabled: boolean = false;
  private dropdownLoaded: boolean = false;
  private dropdownRequest$: Observable<any> | null = null;

  private readonly excelColumns = [
    'Item No',
    'From Whse',
    'To Whse',
    'Quantity',
    'Unit Price',
    'Item Cost',
    'Total (LC)',
    'Account Code'
  ];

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
    private loadingService: LoadingService,
    private cdr: ChangeDetectorRef,
  ) { }

ngOnInit() {
  this.subscription = this.iconButtonService.model$.subscribe((data) => {
    if (data) {
      this.model = data;
      console.log('Received model data in parent:', this.model);
    }
  });
  
  this.route.params.subscribe(params => {
    if (Object.keys(params).length === 0) {
      this.id = '';
    } else {
      this.id = params['id'] || '';
    }
    this.getDropdownData();
    
    if (this.id == "") {
      this.btnName = "Save";
      this.getNextItem();
      this.model = {
        status: 'Open',
        transfer_no: '',
        transfer_date: this.current_date.toISOString().slice(0, 10),
        from_warehouse_id: null,
        from_warehouse: null,
        to_warehouse_id: null,
        to_warehouse: null,
        remarks: '',
        sales_emp_id: '',
        journal_remarks: '',
        items: [{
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
          remarks: '',
          base_type: '',
          from_warehouse: null,
          from_warehouse_id: null,
          to_warehouse: null,
          to_warehouse_id: null,
          stock_available: 0,
          item_cost: 0
        }]
      };
    } else {
      this.editMode = true;
      this.btnName = "Update";
      this.getItemData(this.id);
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
        remarks: '',
        base_type: '',
        from_warehouse: this.model.from_warehouse || null,
        from_warehouse_id: this.model.from_warehouse_id || null,
        to_warehouse: this.model.to_warehouse || null,
        to_warehouse_id: this.model.to_warehouse_id || null,
        stock_available: 0,
        item_cost: 0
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
    return 'Loading...';
  }
  const item = this.item_list.find((i: any) => i.id === item_id);
  return item ? item.name : 'Item not found';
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
    console.log("calculate total :", this.model);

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
    this.updateGrandTotal();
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

    const zeroStockItems = this.model.items.filter(item =>
      item.item_id && item.item_id !== '' && item.from_warehouse_id && (!item.stock_available || item.stock_available <= 0)
    );

    if (zeroStockItems.length > 0) {
      this.alertService.showAlert("Warning!", `Stock is 0 for one or more items in the selected From Warehouse. Please change the warehouse or remove the item(s) to proceed.`, "warning");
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
    this.apiService.get('materialtransfer/getNextItem')
      .subscribe(
        data => {
          this.model.transfer_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('materialtransfer/' + item_id)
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
    this.dropdownLoaded = false;
    const req$ = this.apiService.get('common/getDropdownData').pipe(shareReplay(1));
    this.dropdownRequest$ = req$;
    req$.subscribe({
      next: (data) => {
        this.applyDropdownData(data);
      },
      error: (err) => {
        console.error('Error loading dropdown data:', err);
        this.dropdownRequest$ = null;
      }
    });
  }

  private applyDropdownData(data: any): void {
    const dataList = data?.data;
    if (!dataList) return;
    this.price_list = dataList?.price_list;
    this.sales_emp_list = dataList?.sales_emp_list;
    this.payment_terms_list = dataList?.payment_terms_list;
    this.uom_group_list = dataList?.uom_group_list;
    this.location_list = dataList?.location_list;
    this.cost_center_list = dataList?.cost_center_list;
    this.item_list = dataList?.item_list || [];
    this.tax_group_list = dataList?.tax_group_list;
    this.branch_list = dataList?.branch_list;
    this.department_list = dataList?.department_list;
    this.warehouse_list = dataList?.warehouse_list || [];
    this.chartaccount_list = dataList?.chartaccount_list || [];
    this.dropdownLoaded = true;
  }

  selectCountry(country_id: any) {

    for (var i = 0; i < this.country_list.length; i++) {
      if (this.country_list[i].id == country_id) {
        this.state_list = this.country_list[i]?.state_list;

      }
    }
  }

  saveItem(model: any) {

    this.apiService.post('materialtransfer/add', model)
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
            this.toastr.error(data.message, 'Error');
          }
        });

  }

  updateItem(model: any) {

    let itemId = model.id;
    this.apiService.post('materialtransfer/update/' + itemId, model)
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
    if (type == "vendor") {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "supplier_vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.vendor = item;
        this.model.vendor_id = item.id;
        this.model.name = item.name;
        this.model.journal_remarks = "Material Transfer - " + item.code;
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
        this.model.items.forEach((item: any, index: number) => {
          item.from_warehouse = this.model.from_warehouse;
          item.from_warehouse_id = this.model.from_warehouse_id;
          
          // Fetch stock for each item if it has an item_id
          if (item.item_id) {
            this.changeWareHouse(item, index);
          }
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
          this.model.items[index].stock_available = item.stock_available;
          this.changeWareHouse(this.model.items[index], index);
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
else if (type == "items") {
  modalOptions = {
    keyboard: false,
    size: 'lg'
  };
  modalRef = this.mService.open(FinditemComponent, modalOptions);
  modalRef.componentInstance.type = "Item_Group_Exclude";
  modalRef.componentInstance.method = "multipleSelect";
  modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {
    let close_flg = 0;

    selectedFilteredItems.forEach((selectedItem: any) => {
      const itemExists = this.model.items.some((existingItem: any) => 
        existingItem.item_id === selectedItem.id
      );

      if (!itemExists) {
        // Get warehouse info from the selected item or use header warehouses
        const fromWarehouse = this.model.from_warehouse || selectedItem?.warehouse || null;
        const toWarehouse = this.model.to_warehouse || null;

        const item_new = {
          id: '',
          item_id: selectedItem.id,
          item_no: selectedItem.item_no || selectedItem.item_code,
          item_name: selectedItem.name,
          quantity: 1,
          uom_code: selectedItem.uom_group_id || selectedItem.uom_group?.id,
          from_warehouse: fromWarehouse,
          from_warehouse_id: fromWarehouse?.id || null,
          to_warehouse: toWarehouse,
          to_warehouse_id: toWarehouse?.id || null,
          stock_available: selectedItem.stock_available || 0,
          unit_price: selectedItem.unit_price || selectedItem.item_cost || 0,
          item_cost: selectedItem.item_cost || 0,
          total: 0,
          inventory_account_id: selectedItem.inventory_account_id || null,
          expense_account_id: selectedItem.expense_account_id || null,
          accounts: selectedItem?.accounts || null,
          base_type: '',
          discount: 0,
          remarks: '',
          cost_center_id: selectedItem.cost_center_id || null,
          bp_project: null,
          bp_project_id: null
        };
        
        // Calculate total
        item_new.total = item_new.quantity * item_new.unit_price;

        // Remove any empty items (items without item_id)
        this.model.items = this.model.items.filter((existingItem: any) => 
          existingItem.item_id && existingItem.item_id !== ''
        );

        this.model.items.push(item_new);
        
        // Get the index of the newly added item
        const newIndex = this.model.items.length - 1;
        
        // If from warehouse is set, fetch stock
        if (item_new.from_warehouse_id && item_new.item_id) {
          this.changeWareHouse(item_new, newIndex);
        }
        
        close_flg = 1;
      } else {
        this.alertService.showAlert("Warning!", `Item ${selectedItem.item_no} - ${selectedItem.name} already exists.`, "warning");
      }
    });

    if (close_flg === 1) {
      // Add a new empty row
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
        remarks: '',
        base_type: '',
        from_warehouse: this.model.from_warehouse || null,
        from_warehouse_id: this.model.from_warehouse_id || null,
        to_warehouse: this.model.to_warehouse || null,
        to_warehouse_id: this.model.to_warehouse_id || null,
        stock_available: 0,
        item_cost: 0
      });

      this.updateGrandTotal();
    }

    modalRef.close();
  });
}
    else if (type == "material_transfer_request") {
      modalRef = this.mService.open(FindrequestComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        console.log('item:', item);

        this.getFindItemData(item, 'material_transfer_request')
        // this.model = item;
        //this.model.remarks = "Copy from Quotation item";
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
    // else if(type =="emp_status")
    // {
    //   modalRef = this.mService.open(EmpstatusComponent, modalOptions);
    // }

    //  modalRef.componentInstance.modalRef = modalRef;
  }

  checkAndFetchStock(item: any, index: number) {
  if (item.item_id && item.from_warehouse_id) {
    this.changeWareHouse(item, index);
  }
}

get totalQuantity(): number {
  return this.model.items?.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0) || 0;
}

get totalAmount(): number {
  return this.model.items?.reduce((sum, item) => sum + (Number(item.total) || 0), 0) || 0;
  }
  
  get hasZeroStockItem(): boolean {
    return this.model.items?.some((item: any) =>
      item.item_id && item.item_id !== '' &&
      item.from_warehouse_id &&
      (!item.stock_available || item.stock_available <= 0)
    ) || false;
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
    //this.router.navigateByUrl('material/transfer');
    this.tabService.back('material/transfer', this.tabId);
  }


  deleteItem(item: any, index: number): void {
    const item_id = item.id;

    if (item_id === "" || item_id === null || item_id === undefined) {
      // Remove the item from the array using splice
      this.model.items.splice(index, 1);
      if (this.model.items.length === 0) {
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
          remarks: '',
          base_type: '',
          from_warehouse: this.model.from_warehouse || null,
          from_warehouse_id: this.model.from_warehouse_id || null,
          to_warehouse: this.model.to_warehouse || null,
          to_warehouse_id: this.model.to_warehouse_id || null,
          stock_available: 0,
          item_cost: 0
        });
      }
      // Ensure change detection picks up the change
      this.model.items = [...this.model.items];
      this.updateGrandTotal();
    } else {
      this.apiService.get('materialtransfer/deleteItem/' + item_id)
        .subscribe(
          data => {
            // Optionally handle successful deletion here
            console.log('Item successfully deleted:', data);
            // Remove the item from the array
            this.model.items.splice(index, 1);
            if (this.model.items.length === 0) {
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
                remarks: '',
                base_type: '',
                from_warehouse: this.model.from_warehouse || null,
                from_warehouse_id: this.model.from_warehouse_id || null,
                to_warehouse: this.model.to_warehouse || null,
                to_warehouse_id: this.model.to_warehouse_id || null,
                stock_available: 0,
                item_cost: 0
              });
            }
            // Ensure change detection picks up the change
            this.model.items = [...this.model.items];
            this.updateGrandTotal();
          },
          error => {
            // Handle error scenario
            console.error('Error deleting item:', error);
          }
        );
    }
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
    else if (type == "material_transfer_request") {
      url = 'materialtransferrequest';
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
            item.base_type = "material_transfer_request";
            item.base_id = item.order_id;
            item.base_line_id = item.id;
            item.id = '';
            //item.quantity = 1;
            item.tem_cost = item.item_cost;
            item.stock_available = item.stock_available;
            item.accounts = item.accounts_details;
            item.inventory_account_id = item.inventory_account_id;
          });
          //this.model.items.forEach(item =>  item.quantity = 1);
          this.model.remarks = "Based on Material Transfer Request  " + item_id + ".\n";
          //this.addInput('');;
          console.log("Final items:", this.model);
          this.updateGrandTotal();
        }
      );
  }

  getItemgroupAccountdetails(item_group_id: any, account_type: any): Observable<any> {
    return this.apiService.post('itemgroup/getGroupAccountDetails', { item_group_id, account_type });
  }

  getItemCost(item_id: any, warehouse_id: any): Observable<any> {
    return this.apiService.post('items/getItemCost', { item_id, warehouse_id });
  }

  findRecord() {
    this.title = "View Material Transfer";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'materialtransfer');
  }

  addNewRecord() {
    this.title = "View Material Transfer";
    this.title = "Add Material Transfer";
    this.iconButtonService.addNewRecord('materialtransfer', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Material Transfer";
    this.iconButtonService.previousRecord(this.model.id, 'materialtransfer');
  }

  nextRecord() {
    this.title = "View Material Transfer";
    this.iconButtonService.nextRecord(this.model.id, 'materialtransfer');
  }

  firstRecord() {
    this.title = "View Material Transfer";
    this.iconButtonService.firstRecord('materialtransfer', this.model.id);
  }

  async lastRecord() {
    this.title = "View Material Transfer";
    await this.iconButtonService.lastRecord(this.model.id, 'materialtransfer');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'materialtransfer');
  }

  async duplicateRecord() {
    this.title = "Add Material Transfer";
    await this.iconButtonService.duplicateRecord('materialtransfer', this.model);
  }

  // excelRecord() {
  //   this.iconButtonService.excelRecord(this.model, 'materialtransfer');
  // }

     excelRecord() {
  // Pass everything that might be needed
  const excelContext = {
    model: this.model,
    uomList: this.uom_group_list,
    contactPersons: this.model.vendor?.contactPersons || []
  };

  this.iconButtonService.excelRecordMaterialTransfer(excelContext, 'materialtransfer');
}


  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'materialtransfer');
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
    else if (item.quantity > item.stock_available) {
      this.alertService.showAlert("Warning!", `Stock not available for entered quantity transfer. Please update stock`, "warning") .then(() => {
        input.focus(); // Focus the input element after dismissing the alert
      });
        return;
    }
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }

  viewItem(item) {
      const modalOptions: NgbModalOptions = {
        backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };

      const modalRef = this.mService.open(ViewItemComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.modelType = "Model";
      modalRef.componentInstance.itemId =  item.item_id;
    }

 changeWareHouse(item: any, index: number) {
  if (item.item_id && item.from_warehouse_id) {
    this.apiService.post('items/getStockByWarehouse', { 
      item_id: item.item_id, 
      warehouse_id: item.from_warehouse_id 
    })
    .subscribe(
      (data: any) => {
        if (data.status == 'success') {
          if (data.data) {
            // Update stock available
            item.stock_available = data.data.stock_available || 0;

            if (item.stock_available <= 0) {
              this.alertService.showAlert(
                'Warning!',
                `Stock is 0 for item "${item.item_no}" in the selected From Warehouse. Please change the warehouse or remove this item to proceed.`,
                'warning'
              );
            }

            // Update item cost from warehouse specific cost if available
            if (data.data.item_cost !== undefined) {
              item.item_cost = data.data.item_cost;
              item.unit_price = data.data.item_cost; // Update unit price as well if needed
              // Recalculate total
              item.total = item.quantity * item.unit_price;
              this.updateGrandTotal();
            }
            
            console.log(`Stock for item ${item.item_no}: ${item.stock_available}`);
          } else {
            this.alertService.showAlert('Warning!', 'Stock not available for selected Warehouse', 'error');
          }
        } else {
          this.alertService.showAlert('Warning!', 'Stock not available for selected Warehouse', 'error');
        }
      },
      (error) => {
        console.error('Error fetching stock:', error);
        this.alertService.showAlert('Error!', 'Failed to fetch stock information', 'error');
      }
    );
  }
}

  get hasAnyItems(): boolean {
    return (this.model.items || []).some((i: any) => i.item_id && i.item_id !== '');
  }

  private normalizeStr(str: any): string {
    return (str || '')
      .toString()
      .replace(/[\u2010-\u2015\u2212]/g, '-')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  private parseOptionalNumber(val: any): number | null {
    if (val === null || val === undefined) return null;
    const clean = val.toString().trim().replace(/,/g, '');
    if (clean === '') return null;
    const num = parseFloat(clean);
    return isNaN(num) ? null : num;
  }

  private createEmptyTransferItem(): any {
    return {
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
      remarks: '',
      base_type: '',
      from_warehouse: this.model.from_warehouse || null,
      from_warehouse_id: this.model.from_warehouse_id || null,
      to_warehouse: this.model.to_warehouse || null,
      to_warehouse_id: this.model.to_warehouse_id || null,
      stock_available: 0,
      item_cost: 0,
      inventory_account_id: null,
      accounts: null
    };
  }

  private buildWarehouseObject(wh: any): any {
    if (!wh) return null;
    const code = wh.warehouse_code ?? wh.code ?? '';
    const whName = wh.warehouse_name ?? wh.name ?? '';
    const displayName = code && whName ? `${code} - ${whName}` : (whName || code);
    return {
      id: wh.id,
      warehouse_code: code,
      warehouse_name: whName,
      name: displayName
    };
  }

  private findWarehouseByText(text: string): any | null {
    const norm = this.normalizeStr(text);
    if (!norm || !this.warehouse_list?.length) return null;
    return this.warehouse_list.find((w: any) => {
      const code = this.normalizeStr(w.code || w.warehouse_code);
      const name = this.normalizeStr(w.name || w.warehouse_name);
      const combined = this.normalizeStr(`${w.code || w.warehouse_code || ''} - ${w.name || w.warehouse_name || ''}`);
      return code === norm || name === norm || combined === norm;
    }) || null;
  }

  private getWarehouseDisplayName(whId: any): string {
    if (!whId) return '';
    const wh = (this.warehouse_list || []).find((w: any) => w.id == whId);
    if (!wh) return '';
    return this.buildWarehouseObject(wh)?.name || '';
  }

  private findAccountByText(text: string): any | null {
    const norm = this.normalizeStr(text);
    if (!norm || !this.chartaccount_list?.length) return null;
    const activeAccounts = this.chartaccount_list.filter((a: any) => a.category_type == 2);
    const pool = activeAccounts.length ? activeAccounts : this.chartaccount_list;

    const matchIn = (list: any[]) => list.find((acc: any) => {
      const accNo = this.normalizeStr(acc.account_no || acc.code);
      const accName = this.normalizeStr(acc.account_name || acc.name);
      const combined = this.normalizeStr(`${acc.account_no || ''} - ${acc.account_name || ''}`);
      return accNo === norm || accName === norm || combined === norm;
    });

    return matchIn(pool) || matchIn(this.chartaccount_list) || null;
  }

  private findAccountById(accountId: any): any | null {
    if (!accountId || !this.chartaccount_list?.length) return null;
    return this.chartaccount_list.find((acc: any) => acc.id == accountId) || null;
  }

  private ensureChartAccountsLoaded(callback: () => void): void {
    if (this.chartaccount_list && this.chartaccount_list.length > 0) {
      callback();
      return;
    }
    this.apiService.get('caccount/getAllActive')
      .pipe(catchError(() => of({ data: [] })))
      .subscribe((res: any) => {
        this.chartaccount_list = res?.data || [];
        callback();
      });
  }

  private ensureMasterDataLoaded(callback: () => void): void {
    if (this.dropdownLoaded && this.item_list && this.warehouse_list) {
      this.ensureChartAccountsLoaded(callback);
      return;
    }

    this.loadingService.show();
    if (!this.dropdownRequest$) {
      this.getDropdownData();
    }

    this.dropdownRequest$!.subscribe({
      next: (data) => {
        if (!this.dropdownLoaded) {
          this.applyDropdownData(data);
        }
        this.loadingService.hide();
        this.ensureChartAccountsLoaded(callback);
      },
      error: () => {
        this.loadingService.hide();
        this.toastr.error('Failed to load master data. Please try again.');
      }
    });
  }

  private parseClipboardRows(data: SapMultiPasteData): string[][] {
    const raw = (data?.rawText || '').toString();
    if (!raw) {
      return data?.rows?.length ? data.rows : (data?.items || []).map(i => [i]);
    }
    const lines = raw
      .split(/\r?\n/)
      .map(l => l.replace(/\r$/, ''))
      .filter(l => l.trim().length > 0);
    const hasTabs = lines.some(l => l.includes('\t'));
    if (hasTabs) {
      return lines.map(l => l.split('\t').map(c => c.trim()));
    }
    return lines.map(l => [l.trim()]);
  }

  downloadExcelTemplate(): void {
    const ws = XLSX.utils.aoa_to_sheet([this.excelColumns]);
    ws['!cols'] = [
      { wch: 18 }, // Item No
      { wch: 18 }, // From Whse
      { wch: 18 }, // To Whse
      { wch: 12 }, // Quantity
      { wch: 14 }, // Unit Price
      { wch: 14 }, // Item Cost
      { wch: 14 }, // Total (LC)
      { wch: 18 }  // Account Code
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Items');
    XLSX.writeFile(wb, 'branch_transfer_items_template.xlsx');
  }

  async exportContentsTableToExcel(): Promise<void> {
    const items = (this.model.items || []).filter((i: any) => i.item_id && i.item_id !== '');
    if (!items.length) {
      this.toastr.warning('No items available to export.');
      return;
    }

    const headers = [
      '#',
      'Item No.',
      'Name',
      'From Whse',
      'To Whse',
      'Total Stock',
      'Quantity',
      'UoM Code',
      'Unit Price',
      'Item Cost',
      'Total (LC)',
      'Account Code'
    ];
    const numericColIndices = [6, 7, 9, 10, 11];
    const colWidths = [6, 18, 30, 20, 20, 14, 12, 12, 14, 14, 16, 18];

    const rows = items.map((item: any, index: number) => [
      index + 1,
      item.item_no || '',
      this.getItemName(item.item_id) || item.item_name || '',
      item.from_warehouse?.name || this.getWarehouseDisplayName(item.from_warehouse_id) || '',
      item.to_warehouse?.name || this.getWarehouseDisplayName(item.to_warehouse_id) || '',
      parseFloat(item.stock_available) || 0,
      parseFloat(item.quantity) || 0,
      this.getUOMName(item.uom_code) || '',
      parseFloat(item.unit_price) || 0,
      parseFloat(item.item_cost) || 0,
      parseFloat(item.total) || 0,
      item.accounts?.account_no || this.findAccountById(item.inventory_account_id)?.account_no || ''
    ]);

    const totalRow = ['', '', '', '', '', 'TOTAL:', this.totalQuantity, '', '', '', this.totalAmount, ''];
    const transferNoSafe = (this.model?.transfer_no || 'Transfer').toString().replace(/[^a-zA-Z0-9_-]+/g, '_');

    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Contents');

      const borderStyle: Partial<ExcelJS.Borders> = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' },
      };

      const headerRow = worksheet.addRow(headers);
      headerRow.height = 24;
      headerRow.eachCell({ includeEmpty: true }, (cell) => {
        cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FF4A7EBC' },
        };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = borderStyle;
      });

      const numericSet = new Set(numericColIndices);
      rows.forEach((rowData) => {
        const row = worksheet.addRow(rowData);
        row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
          cell.border = borderStyle;
          if (colNumber === 1) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else if (numericSet.has(colNumber) && typeof cell.value === 'number') {
            cell.numFmt = colNumber === 11 ? '#,##0.000' : '#,##0.00';
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
        });
      });

      const footerRow = worksheet.addRow(totalRow);
      footerRow.height = 22;
      footerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.font = { bold: true, color: { argb: 'FF000000' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8F9FA' },
        };
        cell.border = {
          top: { style: 'medium' },
          left: { style: 'thin' },
          bottom: { style: 'medium' },
          right: { style: 'thin' },
        };
        if (numericSet.has(colNumber) && typeof cell.value === 'number') {
          cell.numFmt = colNumber === 11 ? '#,##0.000' : '#,##0.00';
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (cell.value === 'TOTAL:') {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        }
      });

      colWidths.forEach((w, idx) => {
        worksheet.getColumn(idx + 1).width = w;
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      FileSaver.saveAs(blob, `Branch_Transfer_${transferNoSafe}_Contents.xlsx`);
    } catch (err) {
      console.error('Contents Excel export error:', err);
      this.toastr.error('Failed to export Contents table to Excel.');
    }
  }

  onExcelFileSelected(event: any): void {
    const file = event.target?.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e: any) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

        if (!rows.length) {
          this.toastr.warning('The uploaded file has no data rows.');
          return;
        }
        this.ensureMasterDataLoaded(() => this.processExcelRows(rows));
      } catch (err) {
        console.error('Excel parse error:', err);
        this.toastr.error('Could not read the Excel file. Please use the provided template.');
      }
    };
    reader.readAsArrayBuffer(file);
  }

  private validateRowLookups(row: any, itemLabel: string, skippedRows: string[]): boolean {
    const fromWhText = (row['From Whse'] ?? '').toString().trim();
    if (fromWhText && !this.findWarehouseByText(fromWhText)) {
      skippedRows.push(`"${itemLabel}" — From Whse "${fromWhText}" not found`);
      return false;
    }

    const toWhText = (row['To Whse'] ?? '').toString().trim();
    if (toWhText && !this.findWarehouseByText(toWhText)) {
      skippedRows.push(`"${itemLabel}" — To Whse "${toWhText}" not found`);
      return false;
    }

    const accText = (row['Account Code'] ?? '').toString().trim();
    if (accText && !this.findAccountByText(accText)) {
      skippedRows.push(`"${itemLabel}" — Account Code "${accText}" not found`);
      return false;
    }

    return true;
  }

  private processExcelRows(rows: any[]): void {
    this.loadingService.show();

    const alreadySelectedIds = (this.model.items || [])
      .filter((i: any) => i.item_id && i.item_id !== '')
      .map((i: any) => i.item_id);

    const validRows: any[] = [];
    const skippedRows: string[] = [];
    let duplicateCount = 0;

    rows.forEach((row: any) => {
      const itemNoFromExcel = (row['Item No'] ?? row['Item No.'] ?? '').toString().trim();
      if (!itemNoFromExcel) return;

      const searchVal = this.normalizeStr(itemNoFromExcel);
      const matched = (this.item_list || []).find((it: any) =>
        this.normalizeStr(it.item_no) === searchVal || this.normalizeStr(it.name) === searchVal
      );

      if (!matched) {
        skippedRows.push(`"${itemNoFromExcel}" — not found in item master`);
        return;
      }
      if (alreadySelectedIds.includes(matched.id)) {
        duplicateCount++;
        skippedRows.push(`"${itemNoFromExcel}" — already added to this transfer`);
        return;
      }

      const quantity = this.parseOptionalNumber(row['Quantity']);
      if (quantity === null || quantity <= 0) {
        skippedRows.push(`"${itemNoFromExcel}" — quantity missing or invalid`);
        return;
      }

      if (!this.validateRowLookups(row, itemNoFromExcel, skippedRows)) {
        return;
      }

      alreadySelectedIds.push(matched.id);
      validRows.push({ row, matched });
    });

    if (!validRows.length) {
      this.loadingService.hide();
      if (duplicateCount > 0 && duplicateCount === skippedRows.length) {
        this.alertService.showAlert('Nothing to import', 'Every item in this file has already been added to this transfer.', 'info');
      } else if (skippedRows.length) {
        const message = skippedRows.map(r => '• ' + r).join('\n');
        this.alertService.showAlert(`${skippedRows.length} row(s) could not be imported`, message, 'warning');
      } else {
        this.toastr.warning('No valid rows found in the uploaded file.');
      }
      return;
    }

    const fetches = validRows.map(({ matched }) =>
      this.apiService.get(`items/${matched.id}`).pipe(catchError(() => of(null)))
    );

    forkJoin(fetches).subscribe({
      next: (responses: any[]) => {
        const addedItems: any[] = [];
        const buildWarnings: string[] = [];
        responses.forEach((response: any, i: number) => {
          if (response?.status === 'success') {
            const built = this.buildTransferItemFromDetails(response.data, validRows[i].row, validRows[i].matched, buildWarnings);
            addedItems.push(built);
          } else {
            skippedRows.push(`Item "${validRows[i].matched.item_no}": failed to fetch details`);
          }
        });

        this.model.items = (this.model.items || []).filter((i: any) => i.item_id && i.item_id !== '');
        this.model.items.push(...addedItems);
        this.model.items.push(this.createEmptyTransferItem());
        this.model.items = [...this.model.items];
        this.updateGrandTotal();
        this.cdr.detectChanges();
        this.loadingService.hide();

        this.toastr.success(`${addedItems.length} item(s) imported successfully.`);
        if (skippedRows.length) {
          const message = skippedRows.map(r => '• ' + r).join('\n');
          this.alertService.showAlert(
            `${addedItems.length} imported, ${skippedRows.length} skipped`,
            message,
            'warning'
          );
        }
      },
      error: (err) => {
        console.error('Error fetching item details during Excel import:', err);
        this.loadingService.hide();
        this.toastr.error('Error importing items. Please try again.');
      }
    });
  }

  private buildTransferItemFromDetails(itemDetail: any, row: any, matched: any, warnings: string[]): any {
    const quantity = this.parseOptionalNumber(row['Quantity']) ?? 1;

    // From Whse: Excel -> header From Warehouse -> item's default warehouse
    const fromWhText = (row['From Whse'] ?? '').toString().trim();
    let fromWarehouseObj: any = null;
    if (fromWhText) {
      const foundFrom = this.findWarehouseByText(fromWhText);
      if (foundFrom) {
        fromWarehouseObj = this.buildWarehouseObject(foundFrom);
      } else {
        warnings.push(`"${itemDetail.item_no || matched.item_no}" — From Whse "${fromWhText}" not found`);
      }
    }
    if (!fromWarehouseObj && this.model.from_warehouse) {
      fromWarehouseObj = this.buildWarehouseObject(this.model.from_warehouse);
    } else if (!fromWarehouseObj && itemDetail.warehouse_id) {
      const defWh = (this.warehouse_list || []).find((w: any) => w.id == itemDetail.warehouse_id);
      if (defWh) fromWarehouseObj = this.buildWarehouseObject(defWh);
    }

    // To Whse: Excel -> header To Warehouse
    const toWhText = (row['To Whse'] ?? '').toString().trim();
    let toWarehouseObj: any = null;
    if (toWhText) {
      const foundTo = this.findWarehouseByText(toWhText);
      if (foundTo) {
        toWarehouseObj = this.buildWarehouseObject(foundTo);
      } else {
        warnings.push(`"${itemDetail.item_no || matched.item_no}" — To Whse "${toWhText}" not found`);
      }
    }
    if (!toWarehouseObj && this.model.to_warehouse) {
      toWarehouseObj = this.buildWarehouseObject(this.model.to_warehouse);
    }

    const fromWhId = fromWarehouseObj?.id || null;
    const stockEntry = fromWhId
      ? (itemDetail.warehouse_stocks || []).find((w: any) => w.warehouse_id == fromWhId)
      : null;

    const stockAvailable = stockEntry
      ? (parseFloat(stockEntry.stock_available) || 0)
      : (fromWhId ? 0 : (parseFloat(itemDetail.stock_available) || 0));

    const excelItemCost = this.parseOptionalNumber(row['Item Cost']);
    const itemCost = excelItemCost !== null
      ? excelItemCost
      : (parseFloat(stockEntry?.item_cost ?? itemDetail.item_cost) || 0);

    const excelUnitPrice = this.parseOptionalNumber(row['Unit Price']);
    const excelTotal = this.parseOptionalNumber(row['Total (LC)']);
    let unitPrice: number;
    let total: number;

    if (excelUnitPrice !== null) {
      unitPrice = excelUnitPrice;
      total = quantity * unitPrice;
    } else if (excelTotal !== null) {
      total = excelTotal;
      unitPrice = quantity > 0 ? total / quantity : 0;
    } else {
      unitPrice = itemCost || (parseFloat(itemDetail.unit_price) || 0);
      total = quantity * unitPrice;
    }

    let uomCodeId = itemDetail.uom_group_id || itemDetail.uom_group?.id || itemDetail.s_uom_name || itemDetail.uom_code || '';
    if (uomCodeId === null || uomCodeId === 'null') uomCodeId = '';

    // Account Code: Excel -> item inventory account
    const accText = (row['Account Code'] ?? '').toString().trim();
    let accountObj: any = null;
    let inventoryAccountId: any = itemDetail.inventory_account_id || null;
    if (accText) {
      const foundAcc = this.findAccountByText(accText);
      if (foundAcc) {
        accountObj = foundAcc;
        inventoryAccountId = foundAcc.id;
      } else {
        warnings.push(`"${itemDetail.item_no || matched.item_no}" — Account Code "${accText}" not found`);
      }
    }
    if (!accountObj && inventoryAccountId) {
      accountObj = this.findAccountById(inventoryAccountId);
    }

    return {
      id: '',
      item_id: itemDetail.id,
      item_no: itemDetail.item_no || matched.item_no,
      item_name: itemDetail.name,
      quantity: quantity,
      uom_code: uomCodeId,
      from_warehouse: fromWarehouseObj,
      from_warehouse_id: fromWarehouseObj?.id || null,
      to_warehouse: toWarehouseObj,
      to_warehouse_id: toWarehouseObj?.id || null,
      stock_available: stockAvailable,
      unit_price: unitPrice,
      item_cost: itemCost,
      total: total,
      inventory_account_id: inventoryAccountId,
      expense_account_id: itemDetail.expense_account_id || null,
      accounts: accountObj,
      base_type: '',
      discount: 0,
      remarks: '',
      cost_center_id: itemDetail.cost_center_id || null,
      bp_project: null,
      bp_project_id: null
    };
  }

  onItemsMultiPaste(data: SapMultiPasteData): void {
    const rawGrid = this.parseClipboardRows(data);
    if (!rawGrid.length) return;

    // Skip pasted header row if copied directly from Excel template
    const firstCellNorm = this.normalizeStr(rawGrid[0]?.[0]);
    const grid = (firstCellNorm === 'item no' || firstCellNorm === 'item no.') ? rawGrid.slice(1) : rawGrid;
    if (!grid.length) return;

    this.ensureMasterDataLoaded(() => {
      const alreadySelectedIds = (this.model.items || [])
        .filter((it: any) => it.item_id)
        .map((it: any) => it.item_id);

      const matchedEntries: { matched: any; rowObj: any }[] = [];
      const notFoundList: string[] = [];
      const duplicateList: string[] = [];
      const lookupSkipped: string[] = [];

      grid.forEach((cols: string[]) => {
        const itemText = (cols[0] || '').trim();
        if (!itemText) return;

        const searchVal = this.normalizeStr(itemText);
        const matched = (this.item_list || []).find((it: any) =>
          this.normalizeStr(it.item_no) === searchVal || this.normalizeStr(it.name) === searchVal
        );

        if (!matched) {
          notFoundList.push(itemText);
          return;
        }

        if (alreadySelectedIds.includes(matched.id)) {
          duplicateList.push(matched.item_no || matched.name);
          return;
        }

        const rowObj: any = {};
        if (cols.length === 2) {
          const qtyMaybe = this.parseOptionalNumber(cols[1]);
          if (qtyMaybe !== null && qtyMaybe > 0) {
            rowObj['Quantity'] = qtyMaybe;
          } else if (cols[1]) {
            rowObj['From Whse'] = cols[1];
          }
        } else if (cols.length >= 3) {
          rowObj['From Whse'] = cols[1] || '';
          rowObj['To Whse'] = cols[2] || '';
          if (cols[3] !== undefined && cols[3] !== '') rowObj['Quantity'] = cols[3];
          if (cols[4] !== undefined && cols[4] !== '') rowObj['Unit Price'] = cols[4];
          if (cols[5] !== undefined && cols[5] !== '') rowObj['Item Cost'] = cols[5];
          if (cols[6] !== undefined && cols[6] !== '') rowObj['Total (LC)'] = cols[6];
          if (cols[7] !== undefined && cols[7] !== '') rowObj['Account Code'] = cols[7];
        }

        if (!this.validateRowLookups(rowObj, itemText, lookupSkipped)) {
          return;
        }

        alreadySelectedIds.push(matched.id);
        matchedEntries.push({ matched, rowObj });
      });

      if (duplicateList.length > 0) {
        this.toastr.error(`Duplicate item(s) skipped: ${duplicateList.join(', ')}`, 'Validation Error');
      }

      if (lookupSkipped.length > 0) {
        this.alertService.showAlert(
          `${lookupSkipped.length} row(s) skipped`,
          lookupSkipped.map(r => '• ' + r).join('\n'),
          'warning'
        );
      }

      if (matchedEntries.length === 0 && notFoundList.length > 0) {
        this.toastr.warning(`Item(s) not found in master: ${notFoundList.join(', ')}`);
        return;
      }

      if (matchedEntries.length === 0) return;

      this.loadingService.show();
      const fetches = matchedEntries.map(({ matched }) =>
        this.apiService.get(`items/${matched.id}`).pipe(catchError(() => of(null)))
      );

      forkJoin(fetches).subscribe({
        next: (responses: any[]) => {
          const warnings: string[] = [];
          const pastedItems: any[] = [];

          responses.forEach((response: any, idx: number) => {
            if (response?.status === 'success') {
              pastedItems.push(
                this.buildTransferItemFromDetails(response.data, matchedEntries[idx].rowObj, matchedEntries[idx].matched, warnings)
              );
            }
          });

          this.model.items = (this.model.items || []).filter((i: any) => i.item_id && i.item_id !== '');
          this.model.items.push(...pastedItems);
          this.model.items.push(this.createEmptyTransferItem());
          this.model.items = [...this.model.items];
          this.updateGrandTotal();
          this.cdr.detectChanges();
          this.loadingService.hide();

          this.toastr.success(`${pastedItems.length} item(s) pasted and added successfully!`);
          if (notFoundList.length > 0) {
            this.toastr.warning(`${notFoundList.length} item(s) were not found in Item Master.`);
          }
          if (warnings.length > 0) {
            this.toastr.warning(warnings.join(' | '));
          }
        },
        error: (err) => {
          console.error('Error fetching items on multi-paste:', err);
          this.loadingService.hide();
          this.toastr.error('Failed to load some pasted items.');
        }
      });
    });
  }

  onFromWarehouseMultiPaste(data: SapMultiPasteData): void {
    const grid = this.parseClipboardRows(data);
    if (!grid.length) return;

    this.ensureMasterDataLoaded(() => {
      const startIndex = data.startIndex || 0;
      let updatedCount = 0;
      const notFound: string[] = [];

      grid.forEach((cols: string[], offset: number) => {
        const targetIndex = startIndex + offset;
        if (targetIndex >= this.model.items.length) return;

        const row = this.model.items[targetIndex];
        const fromText = (cols[0] || '').trim();
        if (fromText) {
          const foundFrom = this.findWarehouseByText(fromText);
          if (foundFrom) {
            row.from_warehouse = this.buildWarehouseObject(foundFrom);
            row.from_warehouse_id = foundFrom.id;
            updatedCount++;
            if (row.item_id) {
              this.changeWareHouse(row, targetIndex);
            }
          } else {
            notFound.push(fromText);
          }
        }

        if (cols.length >= 2 && cols[1]) {
          const foundTo = this.findWarehouseByText(cols[1]);
          if (foundTo) {
            row.to_warehouse = this.buildWarehouseObject(foundTo);
            row.to_warehouse_id = foundTo.id;
          } else {
            notFound.push(cols[1]);
          }
        }
      });

      this.model.items = [...this.model.items];
      this.cdr.detectChanges();

      if (updatedCount > 0) {
        this.toastr.success(`${updatedCount} From Warehouse value(s) updated successfully!`);
      }
      if (notFound.length > 0) {
        this.toastr.warning(`Warehouse(s) not found: ${notFound.join(', ')}`);
      }
    });
  }

  onToWarehouseMultiPaste(data: SapMultiPasteData): void {
    const grid = this.parseClipboardRows(data);
    if (!grid.length) return;

    this.ensureMasterDataLoaded(() => {
      const startIndex = data.startIndex || 0;
      let updatedCount = 0;
      const notFound: string[] = [];

      grid.forEach((cols: string[], offset: number) => {
        const targetIndex = startIndex + offset;
        if (targetIndex >= this.model.items.length) return;

        const toText = (cols[0] || '').trim();
        if (!toText) return;

        const foundTo = this.findWarehouseByText(toText);
        if (foundTo) {
          this.model.items[targetIndex].to_warehouse = this.buildWarehouseObject(foundTo);
          this.model.items[targetIndex].to_warehouse_id = foundTo.id;
          updatedCount++;
        } else {
          notFound.push(toText);
        }
      });

      this.model.items = [...this.model.items];
      this.cdr.detectChanges();

      if (updatedCount > 0) {
        this.toastr.success(`${updatedCount} To Warehouse value(s) updated successfully!`);
      }
      if (notFound.length > 0) {
        this.toastr.warning(`Warehouse(s) not found: ${notFound.join(', ')}`);
      }
    });
  }

  onQuantityMultiPaste(data: SapMultiPasteData): void {
    const grid = this.parseClipboardRows(data);
    if (!grid.length) return;

    const startIndex = data.startIndex || 0;
    let updatedCount = 0;
    const stockWarnings: string[] = [];

    grid.forEach((cols: string[], offset: number) => {
      const targetIndex = startIndex + offset;
      if (targetIndex >= this.model.items.length) return;

      const item = this.model.items[targetIndex];
      if (!item || item.base_type !== '') return;

      const numVal = this.parseOptionalNumber(cols[0]);
      if (numVal !== null && numVal >= 0) {
        item.quantity = numVal;

        if (cols.length >= 2 && cols[1]) {
          const uomMatch = (this.uom_group_list || []).find((u: any) =>
            this.normalizeStr(u.name) === this.normalizeStr(cols[1]) || String(u.id) === cols[1].trim()
          );
          if (uomMatch) item.uom_code = uomMatch.id;
        }
        if (cols.length >= 3 && cols[2] !== '') {
          const priceVal = this.parseOptionalNumber(cols[2]);
          if (priceVal !== null && priceVal >= 0) item.unit_price = priceVal;
        }

        item.total = this.calculateTotal(item);
        updatedCount++;

        if (item.item_id && item.from_warehouse_id && numVal > (parseFloat(item.stock_available) || 0)) {
          stockWarnings.push(`${item.item_no || 'Row ' + (targetIndex + 1)}`);
        }
      }
    });

    this.model.items = [...this.model.items];
    this.updateGrandTotal();
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} quantity value(s) updated successfully!`);
    }
    if (stockWarnings.length > 0) {
      this.toastr.warning(`Entered quantity exceeds available stock for: ${stockWarnings.join(', ')}`);
    }
  }

  onUomMultiPaste(data: SapMultiPasteData): void {
    const grid = this.parseClipboardRows(data);
    if (!grid.length) return;

    const startIndex = data.startIndex || 0;
    let updatedCount = 0;

    grid.forEach((cols: string[], offset: number) => {
      const targetIndex = startIndex + offset;
      if (targetIndex >= this.model.items.length) return;

      const uomText = (cols[0] || '').trim();
      if (!uomText) return;

      const uomMatch = (this.uom_group_list || []).find((u: any) =>
        this.normalizeStr(u.name) === this.normalizeStr(uomText) || String(u.id) === uomText
      );
      if (uomMatch) {
        this.model.items[targetIndex].uom_code = uomMatch.id;
        updatedCount++;
      }
    });

    this.model.items = [...this.model.items];
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} UoM value(s) updated successfully!`);
    }
  }

  onPriceMultiPaste(data: SapMultiPasteData): void {
    const grid = this.parseClipboardRows(data);
    if (!grid.length) return;

    const startIndex = data.startIndex || 0;
    let updatedCount = 0;

    grid.forEach((cols: string[], offset: number) => {
      const targetIndex = startIndex + offset;
      if (targetIndex >= this.model.items.length) return;

      const item = this.model.items[targetIndex];
      if (!item) return;

      const numVal = this.parseOptionalNumber(cols[0]);
      if (numVal !== null && numVal >= 0) {
        item.unit_price = numVal;
        item.total = this.calculateTotal(item);
        updatedCount++;
      }
    });

    this.model.items = [...this.model.items];
    this.updateGrandTotal();
    this.cdr.detectChanges();

    if (updatedCount > 0) {
      this.toastr.success(`${updatedCount} price value(s) updated successfully!`);
    }
  }

  onAccountMultiPaste(data: SapMultiPasteData): void {
    const grid = this.parseClipboardRows(data);
    if (!grid.length) return;

    this.ensureChartAccountsLoaded(() => {
      const startIndex = data.startIndex || 0;
      let updatedCount = 0;
      const notFound: string[] = [];

      grid.forEach((cols: string[], offset: number) => {
        const targetIndex = startIndex + offset;
        if (targetIndex >= this.model.items.length) return;

        const accText = (cols[0] || '').trim();
        if (!accText) return;

        const foundAcc = this.findAccountByText(accText);
        if (foundAcc) {
          this.model.items[targetIndex].inventory_account_id = foundAcc.id;
          this.model.items[targetIndex].accounts = foundAcc;
          updatedCount++;
        } else {
          notFound.push(accText);
        }
      });

      this.model.items = [...this.model.items];
      this.cdr.detectChanges();

      if (updatedCount > 0) {
        this.toastr.success(`${updatedCount} Account Code(s) updated successfully!`);
      }
      if (notFound.length > 0) {
        this.toastr.warning(`Account Code(s) not found: ${notFound.join(', ')}`);
      }
    });
  }
}

