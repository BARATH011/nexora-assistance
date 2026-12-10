// import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
// import { NgForm } from '@angular/forms';
// import { ActivatedRoute, Router } from '@angular/router';
// import { ToastrService } from 'ngx-toastr';
// import { ApiService } from 'src/app/_services/api.service';
// import { ModalService } from 'src/app/_services/modal.service';

// import { MasterdataService } from 'src/app/_services/masterdata.service';
// import { WarehouseService } from 'src/app/_services/warehouse.service';
// import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
// import { FindcaComponent } from '../accounts/findca/findca.component';
// import { reference } from '@popperjs/core';
// import { CreditCardComponent } from '../credit-card/credit-card.component';
// import { AlertService } from 'src/app/_services/alert.service';
// import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

// @Component({
//   selector: 'app-payment-means',

//   templateUrl: './payment-means.component.html',
//   styleUrl: './payment-means.component.scss',
//   providers: [NumberFormatPipe]
// })
// export class PaymentMeansComponent {


//   loading = false;
//   title: any = "Payment Mode";
//   returnUrl: string | undefined;
//   btnName = "Ok";
//   selectedItems: any = {};
//   current_date = new Date();

//   model: any = {
//     currency_id: '',
//     check_total: '',
//     check_gl_account_id: '',

//     check_details: [
//       {
//         id: '',
//         due_date: (new Date()).toISOString().slice(0, 10),
//         amount: '',
//         country_id: '',
//         bank_name: '',
//         branch: '',
//         account_id: '',
//         check_no: '',
//         check_date: '',
//         type: 'CDC',
//         endors: '',
//         originally_issued_by: '',
//         fiscal_id: '',
//         bank_list: []
//       }
//     ],
//     bank_transfer_gl_account_id: '',
//     bank_transfer_date: '',
//     bank_transfer_reference: '',
//     bank_transfer_total: '',
//     credit_card_total: '',
//     credit_card: [
//       {
//         is_selected: true,
//         id: '',
//         cc_no: '',
//         cc_name: '',
//         credit_card_type_id: '',
//         gl_account_id: '',
//         valid_until: '',
//         id_no: '',
//         telephone: '',
//         payment_method: '',
//         amount_due: '',
//         no_of_payment: '',
//         first_partial_payment: '',
//         each_add_payment: '',
//         voucher_no: '',
//         transaction_type: ''
//       }
//     ],

//     cash_gl_account_id: '',
//     cash_primary_form_item: '',
//     cash_total: '',

//     overall_amount: '',
//     balance_amount: '',
//     discount_percent: '',
//     discount_amount: '',
//     paid_amount: ''

//   };
//   @ViewChild('f') ngForm: NgForm;
//   @Input() openWin: string;
//   @Input() branchList: any[];
//   @Input() itemId: any = { id: "", branch_code: "", branch_name: "" };
//   @Input() payment_means: any = {};
//   @Input() overall_amount: any = 0;
//   @Input() editMode: any;
//   @Output() paymentMeans = new EventEmitter<any>();
//   branchComonent: any;
//   cc_type_list: any[] = [];

//   dataList: any = [];
//   searchIconActive: boolean;
//   country_list: any = [];
//   currency_list: any;
//   bank_list: { [key: number]: any[] } = {}; // Stores bank lists for each row by index
//   type_list: any = ['CDC', 'PDC'];

//   constructor(
//     private route: ActivatedRoute,
//     private router: Router,
//     private modalService: ModalService,
//     private apiService: ApiService,
//     private mService: NgbModal,
//     private masterService: MasterdataService,
//     private warehouseService: WarehouseService,
//     private cdr: ChangeDetectorRef,
//     private zone: NgZone,
//     private alertService: AlertService,
//     private toastr: ToastrService,
//     private activeModel: NgbActiveModal,
//   ) {
//     this.getDropdownData();
//   }

//   ngOnInit() {

//     console.log("payment_means:", this.payment_means);
//     if (this.payment_means?.id == "") {
//       this.title = "Payment Modes";
//     }
//     else {
//       this.title = "Payment Modes";



//     }
//     if (!this.isEmptyObject(this.payment_means)) {
//       this.model = this.payment_means;

//     }
//     this.model.overall_amount = this.overall_amount;
//     console.log("this.payment_means:", this.payment_means)

//     //this.addInput();

//     this.calculatePaidAmount();
//     // this.model = this.itemId;
//     this.warehouseService.getLocationList().subscribe(dataList => {
//       this.cc_type_list = dataList.map((item: any) => {
//         return {
//           id: item.id,
//           name: item.cc_name
//         };
//       });
//     });
//   }

//   ngAfterViewInit() {
//     // this.model.check_details.forEach((detail, i) => {
//     //     if (detail.country_id !== '') {
//     //       //this.selectCountry(detail.country_id, i);
//     //       const selectedCountry = this.country_list.find(country => country.id == detail.country_id);
//     //       if (selectedCountry) {
//     //         detail.bank_list = selectedCountry.bank_list || [];
//     //       }
//     //     }
//     //   });
//   }

//   isEmptyObject(obj: any): boolean {
//     return obj && Object.keys(obj).length === 0 && obj.constructor === Object;
//   }
//   send() { this.ngForm.onSubmit(undefined); }
//   saveFormsubmit(f: NgForm) {

//     if (this.model.overall_amount != this.model.paid_amount) {
//       this.alertService.showAlert("Warning!", "Paid amount does not match the total amount. Please check the payment.", "warning");
//       return;
//     }
//     this.paymentMeans.emit(this.model);
//     this.activeModel.close();
//   }
//   onInputChange(event: any, index: number, field: string) {
//     let val = event.target.value;
//     this.model.check_details[index][field] = val;

//     if (field === "due_date" || field === "amount") {
//       this.addInput();
//       this.calculatePaidAmount();
//     }
//     else if (field == "check_date") {
//       let currentDate = new Date();
//       let current_date = currentDate.toISOString().slice(0, 10);
//       let currentMillis = currentDate.getTime();
//       let targetMillis = new Date(val).getTime();

//       if (currentMillis < targetMillis) {
//         this.model.check_details[index]['type'] = "PDC";
//       }
//       else {
//         this.model.check_details[index]['type'] = "CDC";
//       }
//       // Reset times to compare only dates
//       // let targetDate = new Date(val);
//       // currentDate.setHours(0, 0, 0, 0);
//       // targetDate.setHours(0, 0, 0, 0);

//       // if (currentDate <= targetDate) {
//       //   this.model.check_details[index]['type'] = "PDC";
//       // }
//     }
//   }

//   addInput(): void {
//     const allItemsValid = this.model.check_details.every(
//       detail => detail.due_date !== '' && detail.amount !== ''
//     );

//     let due_date = new Date().toISOString().slice(0, 10);

//     if (allItemsValid) {
//       this.model.check_details.push({
//         id: '',
//         due_date: due_date,
//         amount: '',
//         country_id: '',  // Ensure this is left empty for the new row
//         bank_name: '',
//         branch: '',
//         account_id: '',
//         check_no: '',
//         endors: '',
//         originally_issued_by: '',
//         fiscal_id: '',
//         bank_list: []  // Initialize with an empty array
//       });
//     }
//   }

//   selectCountry(country_id: any, index: number) {
//     const selectedCountry = this.country_list.find(country => country.id == country_id);
//     if (selectedCountry) {
//       this.model.check_details[index].bank_list = selectedCountry.bank_list || [];
//       // this.model.check_details[index].bank_id = '';  // Reset bank selection when country changes
//       // this.model.check_details[index].account_id = '';
//       // this.model.check_details[index].branch = '';
//     } else {
//       this.model.check_details[index].bank_list = [];
//     }
//   }

//   selectBank(bank_id: any, index: number) {
//     const selectedBank = this.model.check_details[index].bank_list.find(bank => bank.id == bank_id);
//     if (selectedBank) {
//       this.model.check_details[index].account_id = selectedBank.account_no;
//       this.model.check_details[index].branch = selectedBank.branch;
//       this.model.check_details[index].bank_gl_account = selectedBank.gl_accounts;
//       this.model.check_details[index].bank_gl_account_id = selectedBank.gl_accounts.id;
//     } else {
//       this.model.check_details[index].account_id = '';
//       this.model.check_details[index].branch = '';
//       this.model.check_details[index].bank_gl_account = { account_no: '' };
//       this.model.check_details[index].bank_gl_account_id = '';
//     }
//   }

//   onchangeDropDown(event: any, index: number, field: string) {
//     let value = event.target.value;
//     this.model.check_details[index][field] = value;
//     if (field === "country_id") {
//       this.selectCountry(value, index);
//     } else if (field === "bank_id") {
//       this.selectBank(value, index);
//     }
//   }



//   getCCName(cc_id: any): string {
//     if (cc_id != '' && this.cc_type_list) {
//       const uom = this.cc_type_list.find(uom => uom.id == cc_id);
//       return uom ? uom.name : '';
//     }
//     else return '';
//   }

//   onCCInputChange(event: any, field: string) {
//     let val = event.target.value;
//     this.selectedItems[field] = val;

//     console.log('items:', this.selectedItems);

//     // Perform additional logic if certain fields are changed
//     if (field === "gl_account_id" || field === "amount_due") {
//       this.addNewVoucher();
//     }
//     else if (field == "credit_card_type_id") {
//       this.selectedItems.cc_name = this.getCCName(val);
//       this.addNewVoucher();
//     }
//     else if (field == 'total') {

//     }
//     this.calculatePaidAmount();
//   }

//   onAmountChange() {
//     this.calculatePaidAmount();
//     this.calculateBalanceAmount();
//   }

//   addNewVoucher() {
//     // Check if all existing items have non-empty 'credit_card_type_id' and 'amount_due'
//     const allItemsValid = this.model.credit_card.every(
//       detail => detail.credit_card_type_id !== '' && detail.amount_due !== ''
//     );

//     // If the condition is met, proceed with the addition of a new item
//     if (allItemsValid) {
//       // Set 'is_selected' to false for all existing items
//       this.model.credit_card.forEach(item => {
//         item.is_selected = false;
//       });

//       // Create a new item and mark it as selected
//       const newItem = {
//         is_selected: true,
//         id: '',
//         cc_no: '',
//         cc_name: '',
//         credit_card_type_id: '',
//         gl_account_id: '',
//         valid_until: '',
//         id_no: '',
//         telephone: '',
//         payment_method: '',
//         amount_due: '',
//         no_of_payment: '',
//         first_partial_payment: '',
//         each_add_payment: '',
//         voucher_no: '',
//         transaction_type: ''
//       };

//       // Push the new item to the array and set it as selectedItems
//       this.model.credit_card.push(newItem);
//       this.selectedItems = newItem;
//     }
//   }

//   toggleSelected(event: any, item: any, index: any) {
//     // Set 'is_selected' to false for all items and true for the selected item
//     this.model.credit_card.forEach(rowitem => rowitem.is_selected = false);
//     item.is_selected = true;

//     // Set selectedItems to reference the selected item
//     this.selectedItems = item;
//   }



//   toggleSearchIcon(active: boolean) {
//     this.searchIconActive = active;
//   }

//   openAddModal(type: string, index: any = ''): void {
//     let modalOptions: NgbModalOptions = {
//       // backdrop: 'static',
//       keyboard: false,
//       size: 'lg'
//     };
//     let modalRef: any;
//     if (type == "check_accounts" || type == "bank_transfer_accounts" || type == "cc_accounts" || type == "cash_accounts" || type == "bank_charges_accounts" || type == "bank_gl_account") {
//       modalRef = this.mService.open(FindcaComponent, modalOptions);
//       // modalRef.componentInstance.item_listed = 3; //purchase item
//       modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
//         // Check if warehouse with the same id already exists in selected_whse
//         if (type == "check_accounts") {
//           this.model.check_gl_account_id = item.id;
//           this.model.check_accounts = item;
//         }
//         else if (type == "bank_transfer_accounts") {
//           this.model.bank_transfer_gl_account_id = item.id;
//           this.model.bank_transfer_accounts = item;
//         }
//         else if (type == "cash_accounts") {
//           this.model.cash_gl_account_id = item.id;
//           this.model.cash_accounts = item;
//         }
//         else if (type == "cc_accounts") {
//           this.selectedItems.gl_account_id = item.id;
//           this.selectedItems.cc_accounts = item;
//         }
//         else if (type == "bank_charges_accounts") {
//           this.model.bank_charges_gl_account_id = item.id;
//           this.model.bank_charges_accounts = item;
//         }
//         else if (type == "bank_gl_account") {
//           this.model.items[index].bank_gl_account_id = item.id;
//           this.model.items[index].bank_gl_account = item;
//         }

//         console.log('this.country_list:' + JSON.stringify(this.model.accounts));
//         modalRef.close();
//       });
//     }
//     else if (type == "credit_cart_type") {
//       modalRef = this.mService.open(CreditCardComponent, modalOptions);

//     }
//   }



//   getDropdownData() {
//     this.apiService.get('businesspartner/getDropdownData')
//       .subscribe(
//         data => {
//           //  console.log(data.message);
//           var dataList = data.data;

//           this.country_list = dataList?.country_list;
//           this.currency_list = dataList?.currency_list;
//           this.cc_type_list = dataList?.cc_type_list;
//           //  console.log('this.country_list:'+JSON.stringify(this.country_list));
//         });
//   }

//   calculatePaidAmount() {
//     let totalAmount = 0;
//     let check_total = 0;
//     // Sum up the amount from check details
//     this.model.check_details.forEach(detail => {
//       if (detail.amount) {
//         totalAmount += parseFloat(detail.amount);
//         check_total += parseFloat(detail.amount);

//       }
//     });
//     this.model.check_total = check_total;
//     // Add the amount from bank transfer
//     if (this.model.bank_transfer_total) {
//       totalAmount += parseFloat(this.model.bank_transfer_total);
//     }
//     let cc_total = 0;
//     // Sum up the amount from credit card vouchers
//     this.model.credit_card.forEach(voucher => {
//       if (voucher.amount_due) {
//         totalAmount += parseFloat(voucher.amount_due);
//         cc_total += parseFloat(voucher.amount_due);
//       }
//     });
//     this.model.credit_card_total = cc_total;

//     // Add the amount from cash
//     if (this.model.cash_total) {
//       totalAmount += parseFloat(this.model.cash_total);
//     }

//     // Set the calculated total amount to paid_amount
//     this.model.paid_amount = totalAmount.toFixed(3); // Optionally format it to two decimal places
//     this.calculateBalanceAmount();
//   }

//   calculateBalanceAmount() {
//     // Ensure overall_amount and paid_amount are numbers before calculating
//     const overallAmount = parseFloat(this.model.overall_amount) || 0;
//     const paidAmount = parseFloat(this.model.paid_amount) || 0;

//     // Calculate balance amount
//     const balanceAmount = overallAmount - paidAmount;

//     // Set the calculated balance amount
//     this.model.balance_amount = balanceAmount.toFixed(3); // Optionally format it to two decimal places
//   }


// }



import { ChangeDetectorRef, Component, EventEmitter, Input, NgZone, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindcaComponent } from '../accounts/findca/findca.component';
import { reference } from '@popperjs/core';
import { CreditCardComponent } from '../credit-card/credit-card.component';
import { AlertService } from 'src/app/_services/alert.service';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';

@Component({
  selector: 'app-payment-means',
  templateUrl: './payment-means.component.html',
  styleUrl: './payment-means.component.scss',
  providers: [NumberFormatPipe]
})
export class PaymentMeansComponent {

  loading = false;
  title: any = "Payment Mode";
  returnUrl: string | undefined;
  btnName = "Ok";
  selectedItems: any = {};
  current_date = new Date();

  model: any = {
  
    check_total: '',
     currency_id: 9,
    check_gl_account_id: '',
    check_details: [
      {
        id: '',
        due_date: (new Date()).toISOString().slice(0, 10),
        amount: '',
        country_id: '',
        bank_name: '',
        branch: '',
        account_id: '',
        check_no: '',
        check_date: '',
        type: 'CDC',
        endors: '',
        originally_issued_by: '',
        fiscal_id: '',
        bank_list: []
      }
    ],
    bank_transfer_gl_account_id: '',
    bank_transfer_date: '',
    bank_transfer_reference: '',
    bank_transfer_total: '',
    credit_card_total: '',
    credit_card: [
      {
        is_selected: true,
        id: '',
        cc_no: '',
        cc_name: '',
        credit_card_type_id: '',
        gl_account_id: '',
        valid_until: '',
        id_no: '',
        telephone: '',
        payment_method: '',
        amount_due: '',
        no_of_payment: '',
        first_partial_payment: '',
        each_add_payment: '',
        voucher_no: '',
        transaction_type: ''
      }
    ],

    cash_gl_account_id: '',
    cash_primary_form_item: '',
    cash_total: '',

    overall_amount: '',
    balance_amount: '',
    discount_percent: '',
    discount_amount: '',
    paid_amount: ''

  };
  @ViewChild('f') ngForm: NgForm;
  @Input() openWin: string;
  @Input() branchList: any[];
  @Input() itemId: any = { id: "", branch_code: "", branch_name: "" };
  @Input() payment_means: any = {};
  @Input() overall_amount: any = 0;
  @Input() editMode: any;
  @Output() paymentMeans = new EventEmitter<any>();
  branchComonent: any;
  cc_type_list: any[] = [];

  dataList: any = [];
  searchIconActive: boolean;
  activeTabId: number = 2;
  country_list: any = [];
  currency_list: any;
  bank_list: { [key: number]: any[] } = {}; // Stores bank lists for each row by index
  type_list: any = ['CDC', 'PDC'];
  allBankList: any[] = [];
  @Input() method_type: any;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private mService: NgbModal,
    private masterService: MasterdataService,
    private warehouseService: WarehouseService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private alertService: AlertService,
    private toastr: ToastrService,
    private activeModel: NgbActiveModal,
  ) {
    this.getDropdownData();
      this.loadAllBanks();
  }

  ngOnInit() {

    console.log("payment_means:", this.payment_means);
    if (this.payment_means?.id == "") {
      this.title = "Payment Modes";
    }
    else {
      this.title = "Payment Modes";
 }

   if (!this.method_type) {
    this.method_type = 'incoming_payment';  // ✅ Default fallback
  }

    //  if (this.method_type == "incoming_payment") {

    // }
    if (!this.isEmptyObject(this.payment_means)) {
      this.model = this.payment_means;

      if (this.model.check_total && parseFloat(this.model.check_total) > 0) {
        this.activeTabId = 1; // Cheque
      } else if (this.model.bank_transfer_total && parseFloat(this.model.bank_transfer_total) > 0) {
        this.activeTabId = 2; // Bank Transfer
      } else if (this.model.cash_total && parseFloat(this.model.cash_total) > 0) {
        this.activeTabId = 4; // Cash
      }
    }

    if (!this.model.currency_id) {
  this.model.currency_id = 9;
}

    this.model.overall_amount = this.overall_amount;
    console.log("this.payment_means:", this.payment_means)

    //this.addInput();

    this.calculatePaidAmount();
    // this.model = this.itemId;
    this.warehouseService.getLocationList().subscribe(dataList => {
      this.cc_type_list = dataList.map((item: any) => {
        return {
          id: item.id,
          name: item.cc_name
        };
      });
    });
  }
  /**
   * Load all banks directly without country filtering
   */
  loadAllBanks(): void {
this.apiService.get('banks')
  .subscribe(data => {
    this.allBankList = data.data || [];

    this.model.items.forEach(item => {
      item.allBankList = this.allBankList;  // attach list to each row
    });
  });


    // this.apiService.get('banks/getAll').subscribe(
    //     (data: any) => {
    //       if (data.success) {
    //         this.allBankList = data.data || [];
    //         console.log('Loaded all banks:', this.allBankList.length);
    //       } else {
    //         console.error('Failed to load banks:', data.message);
    //         this.alertService.showAlert("Error!", "Failed to load bank list.", "error");
    //       }
    //     },
    //     (error) => {
    //       console.error('Error loading banks:', error);
    //       this.alertService.showAlert("Error!", "Error loading bank list. Please try again.", "error");
    //     }
    //   );
  }
  ngAfterViewInit() {
    // this.model.check_details.forEach((detail, i) => {
    //     if (detail.country_id !== '') {
    //       //this.selectCountry(detail.country_id, i);
    //       const selectedCountry = this.country_list.find(country => country.id == detail.country_id);
    //       if (selectedCountry) {
    //         detail.bank_list = selectedCountry.bank_list || [];
    //       }
    //     }
    //   });
  }

  isEmptyObject(obj: any): boolean {
    return obj && Object.keys(obj).length === 0 && obj.constructor === Object;
  }
  send() { this.ngForm.onSubmit(undefined); }
/**
   * Validate cheque details before saving
   */
async validateChequeDetails(): Promise<boolean> {
  const chequeDetails = this.model.check_details;
  const chequeNoSet = new Set();

  for (let i = 0; i < chequeDetails.length; i++) {
    const detail = chequeDetails[i];

    if (!detail.amount && !detail.check_no && !detail.check_date) continue;

    if (!detail.check_no?.trim()) {
      this.alertService.showAlert("Warning!", `Cheque No is required for row ${i + 1}.`, "warning");
      return false;
    }

    if (!detail.check_date) {
      this.alertService.showAlert("Warning!", `Cheque Date is required for row ${i + 1}.`, "warning");
      return false;
    }

    if (chequeNoSet.has(detail.check_no)) {
      this.alertService.showAlert("Warning!", `Duplicate Cheque No "${detail.check_no}" found in row ${i + 1}.`, "warning");
      return false;
    }
    chequeNoSet.add(detail.check_no);

    // ✅ Pass cheque_no + method_type
const apiUrl =
  this.method_type === "incoming_payment"
    ? `incomingpayments/check-cheque/${detail.check_no}/${this.method_type}`
    : `outgoingpayments/check-cheque/${detail.check_no}/${this.method_type}`;

const result: any = await this.apiService.post(apiUrl, {}).toPromise();



    if (result.exists) {
      this.alertService.showAlert(
        "Warning!",
        `Cheque No "${detail.check_no}" already exists in ${this.method_type.replace('_', ' ')}.`,
        "warning"
      );
      return false;
    }
  }

  return true;
}


 /**
   * Validate all payment methods have required fields
   */
  validatePaymentMethods(): boolean {
    // Validate Cheque section
    if (!this.validateChequeDetails()) {
      return false;
    }

    // Validate Bank Transfer section if amount is entered
    if (this.model.bank_transfer_total && parseFloat(this.model.bank_transfer_total) > 0) {
      if (!this.model.bank_transfer_gl_account_id) {
        this.alertService.showAlert("Warning!", "G/L Account is required for Bank Transfer.", "warning");
        return false;
      }
      // if (!this.model.bank_transfer_date) {
      //   this.alertService.showAlert("Warning!", "Transfer Date is required for Bank Transfer.", "warning");
      //   return false;
      // }
    }

    // Validate Cash section if amount is entered
    if (this.model.cash_total && parseFloat(this.model.cash_total) > 0) {
      if (!this.model.cash_gl_account_id) {
        this.alertService.showAlert("Warning!", "G/L Account is required for Cash.", "warning");
        return false;
      }
    }

    return true;
  }
    saveFormsubmit(f: NgForm) {
    // Validate payment methods first
    if (!this.validatePaymentMethods()) {
      return;
    }

    // Validate overall amount matches paid amount
    if (this.model.overall_amount != this.model.paid_amount) {
      this.alertService.showAlert("Warning!", "Paid amount does not match the total amount. Please check the payment.", "warning");
      return;
    }

    // Show success confirmation before emitting
    this.alertService.showAlert("Success!", "Payment details have been saved successfully.", "success").then(() => {
      this.paymentMeans.emit(this.model);
      this.activeModel.close();
    });
  }

  onInputChange(event: any, index: number, field: string) {
    let val = event.target.value;
    this.model.check_details[index][field] = val;

    if (field === "due_date" || field === "amount") {
      this.addInput();
      this.calculatePaidAmount();
    } else if (field == "check_date") {
      this.updateCheckTypeBasedOnDate(val, index);

      // Auto-validate when cheque date changes
      if (val && this.model.check_details[index].check_no) {
        this.validateChequeRow(index);
      }
    } else if (field == "check_no") {
      // Auto-validate when cheque number changes
      if (val && this.model.check_details[index].check_date) {
        this.validateChequeRow(index);
      }
    }
  }

  /**
   * Validate individual cheque row
   */
  validateChequeRow(index: number): void {
    const detail = this.model.check_details[index];

    // Skip validation for empty rows
    if (!detail.amount && !detail.check_no && !detail.check_date) {
      return;
    }

    // Check for duplicate cheque numbers in real-time
    if (detail.check_no) {
      const duplicateIndex = this.model.check_details.findIndex((item: any, i: number) =>
        i !== index && item.check_no === detail.check_no && item.check_no !== ''
      );

      if (duplicateIndex !== -1) {
        this.alertService.showAlert("Warning!", `Cheque No "${detail.check_no}" is already used in another row.`, "warning");
        // Clear the duplicate cheque number
        setTimeout(() => {
          detail.check_no = '';
          this.cdr.detectChanges();
        }, 100);
      }
    }
  }

  /**
   * Update check type based on date comparison
   */
  updateCheckTypeBasedOnDate(selectedDate: string, index: number): void {
    let currentDate = new Date();
    let current_date = currentDate.toISOString().slice(0, 10);
    let currentMillis = currentDate.getTime();
    let targetMillis = new Date(selectedDate).getTime();

    if (currentMillis < targetMillis) {
      this.model.check_details[index]['type'] = "PDC";
    } else {
      this.model.check_details[index]['type'] = "CDC";
    }
  }


  addInput(): void {
    const allItemsValid = this.model.check_details.every(
      detail => detail.due_date !== '' && detail.amount !== ''
    );

    let due_date = new Date().toISOString().slice(0, 10);

    if (allItemsValid) {
      this.model.check_details.push({
        id: '',
        due_date: due_date,
        amount: '',
        country_id: '',  // Ensure this is left empty for the new row
        bank_name: '',
        branch: '',
        account_id: '',
        check_no: '',
        endors: '',
        originally_issued_by: '',
        fiscal_id: '',
        bank_list: []  // Initialize with an empty array
      });
    }
  }

  // selectCountry(country_id: any, index: number) {
  //   const selectedCountry = this.country_list.find(country => country.id == country_id);
  //   if (selectedCountry) {
  //     this.model.check_details[index].bank_list = selectedCountry.bank_list || [];
  //     // this.model.check_details[index].bank_id = '';  // Reset bank selection when country changes
  //     // this.model.check_details[index].account_id = '';
  //     // this.model.check_details[index].branch = '';
  //   } else {
  //     this.model.check_details[index].bank_list = [];
  //   }
  // }
selectCountry(country_id: any, index: number) {
  // No more filtering of banks based on country
  const selectedCountry = this.country_list.find(country => country.id == country_id);

  if (selectedCountry) {
    this.model.check_details[index].country_name = selectedCountry.name;
  }
}
selectBank(bank_id: any, index: number) {
  const selectedBank = this.allBankList.find(bank => bank.id == bank_id);

  if (selectedBank) {
    this.model.check_details[index].account_id = selectedBank.account_no;
    this.model.check_details[index].branch = selectedBank.branch;
    this.model.check_details[index].bank_gl_account = selectedBank.gl_accounts;
    this.model.check_details[index].bank_gl_account_id = selectedBank.gl_accounts?.id;
    this.model.check_details[index].country_id  = selectedBank.country_id;

  } else {
    this.model.check_details[index].account_id = '';
    this.model.check_details[index].branch = '';
    this.model.check_details[index].bank_gl_account = { account_no: '' };
    this.model.check_details[index].bank_gl_account_id = '';
    this.model.check_details[index].country_id  = '';
  }
}


  // selectBank(bank_id: any, index: number) {
  //   const selectedBank = this.model.check_details[index].bank_list.find(bank => bank.id == bank_id);
  //   if (selectedBank) {
  //     this.model.check_details[index].account_id = selectedBank.account_no;
  //     this.model.check_details[index].branch = selectedBank.branch;
  //     this.model.check_details[index].bank_gl_account = selectedBank.gl_accounts;
  //     this.model.check_details[index].bank_gl_account_id = selectedBank.gl_accounts.id;
  //   } else {
  //     this.model.check_details[index].account_id = '';
  //     this.model.check_details[index].branch = '';
  //     this.model.check_details[index].bank_gl_account = { account_no: '' };
  //     this.model.check_details[index].bank_gl_account_id = '';
  //   }
  // }

  onchangeDropDown(event: any, index: number, field: string) {
    let value = event.target.value;
    this.model.check_details[index][field] = value;
    if (field === "country_id") {
      this.selectCountry(value, index);
    } else if (field === "bank_id") {
      this.selectBank(value, index);
    }
  }



  getCCName(cc_id: any): string {
    if (cc_id != '' && this.cc_type_list) {
      const uom = this.cc_type_list.find(uom => uom.id == cc_id);
      return uom ? uom.name : '';
    }
    else return '';
  }

  onCCInputChange(event: any, field: string) {
    let val = event.target.value;
    this.selectedItems[field] = val;

    console.log('items:', this.selectedItems);

    // Perform additional logic if certain fields are changed
    if (field === "gl_account_id" || field === "amount_due") {
      this.addNewVoucher();
    }
    else if (field == "credit_card_type_id") {
      this.selectedItems.cc_name = this.getCCName(val);
      this.addNewVoucher();
    }
    else if (field == 'total') {

    }
    this.calculatePaidAmount();
  }

  onAmountChange() {
    this.calculatePaidAmount();
    this.calculateBalanceAmount();
  }

  addNewVoucher() {
    // Check if all existing items have non-empty 'credit_card_type_id' and 'amount_due'
    const allItemsValid = this.model.credit_card.every(
      detail => detail.credit_card_type_id !== '' && detail.amount_due !== ''
    );

    // If the condition is met, proceed with the addition of a new item
    if (allItemsValid) {
      // Set 'is_selected' to false for all existing items
      this.model.credit_card.forEach(item => {
        item.is_selected = false;
      });

      // Create a new item and mark it as selected
      const newItem = {
        is_selected: true,
        id: '',
        cc_no: '',
        cc_name: '',
        credit_card_type_id: '',
        gl_account_id: '',
        valid_until: '',
        id_no: '',
        telephone: '',
        payment_method: '',
        amount_due: '',
        no_of_payment: '',
        first_partial_payment: '',
        each_add_payment: '',
        voucher_no: '',
        transaction_type: ''
      };

      // Push the new item to the array and set it as selectedItems
      this.model.credit_card.push(newItem);
      this.selectedItems = newItem;
    }
  }

  toggleSelected(event: any, item: any, index: any) {
    // Set 'is_selected' to false for all items and true for the selected item
    this.model.credit_card.forEach(rowitem => rowitem.is_selected = false);
    item.is_selected = true;

    // Set selectedItems to reference the selected item
    this.selectedItems = item;
  }



  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  // openAddModal(type: string, index: any = ''): void {
  //   let modalOptions: NgbModalOptions = {
  //     // backdrop: 'static',
  //     keyboard: false,
  //     size: 'lg'
  //   };
  //   let modalRef: any;
  //   if (type == "check_accounts" || type == "bank_transfer_accounts" || type == "cc_accounts" || type == "cash_accounts" || type == "bank_charges_accounts" || type == "bank_gl_account") {
  //     modalRef = this.mService.open(FindcaComponent, modalOptions);
  //     // modalRef.componentInstance.item_listed = 3; //purchase item
  //     modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
  //       // Check if warehouse with the same id already exists in selected_whse
  //       if (type == "check_accounts") {
  //         this.model.check_gl_account_id = item.id;
  //         this.model.check_accounts = item;
  //       }
  //       else if (type == "bank_transfer_accounts") {
  //         this.model.bank_transfer_gl_account_id = item.id;
  //         this.model.bank_transfer_accounts = item;
  //       }
  //       else if (type == "cash_accounts") {
  //         this.model.cash_gl_account_id = item.id;
  //         this.model.cash_accounts = item;
  //       }
  //       else if (type == "cc_accounts") {
  //         this.selectedItems.gl_account_id = item.id;
  //         this.selectedItems.cc_accounts = item;
  //       }
  //       else if (type == "bank_charges_accounts") {
  //         this.model.bank_charges_gl_account_id = item.id;
  //         this.model.bank_charges_accounts = item;
  //       }
  //       else if (type == "bank_gl_account") {
  //         this.model.items[index].bank_gl_account_id = item.id;
  //         this.model.items[index].bank_gl_account = item;
  //       }

  //       console.log('this.country_list:' + JSON.stringify(this.model.accounts));
  //       modalRef.close();
  //     });
  //   }
  //   else if (type == "credit_cart_type") {
  //     modalRef = this.mService.open(CreditCardComponent, modalOptions);

  //   }
  // }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;

    if (type == "check_accounts" || type == "bank_transfer_accounts" || type == "cc_accounts" || type == "cash_accounts" || type == "bank_charges_accounts" || type == "bank_gl_account") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);


      let accountType = '';
      if (type == "check_accounts" || type == "bank_transfer_accounts" || type == "bank_gl_account") {
        accountType = 'bank';
      } else if (type == "cash_accounts") {
        accountType = 'contra';
      }


      modalRef.componentInstance.accountType = accountType;

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (type == "check_accounts") {
          this.model.check_gl_account_id = item.id;
          this.model.check_accounts = item;
        }
        else if (type == "bank_transfer_accounts") {
          this.model.bank_transfer_gl_account_id = item.id;
          this.model.bank_transfer_accounts = item;
        }
        else if (type == "cash_accounts") {
          this.model.cash_gl_account_id = item.id;
          this.model.cash_accounts = item;
        }
        else if (type == "cc_accounts") {
          this.selectedItems.gl_account_id = item.id;
          this.selectedItems.cc_accounts = item;
        }
        else if (type == "bank_charges_accounts") {
          this.model.bank_charges_gl_account_id = item.id;
          this.model.bank_charges_accounts = item;
        }
        else if (type == "bank_gl_account") {
          this.model.check_details[index].bank_gl_account_id = item.id;
          this.model.check_details[index].bank_gl_account = item;
            console.log('this.country_list:',   this.model.check_details[index].bank_gl_account.account_no);
        }

      
        modalRef.close();
      });
    }
    else if (type == "credit_cart_type") {
      modalRef = this.mService.open(CreditCardComponent, modalOptions);
    }
  }


  getDropdownData() {
    this.apiService.get('businesspartner/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          this.country_list = dataList?.country_list;
          this.currency_list = dataList?.currency_list;
          this.cc_type_list = dataList?.cc_type_list;

          // Load all banks directly
if (!this.model.currency_id) {
      const inr = this.currency_list?.find((c: any) => c.name === 'INR');
      if (inr) this.model.currency_id = inr.id;
    }

          //  console.log('this.country_list:'+JSON.stringify(this.country_list));
        });
  }

  calculatePaidAmount() {
    let totalAmount = 0;
    let check_total = 0;
    // Sum up the amount from check details
    this.model.check_details.forEach(detail => {
      if (detail.amount) {
        totalAmount += parseFloat(detail.amount);
        check_total += parseFloat(detail.amount);

      }
    });
    this.model.check_total = check_total;
    // Add the amount from bank transfer
    if (this.model.bank_transfer_total) {
      totalAmount += parseFloat(this.model.bank_transfer_total);
    }
    let cc_total = 0;
    // Sum up the amount from credit card vouchers
    this.model.credit_card.forEach(voucher => {
      if (voucher.amount_due) {
        totalAmount += parseFloat(voucher.amount_due);
        cc_total += parseFloat(voucher.amount_due);
      }
    });
    this.model.credit_card_total = cc_total;

    // Add the amount from cash
    if (this.model.cash_total) {
      totalAmount += parseFloat(this.model.cash_total);
    }

    // Set the calculated total amount to paid_amount
    this.model.paid_amount = totalAmount.toFixed(3); // Optionally format it to two decimal places
    this.calculateBalanceAmount();
  }

  calculateBalanceAmount() {
    // Ensure overall_amount and paid_amount are numbers before calculating
    const overallAmount = parseFloat(this.model.overall_amount) || 0;
    const paidAmount = parseFloat(this.model.paid_amount) || 0;

    // Calculate balance amount
    const balanceAmount = overallAmount - paidAmount;

    // Set the calculated balance amount
    this.model.balance_amount = balanceAmount.toFixed(3); // Optionally format it to two decimal places
  }


}
