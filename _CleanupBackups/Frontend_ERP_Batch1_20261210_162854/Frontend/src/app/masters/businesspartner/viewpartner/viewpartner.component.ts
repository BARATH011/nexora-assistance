import { Component, Input, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import * as XLSX from 'xlsx';
@Component({
  selector: 'app-viewpartner',
  standalone: true,
  imports: [NgbNavModule, CommonModule, SharedModule, FormsModule],
  templateUrl: './viewpartner.component.html',
  styleUrl: './viewpartner.component.scss',
})
export class ViewpartnerComponent implements OnInit {
  @Input() itemId: any;

  group_list: any[] = [];
  currency_list: any[] = [];
  city_list: any[] = [];
  model: any = {};
  loading = false;
  activeTab: string = 'general';
  activeNavId: number = 1;
  country_list: any = [];
  all_state_list: any;
  all_city_list: never[];

  // --- new lookups, added only to support the Payment Terms / Accounting /
  // General(Branch) tabs that now mirror the Add page. Nothing below this
  // block changes any existing method. ---
  payment_term_list: any[] = [];
  price_list: any[] = [];
  branchshowroom_list: any[] = [];
  types = 'businesspartner';

  // --- History tab state ---
  bpHistoryList: any[] = [];
  filteredHistoryList: any[] = [];
  historyLoading = false;
  historyLoaded = false;
  historyFromDate: string = '';
  historyToDate: string = '';
  historyDocType: string = '';
  // --- Pagination state (History tab) ---
  historyPage: number = 1;
  historyPageSize: number = 25;
  historyPageSizeOptions: number[] = [10, 25, 50, 100];
  filteredSalesOrderHistoryList: any[] = [];

  // --- Pagination state (Sales Order History tab) ---
  salesOrderHistoryPage: number = 1;
  salesOrderHistoryPageSize: number = 25;
  salesOrderHistoryPageSizeOptions: number[] = [10, 25, 50, 100];
  historyDocTypes: string[] = [
    'Sales Invoice',
    'Purchase Invoice',
    'Sales Credit Memo',
    'Sales Advance Payment',
    'Purchase Advance Payment',
    'Incoming Payment',
    'Outgoing Payment',
    'Journal Entry',
    'Internal Reconciliation',
  ];

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
  ) { }

  ngOnInit(): void {
    this.getDropdownData();
    if (this.itemId) {
      this.getPartnerData(this.itemId);
    }
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData').subscribe({
      next: (res: any) => {
        const dataList = res?.data || {};

        this.city_list = dataList?.city_list || [];
        this.currency_list = dataList?.currency_list || [];
        this.country_list = dataList?.country_list || this.country_list;
        this.branchshowroom_list = dataList?.branchshowroom_list || [];

        // keep group from businesspartner API is not available here
        this.getPartnerDropdownData();
      },
      error: (err) => {
        console.error('Common Dropdown Error:', err);
        this.city_list = [];
        this.currency_list = [];
      },
    });
  }

  getPartnerDropdownData() {
    this.apiService.get('businesspartner/getDropdownData').subscribe({
      next: (res: any) => {
        const dataList = res?.data || {};
        this.group_list = dataList?.bp_group_list || [];
        this.payment_term_list = dataList?.payment_term_list || [];
        this.price_list = dataList?.price_list || [];
        this.country_list = dataList?.country_list || this.country_list;
      },
      error: (err) => {
        console.error('Partner Dropdown Error:', err);
        this.group_list = [];
      },
    });
  }

  getGroupName(id: any): string {
    const group = this.group_list.find((x: any) => x.id == id);
    return group?.name || '-';
  }

  getCurrencyName(id: any): string {
    const currency = this.currency_list.find((x: any) => x.id == id);
    return currency?.name || '-';
  }

  getCountryName(id: any): string {
    const country = (this.country_list || []).find((x: any) => x.id == id);
    return country?.name || '-';
  }

  getPaymentTermName(id: any): string {
    const term = this.payment_term_list.find((x: any) => x.id == id);
    return term?.name || '-';
  }

  getPriceListName(id: any): string {
    const pl = this.price_list.find((x: any) => x.id == id);
    return pl?.name || '-';
  }

  getBranchName(id: any): string {
    if (!id) return '-';
    const branch = this.branchshowroom_list.find((x: any) => x.id == id);
    return branch?.name || '-';
  }

  getAddressCity(addr: any): string {
    const cityId = addr?.city_id;

    if (cityId) {
      const city = this.city_list.find(
        (x: any) => x.id == cityId || x.city_id == cityId,
      );

      if (city) {
        return city.name || city.city_name || city.city || '-';
      }
    }

    return addr?.city_name || addr?.city || '-';
  }

  getPartnerData(id: any) {
    this.loading = true;

    this.apiService.get('businesspartner/' + id).subscribe({
      next: (res: any) => {
        this.model = res?.data || {};
        this.loading = false;
      },
      error: (err) => {
        console.error('View Partner Error:', err);
        this.loading = false;
      },
    });
  }

  displayValue(value: any): string {
    return value === null || value === undefined || value === '' ? '-' : value;
  }

  getStatusText(status: any): string {
    if (status == 1) return 'Active';
    if (status == 0) return 'In-Active';
    if (status == 2) return 'Advanced';
    return '-';
  }

  // --- History tab methods ---

  onNavChange(event: any) {
    if (event.nextId === 7 && this.model?.id && !this.historyLoaded) {
      this.getBpHistory();
    }
  }

  getBpHistory(forceRefresh: boolean = false) {
    if (!this.model?.id) return;

    this.historyLoading = true;
    this.apiService.get('businesspartner/getHistory/' + this.model.id).subscribe({
      next: (data: any) => {
        if (data.status === 'success') {
          this.bpHistoryList = data.data || [];
          this.historyLoaded = true;
          this.applyHistoryFilter();
        }
        this.historyLoading = false;
      },
      error: (err) => {
        console.error('Error loading BP history:', err);
        this.historyLoading = false;
      },
    });
  }

  applyHistoryFilter() {
    this.historyPage = 1;
    this.salesOrderHistoryPage = 1;
    let list = [...this.bpHistoryList];

    if (this.historyFromDate) {
      const from = new Date(this.historyFromDate);
      list = list.filter((h) => h.document_date && new Date(h.document_date) >= from);
    }

    if (this.historyToDate) {
      const to = new Date(this.historyToDate);
      to.setHours(23, 59, 59, 999);
      list = list.filter((h) => h.document_date && new Date(h.document_date) <= to);
    }

    // Sales Order History tab: Sales Order docs only, date-filtered.
    this.filteredSalesOrderHistoryList = [...list.filter((h) => h.doc_type === 'Sales Order')];

    // General History tab: everything except Sales Order / Purchase Order rows,
    // which have their own tabs.
    let generalList = list.filter((h) => h.doc_type !== 'Sales Order' && h.doc_type !== 'Purchase Order');

    if (this.historyDocType) {
      generalList = generalList.filter((h) => h.doc_type === this.historyDocType);
    }

    let runningBalance = 0;
    this.filteredHistoryList = generalList.map((h) => {
      runningBalance += this.getDisplayDebit(h) - this.getDisplayCredit(h);
      return { ...h, running_balance: runningBalance };
    });
  }

  clearHistoryFilter() {
    this.historyFromDate = '';
    this.historyToDate = '';
    this.historyDocType = '';
    this.applyHistoryFilter();
  }

  getTotalDebit(): number {
    return (this.filteredHistoryList || []).reduce((sum, h) => sum + this.getDisplayDebit(h), 0);
  }

  getTotalCredit(): number {
    return (this.filteredHistoryList || []).reduce((sum, h) => sum + this.getDisplayCredit(h), 0);
  }

  getDisplayDebit(h: any): number {
    if (h.doc_type === 'BP Opening Balance') {
      const net = (h.debit || 0) - (h.credit || 0);
      return net > 0 ? net : 0;
    }
    return h.debit || 0;
  }

  getDisplayCredit(h: any): number {
    if (h.doc_type === 'BP Opening Balance') {
      const net = (h.debit || 0) - (h.credit || 0);
      return net < 0 ? Math.abs(net) : 0;
    }
    return h.credit || 0;
  }

  getClosingBalance(): number {
    const list = this.filteredHistoryList || [];
    return list.length ? list[list.length - 1].running_balance : 0;
  }

  get pagedHistoryList(): any[] {
    const start = (this.historyPage - 1) * this.historyPageSize;
    return (this.filteredHistoryList || []).slice(start, start + this.historyPageSize);
  }

  get historyTotalPages(): number {
    return Math.max(1, Math.ceil((this.filteredHistoryList?.length || 0) / this.historyPageSize));
  }

  goToHistoryPage(page: number): void {
    if (page < 1 || page > this.historyTotalPages) return;
    this.historyPage = page;
  }

  onHistoryPageSizeChange(): void {
    this.historyPage = 1;
  }

  get pagedSalesOrderHistoryList(): any[] {
    const start = (this.salesOrderHistoryPage - 1) * this.salesOrderHistoryPageSize;
    return (this.filteredSalesOrderHistoryList || []).slice(start, start + this.salesOrderHistoryPageSize);
  }

  get salesOrderHistoryTotalPages(): number {
    return Math.max(1, Math.ceil((this.filteredSalesOrderHistoryList?.length || 0) / this.salesOrderHistoryPageSize));
  }

  goToSalesOrderHistoryPage(page: number): void {
    if (page < 1 || page > this.salesOrderHistoryTotalPages) return;
    this.salesOrderHistoryPage = page;
  }

  onSalesOrderHistoryPageSizeChange(): void {
    this.salesOrderHistoryPage = 1;
  }

  getSalesOrderTotal(): number {
    return (this.filteredSalesOrderHistoryList || []).reduce((sum, h) => sum + (h.total_amount || 0), 0);
  }

  getInvoiceTotalForSO(so: any): number {
    if (!so || !so.doc_no) return 0;
    return (this.bpHistoryList || [])
      .filter((h) => h.doc_type === 'Sales Invoice' && h.remarks && h.remarks.includes(so.doc_no))
      .reduce((sum, inv) => sum + (inv.total_amount || 0), 0);
  }

  getInvoiceGrandTotal(): number {
    return (this.filteredSalesOrderHistoryList || [])
      .reduce((sum, so) => sum + this.getInvoiceTotalForSO(so), 0);
  }

  canViewSalesOrderHistoryTab(): boolean {
    return this.model.partner_type === 'Customer';
  }

  getDocBadgeClass(docType: string): string {
    if (!docType) return 'badge-default';
    if (docType.includes('Sales')) return 'badge-sales';
    if (docType.includes('Purchase')) return 'badge-purchase';
    if (docType.includes('Payment')) return 'badge-payment';
    if (docType.includes('Journal')) return 'badge-journal';
    if (docType.includes('Reconciliation')) return 'badge-reconcile';
    return 'badge-default';
  }

  getStatusBadgeClass(status: string): string {
    if (!status) return 'badge-default';
    const s = status.toLowerCase();
    if (s.includes('open') || s.includes('pending')) return 'status-open';
    if (s.includes('closed') || s.includes('paid') || s.includes('completed') || s.includes('posted'))
      return 'status-closed';
    if (s.includes('cancelled') || s.includes('void')) return 'status-cancelled';
    return 'badge-default';
  }

  getReconcileBadgeClass(reconcileStatus: string): string {
    if (!reconcileStatus) return '';
    const s = reconcileStatus.toLowerCase();
    if (s.includes('unreconciled') || s.includes('open')) return 'reconcile-unreconciled';
    if (s.includes('reconciled') || s.includes('closed')) return 'reconcile-reconciled';
    if (s.includes('partial')) return 'reconcile-partial';
    return '';
  }

  exportHistoryToExcel(): void {
    const list = this.filteredHistoryList || [];
    if (!list.length) return;

    const exportRows = list.map((h) => ({
      'Doc Type': h.doc_type || '',
      'Doc No': h.doc_no || '',
      'Customer Order No': h.customer_order_no || '',
      'Posting Date': h.posting_date ? this.formatDateForExcel(h.posting_date) : '',
      'Due Date': h.due_date ? this.formatDateForExcel(h.due_date) : '',
      Reference: h.reference || '',
      Debit: this.getDisplayDebit(h),
      Credit: this.getDisplayCredit(h),
      'Running Balance': h.running_balance != null ? Number(h.running_balance) : 0,
      Status: h.status || '',
      'Reconcile Status': h.reconcile_status || '',
      Remarks: h.remarks || '',
    }));

    exportRows.push({
      'Doc Type': 'TOTALS',
      'Doc No': '',
      'Customer Order No': '',
      'Posting Date': '',
      'Due Date': '',
      Reference: '',
      Debit: this.getTotalDebit(),
      Credit: this.getTotalCredit(),
      'Running Balance': this.getClosingBalance(),
      Status: '',
      'Reconcile Status': '',
      Remarks: '',
    } as any);

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(exportRows);
    worksheet['!cols'] = [
      { wch: 18 },
      { wch: 16 },
      { wch: 16 },
      { wch: 12 },
      { wch: 12 },
      { wch: 20 },
      { wch: 14 },
      { wch: 14 },
      { wch: 16 },
      { wch: 12 },
      { wch: 16 },
      { wch: 30 },
    ];

    const workbook: XLSX.WorkBook = { Sheets: { History: worksheet }, SheetNames: ['History'] };
    const bpName = (this.model?.name || 'BusinessPartner').replace(/[^a-z0-9]/gi, '_');
    const dateStr = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `BP_History_${bpName}_${dateStr}.xlsx`);
  }

  private formatDateForExcel(dateVal: any): string {
    const d = new Date(dateVal);
    if (isNaN(d.getTime())) return '';
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${d.getFullYear()}`;
  }
}
