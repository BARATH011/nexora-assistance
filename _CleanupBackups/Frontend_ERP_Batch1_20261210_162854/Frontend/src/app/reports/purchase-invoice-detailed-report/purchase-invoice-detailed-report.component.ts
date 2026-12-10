import { Component, OnInit, Input, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, FormsModule } from '@angular/forms';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';

import { ApiService } from 'src/app/_services/api.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';

@Component({
  selector: 'app-purchase-invoice-detailed-report',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    SharedModule
  ],
  templateUrl: './purchase-invoice-detailed-report.component.html',
  styleUrl: './purchase-invoice-detailed-report.component.scss'
})
export class PurchaseInvoiceDetailedReportComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  imageUrl: string = 'assets/images/haima_header.png';
  company_name: string = 'HAIMA EQUIPMENTS';
  enableFlg: number = 0;
  isLoading: boolean = false;
  dateError: string = '';

  dataList: any[] = [];
  company_list: any[] = [];
  branch_list: any[] = [];

  filterForm!: FormGroup;

  // ── Report Guide ────────────────────────────────────────────────────────
  showHelp = false;
  reportNotes: string[] = [
    'Displays an item-wise detailed breakdown of purchase invoices received from suppliers.',
    'Provides line-level traceability across invoice date, vendor, item details, brand, warehouse, pricing, and taxes.',
    'Filters by date range, specific Item No, Vendor, Company, Branch, and document Status.',
    'Clicking the Invoice No opens the complete purchase invoice document details.'
  ];
  columnGuide = [
    { column: 'Invoice No', source: 'Purchase Invoice Header', explanation: 'Unique invoice document number (click to view the invoice).' },
    { column: 'Doc Date', source: 'Purchase Invoice Header', explanation: 'Posting / transaction date of the purchase invoice.' },
    { column: 'Vendor Code', source: 'Vendor Master', explanation: 'Unique system code representing the vendor / supplier.' },
    { column: 'Vendor Name', source: 'Vendor Master', explanation: 'Full registered business name of the vendor.' },
    { column: 'Item No', source: 'Item Master', explanation: 'Unique item catalog number / part number.' },
    { column: 'Item Description', source: 'Item Master / Invoice Line', explanation: 'Detailed product or item description.' },
    { column: 'Brand', source: 'Item Master', explanation: 'Manufacturer or brand name of the item.' },
    { column: 'Company', source: 'Company Master', explanation: 'Operating company entity that received the invoice.' },
    { column: 'Branch', source: 'Branch Master', explanation: 'Company branch or showroom location linked to the purchase.' },
    { column: 'Warehouse', source: 'Warehouse Master', explanation: 'Inventory storage warehouse receiving the items.' },
    { column: 'Sales Employee', source: 'Employee Master', explanation: 'Purchasing officer or employee managing the transaction.' },
    { column: 'Qty', source: 'Invoice Line Item', explanation: 'Purchased quantity billed on this line item.' },
    { column: 'Unit Price', source: 'Invoice Line Item', explanation: 'Base unit purchase cost per piece / unit before taxes.' },
    { column: 'Taxable Amount', source: 'Invoice Line Item', explanation: 'Taxable value calculated for the line (Qty × Unit Price minus discounts).' },
    { column: 'Tax %', source: 'Tax Master', explanation: 'Tax / GST / VAT percentage applicable on the line.' },
    { column: 'Tax Amount', source: 'Calculated Field', explanation: 'Calculated tax amount applied to the line taxable amount.' },
    { column: 'Total', source: 'Calculated Field', explanation: 'Final line item total: Taxable Amount + Tax Amount.' },
    { column: 'Status', source: 'Purchase Invoice Header', explanation: 'Lifecycle state of the purchase invoice (e.g., Open, Closed, Cancelled).' }
  ];

  statusOptions = [
    { value: 'All', label: 'All' },
    { value: 'Open', label: 'Open' },
    { value: 'Closed', label: 'Closed' },
    { value: 'Cancelled', label: 'Cancelled' }
  ];

  rowBtnConfig = [];

  tableHeaders = [
    {
      key: 'invoice_number',
      display: 'Invoice No',
      format: 'view',
      onclick: (item: any) => this.viewInvoice(item)
    },
    { key: 'order_date', display: 'Doc Date', format: 'dateFormat' },
    { key: 'vendor_code', display: 'Vendor Code' },
    { key: 'vendor_name', display: 'Vendor Name' },
    { key: 'item_no', display: 'Item No' },
    { key: 'item_name', display: 'Item Description' },
    { key: 'brand', display: 'Brand' },
    { key: 'company_name', display: 'Company' },
    { key: 'branch_name', display: 'Branch' },
    { key: 'warehouse_name', display: 'Warehouse' },
    { key: 'sales_employee_name', display: 'Sales Employee' },
    { key: 'quantity', display: 'Qty', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'unit_price', display: 'Unit Price', format: 'indianCurrency' },
    { key: 'taxable_amount', display: 'Taxable Amount', format: 'indianCurrency' },
    { key: 'tax_rate', display: 'Tax %', format: 'numberFormat' },
    { key: 'tax_amount', display: 'Tax Amount', format: 'indianCurrency' },
    { key: 'line_total', display: 'Total', format: 'indianCurrency' },
    { key: 'order_status', display: 'Status' }
  ];

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private loadingService: LoadingService,
    private tabService: TabService,
    private modalService: NgbModal,
    private modalDocService: ModalService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF?.company_name) {
      this.company_name = companyPDF.company_name;
    }
    if (companyPDF?.pdf_header) {
      this.imageUrl = companyPDF.pdf_header;
    }

    this.initFilterForm();
    this.loadDropdowns();
    this.applyFilters();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  initFilterForm(): void {
    const currentDate = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);

    this.filterForm = this.fb.group({
      fromDate: [this.formatDateForInput(lastMonth)],
      toDate: [this.formatDateForInput(currentDate)],
      item_no: [''],
      vendor_id: [''],
      vendor_name: [''],
      company_id: [''],
      branch_id: [''],
      status: ['All']
    });
  }

  private formatDateForInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  loadDropdowns(): void {
    this.apiService.get('common/getDropdownData')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          if (res?.data) {
            this.company_list = res.data.company_list || [];
            this.branch_list = res.data.branch_list || [];
          }
        },
        error: () => this.loadDropdownsFallback()
      });
  }

  loadDropdownsFallback(): void {
    this.apiService.get('salesinvoice/getDropdownData')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          if (res?.data) {
            this.company_list = res.data.company_list || [];
            this.branch_list = res.data.branch_list || [];
          }
        },
        error: (err) => console.error('Fallback dropdown error:', err)
      });
  }

  openVendorModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.modalService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'supplier_vendor';
    modalRef.componentInstance.selectedWarehouse.subscribe((vendor: any) => {
      if (vendor) {
        this.filterForm.patchValue({
          vendor_id: vendor.id,
          vendor_name: vendor.name || vendor.code
        });
      }
      modalRef.close();
    });
  }

  clearVendor(): void {
    this.filterForm.patchValue({
      vendor_id: '',
      vendor_name: ''
    });
  }

  openItemModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.modalService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.item_listed = 1;
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item?.item_no) {
        this.filterForm.patchValue({
          item_no: item.item_no
        });
      }
      modalRef.close();
    });
  }

  clearItem(): void {
    this.filterForm.patchValue({
      item_no: ''
    });
  }

  validateDates(): void {
    this.dateError = '';
    const from = this.filterForm.get('fromDate')?.value;
    const to = this.filterForm.get('toDate')?.value;

    if (from && to && new Date(to) < new Date(from)) {
      this.dateError = 'To Date must be greater than or equal to From Date.';
    }
  }

  applyFilters(): void {
    this.validateDates();
    if (this.dateError) {
      this.toastr.error(this.dateError, 'Validation Error');
      return;
    }

    const formValues = this.filterForm.value;
    const payload = {
      startDate: formValues.fromDate,
      endDate: formValues.toDate,
      item_no: formValues.item_no || null,
      vendor_id: formValues.vendor_id || null,
      company_id: formValues.company_id || null,
      branch_id: formValues.branch_id || null,
      status: formValues.status || null
    };

    this.loadingService.show();
    this.apiService.post('reports/getPurchaseInvoiceDetailedReport', payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          if (response.status === 'success' || response.data) {
            const rawList = response.data?.records || response.data || [];
            this.dataList = rawList.map((item: any, index: number) => ({
              ...item,
              s_no: index + 1
            }));
          } else {
            this.dataList = [];
          }

          this.enableFlg = 1;
          if (this.dataList.length === 0) {
            this.toastr.info('No records found for the selected criteria', 'Info');
          } else {
            this.toastr.success(`Found ${this.dataList.length} records`, 'Success');
          }
          this.loadingService.hide();
        },
        error: (error: any) => {
          console.error('HTTP Error:', error);
          this.toastr.error('Failed to load data. Please try again.', 'Error');
          this.loadingService.hide();
        }
      });
  }

  resetFilters(): void {
    this.initFilterForm();
    this.dateError = '';
    this.applyFilters();
  }

  viewInvoice(row: any): void {
    if (!row?.invoice_id) return;
    this.modalDocService.viewDocument('Purchase Invoice', row.invoice_id);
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

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return String(dateStr);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: '2-digit'
    };
    return date.toLocaleDateString('en-US', options);
  }

  async exportToExcel(): Promise<void> {
    if (!this.dataList || this.dataList.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Purchase Invoice Item Report');

    const fromDate = this.formatDateForExcel(this.filterForm.get('fromDate')?.value);
    const toDate = this.formatDateForExcel(this.filterForm.get('toDate')?.value);
    const reportName = `Purchase_Invoice_Item_Report_${fromDate}_to_${toDate}`;
    const totalCols = this.tableHeaders.length;

    // Row 1: Title Banner
    const titleRow = worksheet.addRow(['PURCHASE INVOICE ITEM WISE DETAILED REPORT']);
    titleRow.height = 30;
    worksheet.mergeCells(1, 1, 1, totalCols);
    const titleCell = worksheet.getCell('A1');
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1877F2' } };
    titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // Row 2: Subtitle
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

    // Row 4: Table Headers
    const headerRow = worksheet.addRow(this.tableHeaders.map((h) => h.display.toUpperCase()));
    headerRow.height = 26;
    headerRow.eachCell((cell) => {
      cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = blueHeaderFill;
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.border = headerBorder;
    });

    worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 4 }];

    const numericTotals: { [key: string]: number } = {
      quantity: 0,
      unit_price: 0,
      taxable_amount: 0,
      tax_amount: 0,
      line_total: 0
    };

    const dataBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
    };

    this.dataList.forEach((item: any, idx: number) => {
      Object.keys(numericTotals).forEach((key) => {
        const val = parseFloat(item[key]);
        if (!isNaN(val)) {
          numericTotals[key] += val;
        }
      });

      const rowData = this.tableHeaders.map((header) => {
        const val = item[header.key];
        if (header.format === 'dateFormat') {
          return val ? this.formatDate(val) : '';
        }
        if (header.format === 'numberFormat') {
          return val !== null && val !== undefined && val !== '' ? parseFloat(val) || 0 : 0;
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
        } else if (h?.format === 'numberFormat') {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          cell.numFmt = '#,##0.00';
        } else {
          cell.alignment = {
            horizontal: colNumber === 1 ? 'center' : 'left',
            vertical: 'middle'
          };
        }
      });
    });

    // Grand Total Row
    const totalRowData = this.tableHeaders.map((h, i) => {
      if (i === 0) return 'Grand Total';
      if (['quantity', 'taxable_amount', 'tax_amount', 'line_total'].includes(h.key)) {
        return numericTotals[h.key] || 0;
      }
      return '';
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
        right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
      };
      const h = this.tableHeaders[colNumber - 1];
      if (h && ['quantity', 'taxable_amount', 'tax_amount', 'line_total'].includes(h.key)) {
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
      col.width = Math.max(maxLen + 4, 12);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
    FileSaver.saveAs(blob, `${reportName}.xlsx`);
  }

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

  async exportToPDF(): Promise<void> {
    if (!this.dataList || this.dataList.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    const fromDate = this.formatDate(this.filterForm.get('fromDate')?.value);
    const toDate = this.formatDate(this.filterForm.get('toDate')?.value);
    const filename = `Purchase_Invoice_Item_Report_${fromDate}_to_${toDate}.pdf`;
    const title = `Purchase Invoice Item Wise Report (${fromDate} - ${toDate})`;

    const doc = new jsPDF('l', 'mm', 'a4'); // Landscape for rich detailed columns

    try {
      const headerImage = await this.fetchBase64(this.imageUrl);
      const pageWidth = doc.internal.pageSize.getWidth();
      const imageHeight = 25;
      doc.addImage(headerImage, 'PNG', 10, 5, 60, imageHeight);
    } catch {
      // ignore if image fails to load
    }

    let startY = 35;
    doc.setFontSize(13);
    doc.text(title, 14, startY);
    startY += 6;

    const vendorName = this.filterForm.get('vendor_name')?.value;
    if (vendorName) {
      doc.setFontSize(9);
      doc.text(`Vendor: ${vendorName}`, 14, startY);
      startY += 5;
    }

    const exportCols = [
      { key: 's_no', display: '#' },
      { key: 'invoice_number', display: 'Inv No' },
      { key: 'order_date', display: 'Doc Date', format: 'dateFormat' },
      { key: 'vendor_name', display: 'Vendor' },
      { key: 'item_no', display: 'Item No' },
      { key: 'item_name', display: 'Item Description' },
      { key: 'company_name', display: 'Company' },
      { key: 'quantity', display: 'Qty', format: 'numberFormat' },
      { key: 'unit_price', display: 'Price', format: 'numberFormat' },
      { key: 'taxable_amount', display: 'Taxable', format: 'numberFormat' },
      { key: 'tax_amount', display: 'Tax', format: 'numberFormat' },
      { key: 'line_total', display: 'Total', format: 'numberFormat' }
    ];

    const tableColumns = exportCols.map((h) => h.display);
    const tableRows = this.dataList.map((row) =>
      exportCols.map((h) => {
        const val = row[h.key];
        if (h.format === 'dateFormat') return this.formatDate(val);
        if (h.format === 'numberFormat') return Number(val || 0).toFixed(2);
        return val ?? '';
      })
    );

    const totals: any[] = [];
    exportCols.forEach((col, index) => {
      if (['quantity', 'taxable_amount', 'tax_amount', 'line_total'].includes(col.key)) {
        const sum = this.dataList.reduce((acc, item) => acc + (Number(item[col.key]) || 0), 0);
        totals[index] = sum.toFixed(2);
      } else if (index === 0) {
        totals[index] = 'Total';
      } else {
        totals[index] = '';
      }
    });

    (doc as any).autoTable({
      head: [tableColumns],
      body: tableRows,
      foot: [totals],
      showFoot: 'lastPage',
      startY: startY,
      styles: { fontSize: 7, overflow: 'linebreak' },
      theme: 'grid',
      headStyles: { fillColor: [24, 119, 242], textColor: [255, 255, 255] },
      footStyles: { fillColor: [240, 244, 248], textColor: [0, 0, 0], fontStyle: 'bold' }
    });

    doc.save(filename);
  }

  printPreview(): void {
    const section = document.getElementById('printSection');
    if (!section) return;

    section.classList.remove('d-none');
    const printWindow = window.open('', '', 'height=700,width=1000');
    if (!printWindow) return;

    printWindow.document.write('<html><head><title>Purchase Invoice Item Wise Report</title>');
    printWindow.document.write(`
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        .report-table { width: 100%; border-collapse: collapse; margin-top: 15px; }
        .report-table th, .report-table td { border: 1px solid #ddd; padding: 6px 8px; font-size: 11px; text-align: left; }
        .report-table th { background-color: #1877f2; color: #fff; text-align: center; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
      </style>
    `);
    printWindow.document.write('</head><body>');
    printWindow.document.write(section.innerHTML);
    printWindow.document.write('</body></html>');
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    section.classList.add('d-none');
  }
}
