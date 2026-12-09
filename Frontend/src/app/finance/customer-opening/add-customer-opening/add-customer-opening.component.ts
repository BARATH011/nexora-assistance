import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, NgForm, NgModel } from '@angular/forms';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { ActivatedRoute, Router } from '@angular/router';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FreightChargesComponent } from 'src/app/masters/freight-setup/freight-charges/freight-charges.component';
import { SalesempComponent } from 'src/app/masters/salesemp/salesemp.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { ModalService } from 'src/app/_services/modal.service';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { UomConversionService } from 'src/app/_services/uom-conversion.service';
import { v4 as uuidv4 } from 'uuid';
import { ViewjournalComponent } from '../../journal-entry/viewjournal/viewjournal.component';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';
@Component({
  selector: 'app-add-customer-opening',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-customer-opening.component.html',
  styleUrl: './add-customer-opening.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class AddCustomerOpeningComponent implements OnInit {

  stockOpeningForm: FormGroup;
  model: any = {
    posting_date: '',
    document_date: '',
    document_no: '',
    ref_no: '',
    price_source: 'Item Cost',
    remarks: '',
    journal_remark: '',
    items: [{
      id: '',
      type: 'bp',
      bp_gl_account_id: '',
      bp_gl_account_no: '',
      bp_gl_account_name: '',
      credit: '',
      debit: '',

    },
    {
      id: '',
      type: 'gl_account',
      bp_gl_account_id: '',
      bp_gl_account_no: '',
      bp_gl_account_name: '',
      credit: '',
      debit: '',
    }]
  };

  searchIconActive: boolean;
  loading = false;
  btnName: any = "Ok";
  @Input() modelType: any = 'Card';
  @Output() selectedStockOpening: EventEmitter<any> = new EventEmitter<any>();

  editMode: boolean;
  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };
  iconButtonConfig = [
    {
      name: 'Back',
      onclickevent: () => this.back()
    }
  ];
  id: string;
  formChanged: boolean;
  current_date = new Date();
  @ViewChild('f') ngForm: NgForm;

  // Dropdown data
  priceSources = ['Item Cost', 'Last Purchase Price', 'Standard Price', 'Moving Average'];
  warehouseList: any[] = [];
  itemList: any[] = [];
  accountList: any[] = [];

  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  minDate: string = new Date().toISOString().split('T')[0];

  constructor(
    private fb: FormBuilder,
    private mService: NgbModal,
    private apiService: ApiService,
    private modalService: ModalService,
    public activeModal: NgbActiveModal,
    private toastr: ToastrService,
    private router: Router,
    private uomService: UomConversionService,
    private route: ActivatedRoute,
    private tabService: TabService,
    private alertService: AlertService,
  ) {
    this.uomService.initialize();
  }

  ngOnInit() {
    this.route.params.subscribe(params => {
      if (Object.keys(params).length === 0) {
        this.id = '';
      } else {
        this.id = params['id'] || '';
      }
      this.formChanged = false;
      this.getDropdownData();

      if (this.id == "") {
        this.btnName = "Save";
        this.getNextDocumentNo();
        let posting_date = this.current_date.toISOString().slice(0, 10);
        this.model.posting_date = posting_date;
        this.model.document_date = posting_date;
      } else {
        this.editMode = true;
        this.btnName = "Update";
        this.getItemData(this.id);
      }
    });
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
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
      modalRef.componentInstance.partner_type = "All";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse
        //const index = this.selected_whse.findIndex(item => item.id === warehouse.id);
        // this.model.customer = item;
        // this.model.customer_id = item.id;
        // this.model.name = item.name;
        // this.model.payment_term_id = item.payment_terms_id;
        // this.model.currency_id = item.currency_id;
        this.model.items[index].bp_gl_account_no = item.code
        this.model.items[index].bp_gl_account_name = item.name;
        this.model.items[index].bp_gl_account_id = item.id;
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
      // modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.type = "Item_Group_Exclude";
      modalRef.componentInstance.method = "multipleSelect";
      modalRef.componentInstance.selectedWarehouse.subscribe((selectedFilteredItems: any) => {




        let close_flg = 0;

        let allItemsAdded = true; // Flag to track if all items are added

        selectedFilteredItems.forEach((item) => {
          const itemExists = this.model.items.some(existingItem => existingItem.item_id === item.id);
          let uom_code_id = item.p_uom_name;

          if (uom_code_id == '' || uom_code_id == null) {
            uom_code_id = item.uom_group_id;
          }
          let converted_uom_id = item.uom_group_id;
          let quantity = 1;
          let converted_qty = 1;
          if (converted_uom_id != uom_code_id)
            converted_qty = this.uomService.convertToBase(quantity, uom_code_id, converted_uom_id);

          //if (!itemExists) {
          // Push the item if it does not already exist
          let unique_id = uuidv4();

          const item_new = {
            unique_id: uuidv4(),
            item_no: item.item_no,
            item_id: item.item_id,
            item_description: item.name,
            item_name: item.name,
            warehouse: item.warehouse_name,
            warehouse_id: item.warehouse_id,
            stock_available: item.stock_available || 0,
            // opening_balance: item.stock_available || 1, 
            unit_price: item.item_cost || item.unit_price || 0,
            // total: (item.stock_available || 1) * (item.item_cost || item.unit_price || 0),
            total: (item.opening_balance || 0) * (item.item_cost || item.unit_price || 0),
            account: item.accounts?.account_no,
            account_id: item.accounts?.ca_account_id,
            uom_code: uom_code_id,
            converted_uom_id: item.uom_group_id,
            inventory_account_id: item.inventory_account_id,
            inventory_increase_account_id: item?.inventory_increase_account_id,
            discount: 0.00,
            remarks: '',
            // quantity: 1, 
            // converted_qty: 1 
          };
          item_new['tax_amount'] = this.modalService.calculateTaxTotal(item_new);
          // item_new['total'] = this.calculateTotal(item_new);
          this.model.items = this.model.items.filter(existingItem => existingItem.item_id && existingItem.item_id !== '');

          this.model.items.push(item_new);

          const batchserialno_setup: any = {};
          batchserialno_setup.unique_id = unique_id;
          batchserialno_setup.doc_no = "PD " + this.model.receipt_no;
          batchserialno_setup.item_no = item.item_no;
          batchserialno_setup.item_name = item.name;
          batchserialno_setup.unit_price = item.unit_price;
          batchserialno_setup.warehouse_code = item?.warehouse?.warehouse_code;
          batchserialno_setup.warehouse_name = item?.warehouse?.warehouse_name;
          batchserialno_setup.total_needed = 1;
          batchserialno_setup.total_created = '';
          batchserialno_setup.remaining_created = 1;
          batchserialno_setup.createdBatches = []

          if (item.manage_itemby_id == 2) {

            this.model.items[index].serialno_setup = batchserialno_setup;
          }
          else if (item.manage_itemby_id == 3) {
            this.model.items[index].batches_setup = batchserialno_setup;
          }

          close_flg = 1;
          // } else {
          //   this.alertService.showAlert("Warning!", `Item No ${item.item_no}, Item name ${item.name} already exists.`, "warning");
          //   allItemsAdded = false; // Set flag to false if any item already exists
          // }
        });


        if (close_flg === 1 && allItemsAdded) {
          this.addInput('');

        }

        modalRef.close();
      });
    }


    else if (type == "freight_charges") {
      console.log("this.model.freight_charges:", this.model.freight_charges)
      modalRef = this.mService.open(FreightChargesComponent, modalOptions);
      modalRef.componentInstance.freight_charges = this.model.freight_charges || [];
      modalRef.componentInstance.module_type = 'sales';
      modalRef.componentInstance.freightCharges.subscribe((item: any) => {
        console.log('freight charges:', item);

        this.model.freight_charges = item.freight_charges;
        let freight_tax_amount = item.freight_tax_amount;
        let freight_amount = item.freight_amount;
        this.model.freight_tax_amount = freight_tax_amount;
        // this.model.freight = this.formatNumber(freight_amount);
        // this.updateGrandTotal();
      });
    }

    else if (type == "accounts") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        // this.model.items[index].account = item.account_no;
        // this.model.items[index].account_id = item.id;
        this.model.items[index].bp_gl_account_no = item.account_no;
        this.model.items[index].bp_gl_account_name = item.account_name;
        this.model.items[index].bp_gl_account_id = item.id;
        // this.model.items[index].name = item.account_name; 

        modalRef.close();
      });
    }

    else if (type == "warehouse") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindwhseComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {

        this.model.items[index].warehouse = item.warehouse_code + " - " + item.warehouse_name;
        this.model.items[index].warehouse_name = item.warehouse_code + " - " + item.warehouse_name;
        this.model.items[index].warehouse_code = item.warehouse_code;
        this.model.items[index].warehouse_id = item.id;
        modalRef.close();
      });
    }
    //  modalRef.componentInstance.modalRef = modalRef;
  }
  closeModal() {
    this.activeModal.close();
  }

  getItemData(item_id: any) {
    this.apiService.get('customer-opening/' + item_id)
      .subscribe(
        data => {
          this.model = data.data;
        }
      );
  }

  back() {
    this.tabService.back('finance/customer-opening', this.tabId);
  }

  getNextDocumentNo() {
    this.apiService.get('customer-opening/getNextDocumentNo')
      .subscribe(
        data => {
          // this.model.document_no = data.data;
          this.model.document_no = typeof data.data === 'number' ? data.data.toString() : data.data;
          this.model.ref_no = "STK-OP-" + data.data;
        }
      );
  }

  addInput(item: any) {
    const allItemsHaveIds = this.model.items.every(item => item.item_no != '');
    if (allItemsHaveIds) {
      this.model.items.push({
        item_id: '',
        item_no: '',
        item_description: '',
        warehouse: '',
        opening_balance: 0,
        unit_price: 0,
        total: 0,
        account: ''
      });
    }
  }

  // onInputChange(event: any, index: number, field: string) {
  //   let val = event.target.value;
  //   this.model.items[index][field] = val;

  //   if (field === "opening_balance" || field === "unit_price") {
  //     this.calculateTotal(index);
  //   }
  // }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value
    this.model.items[index][field] = val;

    console.log('items:', this.model.items);
    // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
    //  this.updateGrandTotal();
    if (field == "debit") {
      let total_debit = this.model.items.reduce((sum, item) => {
        const debitTotal = parseFloat(item.debit) || 0;
        console.log(`Item total: ${debitTotal}`);
        return sum + debitTotal;
      }, 0);
      this.model.total_debit = total_debit;
      this.checkRemaining()
    }
    else if (field == "credit") {
      let total_credit = this.model.items.reduce((sum, item) => {
        const creditTotal = parseFloat(item.credit) || 0;
        console.log(`Item total: ${creditTotal}`);
        return sum + creditTotal;
      }, 0);
      this.model.total_credit = total_credit;
      this.checkRemaining()
    }
    else if (field == "quantity") {
      let quotation_quantity = this.model.items[index]['order_quantity'];
      if (val >= quotation_quantity) {
        this.model.items[index]['order_status'] = 2;
      }
      else if (val < quotation_quantity) {
        this.model.items[index]['order_status'] = 1;
      }
    }
  }

  checkRemaining() {
    let total_debit = this.model.total_debit;
    let total_credit = this.model.total_credit;
    let diff = total_debit - total_credit;
    if (diff > 0) {
      this.model.remaining_credit = diff;
      this.model.remaining_debit = '';
      this.model.total_amount = total_credit;
    }
    else {
      this.model.remaining_credit = '';
      this.model.remaining_debit = diff;
      this.model.total_amount = total_debit;
    }
  }
  calculateTotal(index: number) {
    const quantity = parseFloat(this.model.items[index].opening_balance) || 0;
    const unitPrice = parseFloat(this.model.items[index].unit_price) || 0;
    this.model.items[index].total = quantity * unitPrice;
  }

  send() { this.ngForm.onSubmit(undefined); }

  saveFormsubmit(f: NgForm) {
    // Validate required fields
    if (!this.model.posting_date || !this.model.document_date || !this.model.document_no) {
      this.alertService.showAlert("Required Fields", "Please fill in all required fields.");
      return;
    }


    let total_debit = this.model.total_debit;
    let total_credit = this.model.total_credit;
    if (total_debit == 0 || total_credit == 0) {

      this.alertService.showAlert("Accounts", "Enter amount in  'Debit' and 'Credit' columns .");
      return;
    }
    if (total_debit != total_credit) {
      this.alertService.showAlert("Transaction", "Unbalanced Transcation");
      return;
    }

    let dataModel = this.model;
    console.log("dataModel:", dataModel);

    if (this.editMode) {
      this.updateItem(dataModel);
    } else {
      this.saveItem(dataModel);
    }
  }

  saveItem(model: any) {
    this.apiService.post('customer-opening/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            if (this.modelType == "Card")
              this.back();
            else {
              this.selectedStockOpening.emit('');
              this.activeModal.close();
            }
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  updateItem(model: any) {
    let itemId = model.id;
    this.apiService.post('customer-opening/update/' + itemId, model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.back();
          } else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.warehouseList = dataList?.warehouse_list || [];
          this.itemList = dataList?.item_list || [];
          this.accountList = dataList?.account_list || [];
        });
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  validateFutureDate(dateModel: NgModel) {
    if (dateModel.value) {
      const selectedDate = new Date(dateModel.value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (selectedDate < today) {
        dateModel.control.setErrors({ pastDate: true });
      } else {
        dateModel.control.setErrors(null);
      }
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
    modalRef.componentInstance.document_id = journal_id;
  }
}