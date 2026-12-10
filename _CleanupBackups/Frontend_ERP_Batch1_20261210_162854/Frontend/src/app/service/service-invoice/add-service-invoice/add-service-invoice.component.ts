import { Component, ElementRef, Input, SimpleChanges, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { AlertService } from 'src/app/_services/alert.service';
import { TabService } from 'src/app/_services/tab.service';
import { UsersService } from 'src/app/_services/users.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { ViewpartnerComponent } from 'src/app/masters/businesspartner/viewpartner/viewpartner.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { AddpaytermsComponent } from 'src/app/masters/paymentterms/addpayterms/addpayterms.component';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { FindAmcComponent } from '../../amc/find-amc/find-amc.component';
import { ModalService } from 'src/app/_services/modal.service';
import { FindServiceCallComponent } from '../../service-call/find-service-call/find-service-call.component';
import { CopyToService } from 'src/app/_services/copy-to.service';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ContextmenuService } from 'src/app/_services/contextmenu.service';

interface PaymentScheduleRow {
  installment_no: number;
  due_date: string;
  amount: number;
  status: string;
}

@Component({
  selector: 'service-addserviceinvoice',
  templateUrl: './add-service-invoice.component.html',
  styleUrl: './add-service-invoice.component.scss'
})
export class AddserviceinvoiceComponent {

  @ViewChild('f') ngForm: NgForm;
  @ViewChild('findNo', { static: false }) findNo!: ElementRef;
  @ViewChild('printContent', { static: false }) printContent!: ElementRef;
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;

  contextMenuOptions: Array<{ label: string; action: string }>;
  contextMainMenuOptions: Array<{ label: string; action: string }>;

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() modalRef?: any;
  @Input() viewMode = false;
  EDITABLE = ['Open'];



  buttonConfig = {
    name: 'Back',
    onclickevent: () => this.back()
  };


  loading = false;
  editMode = false;
  isReadOnly = true;
  btnName: any;
  // is_disabled = false;
  private isProcessingSave = false;
  sales_emp_list: any;
  payment_terms_list: any;
  branch_list: any;
  branchshowroom_list: any;
  enable_branch: any = false;
  selectedSalesEmployee: any = null;
  sales_emp_display_name = '';
  customer_accounts_receivable_id: any = null;
  customer_accounts_receivable_no: string = '';
  customer_accounts_receivable_name: string = '';

  current_date = new Date();

  // Adjust rates/labels to match your GST slabs — id must stay a string
  // since it's bound directly to a <select> value.
  tax_rates_list: any[] = [
    { id: '0', name: 'No Tax', rate: 0 },
    { id: '5', name: 'GST 5%', rate: 5 },
    { id: '9', name: 'GST 9%', rate: 9 },
    { id: '12', name: 'GST 12%', rate: 12 },
    { id: '18', name: 'GST 18%', rate: 18 },
    { id: '28', name: 'GST 28%', rate: 28 }
  ];
  selectedTaxRate = 0;

  // "months" drives both the auto-installment-count calculation and the
  // due-date step between rows. "full" is handled as a special case
  // (always exactly one installment) wherever months is checked.
  payment_frequency_list: any[] = [
    { id: 'full', name: 'Full Payment', months: 0 },
    { id: 'monthly', name: 'Monthly', months: 1 },
    { id: 'quarterly', name: 'Quarterly', months: 3 },
    { id: 'half_yearly', name: 'Half Yearly', months: 6 }
  ];

  iconButtonConfig = [
    { name: 'Print', onclickevent: () => this.printRecord() },
    { name: 'Excel', onclickevent: () => this.excelRecord() },
    { name: 'PDF', onclickevent: () => this.viewReport() },
    { name: 'Find', onclickevent: () => this.findRecord() },
    { name: 'Add New', onclickevent: () => this.addNewRecord() },
    { name: 'First Record', onclickevent: () => this.firstRecord() },
    { name: 'Previous Record', onclickevent: () => this.previousRecord() },
    { name: 'Next Record', onclickevent: () => this.nextRecord() },
    { name: 'Last Record', onclickevent: () => this.lastRecord() },
    { name: 'Duplicate', onclickevent: () => this.duplicateRecord() },
    { name: 'Back', onclickevent: () => this.back() }
  ];

  currency_list: any;
  login_user: any;
  default_branch_id: string;

  model: any = { status: 'Open' };
  paymentSchedule: PaymentScheduleRow[] = [];
  searchIconActive: boolean;

  constructor(
    private apiService: ApiService,
    private toastr: ToastrService,
    private mService: NgbModal,
    private loadingService: LoadingService,
    private modalService: ModalService,
    private alertService: AlertService,
    private tabService: TabService,
    private userService: UsersService,
    private iconButtonService: IconButtonService,
    private copyToService: CopyToService,
    private contextMenuService: ContextmenuService,
  ) {
    this.default_branch_id = this.tabService.getDefaultBranch();
    this.enable_branch = this.tabService.getEnableBranch();
    this.login_user = this.userService.getEmpDetails();
    this.tabService.changeFormMenuType(this);
  }

  ngOnInit() {
    this.getDropdownData();
    if (this.modalRef && this.itemId) {
      this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
    } else {
      this.setupAddMode();
    }
    this.consumeCopyToSeed();
    this.initializeContextMenus();
  }

  private initializeContextMenus() {
    this.contextMenuOptions = this.contextMenuService.getContextMenuOptions1('service_invoice', this.model);
    this.contextMainMenuOptions = this.contextMenuService.getContextMenuOptions1('service_invoice', this.model);
  }

  // Service Call -> Copy To -> Service Invoice
  private consumeCopyToSeed(): void {
    const seed = this.copyToService.consume('servicecall_to_serviceinvoice');
    if (!seed) return;

    this.apiService.get('service-call/' + seed.sourceId).subscribe({
      next: (data: any) => {
        if (data?.data) this.loadPMSDetails(data.data);
      },
      error: () => this.toastr.error('Failed to load Service Call details', 'Error')
    });
  }
  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['itemId'] && this.itemId && !this.modalRef) {
      this.viewMode ? this.setupViewMode(this.itemId) : this.setupEditMode(this.itemId);
    }
  }

  setupViewMode(itemId: number) {
    this.editMode = true;
    this.viewMode = true;
    this.title = 'View Service Invoice';
    this.getItemData(itemId);
  }

  ngOnDestroy() {
    this.model = null;
  }

  // ==================== SETUP ====================
  onMainRightClick(event: MouseEvent): void {
    event.preventDefault();
    if (this.contextMainMenuOptions) {
      this.contextMenu.show(event, '', this.contextMainMenuOptions);
    }
  }

  onOptionSelected(data: any): void {
    const option = data.option;

    switch (option.action) {
      case 'cancel':
        // Cancelling a Service Invoice reverses its journal entry (same
        // journal_id, debit/credit swapped) server-side, so a reason is required.
        this.modalService.cancelEntryWithReason(this, 'serviceinvoice', this.model.id, () => {
          this.getItemData(this.model.id);
        });
        break;
      case 'close':
        this.modalService.closeEntry(this, 'serviceinvoice', this.model.id, () => { });
        break;
      case 'viewReport':
        this.viewReport();
        break;
      case 'openRelationshipMap':
        this.modalService.openRelationshipMap('service_invoice', this.model.id, 'service');
        break;
    }
  }

  viewLogs(): void {
    this.modalService.viewDocumentLog('serviceinvoice', this.model.id);
  }

  get canEdit(): boolean {
    return !this.viewMode && this.EDITABLE.includes(this.model.status);
  }
  get is_disabled(): boolean {
    return !this.canEdit;
  }

  setupAddMode() {

    // this.is_disabled = false;
    this.btnName = 'Save';
    this.editMode = true;
    const invoice_date = this.current_date.toISOString().slice(0, 10);

    this.model = {
      id: '',
      status: 'Open',
      customer_id: '',
      customer: {},
      name: '',
      service_invoice_no: '',
      invoice_date: this.current_date.toISOString().slice(0, 10),
      posting_date: this.current_date.toISOString().slice(0, 10),
      due_date: '',
      branch_id: this.default_branch_id,
      currency_id: '',
      exchange_rate: 1,
      gl_account_id: '',
      gl_account_no: '',
      gl_account_name: '',
      description: '',
      amount: 0,
      tax_rate_id: '0',
      tax_percentage: 0,
      tax_amount: 0,
      round_off: 0,
      total: 0,
      payment_frequency: 'full',
      service_start_date: invoice_date,
      service_end_date: '',
      no_of_installments: 1,
      narration: '',
      owner_id: this.login_user?.id,
      owner: this.login_user || {}
    };

    this.selectedTaxRate = 0;
    this.paymentSchedule = [];
    this.setDefaultCurrencyIfNeeded();
    this.getNextItem();
    this.setDefaultGlAccount();
  }

  // New invoices default to GL Account 2506, with the account's own name as
  // the description, so the user doesn't have to pick it manually every time.
  private readonly DEFAULT_GL_ACCOUNT_ID = 2506;
  private setDefaultGlAccount(): void {
    this.apiService.get('caccount/' + this.DEFAULT_GL_ACCOUNT_ID).subscribe({
      next: (res: any) => {
        const account = res?.data;
        if (!account) return;
        this.model.gl_account_id = account.id;
        this.model.gl_account_no = account.account_no;
        this.model.gl_account_name = account.account_name;
        this.model.description = account.account_name;
      },
      error: () => { }
    });
  }

  setupEditMode(itemId: any) {
    this.editMode = true;
    this.btnName = 'Update';
    this.getItemData(itemId);
  }

  getSalesEmployeeName(): string {
    if (this.selectedSalesEmployee?.name) return this.selectedSalesEmployee.name;
    if (this.model.sales_emp_id && this.sales_emp_list?.length) {
      const found = this.sales_emp_list.find(emp => emp.id == this.model.sales_emp_id);
      if (found) {
        this.selectedSalesEmployee = found;
        return found.name;
      }
    }
    // Dropdown data may not have loaded yet when this renders — fall back to
    // the name the backend already computed for the saved sales_emp_id.
    return this.model.sales_employee_name || '';
  }

  initializeDefaultSalesEmployee(): void {
    if (this.login_user?.id && this.sales_emp_list?.length) {
      const found = this.sales_emp_list.find(emp => emp.id == this.login_user.id);
      if (found) {
        this.selectedSalesEmployee = found;
        this.model.sales_emp_id = found.id;
        this.sales_emp_display_name = found.name;
      }
    }
  }

  private checkCustomerMasterFields(customer: any, customerName?: string): void {
    if (!customer) return;
    const missingParts: string[] = [];
    if (!customer.accounts_receivable_id) missingParts.push('Accounts Receivable account');
    if (!customer.sales_emp_id) missingParts.push('Sales Employee');
    if (missingParts.length) {
      this.alertService.showAlert(
        'Warning!',
        `${missingParts.join(' and ')} ${missingParts.length > 1 ? 'are' : 'is'} not set for "${customerName || customer.name || this.model.name}". Please update ${missingParts.length > 1 ? 'them' : 'it'} in the Business Partner master before saving this invoice.`,
        'warning'
      );
    }
  }

  onPaymentTermChange() {
    this.calculateDueDate();
  }

  calculateDueDate() {
    if (!this.model.payment_term_id) return;
    const term = this.payment_terms_list?.find(t => t.id == this.model.payment_term_id);
    if (!term || term.no_of_days === undefined) return;

    let baseDate: Date;
    switch (term.due_date_based_on) {
      case 'Document Date':
        if (!this.model.invoice_date) return;
        baseDate = new Date(this.model.invoice_date);
        break;
      case 'Posting Date':
        baseDate = this.model.posting_date ? new Date(this.model.posting_date) : new Date();
        break;
      default:
        baseDate = new Date();
    }

    const dueDate = new Date(baseDate);
    const name = term.name ? term.name.toLowerCase() : '';
    if (!(name.includes('cash') || term.no_of_days === 0)) {
      dueDate.setDate(baseDate.getDate() + term.no_of_days);
    }
    this.model.due_date = dueDate.toISOString().split('T')[0];
    this.generatePaymentSchedule();
  }

  getCompanyDisplayName(name: string): string {
    return name === 'EFS' ? 'ENERGY FITNESS AND SPORTS' : 'TRINETHRAN ENTERPRISES';
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe(data => {
      const dataList = data.data;
      this.currency_list = dataList?.currency_list;
      this.sales_emp_list = dataList?.sales_emp_list;
      this.payment_terms_list = dataList?.payment_terms_list;
      this.branch_list = dataList?.branch_list;
      this.branchshowroom_list = dataList?.branchshowroom_list;
      this.setDefaultCurrencyIfNeeded();
      if (!this.model.sales_emp_id) {
        this.initializeDefaultSalesEmployee();
      } else if (this.sales_emp_list) {
        const found = this.sales_emp_list.find((emp: any) => emp.id == this.model.sales_emp_id);
        if (found) {
          this.selectedSalesEmployee = found;
          this.sales_emp_display_name = found.name;
        }
      }
    });
  }

  back() {
    if (this.modalRef) { this.modalRef.close(); return; }
    this.tabService.back('sales/serviceinvoice', this.tabId);
  }

  getNextItem() {
    this.apiService.post('documentnumbering/getNextItem', { code_type: '', menu_id: this.menuId })
      .subscribe(data => {
        if (data.data != '') {
          this.model.service_invoice_no = data.data;
        } else {
          this.model.service_invoice_no = '';
          this.alertService.showAlert('Warning!', 'Please set the Document number format.', 'warning');
        }
      });
  }

  private toDateInput(value: any): string {
    if (!value) return '';
    // already in the right format
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

    const d = new Date(value);
    if (isNaN(d.getTime())) return '';

    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  private pickDefaultContactId(customer: any): number | null {
  const list = customer?.contactPersons;
  if (!list?.length) return null;
  const def = list.find((p: any) => p.is_default === 1);
  return (def || list[0]).id;
}

  getItemData(itemId: any) {
    this.apiService.get('serviceinvoice/' + itemId).subscribe(data => {
      this.model = data.data;
      this.model.invoice_date = this.toDateInput(this.model.invoice_date);
      this.model.posting_date = this.toDateInput(this.model.posting_date);
      this.model.due_date = this.toDateInput(this.model.due_date);
      this.model.service_start_date = this.toDateInput(this.model.service_start_date);
      this.model.service_end_date = this.toDateInput(this.model.service_end_date);
      this.model.amount = this.formatNumber(this.model.amount || 0);
      this.model.tax_amount = this.formatNumber(this.model.tax_amount || 0);
      this.model.round_off = this.formatNumber(this.model.round_off || 0);
      this.model.total = this.formatNumber(this.model.total || 0);
      this.model.contact_person_id = this.pickDefaultContactId(this.model.customer);
      this.selectedTaxRate = parseFloat(this.model.tax_percentage) || 0;
      this.paymentSchedule = (this.model.payment_schedule || []).map((row: any, i: number) => ({
        installment_no: row.installment_no || i + 1,
        due_date: row.due_date,
        amount: parseFloat(row.amount) || 0,
        status: row.status || 'Pending'
      }));
      this.setDefaultCurrencyIfNeeded();
      this.model = { ...this.model };
      this.initializeContextMenus();
    });
  }

  // ==================== FORMAT / CURRENCY ====================

  formatNumber(value: any): string {
    if (value !== null && value !== undefined && !isNaN(parseFloat(value))) {
      return parseFloat(value).toFixed(2);
    }
    return '0.00';
  }

  getDefaultCurrencyId(): number | null {
    try {
      const localCurrencyStr = localStorage.getItem('localCurrency');
      if (localCurrencyStr) {
        return JSON.parse(localCurrencyStr).id;
      }
    } catch (e) {
      console.error('Error parsing localCurrency:', e);
    }
    if (this.currency_list?.length) {
      const inrCurrency = this.currency_list.find((c: any) => c.code === 'INR');
      return inrCurrency ? inrCurrency.id : this.currency_list[0]?.id;
    }
    return null;
  }

  setDefaultCurrencyIfNeeded() {
    const hasValidCurrency = this.model.currency_id && this.currency_list?.some((c: any) => c.id == this.model.currency_id);
    if (!hasValidCurrency && this.currency_list?.length) {
      this.model.currency_id = this.getDefaultCurrencyId() || this.currency_list[0]?.id;
      this.model.exchange_rate = 1;
    }
  }

  selectInputText(event: any): void {
    const input = event.target as HTMLInputElement;
    input.select();
  }

  // ==================== AMOUNT / TAX / TOTAL ====================

  onAmountChange(): void {
    this.recalculateTotals();
  }

  onTaxRateChange(event: any): void {
    const selectedId = event.target.value;
    const matched = this.tax_rates_list.find(t => t.id == selectedId);
    this.model.tax_rate_id = selectedId;
    this.selectedTaxRate = matched ? matched.rate : 0;
    this.recalculateTotals();
  }

  onRoundOffChange(): void {
    this.recalculateTotals();
  }

  private recalculateTotals(): void {
    const amount = parseFloat(this.model.amount) || 0;
    const taxPct = parseFloat(this.selectedTaxRate as any) || 0;
    const taxAmount = parseFloat(((amount * taxPct) / 100).toFixed(2));
    const roundOff = parseFloat(this.model.round_off) || 0;

    this.model.tax_percentage = taxPct;
    this.model.tax_amount = taxAmount;
    this.model.total = parseFloat((amount + taxAmount + roundOff).toFixed(2));

    // Whenever the total changes, regenerate the schedule so it can never
    // silently drift out of sync with the invoice total. Any manual edits
    // made to individual installment amounts are intentionally overwritten
    // here — that's the trade-off for guaranteeing the totals always match.
    if (this.paymentSchedule.length > 0) {
      this.generatePaymentSchedule();
    }
  }

  // ==================== PAYMENT FREQUENCY / SCHEDULE ====================

  onPaymentFrequencyChange(): void {
    this.generatePaymentSchedule();
  }

  onServiceDatesChange(): void {
    if (this.model.payment_frequency === 'full') return;
    this.calculateInstallmentsFromDates();
  }

  private calculateInstallmentsFromDates(): void {
    const freq = this.payment_frequency_list.find(f => f.id === this.model.payment_frequency);
    if (!freq || !freq.months) return;
    if (!this.model.service_start_date || !this.model.service_end_date) return;

    const start = new Date(this.model.service_start_date);
    const end = new Date(this.model.service_end_date);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) return;

    const monthsBetween = (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth());
    this.model.no_of_installments = Math.max(1, Math.ceil(monthsBetween / freq.months));
    this.generatePaymentSchedule();
  }

  private addMonthsToDate(date: string | Date, months: number): string {
    const d = new Date(date);
    d.setMonth(d.getMonth() + months);
    return d.toISOString().slice(0, 10);
  }

  viewCustomerDetails(): void {
    if (!this.model.customer_id) {
      this.alertService.showAlert('Warning', 'No customer selected to view.', 'warning');
      return;
    }

    const modalRef = this.mService.open(ViewpartnerComponent, {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
    });

    modalRef.componentInstance.title = 'View Business Partner';
    modalRef.componentInstance.itemId = this.model.customer_id;
  }

  generatePaymentSchedule(): void {
    const total = parseFloat(this.model.total) || 0;

    if (total <= 0) {
      this.paymentSchedule = [];
      return;
    }

    if (!this.model.payment_frequency || this.model.payment_frequency === 'full') {
      this.paymentSchedule = [{
        installment_no: 1,
        due_date: this.model.due_date || this.model.invoice_date || this.current_date.toISOString().slice(0, 10),
        amount: total,
        status: 'Pending'
      }];
      this.model.no_of_installments = 1;
      return;
    }

    const freq = this.payment_frequency_list.find(f => f.id === this.model.payment_frequency);
    const intervalMonths = freq?.months || 1;
    let count = parseInt(this.model.no_of_installments, 10);
    if (!count || count < 1) count = 1;

    const startDate = this.model.service_start_date || this.model.invoice_date || this.current_date.toISOString().slice(0, 10);

    // Floor each installment so the running sum never exceeds the total,
    // then push whatever remains onto the last row — this is what keeps
    // rounding from ever making the schedule not add up exactly.
    const baseAmount = Math.floor((total / count) * 100) / 100;
    const rows: PaymentScheduleRow[] = [];
    let distributed = 0;

    for (let i = 0; i < count; i++) {
      const isLast = i === count - 1;
      const amount = isLast ? parseFloat((total - distributed).toFixed(2)) : baseAmount;
      distributed = parseFloat((distributed + amount).toFixed(2));

      rows.push({
        installment_no: i + 1,
        due_date: this.addMonthsToDate(startDate, intervalMonths * i),
        amount: amount,
        status: 'Pending'
      });
    }

    this.paymentSchedule = rows;
  }

  onInstallmentAmountChange(index: number): void {
    const row = this.paymentSchedule[index];
    row.amount = parseFloat(row.amount as any) || 0;
  }

  addInstallmentRow(): void {
    const nextNo = this.paymentSchedule.length + 1;
    const lastRow = this.paymentSchedule[this.paymentSchedule.length - 1];
    const freq = this.payment_frequency_list.find(f => f.id === this.model.payment_frequency);
    const intervalMonths = freq?.months || 1;
    const dueDate = lastRow
      ? this.addMonthsToDate(lastRow.due_date, intervalMonths)
      : (this.model.invoice_date || this.current_date.toISOString().slice(0, 10));

    this.paymentSchedule.push({
      installment_no: nextNo,
      due_date: dueDate,
      amount: 0,
      status: 'Pending'
    });
    this.model.no_of_installments = this.paymentSchedule.length;
  }

  removeInstallmentRow(index: number): void {
    if (this.paymentSchedule.length <= 1) return;
    this.paymentSchedule.splice(index, 1);
    this.paymentSchedule.forEach((row, i) => row.installment_no = i + 1);
    this.model.no_of_installments = this.paymentSchedule.length;
  }

  get totalScheduledAmount(): number {
    const sum = this.paymentSchedule.reduce((s, row) => s + (parseFloat(row.amount as any) || 0), 0);
    return parseFloat(sum.toFixed(2));
  }

  get scheduleMismatch(): boolean {
    if (this.paymentSchedule.length === 0) return false;
    return Math.abs(this.totalScheduledAmount - (parseFloat(this.model.total) || 0)) > 0.01;
  }

  // ==================== MODALS ====================

  openAddModal(type: string): void {
    if (!this.canEdit) return;
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };

    if (type === 'customer') {
      const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = 'Customer';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.customer = item;
        this.model.customer_id = item.id;
        this.model.name = item.name;
        this.model.payment_term_id = item.payment_terms_id;
        this.model.sales_emp_id = item.sales_emp_id;
        this.selectedSalesEmployee = null;
        this.sales_emp_display_name = '';
        if (item.sales_emp_id && this.sales_emp_list?.length) {
          const found = this.sales_emp_list.find((e: any) => e.id == item.sales_emp_id);
          if (found) {
            this.selectedSalesEmployee = found;
            this.sales_emp_display_name = found.name;
          }
        }
        if (item.currency_id) this.model.currency_id = item.currency_id;

        const defaultContact = item.contactPersons?.find((p: any) => p.is_default === 1);
        if (defaultContact) this.model.contact_person_id = defaultContact.id;

        if (this.model.payment_term_id) this.calculateDueDate();
        this.checkCustomerMasterFields(item, item.name);
        modalRef.close();
      });
    }
    else if (type === 'gl_account') {
      const modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.gl_account_id = item.id;
        this.model.gl_account_no = item.account_no;
        this.model.gl_account_name = item.account_name;
        modalRef.close();
      });
    }
    else if (type === 'Service') {
      const modalRef = this.mService.open(FindServiceCallComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;

      // Pass customer_id so the modal can filter PMS records for this customer
      if (this.model.customer_id) {
        modalRef.componentInstance.customer_id = this.model.customer_id;
      }

      // Only show Open PMS records by default
      modalRef.componentInstance.status = 'Open';

      modalRef.componentInstance.type = 'Invoice';

      // FindServiceCallComponent emits a single object via selectedServiceCall
      // (it has no selectedAMC output — that mismatch was why picking a
      // Service Call here never filled anything in).
      modalRef.componentInstance.selectedServiceCall.subscribe((serviceCall: any) => {
        if (Array.isArray(serviceCall)) {
          if (serviceCall.length > 0) {
            this.loadPMSDetails(serviceCall[0]);
          }
        } else {
          this.loadPMSDetails(serviceCall);
        }
        modalRef.close();
      });
    }
    else if (type === 'amc') {
      const modalRef = this.mService.open(FindAmcComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;

      // Pass customer_id so the modal can filter PMS records for this customer
      if (this.model.customer_id) {
        modalRef.componentInstance.customer_id = this.model.customer_id;
      }

      // Only show Open PMS records by default
      modalRef.componentInstance.status = 'Open';

      // Modal emits either a single object or an array
      modalRef.componentInstance.selectedAMC.subscribe((pms: any) => {
        if (Array.isArray(pms)) {
          if (pms.length > 0) {
            console.log('Loading PMS1:', pms);
            this.loadPMSDetails(pms[0]);
          }
        } else {
          console.log('Loading PMS2:', pms);
          this.loadPMSDetails(pms);
        }
        modalRef.close();
      });
    }
    else if (type === 'engineer') {
      const modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'Engineer';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.service_engineer_id = item.id;
        this.model.service_engineer_name = item.name;
        modalRef.close();
      });
    }
  }

  viewDocument(journal_id: any) {
    this.modalService.viewDocument('Journal Entry', journal_id);
  }

  loadPMSDetails(pms: any) {
    console.log('Loading PMS:', pms);
    if (!pms) return;

    // Map PMS fields onto the service-call model
    this.model.amc_id = pms.id || '';
    this.model.amc_date = pms.amc_date || '';
    this.model.contract_id = pms.id || '';
    this.model.contract_status = pms.status || '';
    this.model.start_date = pms.start_date || '';
    this.model.end_date = pms.end_date || '';
    this.model.invoice_no = pms.invoice_no || '';
    this.model.amc_no = pms.amc_no || '';

    // Customer / location info
    if (pms.customer) {
      this.model.customer = pms.customer;
      this.model.customer_id = pms.customer.id;
      this.model.customer_name = pms.customer.name || '';
    } else if (pms.customer_id) {
      this.model.customer_id = pms.customer_id;
      this.model.customer_name = pms.customer_name || '';
    }

    this.model.branch_location = pms.branch_location || this.model.branch_location;
    this.model.contact_person = pms.contact_person || this.model.contact_person;
    this.model.mobile_number = pms.mobile_num || this.model.mobile_number;
    this.model.email_id = pms.email_id || this.model.email_id;
    this.model.sales_invoice_no = pms.invoice_no || this.model.sales_invoice_no;
    this.model.service_start_date = pms.start_date || this.model.service_start_date
    this.model.service_end_date = pms.end_date || this.model.service_end_date

    // Only present when the source is a Service Call (not AMC/PMS) — these
    // don't persist as their own columns, they're carried via contract_id and
    // re-derived (ServiceInvoice.getById) whenever the invoice is reopened.
    if (pms.service_call_num) {
      this.model.service_call_num = pms.service_call_num;
      // For a Service Call, the number of service days comes from its CSR
      // Days tab (one row per visit day) rather than a typed start/end range.
      this.model.no_of_service_days = (pms.csr_days || []).length;
    }
    // Service Engineer: pulled from the parent AMC/PMS/Service Call, but the
    // user can still reassign it manually afterwards (see openAddModal 'engineer').
    if (pms.service_engineer_id || pms.assigned_engineer_id) {
      this.model.service_engineer_id = pms.service_engineer_id || pms.assigned_engineer_id;
    }
    if (pms.service_engineer_name || pms.assigned_engineer_name) {
      this.model.service_engineer_name = pms.service_engineer_name || pms.assigned_engineer_name;
    }

    // Load PMS line items into equipment_info
    // (Your controller returns them under `items_info`.)
    // if (pms.items_info && pms.items_info.length > 0) {
    //   this.loadCompletionItems(pms.items_info);
    // } else if (pms.equipment_info && pms.equipment_info.length > 0) {
    //   // Fallback if backend aliases it
    //   this.loadCompletionItems(pms.equipment_info);
    // }

    this.toastr.success('PMS loaded successfully', 'Success');
  }

  // ==================== SAVE ====================

  async saveFormsubmit(f: NgForm) {
    if (this.viewMode) return;
    if (!f.valid) return;
    if (this.isProcessingSave) return;

    if (!this.model.gl_account_id) {
      this.alertService.showAlert('Warning!', 'Please select a G/L Account.', 'warning');
      return;
    }

    if (!this.model.amount || parseFloat(this.model.amount) <= 0) {
      this.alertService.showAlert('Warning!', 'Amount must be greater than zero.', 'warning');
      return;
    }

    // if (this.paymentSchedule.length === 0) {
    //   this.generatePaymentSchedule();
    // }

    // if (this.scheduleMismatch) {
    //   this.alertService.showAlert(
    //     'Warning!',
    //     `Payment schedule total (${this.formatNumber(this.totalScheduledAmount)}) does not match the invoice total (${this.formatNumber(this.model.total)}).`,
    //     'warning'
    //   );
    //   return;
    // }

    this.isProcessingSave = true;

    try {
      const result = await this.alertService.showConfirm('Are you sure?', 'You cannot change this document after you have added it. Continue?');
      if (result.isConfirmed) {
        const payload = { ...this.model, payment_schedule: this.paymentSchedule };
        if (!this.model.id) {
          this.saveItem(payload);
        } else {
          this.updateItem(payload);
        }
      } else {
        this.isProcessingSave = false;
      }
    } catch (error) {
      console.error('Error during save process:', error);
      this.isProcessingSave = false;
    }
  }

  saveItem(model: any) {
    this.apiService.post('serviceinvoice/add', model).subscribe({
      next: (data: any) => {
        if (data.status === 'success') {
          this.toastr.success(data.message, 'Success');
          this.back();
        } else {
          this.toastr.error(data.message, 'Error');
        }
        this.isProcessingSave = false;
      },
      error: (error) => {
        console.error(error);
        this.toastr.error('Error saving record', 'Error');
        this.isProcessingSave = false;
      }
    });
  }

  updateItem(model: any) {
    this.loadingService.show();
    const itemId = model.id;
    this.apiService.post('serviceinvoice/update/' + itemId, model).subscribe({
      next: (data: any) => {
        if (data.status === 'success') {
          this.toastr.success(data.message, 'Success');
          this.back();
        } else {
          this.toastr.error(data.message, 'Error');
        }
        this.isProcessingSave = false;
      },
      error: (error) => {
        console.error('Error updating service invoice:', error);
        this.toastr.error('Error updating record', 'Error');
        this.isProcessingSave = false;
      },
      complete: () => this.loadingService.hide()
    });
  }

  // back() {
  //   this.tabService.back('sales/serviceinvoice', this.tabId);
  // }

  trackByIndex(index: number): number {
    return index;
  }
  // ========== SECTION 16: Icon Button Methods ==========
  findRecord() {
    this.title = "View Service Contract";
    this.isReadOnly = false;
    this.iconButtonService.findRecord(this.findNo, this.iconButtonService.model, 'service-contract');
  }

  addNewRecord() {
    this.title = "Add Service Contract";
    this.iconButtonService.addNewRecord('service-contract', this, this.model.id);
  }

  previousRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.previousRecord(this.model.id, 'service-contract');
  }

  nextRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.nextRecord(this.model.id, 'service-contract');
  }

  firstRecord() {
    this.title = "View Service Contract";
    this.iconButtonService.firstRecord('service-contract', this.model.id);
  }

  async lastRecord() {
    this.title = "View Service Contract";
    await this.iconButtonService.lastRecord(this.model.id, 'service-contract');
  }

  printRecord() {
    this.iconButtonService.printRecord(this.printContent, 'service-contract');
  }

  async duplicateRecord() {
    this.title = "Add Service Contract";
    await this.iconButtonService.duplicateRecord('service-contract', this.model);
  }

  excelRecord() {
    // Implement excel export if needed
  }

  viewReport() {
    this.iconButtonService.downloadPdf(this.model, 'service_invoice');
  }
}