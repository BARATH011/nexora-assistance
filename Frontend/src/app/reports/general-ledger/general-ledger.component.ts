import { Component, Input, OnInit, ViewChild } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import * as XLSX from 'xlsx';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { LoadingService } from 'src/app/_services/loading.service';
import { ModalService } from 'src/app/_services/modal.service';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindbppComponent } from 'src/app/masters/bpproject/findbpp/findbpp.component';
import { FindcaComponent } from 'src/app/masters/accounts/findca/findca.component';
import { FindTransactionComponent } from './find-transaction/find-transaction.component';
import { TabService } from 'src/app/_services/tab.service';

// interface TransactionGroup {
//   periodKey: string;
//   periodLabel: string;
//   transactions: any[];
//   totalDebit: number;
//   totalCredit: number;
//   netBalance: number;
//   cumulativeBalance: number;
// }

// interface GeneralLedgerAccount {
//   parentAccountId: number;
//   parentAccountNo: string;
//   parentAccountName: string;
//   isParentAccount: boolean;
//   transactionCount: number;
//   totalDebit: number;
//   totalCredit: number;
//   netBalance: number;
//   openingBalance: number;
//   closingBalance: number;
//   transactions: any[];
//   groupedTransactions?: TransactionGroup[];
//   showChildren?: boolean;
// }

export interface GeneralLedgerAccount {
  // Common fields for both types
  isPartnerGroup?: boolean;
  isParentAccountGroup?: boolean;

  // Partner specific fields (optional)
  partnerId?: number;
  partnerCode?: string;
  partnerName?: string;
  isParentAccount: boolean;
  // Account specific fields (optional)
  parentAccountId?: number;
  parentAccountNo?: string;
  parentAccountName?: string;

  // Account fields (for account categorization)
  accountId?: number;
  accountNo?: string;
  accountName?: string;

  // Common summary fields
  transactionCount: number;
  totalDebit: number;
  totalCredit: number;
  netBalance: number;
  openingBalance: number;
  closingBalance: number;
  transactions: any[];

  // UI fields
  showChildren?: boolean;
  groupedTransactions?: TransactionGroup[];
}

export interface TransactionGroup {
  periodKey: string;
  periodLabel: string;
  transactions: any[];
  totalDebit: number;
  totalCredit: number;
  netBalance: number;
  cumulativeBalance: number;
}

@Component({
  selector: 'app-general-ledger',
  templateUrl: './general-ledger.component.html',
  styleUrls: ['./general-ledger.component.scss']
})
export class GeneralLedgerComponent implements OnInit {
  @ViewChild('f', { static: false }) form: any;
  Math = Math;
  options = { is_grandTotal: true };
  model: any = {
    selectionCriteria: '',
    dateType: 'Document Date',
    postingDate: '',
    dueDate: '',
    documentDate: '',
    accountCode: '',
    accountName: '',
    businessPartnerCode: '',
    businessPartnerName: '',
    reconciliationStatus: 'All',
    transactionCode: '',
    transactionName: '',
  };

  currentPage: number = 1;
  pageSize: number = 50;
  pageSizeOptions: number[] = [10, 25, 50, 100];
  displayRows: any[] = [];
  rowBtnConfig = [
    {
      label: 'View',
      class: 'btn btn-primary btn-sm',
      action: (item: any) => this.viewDocument(item)
    }
  ];
  startDate: any = null;
  endDate: any = null;
  selectedAccounts: any[] = [];
  selectedPartners: any[] = [];
  selectedTransactions: any[] = [];
  isTransactionSelected: boolean = false;
  enableFlg: number = 0;
  selectedSubtotal: string = 'yearly';
  imageUrl: any = "../../assets/images/haima_header.png";
  companyName: string = '';
  @Input() state: any;
  @Input() title: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('menuId') menuId!: number;

  tableHeaders: any[] = [];
  categorizationType: 'partners' | 'accounts' = 'partners';
  dataList: any = [];
  dateError: string = '';
  current_date = new Date();

  isAccountSelected: boolean = false;
  isBusinessPartnerSelected: boolean = false;
  processedData: GeneralLedgerAccount[] = [];

  constructor(
    private apiService: ApiService,
    private modalService: ModalService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private mService: NgbModal,
    private sanitizer: DomSanitizer,
    private tabService: TabService,
  ) {
    let companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
      this.companyName = companyPDF.company_name || companyPDF.name || '';
    }
  }

  ngOnInit(): void {
    this.initializeDates();
  }

  initializeDates(): void {
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.model.fromDate = startDate;
    this.model.toDate = endDate;
  }

  onSubtotalChange(): void {
    if (this.dataList && this.dataList.length > 0) {
      this.processData(this.dataList);
    }
  }

  applyFilters(): void {

    if (this.form && !this.form.valid) {

      this.markFormGroupTouched();
      return;
    }

    this.enableFlg = 1;
    this.getSummary(this.model);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.form.controls).forEach(key => {
      const control = this.form.controls[key];
      control.markAsTouched();
    });
  }

  getSummary(filters: any): void {
    this.loadingService.show();

    const apiFilters = {
      ...filters,
      selectedAccounts: this.selectedAccounts.map(acc => acc.id),
      selectedPartners: this.selectedPartners.map(partner => partner.id),
      transaction_code: this.selectedTransactions.map(t => t.title),
      selectedTransactions: this.selectedTransactions.map(t => t.id)
    };

    this.apiService.post('reports/getGeneralLedgerReport', apiFilters)
      .subscribe(
        (data: any) => {
          this.dataList = data.data;
          this.categorizationType = data.categorizationType || 'partners';
          this.updateTableHeaders();
          this.processData(data.data);
          this.currentPage = 1;
        },
        error => {
          console.error('Error fetching general ledger data:', error);
        },
        () => {
          this.loadingService.hide();
        }
      );
  }

  updateTableHeaders(): void {
    if (this.categorizationType === 'partners') {
      this.tableHeaders = [
        { key: 'postingDate', display: 'Posting Date', format: 'dateFormat' },
        { key: 'dueDate', display: 'Due Date', format: 'dateFormat' },
        { key: 'series', display: 'Series' },
        { key: 'docNo', display: 'Doc. No.' },
        { key: 'transNo', display: 'Trans. No.' },
        { key: 'remarks', display: 'Remarks' },
        { key: 'offsetAccount', display: 'GL Acct' },
        { key: 'offsetAccountName', display: 'GL Acct Name' },
        {
          key: 'debitAmount',
          display: 'Debit Amount',
          format: 'numberFormat',
          cellClass: 'text-success'
        },
        {
          key: 'creditAmount',
          display: 'Credit Amount',
          format: 'numberFormat',
          cellClass: 'text-danger'
        },
        {
          key: 'cumulativeBalanceLC',
          display: 'Cumulative Balance',
          format: 'numberFormat'
        },
      ];
    } else {
      // For account categorization
      this.tableHeaders = [
        { key: 'postingDate', display: 'Posting Date', format: 'dateFormat' },
        { key: 'dueDate', display: 'Due Date', format: 'dateFormat' },
        { key: 'series', display: 'Series' },
        { key: 'docNo', display: 'Doc. No.' },
        { key: 'transNo', display: 'Trans. No.' },
        { key: 'remarks', display: 'Remarks' },
        { key: 'partnerName', display: 'Partner Name' },
        { key: 'partnerCode', display: 'Partner Code' },
        {
          key: 'debitAmount',
          display: 'Debit Amount',
          format: 'numberFormat',
          cellClass: 'text-success'
        },
        {
          key: 'creditAmount',
          display: 'Credit Amount',
          format: 'numberFormat',
          cellClass: 'text-danger'
        },
        {
          key: 'cumulativeBalanceLC',
          display: 'Cumulative Balance',
          format: 'numberFormat'
        },
      ];
    }
  }

  processData(rawData: any[]): void {
    if (rawData && rawData.length > 0) {
      this.processedData = rawData.map(group => {
        const processedGroup: GeneralLedgerAccount = {
          ...group,
          showChildren: false
        };

        if (group.transactions && group.transactions.length > 0) {
          // Ensure transactions have separate debit/credit amounts
          group.transactions = group.transactions.map((transaction: any) => ({
            ...transaction,
            debitAmount: transaction.amountType === 'Debit' ? transaction.debitCreditLC : 0,
            creditAmount: transaction.amountType === 'Credit' ? transaction.debitCreditLC : 0
          }));

          processedGroup.groupedTransactions = this.groupTransactionsByPeriod(group.transactions);
        }

        return processedGroup;
      });
    } else {
      this.processedData = [];
    }
    this.buildDisplayRows();
  }

  groupTransactionsByPeriod(transactions: any[]): TransactionGroup[] {
    const grouped = new Map<string, TransactionGroup>();
    let runningCumulativeBalance = 0;

    // Sort transactions by posting date
    const sortedTransactions = [...transactions].sort((a, b) =>
      new Date(a.documentDate || a.postingDate).getTime() - new Date(b.documentDate || b.postingDate).getTime()
    );

    sortedTransactions.forEach(transaction => {
      const periodKey = this.getPeriodKey(transaction.documentDate || transaction.postingDate);
      const periodLabel = this.getPeriodLabel(transaction.documentDate || transaction.postingDate);

      if (!grouped.has(periodKey)) {
        grouped.set(periodKey, {
          periodKey,
          periodLabel,
          transactions: [],
          totalDebit: 0,
          totalCredit: 0,
          netBalance: 0,
          cumulativeBalance: 0
        });
      }

      const group = grouped.get(periodKey)!;
      group.transactions.push(transaction);

      // Update group totals
      group.totalDebit += transaction.debitAmount || 0;
      group.totalCredit += transaction.creditAmount || 0;
      group.netBalance = group.totalDebit - group.totalCredit;

      runningCumulativeBalance = transaction.cumulativeBalanceLC;
      group.cumulativeBalance = runningCumulativeBalance;
    });

    return Array.from(grouped.values());
  }

  // Helper method to get group display name
  getGroupDisplayName(group: GeneralLedgerAccount): string {
    if (this.categorizationType === 'partners') {
      return `${group.partnerCode} - ${group.partnerName}`;
    } else {
      return `${group.parentAccountNo} - ${group.parentAccountName}`;
    }
  }

  getGroupSummary(group: GeneralLedgerAccount): string {
    if (this.categorizationType === 'partners') {
      return `Partner: ${group.partnerName} | Transactions: ${group.transactionCount} | Debit: ${group.totalDebit} | Credit: ${group.totalCredit} | Net: ${group.netBalance}`;
    } else {
      return `Account: ${group.parentAccountName} | Transactions: ${group.transactionCount} | Debit: ${group.totalDebit} | Credit: ${group.totalCredit} | Net: ${group.netBalance}`;
    }
  }

  getPeriodKey(dateString: string): string {
    const date = new Date(dateString);

    if (this.selectedSubtotal === 'daily') {
      return date.toISOString().split('T')[0]; // YYYY-MM-DD
    } else if (this.selectedSubtotal === 'monthly') {
      return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`; // YYYY-MM
    } else {
      return date.getFullYear().toString(); // YYYY
    }
  }

  getPeriodLabel(dateString: string): string {
    const date = new Date(dateString);

    if (this.selectedSubtotal === 'daily') {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } else if (this.selectedSubtotal === 'monthly') {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long'
      });
    } else {
      return date.getFullYear().toString();
    }
  }

  getSubtotalRowClass(): string {
    if (this.selectedSubtotal === 'daily') {
      return 'daily-subtotal-row';
    } else if (this.selectedSubtotal === 'monthly') {
      return 'monthly-subtotal-row';
    } else {
      return 'yearly-subtotal-row';
    }
  }

  getSubtotalLabelClass(): string {
    if (this.selectedSubtotal === 'daily') {
      return 'text-primary';
    } else if (this.selectedSubtotal === 'monthly') {
      return 'text-warning';
    } else {
      return 'text-info';
    }
  }

  shouldShowSubtotal(transactionGroup?: TransactionGroup): boolean {
    // Always show subtotal when an option is selected
    if (!this.selectedSubtotal) {
      return false;
    }
    if (transactionGroup && transactionGroup.transactions && transactionGroup.transactions.some(t => t.isVirtual)) {
      return false;
    }
    return true;
  }

  getSubtotalLabel(): string {
    if (this.selectedSubtotal === 'daily') {
      return 'Daily';
    } else if (this.selectedSubtotal === 'monthly') {
      return 'Monthly';
    } else {
      return 'Yearly';
    }
  }

  toggleExpand(account: GeneralLedgerAccount): void {
    account.showChildren = !account.showChildren;
    this.buildDisplayRows();
    this.currentPage = 1;
  }

  expandAll(): void {
    this.processedData.forEach(account => {
      account.showChildren = true;
      this.buildDisplayRows();
      this.currentPage = 1;
    });
  }

  collapseAll(): void {
    this.processedData.forEach(account => {
      account.showChildren = false;
      this.buildDisplayRows();
      this.currentPage = 1;
    });
  }

  viewAccountDetails(account: GeneralLedgerAccount): void {
    console.log('View account details:', account);
  }

  printPreview(): void {
    window.print();
  }

  validateDates(): void {
    this.dateError = '';
  }


  openTransactionModal(): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'xl'
    };

    console.log('Opening Transaction Modal with criteria:', this.model.selectionCriteria);
    alert(`Transaction Modal would open with criteria: ${this.model.selectionCriteria}`);
  }

  onAccountCheckboxChange(): void {
    if (this.isAccountSelected) {
      this.isBusinessPartnerSelected = false;
      this.model.businessPartnerCode = '';
      this.model.businessPartnerName = '';
      this.selectedPartners = [];
      this.openAddModal('account');
    } else {
      this.model.accountCode = '';
      this.model.accountName = '';
      this.selectedAccounts = [];
    }
  }

  onBusinessPartnerCheckboxChange(): void {
    if (this.isBusinessPartnerSelected) {
      this.isAccountSelected = false;
      this.model.accountCode = '';
      this.model.accountName = '';
      this.selectedAccounts = [];
      this.openAddModal('businessPartner');
    } else {
      this.model.businessPartnerCode = '';
      this.model.businessPartnerName = '';
      this.selectedPartners = [];
    }
  }

  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;

    if (type == "account") {
      modalRef = this.mService.open(FindcaComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = "multipleSelect";

      modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
        if (selectedItems && selectedItems.length > 0) {
          this.selectedAccounts = [];

          selectedItems.forEach(item => {
            this.selectedAccounts.push({
              code: item.account_no,
              name: item.account_name,
              id: item.id
            });
          });

          if (selectedItems.length === 1) {
            this.model.accountCode = selectedItems[0].account_no;
            this.model.accountName = selectedItems[0].account_name;
          } else {
            this.model.accountCode = `${selectedItems.length} accounts selected`;
            this.model.accountName = '';
          }
        }
        modalRef.close();
      });
    }
    else if (type == "businessPartner") {
      modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "All";
      modalRef.componentInstance.method = "multipleSelect";

      modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {
        if (selectedItems && selectedItems.length > 0) {
          this.selectedPartners = [];

          selectedItems.forEach(item => {
            this.selectedPartners.push({
              code: item.code,
              name: item.name,
              id: item.id
            });
          });

          if (selectedItems.length === 1) {
            this.model.businessPartnerCode = selectedItems[0].code;
            this.model.businessPartnerName = selectedItems[0].name;
          } else {
            this.model.businessPartnerCode = `${selectedItems.length} partners selected`;
            this.model.businessPartnerName = '';
          }
        }
        modalRef.close();
      });
    }
    else if (type == "transaction") {
      modalRef = this.mService.open(FindTransactionComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = "multipleSelect";

      modalRef.componentInstance.selectedTransaction.subscribe((selectedTransactions: any[]) => {
        if (selectedTransactions && selectedTransactions.length > 0) {
          this.selectedTransactions = [];

          selectedTransactions.forEach(item => {
            this.selectedTransactions.push({
              id: item.id,
              title: item.title,
              url: item.url,
              code: item.title
            });
          });

          if (selectedTransactions.length === 1) {
            this.model.transaction_id = selectedTransactions[0].id;
            this.model.transaction_code = selectedTransactions[0].title;
            this.model.transaction_name = selectedTransactions[0].url;
          } else {
            this.model.transaction_id = null;
            this.model.transaction_code = `${selectedTransactions.length} transactions selected`;
            this.model.transaction_name = '';
          }
        } else {
          this.selectedTransactions = [];
          this.model.transaction_id = null;
          this.model.transaction_code = '';
          this.model.transaction_name = '';
        }
        modalRef.close();
      });
    }
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  async fetchBase64(url: string): Promise<string> {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  private formatDateDMY(value: any): string {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    const d = String(date.getDate()).padStart(2, '0');
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const y = date.getFullYear();
    return `${d}/${m}/${y}`;
  }

  private formatDateUI(value: any): string {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    const day = ('0' + date.getDate()).slice(-2);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  // ── Excel Export ──────────────────────────────────────────────────────────

  exportToExcel(): void {
    this.generateExcel();
  }

  async generateExcel(): Promise<void> {
    const accountMode = this.categorizationType === 'accounts';

    const headers: string[] = accountMode
      ? [
        '#',
        'Document Date',
        'Posting Date',
        'Doc. No.',
        'Trans. No.',
        'Offset Acc/Bp Code',
        'Offset Acc/Bp name',
        'BP code',
        'BP Name',
        'Debit Amount',
        'Credit Amount',
        'Cumulative Balance',
        'Remarks'
      ]
      : [
        '#',
        'Document Date',
        'Posting Date',
        'Due Date',
        'Doc. No.',
        'Trans. No.',
        'Offset Acc/Bp Code',
        'Offset Acc/Bp name',
        'Offset Acc/Name',
        'Debit Amount',
        'Credit Amount',
        'Cumulative Balance',
        'Remarks'
      ];

    const toNumber = (val: any): number => {
      if (val == null || val === '') return 0;
      const num = typeof val === 'number' ? val : Number(val);
      return isNaN(num) ? 0 : num;
    };

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('General Ledger');

    // ── Company Name ─────────────────────────────────────
    if (this.companyName) {
      ws.getCell('A1').value = this.companyName;
      ws.getCell('A1').font = { bold: true, size: 16, name: 'Times New Roman' };
      ws.getCell('A1').alignment = { horizontal: 'left', vertical: 'middle' };
      ws.getRow(1).height = 28;
    }

    // ── Report Title ─────────────────────────────────────
    const titleRowIndex = this.companyName ? 2 : 1;
    ws.getCell(`A${titleRowIndex}`).value = 'General Ledger Report';
    ws.getCell(`A${titleRowIndex}`).font = { bold: true, size: 14, name: 'Times New Roman' };
    ws.getCell(`A${titleRowIndex}`).alignment = { horizontal: 'left', vertical: 'middle' };
    ws.getRow(titleRowIndex).height = 22;

    // ── Date Range ───────────────────────────────────────
    const dateRowIndex = titleRowIndex + 1;
    ws.getCell(`A${dateRowIndex}`).value =
      `Date Range: ${this.formatDateUI(this.model.fromDate)} - ${this.formatDateUI(this.model.toDate)}`;
    ws.getCell(`A${dateRowIndex}`).font = { bold: true, size: 11, name: 'Times New Roman' };
    ws.getCell(`A${dateRowIndex}`).alignment = { horizontal: 'left', vertical: 'middle' };
    ws.getRow(dateRowIndex).height = 18;

    // Blank spacer row
    ws.addRow([]);

    // ── Header Row ───────────────────────────────────────
    const hdr = ws.addRow(headers);
    hdr.height = 24;
    hdr.eachCell((cell: any) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E78' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10, name: 'Times New Roman' };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    });

    const borderStyle: Partial<ExcelJS.Borders> = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };

    const debitColIndex = 10;
    const creditColIndex = 11;
    const balanceColIndex = 12;

    this.processedData.forEach((group, gIndex) => {
      // ── Group Header Row ─────────────────────────────────
      const groupDisplayName = this.getGroupDisplayName(group);
      const groupValues = new Array(headers.length).fill('');
      groupValues[0] = gIndex + 1;
      groupValues[1] = groupDisplayName;
      groupValues[balanceColIndex - 1] = toNumber(group.openingBalance);

      const groupRow = ws.addRow(groupValues);
      groupRow.height = 20;
      groupRow.eachCell({ includeEmpty: true }, (cell: any, colNumber: number) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9E1F2' } };
        cell.font = { bold: true, size: 10, name: 'Times New Roman' };
        cell.border = borderStyle;
        if (colNumber === 1) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        } else if (colNumber === balanceColIndex) {
          cell.numFmt = '#,##0.00';
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        }
      });

      // ── Transactions & Subtotals ─────────────────────────
      if (group.groupedTransactions && group.groupedTransactions.length > 0) {
        group.groupedTransactions.forEach(tg => {
          if (tg.transactions && tg.transactions.length > 0) {
            tg.transactions.forEach((t: any) => {
              const debitVal = t.isVirtual ? '-' : (t.debitAmount != null ? toNumber(t.debitAmount) : 0);
              const creditVal = t.isVirtual ? '-' : (t.creditAmount != null ? toNumber(t.creditAmount) : 0);
              const balanceVal = t.cumulativeBalanceLC != null ? toNumber(t.cumulativeBalanceLC) : 0;

              let rowValues: any[];
              if (accountMode) {
                rowValues = [
                  '',
                  this.formatDateUI(t.documentDate),
                  this.formatDateUI(t.postingDate),
                  this.getDocNoDisplay(t) ?? '',
                  t.docNo ?? '',
                  t.offsetAccount ?? '',
                  t.offsetAccountName ?? '',
                  t.partnerCode ?? '',
                  t.partnerName ?? '',
                  debitVal,
                  creditVal,
                  balanceVal,
                  t.remarks ?? ''
                ];
              } else {
                const offsetAccName = (t.offsetAccount && t.offsetAccountName)
                  ? `${t.offsetAccount} - ${t.offsetAccountName}`
                  : (t.offsetAccount || t.offsetAccountName || '');
                rowValues = [
                  '',
                  this.formatDateUI(t.documentDate),
                  this.formatDateUI(t.postingDate),
                  this.formatDateUI(t.dueDate),
                  this.getDocNoDisplay(t) ?? '',
                  t.docNo ?? '',
                  t.partnerCode ?? '',
                  t.partnerName ?? '',
                  offsetAccName,
                  debitVal,
                  creditVal,
                  balanceVal,
                  t.remarks ?? ''
                ];
              }

              const row = ws.addRow(rowValues);
              row.height = 18;
              row.eachCell({ includeEmpty: true }, (cell: any, colNumber: number) => {
                cell.font = { name: 'Times New Roman', size: 9 };
                cell.border = borderStyle;

                if (colNumber === 1 || colNumber === 2 || colNumber === 3 || (!accountMode && colNumber === 4)) {
                  cell.alignment = { horizontal: 'center', vertical: 'middle' };
                } else if (colNumber === debitColIndex || colNumber === creditColIndex || colNumber === balanceColIndex) {
                  if (typeof cell.value === 'number') {
                    cell.numFmt = '#,##0.00';
                  }
                  cell.alignment = { horizontal: 'right', vertical: 'middle' };
                } else {
                  cell.alignment = { horizontal: 'left', vertical: 'middle' };
                }
              });
            });
          }

          // ── Period Subtotal Row ──────────────────────────
          if (this.shouldShowSubtotal(tg)) {
            const subtotalValues = new Array(headers.length).fill('');
            subtotalValues[debitColIndex - 2] = `${tg.periodLabel} Subtotal:`;
            subtotalValues[debitColIndex - 1] = toNumber(tg.totalDebit);
            subtotalValues[creditColIndex - 1] = toNumber(tg.totalCredit);
            subtotalValues[balanceColIndex - 1] = toNumber(tg.cumulativeBalance);

            const subtotalRow = ws.addRow(subtotalValues);
            subtotalRow.height = 19;
            subtotalRow.eachCell({ includeEmpty: true }, (cell: any, colNumber: number) => {
              cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
              cell.font = { bold: true, size: 9.5, name: 'Times New Roman' };
              cell.border = borderStyle;

              if (colNumber === debitColIndex - 1) {
                cell.alignment = { horizontal: 'right', vertical: 'middle' };
              } else if (colNumber === debitColIndex || colNumber === creditColIndex || colNumber === balanceColIndex) {
                cell.numFmt = '#,##0.00';
                cell.alignment = { horizontal: 'right', vertical: 'middle' };
              } else {
                cell.alignment = { horizontal: 'left', vertical: 'middle' };
              }
            });
          }
        });

        // ── Overall Total Row (per group) ──────────────────
        const overallValues = new Array(headers.length).fill('');
        overallValues[debitColIndex - 2] = 'Overall Total:';
        overallValues[debitColIndex - 1] = toNumber(group.totalDebit);
        overallValues[creditColIndex - 1] = toNumber(group.totalCredit);
        overallValues[balanceColIndex - 1] = toNumber(group.closingBalance);

        const overallRow = ws.addRow(overallValues);
        overallRow.height = 20;
        overallRow.eachCell({ includeEmpty: true }, (cell: any, colNumber: number) => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE7E6E6' } };
          cell.font = { bold: true, size: 10, name: 'Times New Roman' };
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'double' },
            right: { style: 'thin' }
          };

          if (colNumber === debitColIndex - 1) {
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          } else if (colNumber === debitColIndex || colNumber === creditColIndex || colNumber === balanceColIndex) {
            cell.numFmt = '#,##0.00';
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
        });
      }
    });

    // ── Grand Total Row (across multiple groups) ───────────
    if (this.processedData.length > 1) {
      const grandTotalDebit = this.processedData.reduce((sum, g) => sum + toNumber(g.totalDebit), 0);
      const grandTotalCredit = this.processedData.reduce((sum, g) => sum + toNumber(g.totalCredit), 0);
      const grandClosing = this.processedData.reduce((sum, g) => sum + toNumber(g.closingBalance), 0);

      const grandValues = new Array(headers.length).fill('');
      grandValues[debitColIndex - 2] = 'Grand Total:';
      grandValues[debitColIndex - 1] = grandTotalDebit;
      grandValues[creditColIndex - 1] = grandTotalCredit;
      grandValues[balanceColIndex - 1] = grandClosing;

      const grandRow = ws.addRow(grandValues);
      grandRow.height = 22;
      grandRow.eachCell({ includeEmpty: true }, (cell: any, colNumber: number) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFBDD7EE' } };
        cell.font = { bold: true, size: 10, name: 'Times New Roman' };
        cell.border = {
          top: { style: 'thin' },
          left: { style: 'thin' },
          bottom: { style: 'double' },
          right: { style: 'thin' }
        };

        if (colNumber === debitColIndex - 1) {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (colNumber === debitColIndex || colNumber === creditColIndex || colNumber === balanceColIndex) {
          cell.numFmt = '#,##0.00';
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        }
      });
    }

    // ── Column Widths ────────────────────────────────────
    const defaultWidths: { [key: number]: number } = {
      1: 6,   // #
      2: 15,  // Document Date
      3: 15,  // Posting Date
      4: 15,  // Due Date / Doc. No.
      5: 15,  // Doc. No. / Trans. No.
      6: 20,  // Offset Acc/Bp Code
      7: 30,  // Offset Acc/Bp name
      8: 18,  // BP code / Offset Acc/Name
      9: 25,  // BP Name / Offset Acc/Name
      10: 16, // Debit Amount
      11: 16, // Credit Amount
      12: 20, // Cumulative Balance
      13: 35  // Remarks
    };

    headers.forEach((h, i) => {
      const col = ws.getColumn(i + 1);
      col.width = defaultWidths[i + 1] || Math.max(h.length + 4, 14);
    });

    // ── Export File ──────────────────────────────────────
    const buffer = await wb.xlsx.writeBuffer();
    FileSaver.saveAs(
      new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      `GeneralLedgerReport_${this.model.fromDate || 'All'}.xlsx`
    );
  }

  // ── PDF Export ────────────────────────────────────────────────────────────

  async exportToPDF(): Promise<void> {

    // Flatten processedData → all transactions across all groups
    const flatHeaders = [
      { key: '_groupLabel', display: 'Account / Partner' },
      { key: 'postingDate', display: 'Posting Date', format: 'dateFormat' },
      { key: 'dueDate', display: 'Due Date', format: 'dateFormat' },
      { key: 'origin_doc_no', display: 'Doc. No.' },
      { key: 'docNo', display: 'Trans. No.' },
      { key: 'offsetAccount', display: 'GL Acct' },
      { key: 'offsetAccountName', display: 'GL Acct Name' },
      { key: 'partnerName', display: 'Partner Name' },
      { key: 'remarks', display: 'Remarks' },
      { key: 'debitAmount', display: 'Debit', format: 'numberFormat' },
      { key: 'creditAmount', display: 'Credit', format: 'numberFormat' },
      { key: 'cumulativeBalanceLC', display: 'Balance', format: 'numberFormat' },
    ];

    let debitTotal = 0;
    let creditTotal = 0;
    let balanceTotal = 0;

    const tableRows: any[] = [];

    this.processedData.forEach(group => {
      const groupLabel = this.getGroupDisplayName(group);

      // ── Group header row (bold, blue bg) ──
      const groupRow = flatHeaders.map((h, i) =>
        i === 0 ? groupLabel : ''
      );
      tableRows.push({ values: groupRow, isGroup: true });

      if (group.groupedTransactions && group.groupedTransactions.length > 0) {
        group.groupedTransactions.forEach(tg => {
          tg.transactions.forEach((t: any) => {
            debitTotal += parseFloat(t.debitAmount || 0);
            creditTotal += parseFloat(t.creditAmount || 0);
            balanceTotal += parseFloat(t.cumulativeBalanceLC || 0);

            tableRows.push({
              values: flatHeaders.map(h => {
                const v = h.key === '_groupLabel' ? '' : (h.key === 'origin_doc_no' ? this.getDocNoDisplay(t) : t[h.key]);
                if (h.format === 'dateFormat') return this.formatDateDMY(v);
                if (h.format === 'numberFormat') return v != null ? parseFloat(v).toFixed(3) : '';
                return v ?? '';
              }),
              isGroup: false
            });
          });
        });
      }
    });

    // ── Grand Total row ──
    const totalRow = flatHeaders.map((h, i) => {
      if (i === 0) return 'TOTAL';
      if (h.key === 'debitAmount') return debitTotal.toFixed(3);
      if (h.key === 'creditAmount') return creditTotal.toFixed(3);
      if (h.key === 'cumulativeBalanceLC') return balanceTotal.toFixed(3);
      return '';
    });

    const doc = new jsPDF('l', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 8;
    let startY = margin;

    // ── Company header image — full width ──
    try {
      const headerImage = await this.fetchBase64(this.imageUrl);
      doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, 40);
      startY = 44;
    } catch { console.warn('Header image failed'); }

    // ── Report Title — centred bold ───────────────────────
    doc.setFontSize(13);
    doc.setFont('times', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('General Ledger Report', pageWidth / 2, startY, { align: 'center' });
    startY += 6;

    // ── Date Range — centred normal ───────────────────────
    doc.setFontSize(10);
    doc.setFont('times', 'normal');
    doc.text(
      `Date - (${this.formatDateDMY(this.model.fromDate)} to ${this.formatDateDMY(this.model.toDate)})`,
      pageWidth / 2, startY, { align: 'center' }
    );
    startY += 8;

    // ── Right-align numeric columns ──
    const numericColStyles: { [key: number]: any } = {};
    flatHeaders.forEach((h, i) => {
      if (h.format === 'numberFormat') numericColStyles[i] = { halign: 'right' };
    });

    // ── willDrawCell — colour group header rows ──
    const bodyRows = tableRows.map(r => r.values);
    const groupFlags = tableRows.map(r => r.isGroup);

    (doc as any).autoTable({
      head: [flatHeaders.map(h => h.display)],
      body: bodyRows,
      foot: [totalRow],
      showFoot: 'lastPage',
      startY,
      tableWidth: 'auto',
      margin: { left: margin, right: margin },
      styles: { fontSize: 6.5, cellPadding: 1.5, overflow: 'linebreak', valign: 'middle' },
      headStyles: {
        fillColor: [31, 78, 120],
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 7,
        halign: 'center',
        valign: 'middle',
        minCellHeight: 10,
      },
      footStyles: {
        fillColor: [189, 215, 238],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        fontSize: 7,
      },
      columnStyles: numericColStyles,
      theme: 'grid',
      willDrawCell: (data: any) => {
        if (data.section === 'body' && groupFlags[data.row.index]) {
          data.doc.setFillColor(214, 228, 240);  // light blue for group rows
          data.doc.setFont('helvetica', 'bold');
        }
      },
    });

    doc.save(`GeneralLedgerReport_${this.model.fromDate}.pdf`);
  }

  private prepareExcelData(): any[] {
    const excelData: any[] = [];

    // Add header row
    const headers = [
      '#', 'Account Name', 'Date', 'Ref No', 'Code', 'Debit Amount', 'Description', 'Partner/Details', 'Credit Amount', 'Balance'
    ];
    excelData.push(headers);

    let groupNumber = 1;

    // Process each group
    this.processedData.forEach((group) => {

      const groupHeader = [
        ` ${groupNumber}`,
        this.getGroupDisplayName(group),
        '', '', '', '', '', '', '', ''
      ];
      excelData.push(groupHeader);

      // Process individual transactions (child records)
      if (group.groupedTransactions && group.groupedTransactions.length > 0) {
        group.groupedTransactions.forEach(transactionGroup => {
          // Check if we should show this transaction group
          if (transactionGroup.transactions && transactionGroup.transactions.length > 0) {
            transactionGroup.transactions.forEach((transaction, index) => {
              // For child transactions, leave N° column empty and indent account name
              const transactionRow = [
                '', // Empty N° for child transactions
                `  ${transaction.accountName || transaction.description || ''}`, // Indented
                this.formatDateForExcel(transaction.postingDate),
                transaction.docNo || transaction.transNo || '',
                transaction.offsetAccount || transaction.partnerCode || '',
                this.formatAmount(transaction.debitAmount),
                transaction.remarks || transaction.description || '',
                transaction.partnerName || '',
                this.formatAmount(transaction.creditAmount),
                this.formatAmount(transaction.cumulativeBalanceLC || transaction.balance || 0)
              ];
              excelData.push(transactionRow);
            });
          }
        });
      } else {
        // If no transactions, add a placeholder
        excelData.push(['', '  No transactions found', '', '', '', '', '', '', '', '']);
      }

      // Add group total row
      const groupTotalRow = [
        '',
        'GROUP TOTAL',
        '', '', '',
        this.formatAmount(group.totalDebit),
        '', '',
        this.formatAmount(group.totalCredit),
        this.formatAmount(group.closingBalance || group.netBalance)
      ];
      excelData.push(groupTotalRow);

      // Add empty row between groups
      excelData.push(new Array(10).fill(''));

      groupNumber++;
    });

    return excelData;
  }

  private formatDateForExcel(dateString: string): string {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB'); // DD/MM/YYYY format
    } catch {
      return '';
    }
  }

  private formatAmount(amount: number | string): string {
    if (!amount && amount !== 0) return '';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return '';

    // Format with thousands separators and 3 decimal places
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3
    }).format(numAmount);
  }



  //  getGroupDisplayName(group: any): string {
  //   // This should return something like "125002 - Raw Materials & Consumables"
  //   if (group.accountCode && group.accountName) {
  //     return `${group.accountCode} - ${group.accountName}`;
  //   }
  //   return group.name || group.displayName || 'Unnamed Group';
  // }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });

    const link = document.createElement('a');
    link.href = window.URL.createObjectURL(data);
    link.download = fileName + '_' + new Date().getTime() + '.xlsx';
    link.click();

    setTimeout(() => {
      window.URL.revokeObjectURL(link.href);
    }, 100);
  }

  private calculateColumnWidths(data: any[]): any[] {
    if (data.length === 0) return [];

    const colWidths: any[] = [];
    const headers = Object.keys(data[0]);

    headers.forEach(header => {
      let maxLength = header.length;

      data.forEach(row => {
        if (row[header] !== undefined && row[header] !== null) {
          const cellValue = row[header].toString();
          const cellLength = cellValue.length;

          // Consider numeric values might need less space
          const length = !isNaN(Number(cellValue)) ? Math.min(cellLength, 15) : cellLength;

          if (length > maxLength) {
            maxLength = length;
          }
        }
      });

      // Set reasonable width limits
      const width = Math.min(Math.max(maxLength + 2, 10), 50);
      colWidths.push({ width });
    });

    return colWidths;
  }

  // Helper method to get report period (add this if not exists)
  private getReportPeriod(): string {
    // Implement based on your date range selection
    if (this.startDate && this.endDate) {
      return `${this.startDate} to ${this.endDate}`;
    }
    return 'All Periods';
  }


  // private getGroupDisplayName(group: any): string {
  //   return group.name || group.displayName || group.code || 'Unnamed Group';
  // }

  async exportToPDF_old(): Promise<void> {
    try {
      const filename = 'GeneralLedger_' + new Date().getTime() + '.pdf';
      const title = 'General Ledger Report';

      const doc = new jsPDF('p', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 10;
      let startY = 15;


      if (this.imageUrl) {
        try {
          const headerImage = await this.fetchBase64(this.imageUrl);
          const imageHeight = 40;
          doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);
          startY = imageHeight + 15;
        } catch (error) {
          console.warn('Could not load header image, proceeding without it');
        }
      }


      doc.setFontSize(16);
      doc.setFont(undefined, 'bold');
      doc.text(title, margin, startY);
      startY += 8;


      doc.setFontSize(10);
      doc.setFont(undefined, 'normal');
      doc.text(`Generated on: ${new Date().toLocaleDateString()}`, margin, startY);
      startY += 5;
      doc.text(`Categorized by: ${this.categorizationType === 'partners' ? 'Business Partners' : 'Chart of Accounts'}`, margin, startY);
      startY += 5;
      doc.text(`Period: ${this.getReportPeriod()}`, margin, startY);
      startY += 10;


      const tableColumns = [
        '#',
        'Account Name',
        'Date',
        'Ref No',
        'Code',
        'Debit Amount',
        'Description',
        'Partner/Details',
        'Credit Amount',
        'Balance'
      ];

      const tableRows: any[] = [];
      let groupNumber = 1;


      const rowTypes: string[] = [];


      this.processedData.forEach((group) => {

        tableRows.push([
          ` ${groupNumber}`,
          this.getGroupDisplayName(group),
          '', '', '', '', '', '', '', ''
        ]);
        rowTypes.push('group');


        if (group.groupedTransactions && group.groupedTransactions.length > 0) {
          group.groupedTransactions.forEach(transactionGroup => {
            if (transactionGroup.transactions && transactionGroup.transactions.length > 0) {
              transactionGroup.transactions.forEach((transaction) => {
                tableRows.push([
                  '',
                  `  ${transaction.accountName || transaction.description || ''}`,
                  this.formatDateForPDF(transaction.postingDate),
                  transaction.docNo || transaction.transNo || '',
                  transaction.offsetAccount || transaction.partnerCode || '',
                  this.formatAmountForPDF(transaction.debitAmount),
                  transaction.remarks || transaction.description || '',
                  transaction.partnerName || '',
                  this.formatAmountForPDF(transaction.creditAmount),
                  this.formatAmountForPDF(transaction.cumulativeBalanceLC || transaction.balance || 0)
                ]);
                rowTypes.push('transaction');
              });
            }
          });
        } else {

          tableRows.push(['', '  No transactions found', '', '', '', '', '', '', '', '']);
          rowTypes.push('transaction');
        }


        tableRows.push([
          '',
          'GROUP TOTAL',
          '', '', '',
          this.formatAmountForPDF(group.totalDebit),
          '', '',
          this.formatAmountForPDF(group.totalCredit),
          this.formatAmountForPDF(group.closingBalance || group.netBalance)
        ]);
        rowTypes.push('total');

        // Add empty row
        tableRows.push(['', '', '', '', '', '', '', '', '', '']);
        rowTypes.push('empty');

        groupNumber++;
      });


      const columnStyles: any = {
        0: { cellWidth: 12 }, // N°
        1: { cellWidth: 35 }, // Account Name
        2: { cellWidth: 15 }, // Date
        3: { cellWidth: 12 }, // Ref No
        4: { cellWidth: 12 }, // Code
        5: { cellWidth: 18 }, // Debit Amount
        6: { cellWidth: 25 }, // Description
        7: { cellWidth: 25 }, // Partner/Details
        8: { cellWidth: 18 }, // Credit Amount
        9: { cellWidth: 18 }  // Balance
      };


      (doc as any).autoTable({
        head: [tableColumns],
        body: tableRows,
        startY: startY,
        styles: {
          fontSize: 8,
          cellPadding: 2,
          overflow: 'linebreak'
        },
        headStyles: {
          fillColor: [41, 128, 185],
          textColor: 255,
          fontStyle: 'bold',
          fontSize: 9
        },
        columnStyles: columnStyles,
        theme: 'grid',
        didDrawPage: (data: any) => {
          // Add page numbers
          const pageCount = (doc as any).internal.getNumberOfPages();
          doc.setFontSize(8);
          doc.text(
            `Page ${data.pageNumber} of ${pageCount}`,
            pageWidth - 20,
            doc.internal.pageSize.getHeight() - 10
          );
        },
        willDrawCell: (data: any) => {

          if (data.section === 'head') return;

          const rowIndex = data.row.index;


          if (rowIndex >= 0 && rowIndex < rowTypes.length) {
            const rowType = rowTypes[rowIndex];

            switch (rowType) {
              case 'group':

                doc.setFillColor(240, 240, 240);
                data.cell.styles.fillColor = [240, 240, 240];
                data.cell.styles.fontStyle = 'bold';
                break;

              case 'total':

                doc.setFillColor(220, 220, 220);
                data.cell.styles.fillColor = [220, 220, 220];
                data.cell.styles.fontStyle = 'bold';
                break;

              case 'transaction':

                data.cell.styles.fontStyle = 'normal';
                break;

              case 'empty':

                break;
            }
          }
        }
      });

      doc.save(filename);
    } catch (error) {
      console.error('Error exporting to PDF:', error);
      alert('Error exporting to PDF. Please try again.');
    }
  }

  private formatDateForPDF(dateString: string): string {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB'); // DD/MM/YYYY format
    } catch {
      return '';
    }
  }

  private formatAmountForPDF(amount: number | string): string {
    if (!amount && amount !== 0) return '';
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) return '';

    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3
    }).format(numAmount);
  }

  private formatTransactionForPDF(transaction: any): string {
    const date = transaction.postingDate ? new Date(transaction.postingDate).toLocaleDateString() : 'N/A';
    const docNo = transaction.docNo || 'N/A';
    const amount = transaction.debitAmount > 0 ? `Dr: ${transaction.debitAmount}` : `Cr: ${transaction.creditAmount}`;

    return `${date} | ${docNo} | ${amount} | ${transaction.remarks || ''}`;
  }

  print(): void {
    window.print();
  }

  viewDocument(transaction: any) {
    console.log('origin:', transaction.origin, 'document_id:', transaction.document_id, 'origin_document:', transaction.origin_document, 'origin_doc_no:', transaction.origin_doc_no);
    const documentType = this.mapOriginToDocumentType(transaction.origin);
    const journalSelfOrigins = ['JE', 'CE'];
    const paymentOrigins = ['PV', 'OP', 'RV', 'IP'];
    let documentId;
    if (transaction.origin === 'BOB') {
      documentId = transaction.journalEntryId;
    } else if (journalSelfOrigins.includes(transaction.origin)) {
      documentId = transaction.document_id;
    } else if (paymentOrigins.includes(transaction.origin)) {
      documentId = transaction.origin_doc_no;
    } else {
      documentId = transaction.origin_document;
    }

    this.modalService.viewDocument(documentType, documentId);
  }

  private mapOriginToDocumentType(origin: string): string {
    const originMap = {
      'GL_OPENING': 'G/L Opening Balance',
      'SI': 'Sales Invoice',
      'SD': 'Sales Delivery',
      'SR': 'Sales Return',
      'SCM': 'Sales Credit Memo',
      'SE': 'Sales Enquiry',
      'SQ': 'Sales Quotation',
      'SO': 'Sales Orders',

      'PI': 'Purchase Invoice',
      'PR': 'Purchase Receipt',
      'PO': 'Purchase Orders',
      'PCM': 'Purchase Credit Memo',
      'PE': 'Purchase Enquiry',
      'PQ': 'Purchase Quotation',
      'PCQ': 'Purchase Compare Quotation',

      'MR': 'Material Receipt',
      'MI': 'Material Issue',
      'MT': 'Material Transfer',

      'JV': 'Journal Voucher',
      'JE': 'Journal Entry',
      'CE': 'Contra Entry',
      'PV': 'Outgoing Payment',
      'OP': 'Outgoing Payment',
      'RV': 'Incoming Payment',
      'IP': 'Incoming Payment',
      'PA': 'Purchase Advance Pay',
      'SAP': 'Sales Advance',
      'APAR': 'Sales Advance',
      'SRR': 'Sales Return Request',
      'PRET': 'Purchase Return',

      'MCO': 'Maintenance Carried Out',
      'JC': 'Job Card',

      'JWO': 'Job Work Order',
      'JWD': 'Job Work Delivery',
      'JWMR': 'Job Work Material Receipt',

      'FD': 'Fuel Distribution',
      'TFT': 'Tanker Fuel Transfer',
      'BR': 'Bank Reconcile',

      'DA': 'Daily Attendance',
      'MA': 'Monthly Attendance',

      'IN': 'Sales Invoice',
      'INV': 'Sales Invoice',
      'DN': 'Sales Delivery',
      'CN': 'Sales Credit Memo',
      'RN': 'Sales Return',
    };

    return originMap[origin] || 'Journal Entry';
  }

  removeAccount(account: any): void {
    const index = this.selectedAccounts.indexOf(account);
    if (index > -1) {
      this.selectedAccounts.splice(index, 1);
    }
  }

  removePartner(partner: any): void {
    const index = this.selectedPartners.indexOf(partner);
    if (index > -1) {
      this.selectedPartners.splice(index, 1);
    }
  }


  resetForm(): void {
    this.model = {
      selectionCriteria: '',
      dateType: 'Posting Date',
      fromDate: '',
      toDate: '',
      accountCode: '',
      accountName: '',
      businessPartnerCode: '',
      businessPartnerName: '',
      reconciliationStatus: 'All',
      transactionCode: '',
      transactionName: '',
    };
    this.selectedAccounts = [];
    this.selectedPartners = [];
    this.isAccountSelected = false;
    this.isBusinessPartnerSelected = false;
    this.dataList = [];
    this.enableFlg = 0;
    this.currentPage = 1;
    this.pageSize = 10;


    this.selectedSubtotal = 'yearly';
  }

  // pagination

  get totalItems(): number {
    return this.displayRows.length;
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.totalItems / this.pageSize));
  }

  get paginatedRows(): any[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.displayRows.slice(start, start + this.pageSize);
  }

  goToFirstPage(): void {
    this.currentPage = 1;
  }

  goToLastPage(): void {
    this.currentPage = this.totalPages;
  }

  goToPrevPage(): void {
    if (this.currentPage > 1) this.currentPage--;
  }

  goToNextPage(): void {
    if (this.currentPage < this.totalPages) this.currentPage++;
  }

  getDocNoDisplay(t: any): any {
    return t.origin === 'GL_OPENING' ? t.origin_document : t.origin_display_no;
  }

  onPageSizeChange(): void {
    this.currentPage = 1;
  }
  buildDisplayRows(): void {
    const rows: any[] = [];

    this.processedData.forEach((group, gIndex) => {
      rows.push({ type: 'group', group, rowNumber: gIndex + 1 });

      if (group.showChildren && group.groupedTransactions) {
        group.groupedTransactions.forEach(tg => {
          tg.transactions.forEach((t: any) => {
            rows.push({ type: 'transaction', transaction: t });
          });
          if (this.shouldShowSubtotal(tg)) {
            rows.push({ type: 'subtotal', transactionGroup: tg });
          }
        });
        rows.push({ type: 'overallTotal', group });
      }
    });

    this.displayRows = rows;
  }

}