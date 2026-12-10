import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { ToastrService } from 'ngx-toastr';
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-purchase-invoice-report',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './purchase-invoice-report.component.html',
  styleUrl: './purchase-invoice-report.component.scss'
})
export class PurchaseInvoiceReportComponent implements OnInit  {
  
    company_name: string = 'HAIMA EQUIPMENTS';
    enableFlg: any = 0;
    isLoading: boolean = false;
    dateError: string = '';
    dataList: any = [];
  
    company_list: any[] = [];
  
    // Filter model
    model: any = {
      startDate: '',
      endDate: '',
      item_no: '',
      vendor_id: '',
      vendor: null,
      company_id: '',
    };
  
    // ── Report Guide ────────────────────────────────────────────────────────
    showHelp = false;
    reportNotes: string[] = [
      'Presents document-date-wise purchase invoices with item-level details, vendor particulars, and currency amounts.',
      'Enables filtering by date range, specific Item No, Vendor, and Company.',
      'Displays both domestic currency (INR) and foreign currency (USD) values for imported/overseas purchases.',
      'Clicking on the Invoice Number opens the full purchase invoice document.'
    ];
    columnGuide = [
      { column: 'Document Date', source: 'Purchase Invoice Header', explanation: 'Posting / transaction date of the purchase invoice.' },
      { column: 'Invoice Number', source: 'Purchase Invoice Header', explanation: 'Unique invoice document number (clickable to view details).' },
      { column: 'Vendor Code', source: 'Vendor Master', explanation: 'Unique alphanumeric identifier of the supplier.' },
      { column: 'Vendor Name', source: 'Vendor Master', explanation: 'Registered business name of the vendor / supplier.' },
      { column: 'Item No', source: 'Item Master', explanation: 'Item part number or catalog identification code.' },
      { column: 'Item Description', source: 'Item Master / Invoice Line', explanation: 'Detailed product description of the purchased item.' },
      { column: 'Brand', source: 'Item Master', explanation: 'Manufacturer or brand name of the product.' },
      { column: 'Company', source: 'Company Master', explanation: 'Operating company entity under which the invoice was booked.' },
      { column: 'Qty', source: 'Invoice Line Item', explanation: 'Quantity of items billed on this invoice line.' },
      { column: 'INR', source: 'Invoice Line Item', explanation: 'Taxable base purchase amount in Indian Rupees (INR).' },
      { column: 'Tax', source: 'Calculated Field', explanation: 'Total tax / GST / VAT charged on the item line.' },
      { column: 'USD', source: 'Invoice Line Item', explanation: 'Foreign currency value in US Dollars (USD) for import invoices.' },
      { column: 'Total', source: 'Calculated Field', explanation: 'Final line total: INR Taxable Amount + Tax Amount.' }
    ];

    rowBtnConfig = [];
  
    tableHeaders = [
      { key: 'order_date', display: 'Document Date', format: 'dateFormat' },
      {
        key: 'invoice_number',
        display: 'Invoice Number',
        format: 'view',
        onclick: (row: any) => this.viewInvoice(row),
      },
      { key: 'vendor_code', display: 'Vendor Code' },
      { key: 'vendor_name', display: 'Vendor Name' },
      { key: 'item_no', display: 'Item No' },
      { key: 'item_name', display: 'Item Description' },
      { key: 'brand', display: 'Brand' },
      { key: 'company_name', display: 'Company' },
      { key: 'quantity', display: 'Qty', format: 'indianCurrency', decimalPlaces: 0 },
      { key: 'taxable_amount', display: 'INR', format: 'indianCurrency' },
      { key: 'tax_amount', display: 'Tax', format: 'indianCurrency' },
      { key: 'usd_amount', display: 'USD', format: 'indianCurrency' },
      { key: 'line_total', display: 'Total', format: 'indianCurrency' },
    ];
  
    imageUrl: string = 'assets/images/haima_header.png';
  
    @Input() state: any;
    @Input('itemId') itemId!: number;
    @Input('tabId') tabId!: number;
    @Input('tabFlg') tabFlg!: number;
    @Input('title') title!: string;
    @Input('menuId') menuId!: number;
  
    constructor(
      private apiService: ApiService,
      private loadingService: LoadingService,
      private modalService: NgbModal,
      private toastr: ToastrService,
      private modalDocService: ModalService,
      private tabService: TabService
    ) { }
  
    ngOnInit(): void {
      const companyPDF = this.tabService.getCompanyPDFheaderfooter();
      if (companyPDF?.company_name) {
        this.company_name = companyPDF.company_name;
      }

      // Set default dates (last month to current date)
      const currentDate = new Date();
      const lastMonth = new Date();
      lastMonth.setMonth(currentDate.getMonth() - 1);
  
      this.model.startDate = this.formatDateForInput(lastMonth);
      this.model.endDate = this.formatDateForInput(currentDate);
  
      this.loadDropdowns();
      this.applyFilters();
    }
  
    // ── Dropdowns ──────────────────────────────────────────────────────────
    loadDropdowns(): void {
      this.apiService.get('common/getDropdownData').subscribe({
        next: (res) => {
          if (res?.data) {
            this.company_list = res.data.company_list || [];
          }
        },
        error: () => this.loadDropdownsFallback()
      });
    }
  
    loadDropdownsFallback(): void {
      this.apiService.get('salesinvoice/getDropdownData').subscribe({
        next: (res) => {
          if (res?.data) {
            this.company_list = res.data.company_list || [];
          }
        },
        error: (err) => console.error('Fallback dropdown error:', err)
      });
    }
  
    // ── Modals ─────────────────────────────────────────────────────────────
    openAddModal(type: string): void {
      const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
      let modalRef: any;
  
      if (type === 'vendor') {
        modalRef = this.modalService.open(FindpartnerComponent, modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
        modalRef.componentInstance.partner_type = 'supplier_vendor';
        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          this.onVendorSelect(item);
          modalRef.close();
        });
      } else if (type === 'items') {
        modalRef = this.modalService.open(FinditemComponent, modalOptions);
        modalRef.componentInstance.modalRef = modalRef;
        modalRef.componentInstance.item_listed = 1;
        modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
          if (item?.item_no) {
            this.model.item_no = item.item_no;
            this.applyFilters();
          }
          modalRef.close();
        });
      }
    }
  
    onVendorSelect(vendor: any): void {
      this.model.vendor_id = vendor.id;
      this.model.vendor = vendor;
      this.applyFilters();
    }
  
    clearVendor(): void {
      this.model.vendor_id = '';
      this.model.vendor = null;
      this.applyFilters();
    }
  
    clearItemNo(): void {
      this.model.item_no = '';
      this.applyFilters();
    }
  
    // Helper method to format date as YYYY-MM-DD for input
    private formatDateForInput(date: Date): string {
      return date.toISOString().split('T')[0];
    }
  
    // Validate dates
    validateDates(): void {
      this.dateError = '';
      if (this.model.startDate && this.model.endDate) {
        if (new Date(this.model.endDate) < new Date(this.model.startDate)) {
          this.dateError = 'To Date must be greater than or equal to From Date.';
        }
      }
    }
  
    // Apply filters
    resetFilters(): void {
      const currentDate = new Date();
      const lastMonth = new Date();
      lastMonth.setMonth(currentDate.getMonth() - 1);
      this.model = {
        startDate: this.formatDateForInput(lastMonth),
        endDate: this.formatDateForInput(currentDate),
        item_no: '',
        vendor_id: '',
        vendor: null,
        company_id: '',
      };
      this.dateError = '';
      this.applyFilters();
    }

    applyFilters(): void {
      this.validateDates();
      if (this.dateError) {
        this.toastr.error(this.dateError, 'Validation Error');
        return;
      }
  
      this.enableFlg = 1;
      this.loadData();
    }
  
    // ── Load Data ──────────────────────────────────────────────────────────
    loadData(): void {
      this.loadingService.show();
  
      const payload = {
        startDate: this.model.startDate,
        endDate: this.model.endDate,
        item_no: this.model.item_no || null,
        vendor_id: this.model.vendor_id || null,
        company_id: this.model.company_id || null,
      };
  
      console.log('Sending payload:', payload);
  
      this.apiService.post('reports/getPurchaseInvoiceReport', payload)
        .subscribe({
          next: (response: any) => {
            console.log('API Response:', response);
  
            if (response.status === 'success') {
              this.dataList = response.data || [];
            } else if (response.data) {
              this.dataList = response.data.records || response.data || [];
            } else {
              this.dataList = [];
            }
  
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
  
    private formatDateForExcel(dateStr: string): string {
      if (!dateStr) return '';
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return String(dateStr);
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const year = date.getFullYear();
      return `${day}-${month}-${year}`;
    }

    // Export to Excel
    async exportToExcel(): Promise<void> {
      if (!this.dataList || this.dataList.length === 0) {
        this.toastr.warning('No data to export', 'Warning');
        return;
      }

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Purchase Invoice Report');

      const fromDate = this.formatDateForExcel(this.model.startDate);
      const toDate = this.formatDateForExcel(this.model.endDate);
      const reportName = `Purchase_Invoice_Report_${fromDate}_to_${toDate}`;
      const totalCols = this.tableHeaders.length;

      // Row 1: Title Banner
      const titleRow = worksheet.addRow(['DOCUMENT DATE WISE - PURCHASE INVOICE REPORT']);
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
        Object.keys(numericTotals).forEach(key => {
          const val = parseFloat(item[key]);
          if (!isNaN(val)) {
            numericTotals[key] += val;
          }
        });

        const rowData = this.tableHeaders.map((header) => {
          const h: any = header;
          if (h.condition) {
            return h.condition(item) ?? '';
          }
          const val = item[h.key];
          if (h.format === 'dateFormat') {
            return val ? this.formatDate(val) : '';
          }
          if (h.format === 'numberFormat') {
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
          } else if (h?.format === 'numberFormat') {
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
          right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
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
        col.width = Math.max(maxLen + 4, 14);
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      FileSaver.saveAs(blob, `${reportName}.xlsx`);
    }
  
    print(): void {
      const printContents = document.getElementById('poTable').outerHTML;
      const originalContents = document.body.innerHTML;
      document.body.innerHTML = printContents;
      window.print();
      document.body.innerHTML = originalContents;
      window.location.reload();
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
      const filteredData = this.dataList;
      const filename = 'PurchaseReport_' + this.model.startDate + '_' + this.model.endDate + '.pdf';
      const title = `Purchase Report (${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)})`;
  
      const doc = new jsPDF('p', 'mm', 'a4');
  
      const headerImage = await this.fetchBase64(this.imageUrl);
      const pageWidth = doc.internal.pageSize.getWidth();
      const imageHeight = 40;
      doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);
  
      let startY = imageHeight + 10;
  
      doc.setFontSize(14);
      doc.text(title, 10, startY);
      startY += 5;
  
      doc.setFontSize(10);
      if (this.model.vendor?.name) {
        doc.text(`Vendor: ${this.model.vendor.name}`, 10, startY);
        startY += 5;
      }
  
      const tableColumns = this.tableHeaders.map(header => header.display);
      const tableRows = filteredData.map(row =>
        this.tableHeaders.map(header => {
          if ("condition" in header && (header as any).condition) return (header as any).condition(row);
          if (header.format === 'dateFormat') return this.formatDate(row[header.key]);
          if (header.format === 'numberFormat') return Number(row[header.key]).toFixed(2);
          return row[header.key];
        })
      );
  
      const columnStyles = {};
      for (let i = 0; i < tableColumns.length; i++) {
        columnStyles[i] = { cellWidth: 'wrap' };
      }
  
      const totals: any[] = [];
      this.tableHeaders.forEach((header, index) => {
        if (['quantity', 'taxable_amount', 'tax_amount', 'line_total'].includes(header.key)) {
          const sum = this.dataList.reduce((acc, item) => acc + (Number(item[header.key]) || 0), 0);
          totals[index] = sum.toFixed(2);
        } else if (index === 0) {
          totals[index] = 'Grand Total';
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
        styles: { fontSize: 5, overflow: 'linebreak' },
        columnStyles: columnStyles,
        theme: 'grid',
        footStyles: {
          fillColor: [220, 220, 220],
          textColor: [0, 0, 0],
          fontStyle: 'bold',
        },
      });
  
      doc.save(filename);
    }
  
    formatNumber(value: any): string {
      if (value !== null && value !== undefined) {
        return parseFloat(value).toFixed(3);
      }
      return '';
    }
  
    formatDate(dateStr: string): string {
      if (!dateStr) return '';
      const date = new Date(dateStr);
      const options: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
      };
      return date.toLocaleDateString('en-US', options);
    }
  
    printPreview(): void {
      const section = document.getElementById('printSection');
      const imageUrl = this.imageUrl;
  
      if (section) {
        section.classList.remove('hide');
  
        const printWindow = window.open('', '', 'height=600,width=800');
  
        const clonedSection = section.cloneNode(true) as HTMLElement;
        const image = new Image();
        image.src = imageUrl;
        image.alt = 'Header Image';
        image.className = 'header-image';
        image.onload = () => {
          printWindow.document.write('<html><head><title>Print Preview</title>');
          printWindow.document.write(`<style>body { font-family: Arial, sans-serif; }
             .report-table {
                  width: 100%;
                  border-collapse: collapse;
                  margin-top: 20px;
                  border:1px solid #000!important;
                }
                .report-table th,
                .report-table td {
                  text-align: center;
                  padding: 8px;
                  border:1px solid #000!important;
                }
                .header-image {
                  display: block;
                  margin: 0 auto;
                  width: 100%;
                  max-width: 200px;
                  height: auto;
                }
            </style>`);
          printWindow.document.write('</head><body>');
          printWindow.document.write(clonedSection.outerHTML);
          printWindow.document.write('</body></html>');
  
          printWindow.document.close();
          printWindow.focus();
          printWindow.print();
  
          section.classList.add('hide');
        };
  
        image.onerror = () => {
          console.error('Image failed to load.');
        };
      }
  }
  viewInvoice(row: any): void {
    if (!row?.invoice_id) return;
    this.modalDocService.viewDocument('Purchase Invoice', row.invoice_id);
  }

}
