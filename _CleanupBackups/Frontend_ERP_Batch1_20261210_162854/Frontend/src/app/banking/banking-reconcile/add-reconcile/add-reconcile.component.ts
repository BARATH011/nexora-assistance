import { Component, Input, OnInit } from '@angular/core';
import { NgForm, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { NgbModal, NgbModalOptions, NgbNavModule } from '@ng-bootstrap/ng-bootstrap';


import { CardComponent } from 'src/app/theme/shared/components/card/card.component';
import { ActivatedRoute, Router } from '@angular/router';
import { ModalService } from 'src/app/_services/modal.service';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AlertService } from 'src/app/_services/alert.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DateFormatPipe } from 'src/app/_pipe/date-format.pipe';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { AddjournalComponent } from 'src/app/finance/journal-entry/addjournal/addjournal.component';
import { AddIncomingComponent } from '../../incoming-payments/add-incoming/add-incoming.component';
import { AddOutgoingComponent } from '../../outgoing-payments/add-outgoing/add-outgoing.component';


@Component({
  selector: 'app-add-reconcile',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './add-reconcile.component.html',
  styleUrls: ['./add-reconcile.component.scss'],
  providers: [NumberFormatPipe]
})
export class AddReconcileComponent implements OnInit {
  // title = 'Add Reconciliation';
  btnName = 'Reconcile';
  loading = false;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  editableRowIndex: number | null = null;



  model: any = {
    id: '',
    account_id: '',
    statement_end_date: '',
    ending_statement_amount: null,
    review_notes: '',
    last_reconciled_balance: null,
    difference_amount: null,
    total_trans_amount: null,
    items: [
      {
        match_group: '',
        date: '',
        type: '',
        tran_no: '',
        name: '',
        memo: '',
        cleared_date: '',
        amount: null
      }
    ]
  };

  accountList = [
    { id: 1, name: 'Cash Account' },
    { id: 2, name: 'Bank Account' },
    { id: 3, name: 'Savings Account' }
  ];
  default_branch_id: any;
  login_user: any;
  bank_list: any;
  searchIconActive: boolean;
  editMode = false;
  current_date = new Date();

  showClearedDateRequired = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,

    private toastr: ToastrService,
    private masterService: MasterdataService,
    private mService: NgbModal,
    private warehouseService: WarehouseService,
    private alertService: AlertService,
    //  public activeModal: NgbActiveModal,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private userService: UsersService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.login_user = this.userService.getEmpDetails();
  }

  ngOnInit(): void {
    this.getDropdownData();
    let curr_date = this.current_date.toISOString().slice(0, 10);
    this.model.statement_end_date = curr_date
  }



  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;
          this.bank_list = dataList?.bank_list;


        });
  }

  addReconcileItem() {
    this.model.reconcile_items.push({
      match_group: '',
      date: '',
      type: '',
      tran_no: '',
      name: '',
      memo: '',
      cleared_date: '',
      amount: null
    });
  }

  deleteReconcileItem(index: number) {
    if (this.model.reconcile_items.length > 1) {
      this.model.reconcile_items.splice(index, 1);
    }
  }

  onRowClick(index: number) {
    this.editableRowIndex = index;
  }

saveFormsubmit(f: NgForm) {
  // 🔹 Validate if cleared_date is required when checkbox checked
  let clearedDateMissing = false;
  this.showClearedDateRequired = false;

  for (let i = 0; i < this.model.items.length; i++) {
    const item = this.model.items[i];
    if (item.match_group) {
      if (!item.cleared_date || item.cleared_date === '') {
        this.showClearedDateRequired = true;
        clearedDateMissing = true;
        this.alertService.showAlert("Warning!", `Please enter Cleared Date for checked row ${i + 1}.`, "warning");
        return; // Stop the form submission here
      }
    }
  }

  if (clearedDateMissing) return; // safety check

  // 🔹 Continue your existing validations
  const itemsData = this.model.items.filter(existingItem => existingItem.document_id && existingItem.match_group);

  if (itemsData.length == 0) {
    this.alertService.showAlert("Warning!", `Please select atleast one Document`, "warning");
    return;
  }

  if (this.model.total_trans_amount == 0) {
    this.alertService.showAlert("Warning!", `Total Transaction amount should not be empty.`, "warning");
    return;
  }

  if (this.model.difference_amount != 0) {
    this.alertService.showAlert("Warning!", "Different Amount must be equal to zero.", "warning");
    return;
  }

  let dataModel = this.model;
  console.log("dataModel:", dataModel);
  let itemId = dataModel.id;

  // 🔹 Confirm and save/update logic
  this.alertService
    .showConfirm('Are you sure?', 'You cannot change this document after you have added it. Continue?')
    .then((result) => {
      if (result.isConfirmed) {
        if (itemId == "" || itemId == undefined) {
          this.saveItem(dataModel);
        } else {
          // this.updateItem(dataModel);
        }
      } else if (result.isDismissed) {
        // Optional: handle cancel
      }
    });
}



  saveItem(model: any) {

    this.apiService.post('bankreconciliation/add', model)
      .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setOutgoingDataList(data.data);
            this.back();
            //this.modalService.close();
            // this.activeModal.close();
          }
          else {
            this.toastr.error(data.message, 'Error');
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
    if (type == "gl_accounts") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      // modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        this.model.gl_account_id = item.id;
        this.model.gl_accounts = item;
        this.getCreditDebitByAccount(item.id);
        console.log('this.country_list:' + JSON.stringify(this.model.accounts));
        modalRef.close();
      });
    }
    else if (type == "journal_entry") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(AddjournalComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.modelType = 'Model';
      modalRef.componentInstance.title = 'Add Journal Entry';

      modalRef.componentInstance.selectedPayments.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        // this.model.gl_account_id = item.id;
        // this.model.gl_accounts = item;
        this.getCreditDebitByAccount(this.model.gl_account_id);
        // console.log('this.country_list:' + JSON.stringify(this.model.accounts));
        modalRef.close();
      });
    }
    else if (type == "incoming_payments") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(AddIncomingComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.modelType = 'Model';
      modalRef.componentInstance.title = 'Add Incoming Payments';
      modalRef.componentInstance.itemId = 0
      modalRef.componentInstance.selectedPayments.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        // this.model.gl_account_id = item.id;
        // this.model.gl_accounts = item;
        this.getCreditDebitByAccount(this.model.gl_account_id);
        // console.log('this.country_list:' + JSON.stringify(this.model.accounts));
        modalRef.close();
      });
    }
    else if (type == "outgoing_payments") {
      modalOptions = {
        // backdrop: 'static',
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(AddOutgoingComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.modelType = 'Model';
      modalRef.componentInstance.title = 'Add Outgoing Payments';
      modalRef.componentInstance.itemId = 0
      modalRef.componentInstance.selectedPayments.subscribe((item: any) => {
        // Check if warehouse with the same id already exists in selected_whse

        // this.model.gl_account_id = item.id;
        // this.model.gl_accounts = item;
        this.getCreditDebitByAccount(this.model.gl_account_id);
        // console.log('this.country_list:' + JSON.stringify(this.model.accounts));
        modalRef.close();
      });
    }
  }



  onInputChange(event: any, index: number, field: string) {
    if (field == "match_group") {
      //this.model.items.forEach(i => i.approved_quote = false);
      let val = event.target.checked;
      this.model.items[index][field] = val;
      console.log('rfq:', val);
      // let balance_due = this.model.items[index]['balance_due'];
      // this.model.items[index]['total_payment'] = balance_due;
    }
    else if (field == "cash_discount_percent") {
      let val = event.target.value
      this.model.items[index][field] = val;
      let balance_due = this.model.items[index]['balance_due'];
      let cash_discount = balance_due * val / 100;
      this.model.items[index]['cash_discount'] = this.formatNumber(cash_discount);

      let total_payment = balance_due - cash_discount;
      this.model.items[index]['total_payment'] = this.formatNumber(total_payment);


    }
    else if (field == "total_payment") {
      let val = event.target.value;
      let balance_due = this.model.items[index]['balance_due'];
      if (val > balance_due) {
        this.alertService.showAlert("Warning!", "Total Payment value should not greater than Balance Due. Please check.", "warning");
        this.model.items[index][field] = 0;
        this.model.items[index]['cash_discount_percent'] = 0;
        this.model.items[index][field].focus();
        return;
      }
      this.model.items[index][field] = val;
      this.model.items[index]['cash_discount_percent'] = 0;
      this.model.items[index]['cash_discount'] = this.formatNumber(0);

    }
    else if (field == "balance_due") {
      let val = event.target.value
      this.model.items[index][field] = val;
      this.model.items[index]['total_payment'] = this.formatNumber(val);
    }

    else {
      let val = event.target.value
      this.model.items[index][field] = val;


      // this.model.items[index].total = this.calculateTotal(this.model.items[index]);
      // this.updateGrandTotal();

    }
    this.calculateSelectedTotal();
  }


  calculateSelectedTotal() {
    // Function to calculate total amount of selected items
    let total_amount = 0;
    total_amount = this.model.items.filter(item => item.match_group).reduce((total, item) => total + parseFloat(item.amount || 0), 0);
    this.model.total_trans_amount = this.formatNumber(total_amount);
    this.model.difference_amount = this.model.ending_statement_amount - this.model.total_trans_amount;

  }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
      // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
    }
    return '0.000';
  }


  getCreditDebitByAccount(account_id) {
    let url_str = "";

    url_str = 'bankreconciliation/getCreditDebitByAccount'

    this.apiService.post(url_str, { account_id: account_id, statement_date: this.model.statement_end_date })
      .subscribe(
        data => {
          this.model.items = data.data;
          this.model.last_reconciled_balance = data?.last_reconciled_balance;
        }
      );
  }

  back() {
    this.tabService.back('/payments/reconcile', this.tabId);
  }

}
