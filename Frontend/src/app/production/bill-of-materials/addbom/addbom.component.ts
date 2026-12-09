import { Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { DattaConfig } from 'src/app/app-config';

import { TabService } from 'src/app/_services/tab.service';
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
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

@Component({
  selector: 'app-addbom',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addbom.component.html',
  styleUrl: './addbom.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddbomComponent {

  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };

  iconButtonConfig = [
    // {
    //   name: 'Print',
    //   onclickevent: () => this.printRecord()
    // },
    // {
    //   name: 'Excel',
    //   onclickevent: () => this.excelRecord()
    // },
    // // {
    // //   name: 'Word',
    // //   onclickevent: () => void()
    // // },
    // {
    //   name: 'PDF',
    //   onclickevent: () => this.viewReport()
    // },

    // {
    //   name: 'Find',
    //   onclickevent: () => this.findRecord()
    // },
    // {
    //   name: 'Add New',
    //   onclickevent: () => this.addNewRecord()
    // },
    // {
    //   name: 'First Record',
    //   onclickevent: () => this.firstRecord()
    // },
    // {
    //   name: 'Previous Record',
    //   onclickevent: () => this.previousRecord()
    // },
    // {
    //   name: 'Next Record',
    //   onclickevent: () => this.nextRecord()
    // },

    // {
    //   name: 'Last Record',
    //   onclickevent: () => this.lastRecord()
    // },
    // {
    //   name: 'Duplicate',
    //   onclickevent: () => this.duplicateRecord()
    // },
    {
      name: 'Back',
      onclickevent: () => this.back()
    }
  ];


  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  isReadOnly: boolean = true;
  print_flg: boolean;
  is_disabled: boolean = false;
  private subscription: Subscription;
  price_list: any = [];
  bom_type_list: any = [
    { id: 'Assembly', name: 'Assembly' },
    { id: 'Production', name: 'Production' },
    { id: 'Sales', name: 'Sales' },
    { id: 'Job Work', name: 'Job Work' }
  ];
  fileUrl = DattaConfig.fileUrl;
  types = "sales_invoice";
  //title: any = "Add Bill of Materials";
  model: any = {
    status: 'Open',
    owner: { last_name: '', first_name: '' },
    items: [{
      id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
    }]
  };

    statuslist = [
    { name: 'Active' },
    { name: 'Inactive' },
    { name: 'Absolute' }
  ];
  loading = false;
  returnUrl: string | undefined;
  //@Output() dataList: any[];
  //@Input() itemId: any = { id: '' };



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
  status_list: any = [
    { id: 1, name: 'Open' },
    { id: 2, name: 'Closed' }
  ];
  uom_group_list: any;
  cost_center_list: any;
  tax_group_list: any;
  warehouse_list: any;
  //iconButtonConfig: { name: string; action: string }[];
  issue_method_list: any = []
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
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
    private tabService: TabService,
    private contextMenuService: ContextmenuService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
        private alertService: AlertService,
  ) { }

  ngOnInit() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions('sales_invoice');
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions('sales_invoice');
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.status !== "Open";
        console.log('Received model data in parent:', this.model);
      }
    });
    this.route.params.subscribe(params => {

      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }

      console.log("branchId:", params, this);
      if (this.itemId == 0) {
        this.title = "Add Bill of Materials";
        this.btnName = "Save";
        // this.getNextItem();

        let invoice_date = this.current_date.toISOString().slice(0, 10);
        this.model.invoice_date = invoice_date;
        // this.model.posting_date = this.addOneMonth(this.current_date);
        this.model.posting_date = invoice_date;
      }
      else {
        this.title = "Edit Bill of Materials";
        this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.itemId);
        // setTimeout(() => {
        //   this.selectCountry(this.model.country_id);
        // }, 2000);
      }
    });
    this.getDropdownData();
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
    const allItemsHaveIds = this.model.items.every(item => item.item_id != '');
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

    console.log('items:', this.model.items);
    this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    this.updateGrandTotal();
    if (field == "quantity") {
      let order_quantity = this.model.items[index]['order_quantity'];
      if (val >= order_quantity) {
        this.model.items[index]['order_status'] = 2;
      }
      else if (val < order_quantity) {
        this.model.items[index]['order_status'] = 1;
      }
    }
  }

  getTaxRate(code: any): string {
    const uom = this.tax_group_list?.find(item => item.id == code);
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
    //alert(1)
    this.recalculateCosts();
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

    checkQuantity(item: any, index: number, input: HTMLInputElement): void {
    // If an alert is already visible, return early to avoid recursion
    if (item.quantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => {
          input.focus(); // Focus the input element after dismissing the alert
        });
    }
    // else {

    //   if (item.quantity > item.quotation_quantity) {
    //     this.alertService.showAlert('Warning', 'Quantity should not greater than open Quantity.', 'info')
    //       .then(() => {
    //         input.focus(); // Focus the input element after dismissing the alert
    //       });
    //     return;
    //   }
    // }
  }
     checkQuantity1(item: any, index: number, input: HTMLInputElement): void {
    // If an alert is already visible, return early to avoid recursion
    if (item.product_std_cost <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => {
          input.focus(); // Focus the input element after dismissing the alert
        });
    }
    // else {

    //   if (item.quantity > item.quotation_quantity) {
    //     this.alertService.showAlert('Warning', 'Quantity should not greater than open Quantity.', 'info')
    //       .then(() => {
    //         input.focus(); // Focus the input element after dismissing the alert
    //       });
    //     return;
    //   }
    // }
  }
    restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
    }
  }
  setNumberFormat(value: any, key: any): void {
    this.model[key] = this.formatNumber(value);
  }
    preventNegative(event: KeyboardEvent): void {
    // Prevent input of the '-' key
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

//   deleteItem(item: any, index: number): void {
//   this.modalService.deleteItem(this, 'billmaterials', item.id).subscribe(() => {
//     this.model.items.splice(index, 1);
//     this.updateGrandTotal();
//   });
// }

//billmaterials
  deleteItem(item: any, index: number): void {
    this.modalService.deleteItem(this, 'billmaterials', item.id, index);
    // this.updateGrandTotal();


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

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    }
    else {

      this.updateItem(dataModel);
    }


  }

  // getNextItem() {
  //   this.apiService.get('billmaterials/getNextItem')
  //     .subscribe(
  //       data => {
  //         this.model.invoice_no = data.data;
  //       }
  //     );
  // }


  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: this.model.branch_id, menu_id: this.menuId })
      .subscribe(
        data => {
          if (data.data != '') {
            this.model.order_no = data.data;
          }
          else {
            this.model.order_no = '';
            this.alertService.showAlert("Warning!", "Please set the Document number format.", "warning");

            return;
          }
        }
      );
    // this.apiService.get('salesorder/getNextItem')
    //   .subscribe(
    //     data => {
    //       this.model.order_no = data.data;
    //     }
    //   );
  }

  getItemData(item_id: any) {
    this.apiService.get('billmaterials/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
          // this.model.items.push({
          //   id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
          //   discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
          // });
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
          this.sales_emp_list = dataList?.sales_emp_list;
          this.payment_terms_list = dataList?.payment_terms_list;
          this.uom_group_list = dataList?.uom_group_list;
          this.location_list = dataList?.location_list;
          this.cost_center_list = dataList?.cost_center_list;
          this.item_list = dataList?.item_list;
          // this.tax_group_list = dataList?.tax_group_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.price_list = dataList?.price_list;
          this.issue_method_list = dataList?.issue_method_list;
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
    // alert('hia');

    this.apiService.post('billmaterials/add', model)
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
    this.apiService.post('billmaterials/update/' + itemId, model)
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
  // recalculateAllPlanQty() {
  //   const qty = Number(this.model.qty) || 0;
  //   console.log('Qty:', qty);

  //   this.model.items.forEach((item, i) => {
  //     const quantity = Number(item.quantity) || 0;
  //     const product_std_cost = Number(item.product_std_cost) || 0;

  //     console.log(`Item ${i}: quantity = ${quantity}, product_std_cost = ${product_std_cost}`);

  //     item.total_product_cost = qty * quantity * product_std_cost;

  //     console.log(`Item ${i}: total_product_cost = ${item.total_product_cost}`);
  //   });
  // }

  // onQuantityChange(index: number) {
  //   const item = this.model.items[index];

  //   // Log item before calculation
  //   console.log(`Item[${index}] before:`, item);

  //   const qty = Number(this.model.qty) || 0;
  //   const quantity = Number(item.quantity) || 0;
  //   const product_std_cost = Number(item.product_std_cost) || 0;

  //   console.log(`Qty from model: ${qty}`);
  //   console.log(`Item[${index}] Quantity: ${quantity}`);
  //   console.log(`Item[${index}] Std Cost: ${product_std_cost}`);

  //   item.total_product_cost = qty * quantity * product_std_cost;

  //   console.log(`Item[${index}] Total Product Cost: ${item.total_product_cost}`);
  // }

  onInputChangeQty(event: Event, item: any) {
    const input = event.target as HTMLInputElement;
    item.quantity = +input.value;
    this.recalculateCosts();
  }

  onInputChangeCost(event: Event, item: any) {
    const input = event.target as HTMLInputElement;
    item.product_std_cost = +input.value;
    this.recalculateCosts();
  }

  recalculateCosts(): void {
    let total = 0;

    this.model.items.forEach(item => {
      const qty = this.model.qty || 1;
      const itemQty = item.quantity || 0;
      const stdCost = item.product_std_cost || 0;

      item.total_product_cost = qty * itemQty * stdCost;
      total += item.total_product_cost;



    });



    this.model.product_price = this.formatNumber(total);
    // this.model.product_price = parseFloat(total.toFixed(3));
    console.log('Total recalculated:', total);
  }

  calculateTotalProductionCost(): void {
    let totalCost = 0;

    this.model.items.forEach(item => {

      if (this.model.qty > 0 && item.quantity > 0 && item.product_std_cost > 0) {

        item.total_product_cost = this.model.qty * item.quantity * item.product_std_cost;

        totalCost += item.total_product_cost;
      } else {

        item.total_product_cost = 0;
      }
    });


    this.model.product_price = this.formatNumber(totalCost);
  }




  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "product") {   //for Inventory in item masters
      const modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.item_listed = 1;  //For Inventory in item masters
      modalRef.componentInstance.type = "Item_Group_Exclude_BOM";


      // modalRef.componentInstance.item_listed = 3; //sales item


      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.product = item;
        this.model.product_id = item.id;
        this.model.description = item.name;
        this.model.product_price = item.unit_price;
        this.model.production_std_cost = item.pr_production_std_cost;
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

      this.modalService.selectMultipleItems_product(this);

      //   modalOptions = {
      //     // backdrop: 'static',
      //     keyboard: false,
      //     size: 'lg'
      //   };
      //   modalRef = this.mService.open(FinditemComponent, modalOptions);
      //   modalRef.componentInstance.item_listed = 2; //sales item

      //  // modalRef.componentInstance.item_listed = 3; //sales item

      //   modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      //     // Check if warehouse with the same id already exists in selected_whse
      //     //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      //     //alert(item.id);
      //     this.model.items[index].item_no = item.item_no;
      //     this.model.items[index].item_id = item.id;
      //     this.model.items[index].name = item.name;
      //     this.model.items[index].quantity = 1;
      //     this.model.items[index].unit_price = item.unit_price;
      //     this.model.items[index].tax_code = item.s_tax_group_id;
      //     this.model.items[index].uom_code = item.uom_group_id;
      //     this.model.items[index].warehouse_id = item.warehouse_id;
      //     let total_production_cost = 0;
      //     let production_cost = item.pr_production_std_cost;
      //     if (this.model.qty > 0) {
      //       total_production_cost = production_cost / this.model.qty;
      //     }

      //     this.model.items[index].product_std_cost = production_cost;
      //     this.model.items[index].total_product_cost = total_production_cost;
      //     this.model.items[index].issue_method = item.pr_issue_method_id;
      //     this.model.items[index].discount = 0.00;
      //     this.model.items[index].item_no = item.item_no;
      //     this.model.items[index].total = this.calculateTotal(this.model.items[index]);

      //     this.updateGrandTotal();

      //     this.addInput('');

      //     modalRef.close();
      //   });
    }
    else if (type == "orders") {
      modalRef = this.mService.open('FindorderComponent', modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'orders')
      });
    }
    else if (type == "delivery") {
      modalRef = this.mService.open('FinddeliveryComponent', modalOptions);
      modalRef.componentInstance.customer_id = this.model.customer_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // this.model = item;
        // this.model.remarks = "Copy from Enquiry item";
        this.getFindItemData(item, 'delivery')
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
    //  this.router.navigateByUrl('productions/bom');
    this.tabService.back('productions/bom', this.tabId);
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

  private actionMap: { [key: string]: (item: any) => void } = {
    openRelationshipMap: (item) => this.openRelationshipMap(item),
    delete: (item) => this.delete(item),
    // Add more actions here
  };

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;
    console.log('Option selected item:', item);

    const action = this.actionMap[option.action];
    if (action) {
      action(item);
    } else {
      console.error(`Action '${option.action}' is not defined in the action map`);
    }
  }

  openRelationshipMap(item: any): void {
    this.modalService.openRelationshipMap("sales_invoice", this.model.id, "sales");
  }

  delete(item: any): void {
    // Handle delete action
    console.log('Delete action for item:', item);
  }



  findRecord() {
    this.title = "View Bill of Materials";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'bom');
  }

  addNewRecord() {

    this.title = "Add Bill of Materials";
    this.iconButtonService.addNewRecord('bom');
  }

  previousRecord() {
    this.title = "View Bill of Materials";
    this.iconButtonService.previousRecord(this.findNo, 'bom');
  }

  nextRecord() {
    this.title = "View Bill of Materials";
    this.iconButtonService.nextRecord(this.findNo, 'bom');
  }

  firstRecord() {
    this.title = "View Bill of Materials";
    this.iconButtonService.firstRecord('bom');
  }

  async lastRecord() {
    this.title = "View Bill of Materials";
    await this.iconButtonService.lastRecord(this.findNo, 'bom');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'bom');
  }

  async duplicateRecord() {
    this.title = "Add Bill of Materials";
    await this.iconButtonService.duplicateRecord('bom', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'bom');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  // onEnterKeyPressed(event: Event) {
  //   this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'bom');
  //   this.model.sub_total = this.formatNumber(this.model.sub_total);
  //   this.model.discount = this.formatNumber(this.model.discount);
  //   this.model.tax = this.formatNumber(this.model.tax);
  //   this.model.round_off = this.formatNumber(this.model.round_off);
  //   this.model.total = this.formatNumber(this.model.total);
  //   this.model.items.push({
  //     id: '',
  //     item_id: '',
  //     item_no: '',
  //     quantity: '',
  //     unit_price: '',
  //     cog_distr_rule: '',
  //     discount: 0.0,
  //     distr_rule: '',
  //     tax_code: '',
  //     total: '',
  //     uom_code: '',
  //     remarks: '',
  //     cost_center_id: '',
  //     quotation_quantity: '',
  //   });
  //   this.isReadOnly = true;
  // }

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



  public resetModel() {

    this.is_disabled = false;
    this.model = {};
  }


}

