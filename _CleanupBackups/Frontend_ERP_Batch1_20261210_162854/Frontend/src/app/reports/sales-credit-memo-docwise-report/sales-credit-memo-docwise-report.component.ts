import { Component, OnInit, Input, OnDestroy } from '@angular/core';
import * as ExcelJS from 'exceljs';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { ToastrService } from 'ngx-toastr';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { ViewcreditComponent } from 'src/app/sales/creditmemo/viewcredit/viewcredit.component';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';

@Component({
  selector: 'app-sales-credit-memo-docwise-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './sales-credit-memo-docwise-report.component.html',
  styleUrl: './sales-credit-memo-docwise-report.component.scss'
})
export class SalesCreditMemoDocwiseReportComponent implements OnInit, OnDestroy {

  private destroy$ = new Subject<void>();

  imageUrl: any = '../../assets/images/haima_header.png';
  company_name: string = 'HAIMA EQUIPMENTS';
  enableFlg: number = 0;
  dateError: string = '';
  fromDate: any;
  toDate: any;

  dataList: any = [];
  company_list: any[] = [];
  branch_list: any[] = [];

  filterForm: FormGroup;

  statusOptions = [
    { value: 'All',       label: 'All' },
    { value: 'Open',      label: 'Open' },
    { value: 'Closed',    label: 'Closed' },
    { value: 'Cancelled', label: 'Cancelled' },
  ];

  rowBtnConfig = [];

  // Document-wise: one row per credit memo document (no item columns)
  tableHeaders = [
    { key: 's_no',              display: 'S.No' },
    { key: 'credit_memo_no',    display: 'Credit Memo No', format: 'view', onclick: (item: any) => this.viewCreditMemo(item) },
    { key: 'document_date',     display: 'Doc Date',       format: 'dateFormat' },
    { key: 'customer_name',     display: 'Customer' },
    { key: 'customer_code',     display: 'Customer Code',  format: 'view', onclick: (item: any) => this.viewCustomer(item) },
    { key: 'customer_order_no', display: 'Order No' },
    { key: 'sales_emp_name',    display: 'Sales Employee' },
    { key: 'company_name',      display: 'Company' },
    { key: 'branch_name',       display: 'Branch' },
    { key: 'total_quantity',    display: 'Total Qty',      format: 'indianCurrency', decimalPlaces: 0 },
    // { key: 'doc_total',         display: 'Total MRP',      format: 'numberFormat' },
        { key: 'gross_amount',      display: 'Gross Amount',   format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'tax_amount',        display: 'Tax Amount',     format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'grand_total',       display: 'Grand Total',    format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'status',            display: 'Status' },
  ];

  options = {
    excel: true,
    title: 'Sales Credit Memo Register (Doc Wise)',
    is_grandTotal: false
  };

  showHelp = false;

  reportNotes: string[] = [
    'This report summarizes sales credit memo transactions on a document-by-document basis.',
    'Each row captures an entire credit memo document with its associated customer, sales employee, branch, total returned quantities, gross taxable value, tax, and grand total.',
    'Click on Customer Code to inspect the customer master record.',
    'Filter credit memos by Date range, Customer, Company, Branch, and Status.'
  ];

  columnGuide = [
    {
      column: 'Credit Memo No',
      source: 'Sales Credit Memo header',
      explanation: 'The unique reference number of the sales credit memo voucher.'
    },
    {
      column: 'Doc Date',
      source: 'Sales Credit Memo header',
      explanation: 'The date on which the credit memo was issued.'
    },
    {
      column: 'Customer',
      source: 'Business partner master',
      explanation: 'The name of the customer receiving the credit memo.'
    },
    {
      column: 'Customer Code',
      source: 'Business partner master',
      explanation: 'The unique customer identifier code. Click it to view customer details.'
    },
    {
      column: 'Order No',
      source: 'Sales Order reference',
      explanation: 'The related sales order reference number (if applicable).'
    },
    {
      column: 'Sales Employee',
      source: 'Employee master',
      explanation: 'The sales representative assigned to the customer or sale.'
    },
    {
      column: 'Company',
      source: 'Company master',
      explanation: 'The operating company entity issuing the document.'
    },
    {
      column: 'Branch',
      source: 'Branch master',
      explanation: 'The branch or showroom from which the credit memo was billed.'
    },
    {
      column: 'Total Qty',
      source: 'Sales Credit Memo line items',
      explanation: 'Total number of item units credited across all lines in the document.'
    },
    {
      column: 'Gross Amount',
      source: 'Sales Credit Memo document',
      explanation: 'Taxable subtotal credited before taxes.'
    },
    {
      column: 'Tax Amount',
      source: 'Sales Credit Memo document',
      explanation: 'Total VAT / tax credited on the document.'
    },
    {
      column: 'Grand Total',
      source: 'Sales Credit Memo document',
      explanation: 'Final total credit value credited to the customer (Gross Amount + Tax Amount).'
    },
    {
      column: 'Status',
      source: 'Sales Credit Memo document',
      explanation: 'The status of the credit memo (e.g., Open, Closed, Cancelled).'
    }
  ];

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
    private modalService: NgbModal,
    private toastr: ToastrService
  ) {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
      this.company_name = companyPDF.company_name || 'HAIMA EQUIPMENTS';
    }

    const currentDate = new Date();
    const lastMonth   = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);
    this.fromDate = lastMonth.toISOString().slice(0, 10);
    this.toDate   = currentDate.toISOString().slice(0, 10);

    this.filterForm = this.fb.group({
      fromDate:       [this.fromDate],
      toDate:         [this.toDate],
      status:         ['All'],
      customer_id:    [''],
      customer_name:  [''],
      company_id:     [''],
      branch_id:      [''],
      executive_id:   [''],
      executive_name: ['']
    });
  }

  ngOnInit(): void {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF?.company_name) {
      this.company_name = companyPDF.company_name;
    }
    this.loadDropdowns();
    // Data loads only when user clicks Apply — avoids heavy query on every page open
  }

  // ── Dropdowns ──
  loadDropdowns(): void {
    this.apiService.get('common/getDropdownData').pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        if (res?.data) {
          this.company_list = res.data.company_list || [];
          this.branch_list  = res.data.branchshowroom_list || res.data.branch_list || [];
        }
      },
      error: () => this.loadDropdownsFallback()
    });
  }

  loadDropdownsFallback(): void {
    this.apiService.get('salesinvoice/getDropdownData').pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        if (res?.data) {
          this.company_list = res.data.company_list || [];
          this.branch_list  = res.data.branchshowroom_list || res.data.branch_list || [];
        }
      },
      error: (err) => console.error('Fallback dropdown error:', err)
    });
  }

  // ── Modals ──
  openCustomerModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.modalService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef       = modalRef;
    modalRef.componentInstance.partner_type   = 'Customer';
    modalRef.componentInstance.selectedWarehouse.subscribe((customer: any) => {
      if (customer && customer.id) {
        this.filterForm.patchValue({
          customer_id:   customer.id,
          customer_name: customer.name || customer.customer_name
        });
      }
      modalRef.close();
    });
  }

  openExecutiveModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.modalService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method   = 'AllEmployee';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item?.id) {
        this.filterForm.patchValue({
          executive_id:   item.id,
          executive_name: item.name || `${item.first_name || ''} ${item.last_name || ''}`.trim()
        });
      }
      modalRef.close();
    });
  }

  clearCustomer(): void {
    this.filterForm.patchValue({ customer_id: '', customer_name: '' });
  }

  clearExecutive(): void {
    this.filterForm.patchValue({ executive_id: '', executive_name: '' });
  }

  viewCreditMemo(item: any): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'xl' };
    const modalRef = this.modalService.open(ViewcreditComponent, modalOptions);
    modalRef.componentInstance.document_id = item.id;
  }

  viewCustomer(item: any): void {
    if (!item.customer_id) {
      this.toastr.warning('No customer linked to this row', 'Warning');
      return;
    }
    this.tabService.changeMenuType(
      'Edit Business Partner',
      AddpartnerComponent,
      'masters/businesspartner/edit/' + item.customer_id,
      item.customer_id,
      18
    );
  }

  // ── Dates ──
  validateDates(): boolean {
    this.dateError = '';
    const fromDate = new Date(this.filterForm.value.fromDate);
    const toDate   = new Date(this.filterForm.value.toDate);
    if (toDate < fromDate) {
      this.dateError = 'To Date must be greater than or equal to From Date.';
      return false;
    }
    return true;
  }

  // ── Filters ──
  applyFilters(): void {
    if (!this.validateDates()) {
      this.toastr.error(this.dateError, 'Validation Error');
      return;
    }
    this.enableFlg = 1;
    this.loadData();
  }

  resetFilters(): void {
    const currentDate = new Date();
    const lastMonth   = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);
    this.fromDate = lastMonth.toISOString().slice(0, 10);
    this.toDate   = currentDate.toISOString().slice(0, 10);

    this.filterForm.patchValue({
      fromDate:       this.fromDate,
      toDate:         this.toDate,
      status:         'All',
      customer_id:    '',
      customer_name:  '',
      company_id:     '',
      branch_id:      '',
      executive_id:   '',
      executive_name: ''
    });
    this.dateError = '';
    this.enableFlg = 0;
    this.dataList  = [];
  }

  // ── Load Data ──
  loadData(): void {
    this.loadingService.show();

    const f = this.filterForm.value;
    const payload = {
      start_date:   f.fromDate,
      end_date:     f.toDate,
      status:       f.status,
      customer_id:  f.customer_id  || null,
      company_id:   f.company_id   || null,
      branch_id:    f.branch_id    || null,
      executive_id: f.executive_id || null,
    };

    this.apiService.post('reports/getSalesCreditMemoDocwiseReport', payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.loadingService.hide();
          if (response.status === 'success') {
            this.dataList = response.data || [];
            this.dataList.forEach((item: any, index: number) => { item.s_no = index + 1; });

            if (this.dataList.length === 0) {
              this.toastr.info('No records found for the selected criteria', 'Info');
            } else {
              this.toastr.success(`Found ${this.dataList.length} records`, 'Success');
            }
          } else {
            this.dataList = [];
            this.toastr.warning(response.message || 'No data found', 'Warning');
          }
        },
        error: (error: any) => {
          this.loadingService.hide();
          console.error('HTTP Error:', error);
          this.toastr.error('Error loading data. Please try again.', 'Error');
        }
      });
  }

  // ── Totals ──
  getTotalQty(): number {
    return this.dataList.reduce((acc: number, i: any) => acc + (Number(i.total_quantity) || 0), 0);
  }
  getTotalDocTotal(): number {
    return this.dataList.reduce((acc: number, i: any) => acc + (Number(i.doc_total) || 0), 0);
  }
  getTotalGrossAmount(): number {
    return this.dataList.reduce((acc: number, i: any) => acc + (Number(i.gross_amount) || 0), 0);
  }
  getTotalTaxAmount(): number {
    return this.dataList.reduce((acc: number, i: any) => acc + (Number(i.tax_amount) || 0), 0);
  }
  getTotalGrandTotal(): number {
    return this.dataList.reduce((acc: number, i: any) => acc + (Number(i.grand_total) || 0), 0);
  }

  private buildTotals(): any[] {
    return this.tableHeaders.map(h => {
      if (h.key === 's_no')           return 'Grand Total';
      if (h.key === 'total_quantity') return this.formatNumber(this.getTotalQty());
      // if (h.key === 'doc_total')      return this.formatNumber(this.getTotalDocTotal());
            if (h.key === 'gross_amount')   return this.formatNumber(this.getTotalGrossAmount());
      if (h.key === 'tax_amount')     return this.formatNumber(this.getTotalTaxAmount());
      if (h.key === 'grand_total')    return this.formatNumber(this.getTotalGrandTotal());
      return '';
    });
  }

  private cellValue(item: any, h: any): any {
    const value = item[h.key];
    if (h.format === 'dateFormat')   return this.formatDate(value);
    if ((h.format === 'numberFormat' || h.format === 'indianCurrency')) return this.formatNumber(value);
    return value !== null && value !== undefined ? value : '';
  }

  // ── Export Excel ──
  async exportToExcel(): Promise<void> {
    if (this.dataList.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    try {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'EFS System';
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet('Credit Memo Doc Wise', {
        views: [{ state: 'frozen', xSplit: 0, ySplit: 5, showGridLines: true }]
      });

      // ── Color Palette & Styles ──
      const primaryHeaderFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1877F2' }
      };

      const titleFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1877F2' }
      };

      const evenRowFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF9FAFB' }
      };

      const totalRowFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF0F4F8' }
      };

      const thinBorder: Partial<ExcelJS.Borders> = {
        top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
      };

      const headerBorder: Partial<ExcelJS.Borders> = {
        top: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        bottom: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        right: { style: 'thin', color: { argb: 'FFFFFFFF' } }
      };

      const totalBorder: Partial<ExcelJS.Borders> = {
        top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        bottom: { style: 'double', color: { argb: 'FF1877F2' } },
        right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
      };

      const totalCols = this.tableHeaders.length;

      // ── Row 1: Title Banner ──
      const titleRow = worksheet.addRow(['DOCUMENT DATE WISE - SALES CREDIT MEMO REGISTER (DOC WISE)']);
      titleRow.height = 30;
      worksheet.mergeCells(1, 1, 1, totalCols);
      const titleCell = titleRow.getCell(1);
      titleCell.fill = titleFill;
      titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

      // ── Row 2: Subtitle / Filters ──
      const f = this.filterForm.value;
      const dateSubtitle = `Period: ${this.formatDate(f.fromDate) || 'All'} to ${this.formatDate(f.toDate) || 'All'}  |  Total Records: ${this.dataList.length}`;
      const subRow = worksheet.addRow([dateSubtitle]);
      subRow.height = 20;
      worksheet.mergeCells(2, 1, 2, totalCols);
      const subCell = subRow.getCell(1);
      subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF333333' } };
      subCell.alignment = { horizontal: 'center', vertical: 'middle' };

      // ── Row 3: Blank ──
      worksheet.addRow([]);

      // ── Row 4: Table Headers ──
      const headerRow = worksheet.addRow(this.tableHeaders.map(h => h.display.toUpperCase()));
      headerRow.height = 26;
      headerRow.eachCell((cell) => {
        cell.fill = primaryHeaderFill;
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.border = headerBorder;
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      });

      worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 4 }];

      // ── 5. Data Rows (Row 5 onwards) ──
      this.dataList.forEach((item: any, rowIndex: number) => {
        const rowData = this.tableHeaders.map(h => {
          const val = item[h.key];
          if (h.format === 'dateFormat') {
            return this.formatDate(val);
          }
          if ((h.format === 'numberFormat' || h.format === 'indianCurrency')) {
            const num = parseFloat(val);
            return !isNaN(num) ? num : 0;
          }
          return val !== null && val !== undefined ? String(val).trim() : '';
        });

        const dataRow = worksheet.addRow(rowData);
        dataRow.height = 20;

        const isEven = rowIndex % 2 === 1;

        dataRow.eachCell((cell, colIndex) => {
          const h = this.tableHeaders[colIndex - 1];
          cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1F2937' } };
          cell.border = thinBorder;

          if (isEven) {
            cell.fill = evenRowFill;
          }

          // Formatting and Alignment
          if (h.key === 's_no') {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else if (h.key === 'document_date' || h.key === 'status') {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
            if (h.key === 'status') {
              if (cell.value === 'Open') {
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF0D6EFD' } }; // Blue
              } else if (cell.value === 'Closed') {
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF198754' } }; // Green
              } else if (cell.value === 'Cancelled') {
                cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFDC3545' } }; // Red
              }
            }
          } else if (h.key === 'customer_code' || h.key === 'credit_memo_no') {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else if ((h.format === 'numberFormat' || h.format === 'indianCurrency')) {
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
            if (h.key === 'total_quantity') {
              cell.numFmt = '#,##0.000';
            } else {
              cell.numFmt = '#,##0.00';
            }
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
        });
      });

      // ── 6. Grand Total Row ──
      const totalRowData = this.tableHeaders.map((h) => {
        if (h.key === 's_no') return 'Grand Total';
        if (h.key === 'total_quantity') return this.getTotalQty();
        // if (h.key === 'doc_total') return this.getTotalDocTotal();
        if (h.key === 'gross_amount') return this.getTotalGrossAmount();
        if (h.key === 'tax_amount') return this.getTotalTaxAmount();
        if (h.key === 'grand_total') return this.getTotalGrandTotal();
        return '';
      });

      const totalRow = worksheet.addRow(totalRowData);
      totalRow.height = 24;

      totalRow.eachCell((cell, colIndex) => {
        const h = this.tableHeaders[colIndex - 1];
        cell.fill = totalRowFill;
        cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF0F172A' } };
        cell.border = totalBorder;

        if (h.key === 's_no') {
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        } else if ((h.format === 'numberFormat' || h.format === 'indianCurrency')) {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          if (h.key === 'total_quantity') {
            cell.numFmt = '#,##0.000';
          } else {
            cell.numFmt = '#,##0.00';
          }
        } else {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
        }
      });

      // ── 7. Auto Column Widths with Minimums ──
      const minWidths: { [key: string]: number } = {
        s_no: 8,
        credit_memo_no: 18,
        document_date: 14,
        customer_name: 28,
        customer_code: 16,
        customer_order_no: 14,
        sales_emp_name: 18,
        company_name: 28,
        branch_name: 24,
        total_quantity: 14,
        // doc_total: 16,
        gross_amount: 16,
        tax_amount: 14,
        grand_total: 16,
        status: 12
      };

      this.tableHeaders.forEach((h, colIndex) => {
        const col = worksheet.getColumn(colIndex + 1);
        let maxLen = h.display.length;

        // Calculate max text length across all data rows
        this.dataList.forEach((item: any) => {
          const val = this.cellValue(item, h);
          if (val) {
            const strLen = String(val).length;
            if (strLen > maxLen) {
              maxLen = strLen;
            }
          }
        });

        const minW = minWidths[h.key] || 15;
        col.width = Math.max(maxLen + 4, minW);
      });

      // ── 8. Generate & Save ──
      const fromDate = this.formatDateForExcel(f.fromDate || this.fromDate);
      const toDate = this.formatDateForExcel(f.toDate || this.toDate);
      const fileName = `Sales_Credit_Memo_Docwise_Report_${fromDate}_to_${toDate}.xlsx`;

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      FileSaver.saveAs(blob, fileName);
      this.toastr.success('Excel downloaded successfully', 'Success');
    } catch (error) {
      console.error('Error generating Excel file:', error);
      this.toastr.error('Failed to export Excel file', 'Error');
    }
  }

  private formatDateForExcel(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return String(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  // ── Print ──
  printPreview(): void {
    const section = document.getElementById('printSectionDocWise');
    if (section) {
      section.classList.remove('hide');
      const printWindow    = window.open('', '', 'height=800,width=1400');
      const clonedSection  = section.cloneNode(true) as HTMLElement;

      const image     = new Image();
      image.src       = this.imageUrl;
      image.alt       = 'Header Image';
      image.className = 'header-image';

      image.onload = () => {
        printWindow.document.write('<html><head><title>Print Preview</title>');
        printWindow.document.write(`<style>
          body { font-family: Arial, sans-serif; font-size: 10px; }
          .report-table { width: 100%; border-collapse: collapse; margin-top: 20px; border: 1px solid #000!important; }
          .report-table th, .report-table td { text-align: center; padding: 4px; border: 1px solid #000!important; }
          .report-table td.text-right { text-align: right; }
          .header-image { display: block; margin: 0 auto; width: 100%; max-width: 200px; height: auto; }
          .header { text-align: center; margin-bottom: 20px; }
          .hide { display: none; }
        </style>`);
        printWindow.document.write('</head><body>');
        printWindow.document.write(clonedSection.outerHTML);
        printWindow.document.write('</body></html>');
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        section.classList.add('hide');
      };
    }
  }

  // ── Export PDF ──
  async exportToPDF(): Promise<void> {
    if (this.dataList.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    const doc         = new jsPDF('l', 'mm', 'a4');
    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth   = doc.internal.pageSize.getWidth();
    const imageHeight = 40;

    if (headerImage) {
      doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);
    }

    let startY = imageHeight + 10;
    doc.setFontSize(14);
    doc.text(
      `Sales Credit Memo Register - Doc Wise (${this.formatDate(this.fromDate)} - ${this.formatDate(this.toDate)})`,
      10,
      startY
    );
    startY += 5;

    (doc as any).autoTable({
      head:       [this.tableHeaders.map(h => h.display)],
      body:       this.dataList.map((item: any) => this.tableHeaders.map(h => this.cellValue(item, h))),
      foot:       [this.buildTotals()],
      startY,
      styles:     { fontSize: 6, overflow: 'linebreak' },
      theme:      'grid',
      footStyles: { fillColor: [220, 220, 220], textColor: [0, 0, 0], fontStyle: 'bold' },
    });

    doc.save(`SalesCreditMemoDocWise_${this.fromDate}_to_${this.toDate}.pdf`);
    this.toastr.success('Export to PDF completed', 'Success');
  }

  // ── Utils ──
  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined && !isNaN(Number(value))) {
      return parseFloat(value).toFixed(3);
    }
    return '0.000';
  }

  async fetchBase64(url: string): Promise<string> {
    try {
      const response = await fetch(url);
      const blob     = await response.blob();
      return new Promise((resolve, reject) => {
        const reader     = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror   = reject;
        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Error fetching image:', error);
      return '';
    }
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
