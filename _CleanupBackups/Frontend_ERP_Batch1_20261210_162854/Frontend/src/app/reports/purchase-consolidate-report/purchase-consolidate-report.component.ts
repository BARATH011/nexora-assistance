import { Component, OnInit, Input, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';

@Component({
  selector: 'app-purchase-consolidate-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './purchase-consolidate-report.component.html',
  styleUrl: './purchase-consolidate-report.component.scss'
})
export class PurchaseConsolidateReportComponent implements OnInit, OnDestroy {
  imageUrl: any = "../../assets/images/haima_header.png";
  private destroy$ = new Subject<void>();

  dataList: any[] = [];
  filteredData: any[] = [];
  pagedData: any[] = [];

  public userPermissions: any = {};
  enableFlg: number = 0;
  isLoading: boolean = false;
  filterForm: FormGroup;
  current_date = new Date();
  dateError: string = '';
  fromDate: any;
  toDate: any;
  branch_list: any[] = [];
  group_list: any[] = [];
  selectedVendor: any = null;

  // Search, Sort & Pagination
  searchTerm: string = '';
  currentPage: number = 1;
  itemsPerPage: number = 50;
  itemsPerPageOptions: number[] = [10, 25, 50, 100];
  sortBy: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

  // ── Report Guide ────────────────────────────────────────────────────────
  showHelp = false;
  reportNotes: string[] = [
    'Consolidates supplier purchasing transactions by Vendor and Vendor Group across both Purchase Invoices and Purchase Credit Memos.',
    'Provides a direct side-by-side reconciliation between billed procurement and credited returns / debit adjustments.',
    'Calculates Net Total as: Invoice Total minus Purchase Credit Memo Total.',
    'Supports multi-currency transactions (e.g., USD); foreign currencies display both document currency and INR equivalents, with Net Total consolidated in INR.',
    'Filters by date range, specific Vendor, Group, and Branch.'
  ];
  columnGuide = [
    { column: 'SNO', source: 'System Generated', explanation: 'Sequential numbering of the consolidated vendor rows.' },
    { column: 'VENDOR CODE / NAME', source: 'Vendor Master', explanation: 'Supplier code and business name (with USD indicator badge for foreign currency suppliers).' },
    { column: 'GROUP', source: 'Item / Vendor Group Master', explanation: 'Classification group associated with the vendor / items.' },
    { column: 'INV - GROSS AMOUNT', source: 'Purchase Invoices', explanation: 'Sum of invoice line amounts before special discounts, freight, and taxes.' },
    { column: 'INV - SPECIAL DISCOUNT', source: 'Purchase Invoices', explanation: 'Total special discounts applied on purchase invoices.' },
    { column: 'INV - FREIGHT', source: 'Purchase Invoices', explanation: 'Total freight, transport, and shipping charges invoiced by vendors.' },
    { column: 'INV - TAX', source: 'Purchase Invoices', explanation: 'Total VAT / GST / applicable tax billed on purchase invoices.' },
    { column: 'INV - TOTAL', source: 'Purchase Invoices', explanation: 'Total billed invoice amount (Gross - Special Discount + Freight + Tax).' },
    { column: 'CREDIT - GROSS AMOUNT', source: 'Purchase Credit Memos', explanation: 'Sum of credit memo gross line amounts for returned items and allowances.' },
    { column: 'CREDIT - SPECIAL DISCOUNT', source: 'Purchase Credit Memos', explanation: 'Special discounts credited back or adjusted on credit memos.' },
    { column: 'CREDIT - FREIGHT', source: 'Purchase Credit Memos', explanation: 'Freight charges refunded or credited on credit memos.' },
    { column: 'CREDIT - TAX', source: 'Purchase Credit Memos', explanation: 'Taxes reversed or credited back on credit memos.' },
    { column: 'CREDIT - TOTAL', source: 'Purchase Credit Memos', explanation: 'Total credit memo amount (Gross - Special Discount + Freight + Tax).' },
    { column: 'NET TOTAL', source: 'Calculated Field', explanation: 'Net purchase expenditure: Invoice Total minus Credit Memo Total (in base currency INR).' }
  ];

  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;
  companyPDF: any;

  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private tabService: TabService,
    private mService: NgbModal
  ) {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
    }

    const lastMonth = new Date();
    lastMonth.setDate(lastMonth.getDate() - 30);
    this.fromDate = lastMonth.toISOString().slice(0, 10);
    this.toDate = this.current_date.toISOString().slice(0, 10);

    this.filterForm = this.fb.group({
      fromDate: [this.fromDate],
      toDate: [this.toDate],
      vendor_id: ['All'],
      vendor_name: [''],
      vendor_code: [''],
      group_id: ['All'],
      branch_id: ['All']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title || 'Purchase Consolidate Report';
    this.getDropdownData();
  }

  getDropdownData(): void {
    this.apiService.get('common/getDropdownData')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data: any) => {
          const d = data.data;
          this.branch_list = d?.branchshowroom_list || d?.branch_list || [];
        },
        error: (err: any) => console.error('Error fetching dropdown data:', err)
      });

    this.apiService.get('bp-group')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data: any) => {
          this.group_list = data.data || [];
        },
        error: (err: any) => console.error('Error fetching BP groups:', err)
      });
  }

  openVendorModal(): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.mService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Vendor';
    modalRef.componentInstance.selectedWarehouse.subscribe((vendor: any) => {
      if (vendor && vendor.id) {
        this.selectedVendor = vendor;
        this.filterForm.patchValue({
          vendor_id: vendor.id,
          vendor_name: vendor.name || vendor.customer_name || '',
          vendor_code: vendor.code || ''
        });
      }
      modalRef.close();
    });
  }

  clearVendor(): void {
    this.selectedVendor = null;
    this.filterForm.patchValue({
      vendor_id: 'All',
      vendor_name: '',
      vendor_code: ''
    });
  }

  validateDates(): boolean {
    const from = new Date(this.filterForm.value.fromDate);
    const to = new Date(this.filterForm.value.toDate);
    this.dateError = '';

    if (to < from) {
      this.dateError = 'To Date must be greater than or equal to From date.';
      return false;
    }
    return true;
  }

  applyFilters(form?: any): void {
    if (!this.validateDates()) {
      return;
    }

    const filters = form ? form.value : this.filterForm.value;
    this.isLoading = true;
    this.loadingService.show();

    this.apiService.post('reports/purchase-consolidate-report', filters)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data: any) => {
          this.enableFlg = 1;
          this.dataList = data.data || [];
          this.dataList.forEach((item: any, index: number) => {
            item.s_no = index + 1;
            item.vendor_code_name = item.vendor_code_name || (item.vendor_code && item.vendor_name
              ? `${item.vendor_code} - ${item.vendor_name}`
              : (item.vendor_code || item.vendor_name || ''));

            item.is_foreign_currency = Number(item.is_foreign_currency) === 1 || item.currency_code === 'USD' || (Number(item.exchange_rate) > 1);
            item.currency_symbol = item.currency_symbol || (item.currency_code === 'USD' ? '$' : '₹');

            const rate = Number(item.exchange_rate) > 0 ? Number(item.exchange_rate) : 1;
            item.inv_gross_amount = Number(item.inv_gross_amount || 0);
            item.inv_special_discount = Number(item.inv_special_discount || 0);
            item.inv_freight_amount = Number(item.inv_freight_amount || 0);
            item.inv_tax_amount = Number(item.inv_tax_amount || 0);
            item.inv_total_amount = Number(item.inv_total_amount || 0);

            item.credit_gross_amount = Number(item.credit_gross_amount || 0);
            item.credit_special_discount = Number(item.credit_special_discount || 0);
            item.credit_freight_amount = Number(item.credit_freight_amount || 0);
            item.credit_tax_amount = Number(item.credit_tax_amount || 0);
            item.credit_total_amount = Number(item.credit_total_amount || 0);

            // Converted INR Values
            item.inv_gross_amount_inr = Number(item.inv_gross_amount_inr !== undefined ? item.inv_gross_amount_inr : (item.is_foreign_currency ? item.inv_gross_amount * rate : item.inv_gross_amount));
            item.inv_special_discount_inr = Number(item.inv_special_discount_inr !== undefined ? item.inv_special_discount_inr : (item.is_foreign_currency ? item.inv_special_discount * rate : item.inv_special_discount));
            item.inv_freight_amount_inr = Number(item.inv_freight_amount_inr !== undefined ? item.inv_freight_amount_inr : (item.is_foreign_currency ? item.inv_freight_amount * rate : item.inv_freight_amount));
            item.inv_tax_amount_inr = Number(item.inv_tax_amount_inr !== undefined ? item.inv_tax_amount_inr : (item.is_foreign_currency ? item.inv_tax_amount * rate : item.inv_tax_amount));
            item.inv_total_amount_inr = Number(item.inv_total_amount_inr !== undefined ? item.inv_total_amount_inr : (item.is_foreign_currency ? item.inv_total_amount * rate : item.inv_total_amount));

            item.credit_gross_amount_inr = Number(item.credit_gross_amount_inr !== undefined ? item.credit_gross_amount_inr : (item.is_foreign_currency ? item.credit_gross_amount * rate : item.credit_gross_amount));
            item.credit_special_discount_inr = Number(item.credit_special_discount_inr !== undefined ? item.credit_special_discount_inr : (item.is_foreign_currency ? item.credit_special_discount * rate : item.credit_special_discount));
            item.credit_freight_amount_inr = Number(item.credit_freight_amount_inr !== undefined ? item.credit_freight_amount_inr : (item.is_foreign_currency ? item.credit_freight_amount * rate : item.credit_freight_amount));
            item.credit_tax_amount_inr = Number(item.credit_tax_amount_inr !== undefined ? item.credit_tax_amount_inr : (item.is_foreign_currency ? item.credit_tax_amount * rate : item.credit_tax_amount));
            item.credit_total_amount_inr = Number(item.credit_total_amount_inr !== undefined ? item.credit_total_amount_inr : (item.is_foreign_currency ? item.credit_total_amount * rate : item.credit_total_amount));

            // Net Total is calculated strictly using INR values
            item.net_total = Number(item.net_total !== undefined ? item.net_total : (item.inv_total_amount_inr - item.credit_total_amount_inr));
            item.net_total_doc = Number(item.net_total_doc !== undefined ? item.net_total_doc : (item.inv_total_amount - item.credit_total_amount));
          });
          this.applySearchFilter();
          this.isLoading = false;
          this.loadingService.hide();
        },
        error: (error: any) => {
          console.error('Error applying filters:', error);
          this.isLoading = false;
          this.loadingService.hide();
        }
      });
  }

  resetFilters(): void {
    const lastMonth = new Date();
    lastMonth.setDate(lastMonth.getDate() - 30);
    this.fromDate = lastMonth.toISOString().slice(0, 10);
    this.toDate = this.current_date.toISOString().slice(0, 10);

    this.filterForm.patchValue({
      fromDate: this.fromDate,
      toDate: this.toDate,
      vendor_id: 'All',
      vendor_name: '',
      vendor_code: '',
      group_id: 'All',
      branch_id: 'All'
    });
    this.dateError = '';
    this.enableFlg = 0;
    this.dataList = [];
    this.filteredData = [];
    this.pagedData = [];
    this.searchTerm = '';
    this.currentPage = 1;
    this.selectedVendor = null;
    this.applyFilters();
  }

  get hasForeignCurrencyInList(): boolean {
    return this.filteredData.some(item => item.is_foreign_currency);
  }

  // ── Search, Sort & Pagination ──
  applySearchFilter(): void {
    if (!this.searchTerm.trim()) {
      this.filteredData = [...this.dataList];
    } else {
      const term = this.searchTerm.toLowerCase().trim();
      this.filteredData = this.dataList.filter(item => {
        return (
          (item.vendor_code_name && item.vendor_code_name.toLowerCase().includes(term)) ||
          (item.vendor_code && item.vendor_code.toLowerCase().includes(term)) ||
          (item.vendor_name && item.vendor_name.toLowerCase().includes(term)) ||
          (item.group_name && item.group_name.toLowerCase().includes(term)) ||
          (item.currency_code && item.currency_code.toLowerCase().includes(term)) ||
          (String(item.inv_gross_amount || '').includes(term)) ||
          (String(item.inv_special_discount || '').includes(term)) ||
          (String(item.inv_freight_amount || '').includes(term)) ||
          (String(item.inv_tax_amount || '').includes(term)) ||
          (String(item.inv_total_amount || '').includes(term)) ||
          (String(item.inv_total_amount_inr || '').includes(term)) ||
          (String(item.credit_gross_amount || '').includes(term)) ||
          (String(item.credit_special_discount || '').includes(term)) ||
          (String(item.credit_freight_amount || '').includes(term)) ||
          (String(item.credit_tax_amount || '').includes(term)) ||
          (String(item.credit_total_amount || '').includes(term)) ||
          (String(item.credit_total_amount_inr || '').includes(term)) ||
          (String(item.net_total || '').includes(term)) ||
          (String(item.net_total_doc || '').includes(term))
        );
      });
    }

    if (this.sortBy) {
      this.sortData();
    }

    this.currentPage = 1;
    this.updatePagedData();
  }

  setSort(key: string): void {
    if (this.sortBy === key) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = key;
      this.sortDirection = 'asc';
    }
    this.sortData();
    this.updatePagedData();
  }

  private sortData(): void {
    this.filteredData.sort((a, b) => {
      let valA = a[this.sortBy];
      let valB = b[this.sortBy];

      if (valA === null || valA === undefined) valA = '';
      if (valB === null || valB === undefined) valB = '';

      if (typeof valA === 'number' && typeof valB === 'number') {
        return this.sortDirection === 'asc' ? valA - valB : valB - valA;
      }

      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      if (strA < strB) return this.sortDirection === 'asc' ? -1 : 1;
      if (strA > strB) return this.sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }

  updatePagedData(): void {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    this.pagedData = this.filteredData.slice(start, end);
  }

  onItemsPerPageChange(): void {
    this.currentPage = 1;
    this.updatePagedData();
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updatePagedData();
    }
  }

  get totalPages(): number {
    return Math.ceil(this.filteredData.length / this.itemsPerPage) || 1;
  }

  get rangeStart(): number {
    if (!this.filteredData.length) return 0;
    return (this.currentPage - 1) * this.itemsPerPage + 1;
  }

  get rangeEnd(): number {
    if (!this.filteredData.length) return 0;
    return Math.min(this.currentPage * this.itemsPerPage, this.filteredData.length);
  }

  // ── Totals & Formatting ──
  getGrandTotal(key: string): number {
    return this.filteredData.reduce((acc: number, item: any) => acc + (Number(item[key]) || 0), 0);
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined && !isNaN(Number(value))) {
      return parseFloat(value).toFixed(2);
    }
    return '0.00';
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
  }

  // ── Excel Export with 2-Tier Grouped Headers ──
  async exportToExcel(): Promise<void> {
    if (!this.filteredData || this.filteredData.length === 0) {
      alert('No data to export. Please apply filters first.');
      return;
    }

    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Purchase Consolidate Report');

      // Title
      const titleRow = worksheet.addRow(['PURCHASE CONSOLIDATED REPORT']);
      titleRow.height = 30;
      worksheet.mergeCells('A1:N1');
      titleRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1877F2' } };
      titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
      titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };

      // Subtitle
      const f = this.filterForm.value;
      const subtitle = `Period: ${this.formatDate(f.fromDate)} to ${this.formatDate(f.toDate)} | Vendor: ${f.vendor_name || 'All'} | Total Records: ${this.filteredData.length}`;
      const subRow = worksheet.addRow([subtitle]);
      subRow.height = 20;
      worksheet.mergeCells('A2:N2');
      subRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F4F8' } };
      subRow.getCell(1).font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF333333' } };
      subRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };

      worksheet.addRow([]);

      // Row 4: Top Tier Group Headers
      const headerRow1 = worksheet.addRow([
        'SNO',
        'VENDOR CODE / NAME',
        'GROUP',
        'INVOICE DOCUMENT', '', '', '', '',
        'PURCHASE CREDIT MEMO DOCUMENT', '', '', '', '',
        'NET TOTAL'
      ]);
      headerRow1.height = 26;

      // Row 5: Sub Tier Subheaders
      const headerRow2 = worksheet.addRow([
        '', '', '',
        'GROSS AMOUNT', 'SPECIAL DISCOUNT', 'FREIGHT', 'TAX', 'TOTAL',
        'GROSS AMOUNT', 'SPECIAL DISCOUNT', 'FREIGHT', 'TAX', 'TOTAL',
        ''
      ]);
      headerRow2.height = 24;

      worksheet.mergeCells('A4:A5');
      worksheet.mergeCells('B4:B5');
      worksheet.mergeCells('C4:C5');
      worksheet.mergeCells('D4:H4');
      worksheet.mergeCells('I4:M4');
      worksheet.mergeCells('N4:N5');

      const blueHeaderFill: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1877F2' } };
      const headerBorder: Partial<ExcelJS.Borders> = {
        top: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        bottom: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        right: { style: 'thin', color: { argb: 'FFFFFFFF' } }
      };

      for (let r = 4; r <= 5; r++) {
        const row = worksheet.getRow(r);
        row.eachCell((cell) => {
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
          cell.border = headerBorder;
          cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
          cell.fill = blueHeaderFill;
        });
      }

      this.filteredData.forEach((item, idx) => {
        const vendorDisplay = item.vendor_code_name || (item.vendor_code && item.vendor_name ? `${item.vendor_code} - ${item.vendor_name}` : (item.vendor_name || item.vendor_code || ''));
        const vendorText = item.is_foreign_currency ? `${vendorDisplay} [USD]` : vendorDisplay;
        const row = worksheet.addRow([
          idx + 1,
          vendorText,
          item.group_name || '-',
          parseFloat(item.inv_gross_amount) || 0,
          parseFloat(item.inv_special_discount) || 0,
          parseFloat(item.inv_freight_amount) || 0,
          parseFloat(item.inv_tax_amount) || 0,
          parseFloat(item.inv_total_amount) || 0,
          parseFloat(item.credit_gross_amount) || 0,
          parseFloat(item.credit_special_discount) || 0,
          parseFloat(item.credit_freight_amount) || 0,
          parseFloat(item.credit_tax_amount) || 0,
          parseFloat(item.credit_total_amount) || 0,
          parseFloat(item.net_total) || 0
        ]);
        row.height = 20;

        const isEven = idx % 2 === 0;
        const rowFill: ExcelJS.Fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isEven ? 'FFFFFFFF' : 'FFF9FAFB' }
        };

        row.eachCell((cell, colNumber) => {
          cell.fill = rowFill;
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
          };

          if (colNumber === 1) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else if (colNumber === 2 || colNumber === 3) {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          } else {
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
            cell.numFmt = '#,##0.00';
          }
        });
      });

      // Grand Total Row (calculated in INR)
      const totalRow = worksheet.addRow([
        'Grand Total (INR)', '', '',
        this.getGrandTotal('inv_gross_amount_inr'),
        this.getGrandTotal('inv_special_discount_inr'),
        this.getGrandTotal('inv_freight_amount_inr'),
        this.getGrandTotal('inv_tax_amount_inr'),
        this.getGrandTotal('inv_total_amount_inr'),
        this.getGrandTotal('credit_gross_amount_inr'),
        this.getGrandTotal('credit_special_discount_inr'),
        this.getGrandTotal('credit_freight_amount_inr'),
        this.getGrandTotal('credit_tax_amount_inr'),
        this.getGrandTotal('credit_total_amount_inr'),
        this.getGrandTotal('net_total')
      ]);
      totalRow.height = 24;

      const lastRowIndex = worksheet.rowCount;
      worksheet.mergeCells(`A${lastRowIndex}:C${lastRowIndex}`);

      totalRow.eachCell((cell, colNumber) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1877F2' } };
        cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF0D58BA' } },
          bottom: { style: 'double', color: { argb: 'FF0D58BA' } },
          left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
          right: { style: 'thin', color: { argb: 'FFFFFFFF' } }
        };

        if (colNumber === 1) {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (colNumber >= 4) {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          cell.numFmt = '#,##0.00';
        }
      });

      worksheet.columns = [
        { width: 8 },
        { width: 38 },
        { width: 22 },
        { width: 16 },
        { width: 16 },
        { width: 14 },
        { width: 14 },
        { width: 16 },
        { width: 16 },
        { width: 16 },
        { width: 14 },
        { width: 14 },
        { width: 16 },
        { width: 18 }
      ];

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      FileSaver.saveAs(blob, `Purchase_Consolidated_Report_${new Date().getTime()}.xlsx`);
    } catch (err) {
      console.error('Excel export error:', err);
      alert('Failed to export Excel file.');
    }
  }

  // ── Print Preview ──
  printPreview(): void {
    if (!this.filteredData || this.filteredData.length === 0) {
      alert('No data to print. Please apply filters first.');
      return;
    }

    const printWindow = window.open('', '', 'height=700,width=1000');
    if (!printWindow) {
      alert('Pop-up blocked. Please allow pop-ups for print preview.');
      return;
    }

    let rowsHtml = '';
    this.filteredData.forEach((item, idx) => {
      const vendorDisplay = item.vendor_code_name || (item.vendor_code && item.vendor_name ? `${item.vendor_code} - ${item.vendor_name}` : (item.vendor_name || item.vendor_code || '-'));
      const vendorBadge = item.is_foreign_currency ? ` <span style="background:#ecfdf5;color:#047857;padding:1px 4px;border:1px solid #a7f3d0;border-radius:3px;font-size:8px;font-weight:bold;">USD</span>` : '';

      const formatCell = (docVal: number, inrVal: number, isTotal = false) => {
        if (item.is_foreign_currency && docVal > 0) {
          return `
            <div style="font-weight:${isTotal ? 'bold' : 'normal'};color:#047857;">$ ${this.formatNumber(docVal)}</div>
            <div style="font-size:8px;color:#b45309;">₹ ${this.formatNumber(inrVal)}</div>
          `;
        }
        return this.formatNumber(docVal);
      };

      const formatNetTotal = () => {
        if (item.is_foreign_currency) {
          return `
            <div style="font-weight:bold;color:#15803d;">₹ ${this.formatNumber(item.net_total)}</div>
            <div style="font-size:8px;color:#666;">($ ${this.formatNumber(item.net_total_doc)})</div>
          `;
        }
        return `<strong>₹ ${this.formatNumber(item.net_total)}</strong>`;
      };

      rowsHtml += `
        <tr>
          <td style="text-align: center;">${idx + 1}</td>
          <td style="text-align: left;">${vendorDisplay}${vendorBadge}</td>
          <td style="text-align: left;">${item.group_name || '-'}</td>
          <td style="text-align: right;">${formatCell(item.inv_gross_amount, item.inv_gross_amount_inr)}</td>
          <td style="text-align: right;">${formatCell(item.inv_special_discount, item.inv_special_discount_inr)}</td>
          <td style="text-align: right;">${formatCell(item.inv_freight_amount, item.inv_freight_amount_inr)}</td>
          <td style="text-align: right;">${formatCell(item.inv_tax_amount, item.inv_tax_amount_inr)}</td>
          <td style="text-align: right;">${formatCell(item.inv_total_amount, item.inv_total_amount_inr, true)}</td>
          <td style="text-align: right;">${formatCell(item.credit_gross_amount, item.credit_gross_amount_inr)}</td>
          <td style="text-align: right;">${formatCell(item.credit_special_discount, item.credit_special_discount_inr)}</td>
          <td style="text-align: right;">${formatCell(item.credit_freight_amount, item.credit_freight_amount_inr)}</td>
          <td style="text-align: right;">${formatCell(item.credit_tax_amount, item.credit_tax_amount_inr)}</td>
          <td style="text-align: right;">${formatCell(item.credit_total_amount, item.credit_total_amount_inr, true)}</td>
          <td style="text-align: right;">${formatNetTotal()}</td>
        </tr>
      `;
    });

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Purchase Consolidate Report</title>
        <style>
          body { font-family: Arial, sans-serif; font-size: 11px; margin: 20px; color: #333; }
          .header { text-align: center; margin-bottom: 15px; }
          .header h2 { margin: 0 0 5px 0; font-size: 16px; color: #1877f2; }
          .header p { margin: 0; font-size: 11px; color: #666; }
          .header-image { max-height: 50px; margin-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          th, td { border: 1px solid #999; padding: 5px 6px; font-size: 9px; }
          th { background-color: #1877f2; color: #fff; font-weight: bold; text-align: center; }
          tfoot tr { background-color: #1877f2; color: #fff; font-weight: bold; }
          tfoot td { border: 1px solid #999; }
        </style>
      </head>
      <body>
        <div class="header">
          ${this.imageUrl ? `<img src="${this.imageUrl}" class="header-image" />` : ''}
          <h2>${this.title}</h2>
          <p>Period: ${this.formatDate(this.fromDate)} to ${this.formatDate(this.toDate)}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th rowspan="2">SNO</th>
              <th rowspan="2">VENDOR CODE / NAME</th>
              <th rowspan="2">GROUP</th>
              <th colspan="5">INVOICE DOCUMENT</th>
              <th colspan="5">PURCHASE CREDIT MEMO DOCUMENT</th>
              <th rowspan="2">NET TOTAL</th>
            </tr>
            <tr>
              <th>GROSS AMOUNT</th>
              <th>SPECIAL DISCOUNT</th>
              <th>FREIGHT</th>
              <th>TAX</th>
              <th>TOTAL</th>
              <th>GROSS AMOUNT</th>
              <th>SPECIAL DISCOUNT</th>
              <th>FREIGHT</th>
              <th>TAX</th>
              <th>TOTAL</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" style="text-align: right;">Grand Total (INR):</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('inv_gross_amount_inr'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('inv_special_discount_inr'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('inv_freight_amount_inr'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('inv_tax_amount_inr'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('inv_total_amount_inr'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('credit_gross_amount_inr'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('credit_special_discount_inr'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('credit_freight_amount_inr'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('credit_tax_amount_inr'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('credit_total_amount_inr'))}</td>
              <td style="text-align: right;">₹ ${this.formatNumber(this.getGrandTotal('net_total'))}</td>
            </tr>
          </tfoot>
        </table>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 500);
  }

  // ── PDF Export ──
  async exportToPDF(): Promise<void> {
    if (!this.filteredData || this.filteredData.length === 0) {
      alert('No data to export. Please apply filters first.');
      return;
    }

    const doc = new jsPDF('l', 'mm', 'a4');
    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageWidth = pageWidth;
    const imageHeight = 40;

    if (headerImage) {
      doc.addImage(headerImage, 'PNG', 0, 0, imageWidth, imageHeight);
    }

    let startY = imageHeight + 10;
    doc.setFontSize(14);
    const title = `${this.title} (${this.formatDate(this.fromDate)} - ${this.formatDate(this.toDate)})`;
    doc.text(title, 10, startY);
    startY = startY + 5;

    const tableData = this.filteredData.map((item: any, index: number) => {
      const vendorDisplay = item.vendor_code_name || (item.vendor_code && item.vendor_name ? `${item.vendor_code} - ${item.vendor_name}` : (item.vendor_name || item.vendor_code || '-'));
      const vendorText = item.is_foreign_currency ? `${vendorDisplay} (USD)` : vendorDisplay;

      const formatPdfCell = (docVal: number, inrVal: number) => {
        if (item.is_foreign_currency && docVal > 0) {
          return `$ ${this.formatNumber(docVal)}\n(₹ ${this.formatNumber(inrVal)})`;
        }
        return this.formatNumber(docVal);
      };

      const formatPdfNet = () => {
        if (item.is_foreign_currency) {
          return `₹ ${this.formatNumber(item.net_total)}\n($ ${this.formatNumber(item.net_total_doc)})`;
        }
        return `₹ ${this.formatNumber(item.net_total)}`;
      };

      return [
        String(index + 1),
        vendorText,
        item.group_name || '-',
        formatPdfCell(item.inv_gross_amount, item.inv_gross_amount_inr),
        formatPdfCell(item.inv_special_discount, item.inv_special_discount_inr),
        formatPdfCell(item.inv_freight_amount, item.inv_freight_amount_inr),
        formatPdfCell(item.inv_tax_amount, item.inv_tax_amount_inr),
        formatPdfCell(item.inv_total_amount, item.inv_total_amount_inr),
        formatPdfCell(item.credit_gross_amount, item.credit_gross_amount_inr),
        formatPdfCell(item.credit_special_discount, item.credit_special_discount_inr),
        formatPdfCell(item.credit_freight_amount, item.credit_freight_amount_inr),
        formatPdfCell(item.credit_tax_amount, item.credit_tax_amount_inr),
        formatPdfCell(item.credit_total_amount, item.credit_total_amount_inr),
        formatPdfNet()
      ];
    });

    const totals = [
      'Total (INR)',
      '', '',
      this.formatNumber(this.getGrandTotal('inv_gross_amount_inr')),
      this.formatNumber(this.getGrandTotal('inv_special_discount_inr')),
      this.formatNumber(this.getGrandTotal('inv_freight_amount_inr')),
      this.formatNumber(this.getGrandTotal('inv_tax_amount_inr')),
      this.formatNumber(this.getGrandTotal('inv_total_amount_inr')),
      this.formatNumber(this.getGrandTotal('credit_gross_amount_inr')),
      this.formatNumber(this.getGrandTotal('credit_special_discount_inr')),
      this.formatNumber(this.getGrandTotal('credit_freight_amount_inr')),
      this.formatNumber(this.getGrandTotal('credit_tax_amount_inr')),
      this.formatNumber(this.getGrandTotal('credit_total_amount_inr')),
      `₹ ${this.formatNumber(this.getGrandTotal('net_total'))}`
    ];

    (doc as any).autoTable({
      head: [
        [
          { content: 'SNO', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'VENDOR CODE / NAME', rowSpan: 2, styles: { halign: 'left', valign: 'middle' } },
          { content: 'GROUP', rowSpan: 2, styles: { halign: 'left', valign: 'middle' } },
          { content: 'INVOICE DOCUMENT', colSpan: 5, styles: { halign: 'center' } },
          { content: 'PURCHASE CREDIT MEMO DOCUMENT', colSpan: 5, styles: { halign: 'center' } },
          { content: 'NET TOTAL', rowSpan: 2, styles: { halign: 'right', valign: 'middle' } }
        ],
        [
          { content: 'GROSS AMOUNT', styles: { halign: 'right' } },
          { content: 'SPECIAL DISCOUNT', styles: { halign: 'right' } },
          { content: 'FREIGHT', styles: { halign: 'right' } },
          { content: 'TAX', styles: { halign: 'right' } },
          { content: 'TOTAL', styles: { halign: 'right' } },
          { content: 'GROSS AMOUNT', styles: { halign: 'right' } },
          { content: 'SPECIAL DISCOUNT', styles: { halign: 'right' } },
          { content: 'FREIGHT', styles: { halign: 'right' } },
          { content: 'TAX', styles: { halign: 'right' } },
          { content: 'TOTAL', styles: { halign: 'right' } }
        ]
      ],
      body: tableData,
      foot: [totals],
      startY: startY,
      styles: { fontSize: 5.5, overflow: 'linebreak' },
      columnStyles: {
        0: { cellWidth: 8 },
        1: { cellWidth: 38 },
        2: { cellWidth: 22 },
        3: { cellWidth: 16, halign: 'right' },
        4: { cellWidth: 16, halign: 'right' },
        5: { cellWidth: 14, halign: 'right' },
        6: { cellWidth: 14, halign: 'right' },
        7: { cellWidth: 16, halign: 'right' },
        8: { cellWidth: 16, halign: 'right' },
        9: { cellWidth: 16, halign: 'right' },
        10: { cellWidth: 14, halign: 'right' },
        11: { cellWidth: 14, halign: 'right' },
        12: { cellWidth: 16, halign: 'right' },
        13: { cellWidth: 18, halign: 'right', fontStyle: 'bold' }
      },
      headStyles: {
        fillColor: [24, 119, 242],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      footStyles: {
        fillColor: [24, 119, 242],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
      },
      theme: 'grid'
    });

    doc.save(`PurchaseConsolidateReport_${this.fromDate}_to_${this.toDate}.pdf`);
  }

  async fetchBase64(url: string): Promise<string> {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Error fetching image:', error);
      return '';
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
