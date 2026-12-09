import { Component, OnInit, Input, OnDestroy } from '@angular/core';
import * as XLSX from 'xlsx';
import * as ExcelJS from 'exceljs';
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
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { ToastrService } from 'ngx-toastr';
import { CommonModule } from '@angular/common';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { ViewcreditComponent } from 'src/app/sales/creditmemo/viewcredit/viewcredit.component';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
@Component({
  selector: 'app-sales-credit-memo-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './sales-credit-memo-report.component.html',
  styleUrl: './sales-credit-memo-report.component.scss'
})
export class SalesCreditMemoReportComponent implements OnInit, OnDestroy {

  private destroy$ = new Subject<void>();

  imageUrl: any = "../../assets/images/haima_header.png";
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
    { value: 'All', label: 'All' },
    { value: 'Open', label: 'Open' },
    { value: 'Closed', label: 'Closed' },
    { value: 'Cancelled', label: 'Cancelled' },
  ];

  rowBtnConfig = [];

  tableHeaders = [
    { key: 's_no', display: 'S.No' },
    { key: 'credit_memo_no', display: 'Credit Memo No', format: 'view', onclick: (item: any) => this.viewCreditMemo(item) },
    { key: 'sales_emp_name', display: 'Sales Employee' },
    { key: 'item_no', display: 'Item No' },
    { key: 'item_name', display: 'Item Name' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'customer_code', display: 'Customer Code', format: 'view', onclick: (item: any) => this.viewCustomer(item) },
    { key: 'company_name', display: 'Company' },
    { key: 'branch_name', display: 'Branch' },
    { key: 'customer_order_no', display: 'Order No' },
    { key: 'document_date', display: 'Doc Date', format: 'dateFormat' },
    { key: 'quantity', display: 'Qty', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'mrp_unit_price', display: 'MRP Price', format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'sold_price', display: 'Sold Price', format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'sold_percentage', display: 'Sold Percentage', format: 'numberFormat' },
    { key: 'line_total', display: 'Line Total', format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'status', display: 'Status' }
  ];

  options = {
    excel: true,
    title: 'Sales Credit Memo Register',
    is_grandTotal: true
  };

  showHelp = false;

  reportNotes: string[] = [
    'This report displays item-line-level sales credit memo records documenting sales returns, item quantities returned, and credited price adjustments.',
    'Click on Credit Memo No or Customer Code to open the corresponding document or customer master record.',
    'Financial columns detail catalog MRP Price, actual Sold Price, realized Sold Percentage, and the resulting Line Total.',
    'Filter credit memos by Date range, Customer, Item No, Company, Branch, Executive, and Status.'
  ];

  columnGuide = [
    {
      column: 'S.No',
      source: 'System generated',
      explanation: 'Sequential row number for the record.'
    },
    {
      column: 'Credit Memo No',
      source: 'Sales Credit Memo document',
      explanation: 'The unique reference number of the sales credit memo. Click it to view the document.'
    },
    {
      column: 'Sales Employee',
      source: 'Employee master',
      explanation: 'The sales representative linked to the customer account or sale.'
    },
    {
      column: 'Item No',
      source: 'Item master',
      explanation: 'The unique item code / SKU credited.'
    },
    {
      column: 'Item Name',
      source: 'Item master',
      explanation: 'The descriptive name of the item.'
    },
    {
      column: 'Customer',
      source: 'Business partner master',
      explanation: 'The name of the customer receiving the credit.'
    },
    {
      column: 'Customer Code',
      source: 'Business partner master',
      explanation: 'The customer account code. Click it to view customer details.'
    },
    {
      column: 'Company',
      source: 'Company master',
      explanation: 'The operating company entity issuing the credit memo.'
    },
    {
      column: 'Branch',
      source: 'Branch master',
      explanation: 'The branch or showroom location where the credit memo was recorded.'
    },
    {
      column: 'Order No',
      source: 'Sales Order reference',
      explanation: 'The linked original sales order number (if applicable).'
    },
    {
      column: 'Doc Date',
      source: 'Sales Credit Memo document',
      explanation: 'The date on which the credit memo was created.'
    },
    {
      column: 'Qty',
      source: 'Sales Credit Memo line item',
      explanation: 'Quantity of items credited / returned.'
    },
    {
      column: 'MRP Price',
      source: 'Item master / Price list',
      explanation: 'Standard catalog / list price per unit.'
    },
    {
      column: 'Sold Price',
      source: 'Sales Credit Memo line item',
      explanation: 'Effective unit price credited after deducting discounts.'
    },
    {
      column: 'Sold Percentage',
      source: 'Calculated (Sold Price / MRP Price * 100)',
      explanation: 'The realized selling percentage relative to catalog MRP.'
    },
    {
      column: 'Line Total',
      source: 'Sales Credit Memo line item',
      explanation: 'Total taxable net credit value for this item line.'
    },
    {
      column: 'Status',
      source: 'Sales Credit Memo document',
      explanation: 'Current status of the credit memo (e.g., Open, Closed, Cancelled).'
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
    }

    const currentDate = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);
    this.fromDate = lastMonth.toISOString().slice(0, 10);
    this.toDate = currentDate.toISOString().slice(0, 10);

    this.filterForm = this.fb.group({
      fromDate: [this.fromDate],
      toDate: [this.toDate],
      status: ['All'],
      customer_id: [''],
      customer_name: [''],
      item_no: [''],
      company_id: [''],
      branch_id: [''],
      executive_id: [''],
      executive_name: ['']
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

  // ── Dropdowns ──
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
    this.apiService.get('salesinvoice/getDropdownData').pipe(takeUntil(this.destroy$)).subscribe({
      next: (res) => {
        if (res?.data) {
          this.company_list = res.data.company_list || [];
          this.branch_list = res.data.branchshowroom_list || res.data.branch_list || [];
        }
      },
      error: (err) => console.error('Fallback dropdown error:', err)
    });
  }

  // ── Modals ──
  openCustomerModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.modalService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Customer';
    modalRef.componentInstance.selectedWarehouse.subscribe((customer: any) => {
      if (customer && customer.id) {
        this.filterForm.patchValue({
          customer_id: customer.id,
          customer_name: customer.name || customer.customer_name
        });
        this.applyFilters();
      }
      modalRef.close();
    });
  }

  openExecutiveModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.modalService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = 'AllEmployee';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item?.id) {
        this.filterForm.patchValue({
          executive_id: item.id,
          executive_name: item.name || `${item.first_name || ''} ${item.last_name || ''}`.trim()
        });
        this.applyFilters();
      }
      modalRef.close();
    });
  }

  openItemModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.modalService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 1;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item?.item_no) {
        this.filterForm.patchValue({ item_no: item.item_no });
        this.applyFilters();
      }
      modalRef.close();
    });
  }

  clearCustomer(): void {
    this.filterForm.patchValue({ customer_id: '', customer_name: '' });
    this.applyFilters();
  }

  clearExecutive(): void {
    this.filterForm.patchValue({ executive_id: '', executive_name: '' });
    this.applyFilters();
  }

  clearItem(): void {
    this.filterForm.patchValue({ item_no: '' });
    this.applyFilters();
  }

  viewCreditMemo(item: any): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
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
    const toDate = new Date(this.filterForm.value.toDate);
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
    const lastMonth = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);
    this.fromDate = lastMonth.toISOString().slice(0, 10);
    this.toDate = currentDate.toISOString().slice(0, 10);

    this.filterForm.patchValue({
      fromDate: this.fromDate,
      toDate: this.toDate,
      status: 'All',
      customer_id: '',
      customer_name: '',
      item_no: '',
      company_id: '',
      branch_id: '',
      executive_id: '',
      executive_name: ''
    });
    this.dateError = '';
    this.enableFlg = 0;
    this.dataList = [];
  }

  // ── Load Data ──
  loadData(): void {
    this.loadingService.show();

    const f = this.filterForm.value;
    const payload = {
      start_date: f.fromDate,
      end_date: f.toDate,
      status: f.status,
      customer_id: f.customer_id || null,
      item_no: f.item_no || null,
      company_id: f.company_id || null,
      branch_id: f.branch_id || null,
      executive_id: f.executive_id || null,
    };

    this.apiService.post('reports/getSalesCreditMemoRegisterReport', payload)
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
  getTotalQuantity(): number {
    return this.dataList.reduce((acc: number, i: any) => acc + (Number(i.quantity) || 0), 0);
  }
  getTotalLineTotal(): number {
    return this.dataList.reduce((acc: number, i: any) => acc + (Number(i.line_total) || 0), 0);
  }
  getTotalTaxAmount(): number {
    return this.dataList.reduce((acc: number, i: any) => acc + (Number(i.line_tax_amount) || 0), 0);
  }

  private buildTotals(): any[] {
    return this.tableHeaders.map(h => {
      if (h.key === 's_no') return 'Grand Total';
      if (h.key === 'quantity') return this.formatNumber(this.getTotalQuantity());
      if (h.key === 'line_total') return this.formatNumber(this.getTotalLineTotal());
      return '';
    });
  }

  private cellValue(item: any, h: any): any {
    const value = item[h.key];
    if (h.format === 'dateFormat') return this.formatDate(value);
    if ((h.format === 'numberFormat' || h.format === 'indianCurrency')) return this.formatNumber(value);
    return value !== null && value !== undefined ? value : '';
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

  // ── Export Excel ──
  async exportToExcel(): Promise<void> {
    if (this.dataList.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sales Credit Memo Report');

    const f = this.filterForm.value;
    const fromDate = this.formatDateForExcel(f.fromDate || this.fromDate);
    const toDate = this.formatDateForExcel(f.toDate || this.toDate);
    const reportName = `Sales_Credit_Memo_Report_${fromDate}_to_${toDate}`;
    const totalCols = this.tableHeaders.length;

    // Row 1: Title Banner
    const titleRow = worksheet.addRow(['DOCUMENT DATE WISE - SALES CREDIT MEMO REPORT']);
    titleRow.height = 30;
    worksheet.mergeCells(1, 1, 1, totalCols);
    const titleCell = worksheet.getCell('A1');
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1877F2' } };
    titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // Row 2: Subtitle / Filter details
    const subtitle = `Period: ${fromDate} to ${toDate} | Total Records: ${this.dataList.length}`;
    const subRow = worksheet.addRow([subtitle]);
    subRow.height = 20;
    worksheet.mergeCells(2, 1, 2, totalCols);
    const subCell = worksheet.getCell('A2');
    subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF333333' } };
    subCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // Row 3: Blank
    worksheet.addRow([]);

    const blueHeaderFill: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1877F2' } };
    const headerBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin', color: { argb: 'FFFFFFFF' } },
      left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
      bottom: { style: 'thin', color: { argb: 'FFFFFFFF' } },
      right: { style: 'thin', color: { argb: 'FFFFFFFF' } }
    };

    // Row 4: Table Header
    const headerRow = worksheet.addRow(this.tableHeaders.map((h) => h.display.toUpperCase()));
    headerRow.height = 26;
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = blueHeaderFill;
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = headerBorder;
    });

    worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 4 }];

    const dataBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
    };

    this.dataList.forEach((item: any, idx: number) => {
      const rowData = this.tableHeaders.map((h) => {
        const val = item[h.key];
        if (h.format === 'dateFormat') {
          return val ? this.formatDate(val) : '';
        }
        if ((h.format === 'numberFormat' || h.format === 'indianCurrency')) {
          return val !== null && val !== undefined && val !== ''
            ? parseFloat(val) || 0
            : 0;
        }
        return val !== null && val !== undefined ? String(val) : '';
      });

      const row = worksheet.addRow(rowData);
      row.height = 20;

      const isEven = idx % 2 === 0;
      const rowFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: isEven ? 'FFFFFFFF' : 'FFF9FAFB' }
      };

      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        cell.fill = rowFill;
        cell.border = dataBorder;
        const h = this.tableHeaders[colNumber - 1];
        if (h?.format === 'dateFormat') {
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.numFmt = '@';
        } else if ((h?.format === 'numberFormat' || h?.format === 'indianCurrency')) {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          cell.numFmt = '#,##0.00';
        } else {
          cell.alignment = {
            horizontal: colNumber === 1 ? 'center' : 'left',
            vertical: 'middle',
          };
        }
      });
    });

    // Grand Total Row
    const totals = this.buildTotals();
    const totalRowData = this.tableHeaders.map((h, i) => {
      const t = totals[i];
      if (i === 0) return 'Grand Total';
      if ((h.format === 'numberFormat' || h.format === 'indianCurrency') && t !== '' && t !== undefined) {
        return parseFloat(t) || 0;
      }
      return t ?? '';
    });

    const totalRow = worksheet.addRow(totalRowData);
    totalRow.height = 24;
    totalRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F4F8' } };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        bottom: { style: 'double', color: { argb: 'FF1877F2' } },
        left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
        right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      };
      const h = this.tableHeaders[colNumber - 1];
      if ((h?.format === 'numberFormat' || h?.format === 'indianCurrency')) {
        cell.alignment = { horizontal: 'right', vertical: 'middle' };
        cell.numFmt = '#,##0.00';
      } else {
        cell.alignment = { horizontal: colNumber === 1 ? 'center' : 'left', vertical: 'middle' };
      }
    });

    worksheet.columns.forEach((col, i) => {
      const header = this.tableHeaders[i];
      let maxLen = header ? header.display.length : 12;
      this.dataList.forEach((item: any) => {
        const val = item[header.key];
        if (val) {
          maxLen = Math.max(maxLen, String(val).length);
        }
      });
      col.width = Math.max(maxLen + 4, 14);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    FileSaver.saveAs(blob, `${reportName}.xlsx`);
  }

  // ── Print ──
  printPreview(): void {
    const section = document.getElementById('printSection');
    if (section) {
      section.classList.remove('hide');
      const printWindow = window.open('', '', 'height=800,width=1400');
      const clonedSection = section.cloneNode(true) as HTMLElement;

      const image = new Image();
      image.src = this.imageUrl;
      image.alt = 'Header Image';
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

    const doc = new jsPDF('l', 'mm', 'a4');
    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageHeight = 40;

    if (headerImage) {
      doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);
    }

    let startY = imageHeight + 10;
    doc.setFontSize(14);
    doc.text(`Sales Credit Memo Register (${this.formatDate(this.fromDate)} - ${this.formatDate(this.toDate)})`, 10, startY);
    startY += 5;

    (doc as any).autoTable({
      head: [this.tableHeaders.map(h => h.display)],
      body: this.dataList.map((item: any) => this.tableHeaders.map(h => this.cellValue(item, h))),
      foot: [this.buildTotals()],
      startY,
      styles: { fontSize: 6, overflow: 'linebreak' },
      theme: 'grid',
      footStyles: { fillColor: [220, 220, 220], textColor: [0, 0, 0], fontStyle: 'bold' },
    });

    doc.save(`SalesCreditMemoRegister_${this.fromDate}_to_${this.toDate}.pdf`);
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

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}