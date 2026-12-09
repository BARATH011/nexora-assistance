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
import { AlertService } from 'src/app/_services/alert.service';
import { AddcaComponent } from 'src/app/masters/accounts/addca/addca.component';
import { Observable, Subscription } from 'rxjs';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { FindMcarriedoutComponent } from 'src/app/maintenance/maintenance-carriedout/find-mcarriedout/find-mcarriedout.component';
import { FindJobCardComponent } from 'src/app/maintenance/job-card/find-job-card/find-job-card.component';
import { ViewjournalComponent } from 'src/app/finance/journal-entry/viewjournal/viewjournal.component';
import { ViewItemComponent } from 'src/app/masters/items/view-item/view-item.component';
import { AdditemComponent } from 'src/app/masters/items/additem/additem.component';
import { TabService } from 'src/app/_services/tab.service';
import { FindreceiptComponent } from 'src/app/purchase/goodsreceipt/findreceipt/findreceipt.component';



@Component({
  selector: 'app-addissue',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './addissue.component.html',
  styleUrl: './addissue.component.scss'
})
export class AddissueComponent {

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
  is_disabled: boolean = false;
  fileUrl = DattaConfig.fileUrl;
  types = "material_issue";

  model: any = {
    status: 'Open',
    issue_type: 'Direct',
    owner: { last_name: '', first_name: '' },
    items: [{
      bp_type: '', vendor_id: '', name: '', contact_person_id: '', id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
      discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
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
  issue_type_list: any = ['Direct', 'Maintenance Carriedout', 'Jobcard'];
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
  bp_type_flg: boolean = false;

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

      console.log("branchId:", params);
      if (this.id == "") {
        // this.title = "Add Material Issue";
        this.btnName = "Save";
        this.getNextItem();
        this.model = {
          status: 'Open',
          title_type: 'MATERIAL ISSUE',
          issue_type: 'Direct',
          owner: { last_name: '', first_name: '' },
          items: [{
            id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
            discount: "", distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: ''
          }]
        };
        let issue_date = this.current_date.toISOString().slice(0, 10);
        this.model.issue_date = issue_date;
        this.model.document_date = issue_date;
        this.model.valid_until = this.addOneMonth(this.current_date);
        this.model.journal_remark = "Material Issue";
      }
      else {
        // this.title = "Edit Material Issue";
        this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.id);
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
    this.warehouseService.getPaymenttermList().subscribe(dataList => {
      console.log("Payment term:", dataList);
      this.payment_terms_list = dataList;
    });
  }
  changeBPtype() {
    this.model.items = [];
    this.model.vendor_id = '';
    this.model.vendor = { code: '', contactPersons: [] };
    this.model.name = '';
    this.model.bill_to = '';
    this.model.contact_person_id = '';
    if (this.model.bp_type != 3) {
      this.bp_type_flg = true;

    }
    else {
      this.bp_type_flg = false;
    }
    this.addInput('');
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

    console.log('items:', this.model.items);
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
  // 🔧 Recompute totals for items pushed by modal.service (which sends tax_rate: '0'
  // and total_after_discount: null). This repairs them without touching modal.service.ts.
  this.model.items.forEach(item => {
    if (item.item_id && item.item_id !== '') {
      // Get the real tax rate from tax_code, falling back to whatever's already set
      const realTaxRate = this.getTaxRate(item.tax_code);
      if (realTaxRate !== '' && realTaxRate != null) {
        item.tax_rate = realTaxRate;
      }
      // Recalculate total using your existing calculateTotal(), which already
      // does quantity * unit_price - discount + tax correctly
      item.total = this.calculateTotal(item);
    }
  });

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

    const invaliItemsWH = this.model.items.filter(item => {

      return item.item_id !== '' && !item.warehouse_id;
    });

    if (invaliItemsWH.length > 0) {

      this.alertService.showAlert("Warning!", `Warehouse is required.`, "warning");
      return;
    }

    this.alertService.showConfirm('Are you sure?', 'You cannot change this document after you have added it. Continue?')
      .then((result) => {
        if (result.isConfirmed) {
          if (itemId == "" || itemId == undefined) {
            this.saveItem(dataModel);
          }
          else {

            this.updateItem(dataModel);
          }
        } else if (result.isDismissed) {
          // this.alertService.showAlert('Cancelled', 'Your Record is safe.', 'info');
        }
      });




  }

  getNextItem() {
    this.apiService.get('materialissue/getNextItem')
      .subscribe(
        data => {
          this.model.issue_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('materialissue/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
          this.model.sub_total = this.formatNumber(this.model.sub_total);
          this.model.discount = this.formatNumber(this.model.discount);
          this.model.tax = this.formatNumber(this.model.tax);
          this.model.round_off = this.formatNumber(this.model.round_off);
          this.model.total = this.formatNumber(this.model.total);
          this.model.items.push({
            id: '', item_id: '', item_no: '', quantity: '', unit_price: '', cog_distr_rule: "",
            discount: 0.00, distr_rule: '', tax_code: '', total: '', uom_code: '', remarks: '', cost_center_id: '', quotation_quantity: ''
          });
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

  // saveItem(model: any) {
  //   console.log("this model", this.model.items);
    
  //   const invalidItems = model.items.filter((item: any) => item.item_id && !item.purchase_account_id);
  //   console.log("invalidItems", invalidItems);
    
  //   if (invalidItems.length > 0) {
  //     let listHtml = invalidItems.slice(0, 5).map((i: any) => `<li style="text-align: left;"><b>${i.item_no}</b> - ${i.item_name || i.name}</li>`).join('');
  //     if (invalidItems.length > 5) {
  //       listHtml += `<li style="text-align: left; margin-top: 5px;"><i>...and ${invalidItems.length - 5} more item(s)</i></li>`;
  //     }
  //     const message = `Expense Account is missing for the following items:<br><ul style="margin-top: 10px; padding-left: 20px;">${listHtml}</ul><div style="text-align: left;">Please check the GL mapping.</div>`;
      
  //     this.alertService.showAlert("Action Required", message, "warning");
  //     return;
  //   }

  //   this.apiService.post('materialissue/add', model)
  //     .subscribe(
  //       data => {
  //         if (data.status == "success") {
  //           this.model.items = [{ id: '', item_no: '' }];
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setMissueDataList(data.data);
  //           this.back();
  //           //this.modalService.close();
  //           // this.activeModal.close();
  //         }
  //         else {
  //           this.toastr.success(data.message, 'Error');
  //         }
  //       });

  // }

  // updateItem(model: any) {
  //   const invalidItems = model.items.filter((item: any) => item.item_id && !item.expense_account_id);
  //   if (invalidItems.length > 0) {
  //     let listHtml = invalidItems.slice(0, 5).map((i: any) => `<li style="text-align: left;"><b>${i.item_no}</b> - ${i.item_name || i.name}</li>`).join('');
  //     if (invalidItems.length > 5) {
  //       listHtml += `<li style="text-align: left; margin-top: 5px;"><i>...and ${invalidItems.length - 5} more item(s)</i></li>`;
  //     }
  //     const message = `Expense Account is missing for the following items:<br><ul style="margin-top: 10px; padding-left: 20px;">${listHtml}</ul><div style="text-align: left;">Please check the GL mapping.</div>`;
      
  //     this.alertService.showAlert("Action Required", message, "warning");
  //     return;
  //   }

  //   let itemId = model.id;
  //   this.apiService.post('materialissue/update/' + itemId, model)
  //     .subscribe(
  //       data => {
  //         if (data.status == "success") {
  //           this.model.items = [{ id: '', item_no: '' }];
  //           this.toastr.success(data.message, 'Success');
  //           this.masterService.setMissueDataList(data.data);
  //           this.back();
  //           //this.modalService.close();
  //           // this.activeModal.close();
  //         } else {
  //           this.toastr.success(data.message, 'Error');
  //         }
  //       });
  // }
saveItem(model: any) {
    console.log("this model", this.model.items);

    const invalidItems = model.items.filter((item: any) => item.item_id && !item.purchase_account_id);
    console.log("invalidItems", invalidItems);

    if (invalidItems.length > 0) {
      let listHtml = invalidItems.slice(0, 5).map((i: any) => `<li style="text-align: left;"><b>${i.item_no}</b> - ${i.item_name || i.name}</li>`).join('');
      if (invalidItems.length > 5) {
        listHtml += `<li style="text-align: left; margin-top: 5px;"><i>...and ${invalidItems.length - 5} more item(s)</i></li>`;
      }
      const message = `Expense Account is missing for the following items:<br><ul style="margin-top: 10px; padding-left: 20px;">${listHtml}</ul><div style="text-align: left;">Please check the GL mapping.</div>`;

      this.alertService.showAlert("Action Required", message, "warning");
      return;
    }

    this.apiService.post('materialissue/add', model)
      .subscribe({
        next: (data: any) => {
          if (data.status == "success") {
            this.model.items = [{ id: '', item_no: '' }];
            this.toastr.success(data.message, 'Success');
            this.masterService.setMissueDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          }
          else {
            // Backend responded 200 but with a logical failure status
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          // Backend responded with a non-2xx status (e.g. 400 rollback due to
          // missing GL account, unbalanced journal, insufficient batch stock, etc.)
          // HttpClient routes these here, NOT into `next` above.
          console.error('Error saving material issue:', error);
          const backendMessage = error?.error?.message || 'An unexpected error occurred while saving. Please try again.';
          this.toastr.error(backendMessage, 'Error');
        }
      });

  }

  updateItem(model: any) {
    const invalidItems = model.items.filter((item: any) => item.item_id && !item.expense_account_id);
    if (invalidItems.length > 0) {
      let listHtml = invalidItems.slice(0, 5).map((i: any) => `<li style="text-align: left;"><b>${i.item_no}</b> - ${i.item_name || i.name}</li>`).join('');
      if (invalidItems.length > 5) {
        listHtml += `<li style="text-align: left; margin-top: 5px;"><i>...and ${invalidItems.length - 5} more item(s)</i></li>`;
      }
      const message = `Expense Account is missing for the following items:<br><ul style="margin-top: 10px; padding-left: 20px;">${listHtml}</ul><div style="text-align: left;">Please check the GL mapping.</div>`;

      this.alertService.showAlert("Action Required", message, "warning");
      return;
    }

    let itemId = model.id;
    this.apiService.post('materialissue/update/' + itemId, model)
      .subscribe({
        next: (data: any) => {
          if (data.status == "success") {
            this.model.items = [{ id: '', item_no: '' }];
            this.toastr.success(data.message, 'Success');
            this.masterService.setMissueDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        },
        error: (error) => {
          console.error('Error updating material issue:', error);
          const backendMessage = error?.error?.message || 'An unexpected error occurred while updating. Please try again.';
          this.toastr.error(backendMessage, 'Error');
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
    if (type == "vendor") {
      if (this.model.bp_type == "" || this.model.bp_type == undefined) {
        this.alertService.showAlert("Warning!", "Please select the Business Partner Type.", "warning");
        return;
      }
      let partner_type: any;
      if (this.model.bp_type == "3") {
        partner_type = "All";
      }
      else if (this.model.bp_type == "2") {
        partner_type = "supplier_vendor";
      }
      else if (this.model.bp_type == "1") {
        partner_type = "Customer";
      }
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = partner_type;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        this.model.vendor = item;
        this.model.vendor_id = item.id;
        this.model.vendor_name = item.name;
        this.model.vendor_code = item.code;
        this.contact_person_list = item.contactPersons;
        // this.model.journal_remarks = "Incoming Payments - " + item.code;
        // console.log('contact_person_list:', this.contact_person_list);
        this.setDefaultContactPerson();
        //this.getInvoiceByVendor(item.id, this.model.bp_type);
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

        if (index === undefined || index === "") {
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
      this.modalService.selectMultipleItems(this, 1);
      // modalOptions = {
      //   // backdrop: 'static',
      //   keyboard: false,
      //   size: 'lg'
      // };
      // modalRef = this.mService.open(FinditemComponent, modalOptions);
      // //modalRef.componentInstance.item_listed = 1; //Sales item
      // modalRef.componentInstance.type = "Item_Group_Exclude";
      // modalRef.componentInstance.method = "multipleSelect";
      // modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {



      //   let close_flg = 0;

      //   let allItemsAdded = true; // Flag to track if all items are added

      //   selectedFilteredItems.forEach((item) => {
      //    // const itemExists = this.model.items.some(existingItem => existingItem.item_id === item.id);

      //    // if (!itemExists) {
      //       // Push the item if it does not already exist
      //       const item_new = {
      //         item_no: item.item_no,
      //         item_id: item.item_id,
      //         item_name: item.name,
      //         quantity: 1,
      //         //required_date: this.current_date.toISOString().slice(0, 10),
      //         //commitment_date: this.addNoOfDays(this.model.document_date, this.lead_time),
      //         unit_price: item.item_cost,
      //         //unit_price: item.unit_price,
      //         uom_code: item.uom_group_id, //item master sales tab - s_item_per_unit
      //         tax_code: item.tax_group_id,
      //         warehouse_id: item.warehouse_id,
      //         bp_project: this.model.bp_project,
      //         bp_project_id: this.model.bp_project_id,
      //         stock_available: item.stock_available,
      //         item_cost:item.item_cost,
      //         inventory_account_id:item.inventory_account_id,
      //         //expense_account_id:item.expense_account_id,
      //         //inventory_increase_account_id:item?.inventory_increase_account_id,
      //         inventory_decrease_account_id:item?.inventory_decrease_account_id,
      //         accounts:item?.accounts,
      //         discount: 0.00,
      //         remarks: ''
      //       }
      //       item_new['total'] = this.calculateTotal(item_new);
      //       this.model.items = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');
      //       // this.getItemgroupAccountdetails(item.item_group_id, 'Inventory offset - Decrease Account')
      //       //   .subscribe(
      //       //     data => {
      //       //       const accounts_details = data.data;
      //       //       item_new['accounts'] = accounts_details;
      //       //       item_new['inventory_account_id'] = accounts_details.ca_account_id;
      //       //     },
      //       //     error => {
      //       //       console.error('Error fetching account details', error);
      //       //     }
      //       //   );

      //       this.model.items.push(item_new);
      //       close_flg = 1;
      //     // } else {
      //     //   this.alertService.showAlert("Warning!", `Item No ${item.item_no}, Item name ${item.name} already exists.`, "warning");
      //     //   allItemsAdded = false; // Set flag to false if any item already exists
      //     // }
      //   });

      //   // Call `addInput` only after all items are processed
      //   if (close_flg === 1) {

      //     this.addInput('');
      //     this.updateGrandTotal();
      //   }
      //   // Check if warehouse with the same id already exists in selected_whse
      //   //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
      //   // this.model.items[index].item_no = item.item_no;
      //   // this.model.items[index].item_id = item.id;
      //   // this.model.items[index].quantity = 1;
      //   // this.model.items[index].unit_price = item.unit_price;
      //   // this.model.items[index].uom_code = item.uom_group_id;
      //   // this.model.items[index].tax_code = item.p_tax_group_id;
      //   // this.model.items[index].discount = 0.00;
      //   // this.model.items[index].item_no = item.item_no;
      //   // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
      //   // this.model.items[index].warehouse_id = item.warehouse_id;
      //   // this.model.items[index].warehouse = item.warehouse;

      //   // this.model.items[index].bp_project = this.model.bp_project;
      //   // this.model.items[index].bp_project_id = this.model.bp_project_id;

      //   // this.getItemgroupAccountdetails(item.item_group_id, 'Inventory offset - Decrease Account')
      //   //   .subscribe(
      //   //     data => {
      //   //       const accounts_details = data.data;
      //   //       this.model.items[index].accounts = accounts_details;
      //   //       this.model.items[index].inventory_account_id = accounts_details.ca_account_id;
      //   //     },
      //   //     error => {
      //   //       console.error('Error fetching account details', error);
      //   //     }
      //   //   );
      //   // this.updateGrandTotal();

      //   // this.addInput('');

      //   modalRef.close();
      // });
    }
    else if (type == "purchase_receipt") {
      modalRef = this.mService.open(FindreceiptComponent, modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        console.log('item:', selecteditem);
        this.getFindItemData(selecteditem, 'purchase_receipt')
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
    else if (type == "item_details") {

      if (this.model.issue_type == "Maintenance Carriedout") {
        modalRef = this.mService.open(FindMcarriedoutComponent, modalOptions);
      }
      else if (this.model.issue_type == "Jobcard") {
        modalRef = this.mService.open(FindJobCardComponent, modalOptions);
      }

      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((selecteditem: any) => {
        let selectedItemsIds = selecteditem.map((item: any) => item.id);
        console.log('item:', selectedItemsIds);
        if (this.model.issue_type == "Maintenance Carriedout") {
          this.getFindItemData(selectedItemsIds, 'maintenance_carriedout')
        }
        else if (this.model.issue_type == "Jobcard") {
          this.getFindItemData(selectedItemsIds, 'job_card')
        }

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
    //this.router.navigateByUrl('material/issue');
    this.tabService.back('material/issue', this.tabId);
  }

  getFindItemData(item_id: any, type: any) {
    let url = "";
    let remarks = "";
    if (type == "enquiry") {
      // url = 'purchaseenquiry/'+item_id;
      url = 'purchaseenquiry';
      remarks = "Against on Purchase " + type + " " + item_id + ".\n";
    }
    else if (type == "quotation") {
      url = 'purchasequotation';
      remarks = "Against on Purchase " + type + " " + item_id + ".\n";
    }
    else if (type == "orders") {
      url = 'purchaseorder';
      remarks = "Against on Purchase " + type + " " + item_id + ".\n";
    }
    else if (type == "maintenance_carriedout") {
      url = 'maintenancecarriedout';
      remarks = "Against on Maintenance Carried Out " + item_id + ".\n";
    }
    else if (type == "job_card") {
      url = 'jobcard';
      remarks = "Against on Job Card " + item_id + ".\n";
    }
    else if (type == "purchase_receipt") {
      url = 'purchasereceipt';
    }

    this.apiService.post(url, item_id)
      .subscribe(
        data => {
          let res = data.data;

          this.apiService.get('items/getByItemlistId/1').subscribe((itemData: any) => {
            const allItems = itemData?.data || [];

            this.model.items = res;
            this.model.items.forEach((item: any) => {
              item.base_type = type;
              item.base_id = type === 'purchase_receipt' ? item.receipt_id : item.order_id;
              item.base_line_id = item.id;
              item.id = '';
              if (item.warehouse_id) {
                this.changeWareHouse(item);
              }
              if (type === 'purchase_receipt') {
                item.quantity = item.remaining_qty || item.quantity;
                
                const matchedItem = allItems.find((i: any) => i.item_id === item.item_id);
                if (matchedItem && matchedItem.expense_account_id) {
                  item.expense_account_id = matchedItem.expense_account_id;
                }

                if (data.parentData && data.parentData.bp_project_id) {
                  item.bp_project_id = data.parentData.bp_project_id;
                  item.bp_project = data.parentData.bp_project || { id: data.parentData.bp_project_id, name: data.parentData.project_name };
                }
              }
            });

            if (type === "purchase_receipt" && data.parentData) {
              remarks = "Against Purchase Receipt " + data.parentData.receipt_no + ".\n";
              if (data.parentData.bp_project_id) {
                this.model.bp_project_id = data.parentData.bp_project_id;
                this.model.project_name = data.parentData.bp_project?.name || '';
              }
            }
            this.model.remarks = remarks;

            if (type != "maintenance_carriedout" && type != "job_card") {
              this.addInput('');
            }
            console.log("Final items:", this.model);
            this.updateGrandTotal();
          });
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
      this.apiService.get('materialissue/deleteItem/' + item_id)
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

  viewItem(item) {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.mService.open(ViewItemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.modelType = "Model";
    modalRef.componentInstance.itemId = item.item_id;
  }

  findRecord() {
    this.title = "View Material Issue";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'materialissue');
  }

  addNewRecord() {
    this.title = "View Material Issue";
    this.title = "Add Material Issue";
    this.iconButtonService.addNewRecord('materialissue', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Material Issue";
    this.iconButtonService.previousRecord(this.model.id, 'materialissue');
  }

  nextRecord() {
    this.title = "View Material Issue";
    this.iconButtonService.nextRecord(this.model.id, 'materialissue');
  }

  firstRecord() {
    this.title = "View Material Issue";
    this.iconButtonService.firstRecord('materialissue', this.model.id);
  }

  async lastRecord() {
    this.title = "View Material Issue";
    await this.iconButtonService.lastRecord(this.model.id, 'materialissue');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'materialissue');
  }

  async duplicateRecord() {
    this.title = "Add Material Issue";
    await this.iconButtonService.duplicateRecord('materialissue', this.model);
  }

  excelRecord() {
    // Pass everything that might be needed
    const excelContext = {
      model: this.model,
      uomList: this.uom_group_list,
      contactPersons: this.model.vendor?.contactPersons || []
    };

    this.iconButtonService.excelRecordMaterialIssue(excelContext, 'materialissue');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'materialissue');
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

  // checkQuantity(item: any, index: number, input: HTMLInputElement): void {
  //   // If an alert is already visible, return early to avoid recursion
  //   if (item.quantity <= 0) {
  //     this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
  //       .then(() => {
  //         input.focus(); // Focus the input element after dismissing the alert
  //       });
  //   }
  //   else if(item.quantity > item.stock_available)
  //   {
  //     this.alertService.showAlert("Warning!", `Quantity should be less than or equal to stock.`, "warning")
  //     .then(() => {
  //       input.focus(); // Focus the input element after dismissing the alert
  //     });
  //   }
  // }
  checkQuantity(item: any, index: number, quantityInput: any) {
    const enteredQuantity = parseFloat(quantityInput.value) || 0;

    // Basic quantity validation
    if (enteredQuantity <= 0) {
      this.alertService.showAlert("Warning!", `Quantity should be minimum 1.`, "warning")
        .then(() => {
          quantityInput.focus();
        });
      quantityInput.value = 1;
      item.quantity = 1;
      item.total = this.calculateTotal(item);
      this.updateGrandTotal();
      return;
    }

    // Stock validation
    console.log('Item Data:', {
      itemName: item.item_name,
      stock_available: item.stock_available,
      i_minimum: item.i_minimum,
      hasStock: !!item.stock_available,
      hasMinimum: !!item.i_minimum
    });

    const currentStock = parseFloat(item.stock_available) || 0;
    const minimumStock = parseFloat(item.i_minimum) || 0;

    const remainingStock = currentStock - enteredQuantity;

    // Check stock alerts
    if (remainingStock <= minimumStock && remainingStock >= 0) {
      this.showStockAlert(item, currentStock, enteredQuantity, remainingStock, minimumStock);
    } else if (remainingStock < 0) {
      this.showOutOfStockAlert(item, currentStock, enteredQuantity);
    }

    // Update the model
    item.quantity = enteredQuantity;
    item.total = this.calculateTotal(item);
    this.updateGrandTotal();
  }

  async showOutOfStockAlert(item: any, currentStock: number, enteredQuantity: number) {
    const alertMessage =
      `Insufficient Stock for ${item.item_name} (${item.item_no})!\n\n` +
      `• Available Stock: ${currentStock}\n` +
      `• Order Quantity: ${enteredQuantity}\n` +
      `• Shortage: ${enteredQuantity - currentStock}\n\n` +
      `Please reduce the quantity or restock the item.`;

    await this.alertService.showAlert('Insufficient Stock', alertMessage, 'error');

    // Optional: Auto-adjust quantity
    // item.quantity = currentStock;
    item.total = this.calculateTotal(item);
    this.updateGrandTotal();
  }

  async showStockAlert(item: any, currentStock: number, enteredQuantity: number, remainingStock: number, minimumStock: number) {
    let alertType: 'warning' | 'error' = 'warning';
    let alertTitle = 'Stock Alert';
    let alertMessage = '';

    if (remainingStock <= 0) {
      alertType = 'error';
      alertTitle = 'Stock Depletion Alert';
      alertMessage =
        `CRITICAL: ${item.item_name} (${item.item_no}) will be OUT OF STOCK!\n\n` +
        `• Current Stock: ${currentStock}\n` +
        `• Order Quantity: ${enteredQuantity}\n` +
        `• Remaining Stock: ${remainingStock}\n` +
        `• Minimum Level: ${minimumStock}`;
    } else if (remainingStock <= minimumStock * 0.5) {
      alertType = 'error';
      alertTitle = 'Critical Stock Alert';
      alertMessage =
        `CRITICAL: ${item.item_name} (${item.item_no}) stock will be very low!\n\n` +
        `• Current Stock: ${currentStock}\n` +
        `• Order Quantity: ${enteredQuantity}\n` +
        `• Remaining Stock: ${remainingStock}\n` +
        `• Minimum Level: ${minimumStock}`;
    } else {
      alertMessage =
        `Stock Alert for ${item.item_name} (${item.item_no})\n\n` +
        `• Current Stock: ${currentStock}\n` +
        `• Order Quantity: ${enteredQuantity}\n` +
        `• Remaining Stock: ${remainingStock}\n` +
        `• Minimum Level: ${minimumStock}\n\n` +
        `Stock will be near minimum level after this order.`;
    }

    await this.alertService.showAlert(alertTitle, alertMessage, alertType);
  }

  isLowStock(item: any): boolean {
    if (!item || !item.stock_available || !item.i_minimum) return false;

    const currentStock = parseFloat(item.stock_available) || 0;
    const minimumStock = parseFloat(item.i_minimum) || 0;
    const enteredQuantity = parseFloat(item.quantity) || 0;

    const remainingStock = currentStock - enteredQuantity;
    return remainingStock <= minimumStock && remainingStock > 0;
  }

  isOutOfStock(item: any): boolean {
    if (!item || !item.stock_available) return false;

    const currentStock = parseFloat(item.stock_available) || 0;
    const enteredQuantity = parseFloat(item.quantity) || 0;

    return enteredQuantity > currentStock;
  }
  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault(); // Prevent the default behavior of increasing/decreasing the value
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



  changeWareHouse(item: any) {
    this.apiService.post('items/getStockByWarehouse', { item_id: item.item_id, warehouse_id: item.warehouse_id })
      .subscribe(
        data => {
          const response = data;
          if (response.status == 'success') {
            if (response.data) {
              item.stock_available = response.data.stock_available;
              item.item_cost = response.data.item_cost;
              item.unit_price = response.data.item_cost;
              item.total = this.calculateTotal(item);
              this.updateGrandTotal();
            }
            else {
              this.alertService.showAlert('Warning!', 'Stock not available for selected Warehouse', 'error');
            }
          }
          else {
            this.alertService.showAlert('Warning!', 'Stock not available for selected Warehouse', 'error');
          }
        }
      );
  }

}