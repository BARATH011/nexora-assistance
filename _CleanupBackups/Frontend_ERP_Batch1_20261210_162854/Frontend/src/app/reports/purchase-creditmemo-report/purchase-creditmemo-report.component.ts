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
import { ToastrService } from 'ngx-toastr';

import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';
import { ModalService } from 'src/app/_services/modal.service';
import { UsersService } from 'src/app/_services/users.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';

@Component({
  selector: 'app-purchase-creditmemo-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './purchase-creditmemo-report.component.html',
  styleUrl: './purchase-creditmemo-report.component.scss'
})
export class PurchaseCreditmemoReportComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  imageUrl: any = '../../assets/images/haima_header.png';
  company_name: string = 'HAIMA EQUIPMENTS';
  enableFlg: number = 0;
  isLoading: boolean = false;
  dateError: string = '';
  fromDate: string = '';
  toDate: string = '';

  dataList: any[] = [];
  company_list: any[] = [];
  branch_list: any[] = [];

  filterForm!: FormGroup;

  currentUser: any = {};
  currentUserId: number | null = null;
  currentUserEmpId: number | null = null;
  // ── Report Guide ────────────────────────────────────────────────────────
  showHelp = false;
  reportNotes: string[] = [
    'Provides a document-wise summary of purchase credit memos (vendor debit/credit adjustments and returns).',
    'Filters by document creation date range, vendor supplier, and document status (Open, Closed, Cancelled).',
    'Displays document totals including credited quantities, subtotal, discount, freight, taxes, and final payable deduction amount.',
    'Clicking the "View" button navigates directly to the detailed purchase credit memo document.'
  ];
  columnGuide = [
    { column: 'Credit Memo No', source: 'Purchase Credit Memo Header', explanation: 'Unique sequential identifier of the purchase credit memo document.' },
    { column: 'Doc Date', source: 'Purchase Credit Memo Header', explanation: 'Date when the purchase credit memo was recorded and posted.' },
    { column: 'Vendor', source: 'Vendor Master', explanation: 'Name of the supplier / vendor to whom the credit note is issued.' },
    { column: 'Bill No', source: 'Original Vendor Invoice', explanation: 'Vendor reference bill or purchase invoice number linked to this credit.' },
    { column: 'Bill Date', source: 'Original Vendor Invoice', explanation: 'Original bill date of the associated purchase invoice.' },
    { column: 'Total Qty', source: 'Document Line Items', explanation: 'Total quantity of items credited / returned across all line items.' },
    { column: 'Sub Total', source: 'Document Line Items', explanation: 'Sum of item line amounts before discounts, taxes, and freight.' },
    { column: 'Discount %', source: 'Document Header', explanation: 'Overall discount percentage applied across the document.' },
    { column: 'Discount', source: 'Document Header', explanation: 'Total monetary discount amount deducted from the subtotal.' },
    { column: 'Gross Amount', source: 'Calculated Field', explanation: 'Sub Total minus Discount amount (Taxable gross value).' },
    { column: 'Freight', source: 'Document Header', explanation: 'Freight, shipping, or transportation charges credited or adjusted.' },
    { column: 'Tax', source: 'Document Header / Lines', explanation: 'Total tax / GST / VAT amount credited on the document.' },
    { column: 'Total', source: 'Calculated Field', explanation: 'Final credit total: Gross Amount + Freight + Tax.' },
    { column: 'Due Date', source: 'Purchase Credit Memo Header', explanation: 'Settlement or adjustment due date for the credit transaction.' },
    { column: 'Status', source: 'Document Header', explanation: 'Current document workflow state (Open, Closed, Cancelled).' }
  ];

  isSuperAccess: boolean = false;

  statusOptions = [
    { value: 'All', label: 'All' },
    { value: 'Open', label: 'Open' },
    { value: 'Closed', label: 'Closed' },
    { value: 'Cancelled', label: 'Cancelled' }
  ];

  rowBtnConfig = [
    {
      name: 'View',
      class: 'btn-primary',
      icon: 'feather icon-eye',
      onclick: (item: any) => this.viewPurchaseCredit(item)
    }
  ];

  tableHeaders = [
    { key: 'credit_no', display: 'Credit Memo No' },
    { key: 'credit_date', display: 'Doc Date', format: 'dateFormat' },
    { key: 'vendor_name', display: 'Vendor' },
    { key: 'bill_no', display: 'Bill No' },
    { key: 'bill_date', display: 'Bill Date', format: 'dateFormat' },
    { key: 'total_quantity', display: 'Total Qty', format: 'numberFormat' },
    { key: 'mrp_price', display: 'Sub Total', format: 'numberFormat' },
    { key: 'discount_percent', display: 'Discount %', format: 'numberFormat' },
    { key: 'discount', display: 'Discount', format: 'numberFormat' },
    { key: 'gross_amount', display: 'Gross Amount', format: 'numberFormat' },
    { key: 'freight', display: 'Freight', format: 'numberFormat' },
    { key: 'tax', display: 'Tax', format: 'numberFormat' },
    { key: 'total', display: 'Total', format: 'numberFormat' },
    { key: 'due_date', display: 'Due Date', format: 'dateFormat' },
    { key: 'order_status', display: 'Status' }
  ];

  options = {
    excel: false,
    title: 'Purchase Credit Memo Report (Doc Wise)',
    is_grandTotal: true,
    buttonAlign: 'left'
  };

  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;

  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private tabService: TabService,
    private modalService: ModalService,
    private usersService: UsersService,
    private ngbModalService: NgbModal,
    private toastr: ToastrService
  ) {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header || this.imageUrl;
      this.company_name = companyPDF.company_name || 'HAIMA EQUIPMENTS';
    }

    this.currentUser = this.tabService.getUserDetails() || {};
    this.currentUserId = this.usersService.getLoggedInUserId() || this.currentUser?.id || null;
    this.currentUserEmpId = this.currentUser?.emp_id || null;
    this.isSuperAccess = (Number(this.currentUserId) === 1 || Number(this.currentUserId) === 21);

    const currentDate = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);
    this.fromDate = lastMonth.toISOString().slice(0, 10);
    this.toDate = currentDate.toISOString().slice(0, 10);

    this.filterForm = this.fb.group({
      startDate: [this.fromDate],
      endDate: [this.toDate],
      status: ['All'],
      vendor_id: [''],
      vendor_name: [''],
      search: ['']
    });
  }

  ngOnInit(): void {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF?.company_name) {
      this.company_name = companyPDF.company_name;
    }
    this.loadDropdowns();
    this.applyFilters();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ── Dropdowns ──────────────────────────────────────────────────────────
  loadDropdowns(): void {
    this.apiService.get('common/getDropdownData').pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        if (res?.data) {
          this.company_list = res.data.company_list || [];
          this.branch_list = res.data.branchshowroom_list || res.data.branch_list || [];
        }
      },
      error: () => this.loadDropdownsFallback()
    });
  }

  loadDropdownsFallback(): void {
    this.apiService.get('purchasecredit/getDropdownData').pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        if (res?.data) {
          this.company_list = res.data.company_list || [];
          this.branch_list = res.data.branchshowroom_list || res.data.branch_list || [];
        }
      },
      error: (err) => console.error('Fallback dropdown error:', err)
    });
  }

  // ── Modals ─────────────────────────────────────────────────────────────
  openVendorModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.ngbModalService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Vendor';
    modalRef.componentInstance.selectedWarehouse.subscribe((vendor: any) => {
      if (vendor && vendor.id) {
        this.filterForm.patchValue({
          vendor_id: vendor.id,
          vendor_name: vendor.name || vendor.customer_name || ''
        });
      }
      modalRef.close();
    });
  }

  clearVendor(): void {
    this.filterForm.patchValue({ vendor_id: '', vendor_name: '' });
  }

  // ── Route / View Actions ────────────────────────────────────────────────
  viewPurchaseCredit(item: any): void {
    const docId = item.id || item.credit_id;
    if (docId) {
      this.modalService.viewDocument('Purchase Credit Memo', docId);
    }
  }

  viewVendor(item: any): void {
    if (item?.vendor_id) {
      this.modalService.viewDocument('Vendor', item.vendor_id);
    }
  }

  // ── Total Row Calculations ──────────────────────────────────────────────
  get totalQuantity(): number {
    return this.dataList.reduce((acc, item) => acc + (parseFloat(item.total_quantity) || 0), 0);
  }

  get totalMrpPrice(): number {
    return this.dataList.reduce((acc, item) => acc + (parseFloat(item.mrp_price || item.sub_total) || 0), 0);
  }

  get totalDiscount(): number {
    return this.dataList.reduce((acc, item) => acc + (parseFloat(item.discount) || 0), 0);
  }

  get totalGrossAmount(): number {
    return this.dataList.reduce((acc, item) => acc + (parseFloat(item.gross_amount) || 0), 0);
  }

  get totalFreight(): number {
    return this.dataList.reduce((acc, item) => acc + (parseFloat(item.freight) || 0), 0);
  }

  get totalTax(): number {
    return this.dataList.reduce((acc, item) => acc + (parseFloat(item.tax || item.tax_amount) || 0), 0);
  }

  get totalGrandTotal(): number {
    return this.dataList.reduce((acc, item) => acc + (parseFloat(item.total || item.grand_total) || 0), 0);
  }

  // ── Validation ──────────────────────────────────────────────────────────
  validateDates(): void {
    this.dateError = '';
    const formVal = this.filterForm.value;
    if (formVal.startDate && formVal.endDate) {
      if (new Date(formVal.endDate) < new Date(formVal.startDate)) {
        this.dateError = 'To Date must be greater than or equal to From Date.';
      }
    }
  }

  // ── Load Data ──────────────────────────────────────────────────────────
    resetFilters(): void {
    this.filterForm.patchValue({
      startDate: this.fromDate,
      endDate: this.toDate,
      status: 'All',
      vendor_id: '',
      vendor_name: '',
      search: ''
    });
    this.dateError = '';
    this.applyFilters();
  }

  applyFilters(): void {
    this.validateDates();
    if (this.dateError) {
      this.toastr.error(this.dateError, 'Validation Error');
      return;
    }

    this.loadingService.show();
    this.enableFlg = 1;

    const f = this.filterForm.value;
    const payload = {
      startDate: f.startDate || null,
      endDate: f.endDate || null,
      status: f.status || 'All',
      vendor_id: f.vendor_id || null,
      search: f.search ? f.search.trim() : null
    };

    this.apiService.post('reports/getPurchaseCreditReport', payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          let records: any[] = [];
          if (response?.status === 'success' && Array.isArray(response.data)) {
            records = response.data;
          } else if (Array.isArray(response?.data?.records)) {
            records = response.data.records;
          } else if (Array.isArray(response)) {
            records = response;
          }

          this.dataList = records.map((item: any, idx: number) => ({
            ...item,
            s_no: idx + 1
          }));

          if (this.dataList.length === 0) {
            this.toastr.info('No purchase credit memos found for the selected criteria', 'Info');
          } else {
            this.toastr.success(`Found ${this.dataList.length} records`, 'Success');
          }
          this.isLoading = false;
          this.loadingService.hide();
        },
        error: (error: any) => {
          console.error('HTTP Error:', error);
          this.toastr.error('Failed to load purchase credit memo report. Please try again.', 'Error');
          this.isLoading = false;
          this.loadingService.hide();
        }
      });
  }

  // ── Excel Export (Proper High Quality Format) ───────────────────────────
  async exportToExcel(): Promise<void> {
    if (!this.dataList || this.dataList.length === 0) {
      this.toastr.warning('No data available to export', 'Warning');
      return;
    }

    try {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'EFS System';
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet('Purchase Credit Memo Report', {
        views: [{ state: 'frozen', xSplit: 0, ySplit: 5, showGridLines: true }]
      });

      // Styling tokens
      const brandHeaderFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E40AF' } // Deep Royal Blue
      };

      const tableHeaderFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF2563EB' } // Primary Blue
      };

      const zebraFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF8FAFC' } // Soft Light Gray
      };

      const totalRowFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE2E8F0' } // Slate Gray
      };

      const thinBorder: Partial<ExcelJS.Borders> = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };

      const totalBorder: Partial<ExcelJS.Borders> = {
        top: { style: 'thin', color: { argb: 'FF64748B' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'double', color: { argb: 'FF1E293B' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } }
      };

      const cols = this.tableHeaders;
      const totalCols = cols.length;

      // 1. Title Banner
      const titleRow = worksheet.addRow([`${this.company_name.toUpperCase()} - PURCHASE CREDIT MEMO REPORT (DOCUMENT WISE)`]);
      titleRow.height = 32;
      worksheet.mergeCells(1, 1, 1, totalCols);
      const titleCell = titleRow.getCell(1);
      titleCell.fill = brandHeaderFill;
      titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

      // 2. Subtitle Filter info
      const f = this.filterForm.value;
      const dateRangeText = `Period: ${this.formatDate(f.startDate) || 'All'} to ${this.formatDate(f.endDate) || 'All'}`;
      const statusText = `Status: ${f.status || 'All'}`;
      const vendorText = f.vendor_name ? `Vendor: ${f.vendor_name}` : 'Vendor: All';
      const subtitle = `${dateRangeText}  |  ${statusText}  |  ${vendorText}  |  Total Records: ${this.dataList.length}`;

      const subRow = worksheet.addRow([subtitle]);
      subRow.height = 22;
      worksheet.mergeCells(2, 1, 2, totalCols);
      const subCell = subRow.getCell(1);
      subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF334155' } };
      subCell.alignment = { horizontal: 'center', vertical: 'middle' };

      // 3. Blank Row
      const blankRow = worksheet.addRow([]);
      blankRow.height = 8;

      // 4. Table Headers
      const headerRow = worksheet.addRow(cols.map(h => h.display.toUpperCase()));
      headerRow.height = 26;
      headerRow.eachCell((cell) => {
        cell.fill = tableHeaderFill;
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.border = thinBorder;
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      });

      // 5. Data Rows
      this.dataList.forEach((item: any, rowIndex: number) => {
        const rowData = cols.map(h => {
          const val = item[h.key];
          if (h.format === 'dateFormat') {
            return this.formatDate(val);
          }
          if (h.format === 'numberFormat') {
            const num = parseFloat(val);
            return !isNaN(num) ? num : 0;
          }
          return val !== null && val !== undefined ? String(val).trim() : '';
        });

        const row = worksheet.addRow(rowData);
        row.height = 20;

        const isEven = rowIndex % 2 === 1;
        row.eachCell((cell, colIndex) => {
          cell.border = thinBorder;
          cell.font = { name: 'Calibri', size: 10 };

          if (isEven) {
            cell.fill = zebraFill;
          }

          const header = cols[colIndex - 1];
          if (header.format === 'numberFormat') {
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
            cell.numFmt = '#,##0.00';
          } else if (header.format === 'dateFormat' || header.key === 's_no' || header.key === 'order_status') {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
        });
      });

      // 6. Grand Total Row
      const totalsRowData: any[] = [];
      const sumKeys = ['total_quantity', 'mrp_price', 'discount', 'gross_amount', 'freight', 'tax', 'total'];

      cols.forEach((h, idx) => {
        if (idx === 0) {
          totalsRowData.push('GRAND TOTAL');
        } else if (sumKeys.includes(h.key)) {
          const totalVal = this.dataList.reduce((acc, item) => acc + (parseFloat(item[h.key]) || 0), 0);
          totalsRowData.push(totalVal);
        } else {
          totalsRowData.push('');
        }
      });

      const totalRow = worksheet.addRow(totalsRowData);
      totalRow.height = 24;
      totalRow.eachCell((cell, colIndex) => {
        cell.fill = totalRowFill;
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0F172A' } };
        cell.border = totalBorder;

        const header = cols[colIndex - 1];
        if (header.format === 'numberFormat') {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          cell.numFmt = '#,##0.00';
        } else if (colIndex === 1) {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        }
      });

      // 7. Auto Column Widths
      worksheet.columns.forEach((col: any, index: number) => {
        const header = cols[index];
        let maxLen = header ? header.display.length : 12;

        this.dataList.forEach(item => {
          const val = item[header.key];
          if (val !== null && val !== undefined) {
            const formatted = header.format === 'dateFormat' ? this.formatDate(val) : String(val);
            if (formatted.length > maxLen) {
              maxLen = formatted.length;
            }
          }
        });

        col.width = Math.min(Math.max(maxLen + 4, 12), 40);
      });

      // Save file
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const filename = `PurchaseCreditMemoReport_${new Date().toISOString().slice(0, 10)}.xlsx`;
      FileSaver.saveAs(blob, filename);

      this.toastr.success('Excel exported successfully!', 'Success');
    } catch (err) {
      console.error('Export Error:', err);
      this.toastr.error('Failed to export Excel file', 'Error');
    }
  }

  // ── PDF Export ──────────────────────────────────────────────────────────
  async exportToPDF(): Promise<void> {
    if (!this.dataList || this.dataList.length === 0) {
      this.toastr.warning('No data available to export', 'Warning');
      return;
    }

    try {
      const doc = new jsPDF('l', 'mm', 'a4'); // Landscape
      const pageWidth = doc.internal.pageSize.getWidth();
      const f = this.filterForm.value;

      let startY = 15;
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(`${this.company_name} - PURCHASE CREDIT MEMO REPORT`, pageWidth / 2, startY, { align: 'center' });

      startY += 7;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      const subtitle = `Period: ${this.formatDate(f.startDate)} to ${this.formatDate(f.endDate)} | Status: ${f.status} | Total Records: ${this.dataList.length}`;
      doc.text(subtitle, pageWidth / 2, startY, { align: 'center' });

      startY += 8;

      const pdfHeaders = [
        'S.No', 'Credit Memo No', 'Doc Date', 'Vendor',
        'Bill No', 'Bill Date', 'Total Qty', 'Sub Total', 'Discount', 'Gross Amount', 'Freight', 'Tax', 'Total', 'Due Date', 'Status'
      ];

      const pdfRows = this.dataList.map((item, idx) => [
        idx + 1,
        item.credit_no || '',
        this.formatDate(item.credit_date),
        item.vendor_name || '',
        item.bill_no || '',
        this.formatDate(item.bill_date),
        parseFloat(item.total_quantity || 0).toFixed(2),
        parseFloat(item.mrp_price || item.sub_total || 0).toFixed(2),
        parseFloat(item.discount || 0).toFixed(2),
        parseFloat(item.gross_amount || 0).toFixed(2),
        parseFloat(item.freight || 0).toFixed(2),
        parseFloat(item.tax || item.tax_amount || 0).toFixed(2),
        parseFloat(item.total || item.grand_total || 0).toFixed(2),
        this.formatDate(item.due_date),
        item.order_status || ''
      ]);

      const totalQty = this.dataList.reduce((acc, i) => acc + (parseFloat(i.total_quantity) || 0), 0).toFixed(2);
      const totalMrp = this.dataList.reduce((acc, i) => acc + (parseFloat(i.mrp_price || i.sub_total) || 0), 0).toFixed(2);
      const totalDiscount = this.dataList.reduce((acc, i) => acc + (parseFloat(i.discount) || 0), 0).toFixed(2);
      const totalGross = this.dataList.reduce((acc, i) => acc + (parseFloat(i.gross_amount) || 0), 0).toFixed(2);
      const totalFreight = this.dataList.reduce((acc, i) => acc + (parseFloat(i.freight) || 0), 0).toFixed(2);
      const totalTax = this.dataList.reduce((acc, i) => acc + (parseFloat(i.tax || i.tax_amount) || 0), 0).toFixed(2);
      const totalGrand = this.dataList.reduce((acc, i) => acc + (parseFloat(i.total || i.grand_total) || 0), 0).toFixed(2);

      const footRow = [
        'Total', '', '', '', '', '',
        totalQty, totalMrp, totalDiscount, totalGross, totalFreight, totalTax, totalGrand, '', ''
      ];

      (doc as any).autoTable({
        head: [pdfHeaders],
        body: pdfRows,
        foot: [footRow],
        startY: startY,
        styles: { fontSize: 7, cellPadding: 2 },
        headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontStyle: 'bold' },
        footStyles: { fillColor: [226, 232, 240], textColor: [15, 23, 42], fontStyle: 'bold' },
        theme: 'grid'
      });

      doc.save(`PurchaseCreditMemoReport_${new Date().toISOString().slice(0, 10)}.pdf`);
      this.toastr.success('PDF exported successfully!', 'Success');
    } catch (err) {
      console.error('PDF Error:', err);
      this.toastr.error('Failed to export PDF', 'Error');
    }
  }

  // ── Print Preview ───────────────────────────────────────────────────────
  printPreview(): void {
    const section = document.getElementById('purchaseCreditMemoTable');
    if (section) {
      const printWindow = window.open('', '', 'height=700,width=1000');
      if (printWindow) {
        printWindow.document.write('<html><head><title>Purchase Credit Memo Report</title>');
        printWindow.document.write(`
          <style>
            body { font-family: Arial, sans-serif; font-size: 11px; padding: 20px; }
            h3 { text-align: center; margin-bottom: 5px; color: #1e40af; }
            p { text-align: center; font-size: 10px; color: #666; margin-top: 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { border: 1px solid #cbd5e1; padding: 6px; text-align: left; }
            th { background-color: #2563eb; color: #fff; text-align: center; }
            .text-right { text-align: right; }
            .text-center { text-align: center; }
          </style>
        `);
        printWindow.document.write('</head><body>');
        printWindow.document.write(`<h3>${this.company_name} - PURCHASE CREDIT MEMO REPORT</h3>`);
        const f = this.filterForm.value;
        printWindow.document.write(`<p>Period: ${this.formatDate(f.startDate)} to ${this.formatDate(f.endDate)} | Total Records: ${this.dataList.length}</p>`);
        printWindow.document.write(section.outerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
        }, 500);
      }
    }
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: '2-digit'
    };
    return date.toLocaleDateString('en-US', options);
  }
}
