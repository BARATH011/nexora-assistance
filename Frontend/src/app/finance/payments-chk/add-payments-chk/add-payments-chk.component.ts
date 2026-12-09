import { Component, ElementRef, ViewChild, Input, SimpleChanges, Output, EventEmitter,ChangeDetectorRef  } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { AlertService } from 'src/app/_services/alert.service';
import { ApiService } from 'src/app/_services/api.service';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { CreditCardComponent } from 'src/app/masters/credit-card/credit-card.component';
import { PaymentMeansComponent } from 'src/app/masters/payment-means/payment-means.component';
import { WarehousesComponent } from 'src/app/masters/warehouses/warehouses.component';
import { ViewinvoiceComponent } from 'src/app/purchase/ap-invoice/viewinvoice/viewinvoice.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-add-payments-chk',
  standalone: true,
  imports: [SharedModule, FormsModule],
  templateUrl: './add-payments-chk.component.html',
  styleUrl: './add-payments-chk.component.scss',
  providers: [NumberFormatPipe]
})
export class AddPaymentsChkComponent {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;
  @ViewChild('f') ngForm: NgForm;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;

  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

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

  isReadOnly: boolean = true;
  print_flg: boolean;
  private subscription: Subscription;

  loading = false;
  btnName: any;
  searchIconActive: boolean;
  payment_terms_list: any;
  current_date = new Date();
  id: any;
  contact_person_list: any;
   typeList: any[] = [
    {label:'PDC', value:'PDC'},
    {label:'CDC', value:'CDC'},
  ];
  model: any = {
    contents: [{ remarks: '', amount: 0 }],
    check_details: [],
    total_amount: 0,
    total: 0,
    amount_due: 0,
    amt_wrds: '',
    bank_list: []
  };

  editMode = false;
  selectedItems: any;
  item_list: any;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() modelType: any = 'Card';
  @Output() selectedPayments: EventEmitter<any> = new EventEmitter<any>();
  is_disabled: boolean = false;
  bp_type_flg: boolean = false;
  country_list: any = [];
  currency_list: any = [];
  cc_type_list: any = [];
  bank_list: { [key: number]: any[] } = {};

  types = "Payments of Check";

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
    public activeModal: NgbActiveModal,
    private tabService: TabService,
    private contextMenuService: ContextmenuService,
    private iconButtonService: IconButtonService,
    private cdRef: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.initializeSubscription();
    this.tabService.changeFormMenuType(this);
    this.getDropdownData();
    this.fetchAdditionalData();
    this.initializeContentRows();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] || changes['itemId'] == undefined) {
      if (this.itemId != 0) this.setupEditMode(this.itemId);
    }
  }

  initializeSubscription() {
    this.subscription = this.iconButtonService.model$.subscribe((data) => {
      if (data) {
        this.model = data;
        this.is_disabled = this.model.id != '';
        this.initializeContentRows();
        this.calculateTotal();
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
    this.btnName = "Save";
    this.getNextItem();
    this.editMode = true;
    this.is_disabled = false;

    this.model = {
      id: '',
      location_id: 1,
      status: 'Open',
      contents: [{ remarks: '', amount: 0 }],
      total_amount: 0,
      total: 0,
      amount_due: 0,
      amt_wrds: '',
      bank_list: [],
      posting_date: this.current_date.toISOString().slice(0, 10),
      due_date: this.current_date.toISOString().slice(0, 10),
      cheque_date: this.current_date.toISOString().slice(0, 10)
    };

    this.contextMenuOptions = [
      { label: 'Relationship-Map', action: "openRelationshipMap" },
      { label: 'Batch / Serial Number', action: 'batch_serialno' },
      { label: 'Delete', action: 'delete' }
    ];
  }

  setupEditMode(itemId) {
    this.editMode = true;
    this.btnName = "Update";
    this.getItemData(itemId);
    this.is_disabled = false;
  }

  fetchAdditionalData() {
    // Additional data fetching if needed
  }

  /**
   * Initialize content rows with proper structure
   */
  initializeContentRows(): void {
    if (!this.model.contents || this.model.contents.length === 0) {
      this.model.contents = [{ remarks: '', amount: 0 }];
    }

    this.model.contents = this.model.contents.map((item: any) => ({
      remarks: item.remarks || '',
      amount: item.amount || 0
    }));
  }

  /**
   * Add a new content row
   */
  addContentRow(): void {
    if (!this.model.contents) {
      this.model.contents = [];
    }

    this.model.contents.push({ remarks: '', amount: 0 });

    setTimeout(() => {
      const newIndex = this.model.contents.length - 1;
      const remarksInput = document.querySelector(`input[name="remarks${newIndex}"]`) as HTMLInputElement;
      if (remarksInput) {
        remarksInput.focus();
      }
    }, 100);
  }

  /**
   * Remove a content row
   */
  removeContentRow(index: number): void {
    if (this.model.contents.length > 1) {
      this.model.contents.splice(index, 1);
      this.calculateTotal();
    }
  }


  onRemarksInput(event: Event, index: number): void {
  const inputElement = event.target as HTMLInputElement;
  const value = inputElement.value;

  // If this is the last row and user started typing, add a new row
  if (index === this.model.contents.length - 1 && value.trim() !== '') {
    // Use setTimeout to avoid ExpressionChangedAfterItHasBeenCheckedError
    setTimeout(() => {
      this.addContentRow();
    });
  }
}
onAmountInput(event: Event, index: number): void {
  const inputElement = event.target as HTMLInputElement;
  const value = inputElement.value;

  // If this is the last row and user entered a value, add a new row
  if (index === this.model.contents.length - 1 && value !== '' && parseFloat(value) > 0) {
    // Use setTimeout to avoid ExpressionChangedAfterItHasBeenCheckedError
    setTimeout(() => {
      this.addContentRow();
    });
  }
}
  /**
   * Handle Enter key in remarks field
   */
  onRemarksEnter(event: Event, index: number): void {
    event.preventDefault();

    setTimeout(() => {
      const amountInput = document.querySelector(`input[name="amount${index}"]`) as HTMLInputElement;
      if (amountInput) {
        amountInput.focus();
      }
    }, 10);
  }

  onRemarksFocus(index: number): void {
  // If this is the last row and it's empty, add a new row when focused
  if (index === this.model.contents.length - 1 &&
      !this.model.contents[index].remarks &&
      !this.model.contents[index].amount) {
    setTimeout(() => {
      this.addContentRow();
    });
  }
}
  /**
   * Handle Enter key in amount field
   */
  onAmountEnter(event: Event, index: number): void {
    event.preventDefault();

    if (index === this.model.contents.length - 1) {
      this.addContentRow();
    } else {
      setTimeout(() => {
        const nextRemarksInput = document.querySelector(`input[name="remarks${index + 1}"]`) as HTMLInputElement;
        if (nextRemarksInput) {
          nextRemarksInput.focus();
        }
      }, 10);
    }
  }

  /**
   * Handle amount field blur - format the value
   */
  onAmountBlur(item: any): void {
    if (item.amount && typeof item.amount === 'string') {
      item.amount = parseFloat(item.amount);
    }
    this.calculateTotal();
  }

  /**
   * Calculate total from all content rows
   */
  calculateTotal(): void {
    if (!this.model.contents) {
      this.model.total_amount = 0;
      this.model.total = 0;
      this.model.amount_due = 0;
      return;
    }

    const total = this.model.contents.reduce((sum: number, item: any) => {
      const amount = parseFloat(item.amount.toString()) || 0;
      return sum + amount;
    }, 0);

    this.model.total_amount = total;
    this.model.total = total;
    this.model.amount_due = total;

    this.updateAmountInWords(total);
  }

  /**
   * Update amount in words
   */
  updateAmountInWords(amount: number): void {
    if (amount > 0) {
      this.model.amt_wrds = this.convertNumberToWords(amount);
    } else {
      this.model.amt_wrds = '';
    }
  }

  /**
   * Enhanced number to words conversion
   */
  convertNumberToWords(num: number): string {
    if (num === 0) return 'Zero';

    const belowTwenty = [
      'Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
      'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
      'Seventeen', 'Eighteen', 'Nineteen'
    ];

    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    function convertToWords(n: number): string {
      if (n < 20) return belowTwenty[Math.floor(n)];

      if (n < 100) {
        return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + belowTwenty[n % 10] : '');
      }

      if (n < 1000) {
        return belowTwenty[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' and ' + convertToWords(n % 100) : '');
      }

      if (n < 100000) {
        return convertToWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 !== 0 ? ' ' + convertToWords(n % 1000) : '');
      }

      if (n < 10000000) {
        return convertToWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 !== 0 ? ' ' + convertToWords(n % 100000) : '');
      }

      return convertToWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 !== 0 ? ' ' + convertToWords(n % 10000000) : '');
    }

    const wholePart = Math.floor(num);
    const decimalPart = Math.round((num - wholePart) * 100);

    let words = convertToWords(wholePart) + ' Only';

    if (decimalPart > 0) {
      words = convertToWords(wholePart) + ' and ' + convertToWords(decimalPart) + ' Paise Only';
    }

    return words;
  }

  /**
   * Validate content rows before saving
   */
  validateContents(): boolean {
    if (!this.model.contents || this.model.contents.length === 0) {
      this.alertService.showAlert("Warning!", "Please add at least one content row.", "warning");
      return false;
    }

    const validRows = this.model.contents.filter((item: any) =>
      item.remarks?.trim() || item.amount > 0
    );

    if (validRows.length === 0) {
      this.alertService.showAlert("Warning!", "Please enter remarks or amount in at least one row.", "warning");
      return false;
    }

    if (this.model.total <= 0) {
      this.alertService.showAlert("Warning!", "Total amount must be greater than zero.", "warning");
      return false;
    }

    return true;
  }

  onCheckboxChange(event: Event, value: number) {
    const checkbox = event.target as HTMLInputElement;
    if (checkbox.checked) {
      if (!this.selectedItems.includes(value)) {
        this.selectedItems.push(value);
      }
    } else {
      const index = this.selectedItems.indexOf(value);
      if (index > -1) {
        this.selectedItems.splice(index, 1);
      }
    }
    this.model.item_listed = this.selectedItems.join(',');
  }

  isCheckboxSelected(value: number): boolean {
    if (!this.model?.item_listed) return false;
    return this.model?.item_listed.split(',').map(Number).includes(value);
  }

  send() { this.ngForm.onSubmit(undefined); }

  saveFormsubmit(f: NgForm) {
    if (!this.validateContents()) {
      return;
    }

    this.model.contents = this.model.contents.filter((item: any) =>
      item.remarks?.trim() || item.amount > 0
    );

    let dataModel = this.model;
    let itemId = dataModel.id;

    if (itemId == "" || itemId == undefined) {
      this.saveItem(dataModel);
    } else {
      // this.updateItem(dataModel);
    }
  }

  saveItem(model: any) {
    this.apiService.post('paymentcheck/add', model)
    .subscribe(
        data => {
          if (data.status == "success") {
            this.toastr.success(data.message, 'Success');
            this.masterService.setpaymentChkDataList(data.data);
            this.back();
          }
          else {
            this.toastr.error(data.message, 'Error');
          }
        });
  }

  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  setDefaultContactPerson(): void {
    const defaultContact = this.model.vendor.contactPersons.find((person: any) => person.is_default === 1);
    if (defaultContact) {
      this.model.contact_person_id = defaultContact.id;
    }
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
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;

    if (type == "vendor") {
      this.model.bp_type = "3";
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
        this.model.vendor = item;
        this.model.vendor_id = item.id;
        this.model.name = item.name;
        this.contact_person_list = item.contactPersons;
        this.model.journal_remarks = "Outgoing Payments - " + item.code;
        this.setDefaultContactPerson();
        modalRef.close();
      });
    }
    else if (type == "payment_terms") {
      const modalRef = this.mService.open('AddpaytermsComponent', modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
    }
    else if (type == "owner") {
      const modalRef = this.mService.open('FindempComponent', modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.owner = item;
        this.model.owner_id = item.id;
        modalRef.close();
      });
    }
    else if (type == "bp_project") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open(FindbppComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.bp_project = item;
        this.model.bp_project_id = item.id;
        modalRef.close();
      });
    }
    else if (type == "sales_emp") {
      modalOptions = {
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open('SalesempComponent', modalOptions);
    }
    else if (type == "items") {
      modalOptions = {
        keyboard: false,
        size: 'lg'
      };
      modalRef = this.mService.open('FinditemComponent', modalOptions);
      modalRef.componentInstance.item_listed = 3;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.items[index].item_no = item.item_no;
        this.model.items[index].item_id = item.id;
        this.model.items[index].quantity = 1;
        this.model.items[index].unit_price = item.unit_price;
        this.model.items[index].uom_code = item.uom_group_id;
        this.model.items[index].tax_code = item.p_tax_group_id;
        this.model.items[index].discount = 0.00;
        this.model.items[index].item_no = item.item_no;
        modalRef.close();
      });
    }
    else if (type == "enquiry") {
      modalRef = this.mService.open('', modalOptions);
      modalRef.componentInstance.vendor_id = this.model.vendor_id;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        // Handle enquiry selection
      });
    }
    else if (type == "gl_account") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.items[index].gl_account_id = item.id;
        this.model.items[index].gl_account = item;
        this.model.items[index].description = item.account_name;
      });
    }
    else if (type == "payment_means") {
      modalOptions = {
        keyboard: false,
        size: 'xl'
      };
      if (!this.model.total_amount || this.model.total_amount <= 0) {
        this.alertService.showAlert("Warning!", "Total Amount Due must be greater than Zero.", "warning");
        return;
      }
      modalRef = this.mService.open(PaymentMeansComponent, modalOptions);
      modalRef.componentInstance.overall_amount = this.model.total_amount;
      modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.editMode = this.is_disabled;
      modalRef.componentInstance.paymentMeans.subscribe((item: any) => {
        this.model.payment_means = item;
        if (item.bank_charges_gl_account_id) {
          this.model.payment_on_account = true;
          this.model.payment_amount = item.bank_charges_amount;
        }
        this.model.applied_amount = item.paid_amount;
      });
    }
    else if (type == "check_accounts" || type == "bank_transfer_accounts" || type == "cc_accounts" || type == "cash_accounts" || type == "bank_charges_accounts" || type == "bank_gl_account") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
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
          this.model.items[index].bank_gl_account_id = item.id;
          this.model.items[index].bank_gl_account = item;
        }
        modalRef.close();
      });
    }
    else if (type == "credit_cart_type") {
      modalRef = this.mService.open(CreditCardComponent, modalOptions);
    }
  }

  addPayment() {
    // Logic to add payment
  }

  cancel() {
    // Logic to cancel
  }

  deselectAll() {
    // Logic to deselect all
  }

  selectAll() {
    // Logic to select all
  }

  addInSequence() {
    // Logic to add in sequence
  }

  back() {
    this.tabService.back('/payments/outgoing', this.tabId);
  }

  onPayAmountChange(event: any) {
    let payment_amount = parseFloat(event.target.value);
    this.model.open_balance = payment_amount

    const total_amount = this.model.items.filter(item => item.is_selected).reduce((total, item) => total + (item.total_payment || 0), 0);

    this.model.total_amount = total_amount + payment_amount;
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
    }
    return '0.000';
  }

  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    this.contextMenu.show(event, item, this.contextMenuOptions);
  }

  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    this.contextMenu.show(event, '', this.contextMainMenuOptions);
  }

  onOptionSelected(data: any): void {
    const option = data.option;
    const item = data.item;

    switch (option.action) {
      case 'edit':
        // Handle edit action
        break;
      case 'delete':
        // Handle delete action
        break;
      case 'cancel':
        this.modalService.cancelEntry(this, "paymentcheck", this.model.id, (updatedList) => {
          this.masterService.setOutgoingDataList(updatedList);
        });
        break;
    }
  }

  getNextItem() {
    this.apiService.get('paymentcheck/getNextItem')
      .subscribe(
        data => {
          this.model.chkpayment_no = data.data;
        }
      );
  }

  getItemData(item_id: any) {
    this.apiService.get('paymentcheck/' + item_id)
      .subscribe(
        data => {
 this.model = data.data || {};

  // 🔧 Map vendor details correctly
    this.model.vendor = {
      id: this.model.vendor_id,
      name: this.model.vendor_name,
      code: this.model.code
    };
// 🔹 Map bank_gl_account object
        this.model.bank_gl_account = {
          id: this.model.bank_gl_account_id,
          account_no: this.model.account_no,
          account_name: this.model.account_name
        };


     // ✅ Ensure type is set
    this.model.type = this.model.type || 'All';



this.model.contents = this.model.contents || [];

    if (!this.model.contents || this.model.contents.length === 0) {
        this.initializeContentRows(); // only if empty
      }

     // ✅ Preserve totals if backend already sent them
      if (this.model.total && this.model.total > 0) {
        // Just update words based on backend total
        this.updateAmountInWords(this.model.total);
      } else {
        // Otherwise, calculate total from contents
        this.calculateTotal();
      }
this.cdRef.detectChanges();
        }
      );
  }

  getDropdownData() {
    this.apiService.get('businesspartner/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.country_list = dataList?.country_list;
          this.currency_list = dataList?.currency_list;
          this.cc_type_list = dataList?.cc_type_list;
        });
  }

  findRecord() {
    this.title = "View Outgoing Payments";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'paymentcheck');
  }

  addNewRecord() {
    this.title = "View Outgoing Payments";
    this.title = "Add Outgoing Payments";
    this.iconButtonService.addNewRecord('paymentcheck', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Outgoing Payments";
    this.iconButtonService.previousRecord(this.model.id, 'paymentcheck');
  }

  nextRecord() {
    this.title = "View Outgoing Payments";
    this.iconButtonService.nextRecord(this.model.id, 'paymentcheck');
  }

  firstRecord() {
    this.title = "View Outgoing Payments";
    this.iconButtonService.firstRecord('paymentcheck', this.model.id);
  }

  async lastRecord() {
    this.title = "View Outgoing Payments";
    await this.iconButtonService.lastRecord(this.model.id, 'paymentcheck');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'paymentcheck');
  }

  async duplicateRecord() {
    this.title = "Add Outgoing Payments";
    await this.iconButtonService.duplicateRecord('paymentcheck', this.model);
  }

  excelRecord() {
    this.iconButtonService.excelRecord(this.model, 'paymentcheck');
  }

  viewReport() {
    this.iconButtonService.viewReport(this.model, '/reports/tax-invoice');
  }

  onEnterKeyPressed(event: Event) {
    this.iconButtonService.onEnterKeyPressed(event, this.findNo, 'paymentcheck');
    this.isReadOnly = true;
  }

  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;

    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index)
    }
  }

  preventNegative(event: KeyboardEvent): void {
    if (event.key === '-' || event.key === '+' || event.key === 'e') {
      event.preventDefault();
    }
  }

  restrictArrowKeys(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
    }
  }

  onchangeDropDown(event: any, field: string) {
    const value = event.target.value;
    this.model[field] = value;

    if (field === 'country_id') {
      this.selectCountry(value);
    } else if (field === 'bank_id') {
      this.selectBank(value);
    }
  }

  selectCountry(country_id: any) {
    const selectedCountry = this.country_list.find((c: any) => c.id == country_id);

    if (selectedCountry) {
      this.model.bank_list = selectedCountry.bank_list || [];
    } else {
      this.model.bank_list = [];
    }

    this.model.bank_id = '';
    this.model.account_id = '';
    this.model.branch = '';
    this.model.bank_gl_account = {};
    this.model.bank_gl_account_id = '';
  }

  selectBank(bank_id: any) {
    if (!this.model.bank_list || this.model.bank_list.length === 0) {
      return;
    }

    const selectedBank = this.model.bank_list.find((b: any) => b.id == bank_id);

    if (selectedBank) {
      this.model.account_id = selectedBank.account_no || '';
      this.model.branch = selectedBank.branch || '';
      this.model.bank_gl_account = selectedBank.gl_accounts || {};
      this.model.bank_gl_account_id = selectedBank.gl_accounts?.id || '';
    } else {
      this.model.account_id = '';
      this.model.branch = '';
      this.model.bank_gl_account = {};
      this.model.bank_gl_account_id = '';
    }
  }

  onInputChange(event: any, field: string) {
    const value = event.target.value;
    this.model[field] = value;
  }

  updateAttachments(updatedAttachments: any[]) {
    this.model.attachments_list = updatedAttachments;
  }

  onEnterKey(event: any) {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.addContentRow();
    }
  }

  get emptyRows() {
    const minRows = 7;
    const itemsLength = this.model.contents ? this.model.contents.length : 0;
    return Array.from({ length: Math.max(0, minRows - itemsLength) });
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
