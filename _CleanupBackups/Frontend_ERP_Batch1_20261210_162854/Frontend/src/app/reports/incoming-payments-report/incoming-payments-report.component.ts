import { Component, Input, OnInit } from '@angular/core';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { ToastrService } from 'ngx-toastr';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';

import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-incoming-payments-report',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './incoming-payments-report.component.html',
  styleUrl: './incoming-payments-report.component.scss'
})
export class IncomingPaymentsReportComponent implements OnInit {

  // Inputs provided by the dynamic tab loader
  @Input() menuId: any;
  @Input() tabId: any;
  @Input() state: any;
  @Input() itemId: any;
  @Input() title: any;

  company_name: string = 'HAIMA EQUIPMENTS';

  // Table data
  dataList: any[] = [];
  enableFlg: boolean = false;
  isLoading: boolean = false;
  dateError: string = '';
  searchIconActive: boolean = false;

  // Dropdown lists
  branch_list: any[] = [];

  // Filter model
  model: any = {
    startDate: '',
    endDate: '',
    customer_id: '',
    customer: null,
    branch_id: '',
    sales_emp_id: '',
    sales_emp: null,
  };

  // Table headers as per requirement
  tableHeaders = [
    // { key: 'sno', display: 'SNO' },
    { key: 'date', display: 'DATE', format: 'dateFormat' },
    // { key: 'order_no', display: 'ORDER NO' },
    {
      key: 'incoming_doc_no',
      display: 'INCOMING DOC NO',
      format: 'view',
      onclick: (row: any) => this.viewIncomingPayment(row),
    },
    { key: 'customer_code', display: 'CUSTOMER / ACCOUNT' },
    { key: 'customer_name', display: 'NAME' },
    { key: 'sales_emp_name', display: 'SALES EMPLOYEE' },
    { key: 'branch_name', display: 'BRANCH' },
    { key: 'bank', display: 'BANK', format: 'currencyFormat' },
    { key: 'cash', display: 'CASH', format: 'currencyFormat' },
  ];

  imageUrl: string = 'assets/images/haima_header.png';

  showHelp = false;

  reportNotes: string[] = [
    'This report displays all incoming payments (customer collections and receipts) recorded in the system within the selected date range.',
    'Transactions can be filtered by From Date and To Date, Customer, Branch, and Sales Employee.',
    'Click on the Incoming Doc No link to open and view the complete payment document details.',
    'Payments are categorized into Bank and Cash columns depending on the payment means used for the transaction.',
    'Click Apply to generate the report. Use Export Excel, Print, or PDF to download or print the report data.'
  ];

  columnGuide = [
    {
      column: 'DATE',
      source: 'Incoming payment document',
      explanation: 'The posting or document date on which the incoming payment was received.'
    },
    {
      column: 'INCOMING DOC NO',
      source: 'Incoming payment document',
      explanation: 'The unique reference number of the incoming payment voucher. Click it to view the full document.'
    },
    {
      column: 'CUSTOMER / ACCOUNT',
      source: 'Business partner / GL account master',
      explanation: 'The unique code of the customer or GL account from whom the payment was received.'
    },
    {
      column: 'NAME',
      source: 'Business partner / GL account master',
      explanation: 'The name of the customer or account.'
    },
    {
      column: 'SALES EMPLOYEE',
      source: 'Employee master',
      explanation: 'The sales employee linked to the customer or payment transaction.'
    },
    {
      column: 'BRANCH',
      source: 'Branch master',
      explanation: 'The branch or showroom where the receipt was recorded.'
    },
    {
      column: 'BANK',
      source: 'Incoming payment document',
      explanation: 'The amount collected via bank transfer, cheque, credit/debit card, or other non-cash payment means.'
    },
    {
      column: 'CASH',
      source: 'Incoming payment document',
      explanation: 'The amount collected in cash.'
    }
  ];

  constructor(
    private apiService: ApiService,
    private loadingService: LoadingService,
    private ngbModalService: NgbModal,
    private toastr: ToastrService,
    private modalService: ModalService,
    private tabService: TabService
  ) { }

  viewIncomingPayment(row: any): void {
    if (!row?.id) {
      this.toastr.warning('Document reference not found', 'Warning');
      return;
    }
    this.modalService.viewDocument('Incoming Payment', row.id);
  }

  ngOnInit(): void {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF?.company_name) {
      this.company_name = companyPDF.company_name;
    }
    // Set default dates (last 30 days to current date)
    const currentDate = new Date();
    const lastMonth = new Date();
    lastMonth.setDate(currentDate.getDate() - 30);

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
          this.branch_list = res.data.branchshowroom_list || res.data.branch_list || [];
        }
      },
      error: () => {
        this.toastr.error('Failed to load dropdown data', 'Error');
      }
    });
  }

  // ── Modals ─────────────────────────────────────────────────────────────
  openAddModal(type: string): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;

    if (type === 'customer') {
      modalRef = this.ngbModalService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = 'Customer';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.onCustomerSelect(item);
        modalRef.close();
      });
    } else if (type === 'sales_emp') {
      modalRef = this.ngbModalService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'AllEmployee';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.sales_emp = item;
        this.model.sales_emp_id = item.id;
        modalRef.close();
        this.applyFilters();
      });
    }
  }

  onCustomerSelect(customer: any): void {
    this.model.customer_id = customer.id;
    this.model.customer = customer;
    this.applyFilters();
  }

  clearCustomer(): void {
    this.model.customer_id = '';
    this.model.customer = null;
    this.applyFilters();
  }

  clearSalesEmp(): void {
    this.model.sales_emp_id = '';
    this.model.sales_emp = null;
    this.applyFilters();
  }

  toggleSearchIcon(val: boolean): void {
    this.searchIconActive = val;
  }

  // ── Helper Methods ──────────────────────────────────────────────────
  private formatDateForInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  validateDates(): void {
    this.dateError = '';
    if (this.model.startDate && this.model.endDate) {
      if (new Date(this.model.endDate) < new Date(this.model.startDate)) {
        this.dateError = 'To Date must be greater than or equal to From Date.';
      }
    }
  }

  // ── Apply Filters ──────────────────────────────────────────────────
  applyFilters(): void {
    this.validateDates();
    if (this.dateError) {
      this.toastr.error(this.dateError, 'Validation Error');
      return;
    }

    this.enableFlg = true;
    this.loadData();
  }

  // ── Load Data ──────────────────────────────────────────────────────────
  loadData(): void {
    this.isLoading = true;
    this.loadingService.show();

    const payload = {
      startDate: this.model.startDate,
      endDate: this.model.endDate,
      customer_id: this.model.customer_id || null,
      branch_id: this.model.branch_id || null,
      sales_emp_id: this.model.sales_emp_id || null,
    };

    this.apiService.post('reports/getIncomingPaymentsReport', payload)
      .subscribe({
        next: (response: any) => {
          if (response.status === 'success') {
            if (response.data && response.data.records) {
              this.dataList = response.data.records;
            } else if (Array.isArray(response.data)) {
              this.dataList = response.data;
            } else {
              this.dataList = [];
            }

            this.dataList.forEach((item: any, index: number) => {
              if (!item.sno) {
                item.sno = index + 1;
              }
            });

            if (this.dataList.length === 0) {
              this.toastr.info('No incoming payments found for the selected criteria', 'Info');
            } else {
              this.toastr.success(`Found ${this.dataList.length} records`, 'Success');
            }
          } else {
            this.dataList = [];
            this.toastr.info(response.message || 'No records found', 'Info');
          }
          this.isLoading = false;
          this.loadingService.hide();
        },
        error: (error: any) => {
          this.isLoading = false;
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

  // ── Export to Excel ──────────────────────────────────────────────────
  async exportToExcel(): Promise<void> {
    if (!this.dataList || this.dataList.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Collection Report');

    const fromDate = this.formatDateForExcel(this.model.startDate);
    const toDate = this.formatDateForExcel(this.model.endDate);
    const reportName = `Collection_Report_${fromDate}_to_${toDate}`;
    const totalCols = this.tableHeaders.length;

    // Row 1: Title Banner
    const titleRow = worksheet.addRow(['DOCUMENT DATE WISE - COLLECTION REPORT']);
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

    let totalBank = 0;
    let totalCash = 0;

    const dataBorder: Partial<ExcelJS.Borders> = {
      top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
      right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
    };

    this.dataList.forEach((item: any, idx: number) => {
      const bVal = parseFloat(item.bank) || 0;
      const cVal = parseFloat(item.cash) || 0;
      totalBank += bVal;
      totalCash += cVal;

      const rowData = this.tableHeaders.map((h) => {
        const val = item[h.key];
        if (h.format === 'dateFormat') {
          return val ? this.formatDate(val) : '';
        }
        if (h.format === 'currencyFormat') {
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
        } else if (h?.format === 'currencyFormat') {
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
      if (h.key === 'bank') return totalBank;
      if (h.key === 'cash') return totalCash;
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
      if (h?.format === 'currencyFormat') {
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

  // ── Export to PDF ──────────────────────────────────────────────────
  async exportToPDF(): Promise<void> {
    if (!this.dataList || this.dataList.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    const filename = `IncomingPaymentsReport_${this.model.startDate}_${this.model.endDate}.pdf`;
    const title = `Incoming Payments Report (${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)})`;

    const doc = new jsPDF('l', 'mm', 'a4');

    try {
      const headerImage = await this.fetchBase64(this.imageUrl);
      const pageWidth = doc.internal.pageSize.getWidth();
      const imageHeight = 35;
      doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);
      let startY = imageHeight + 10;
      doc.setFontSize(14);
      doc.text(title, 10, startY);
      startY += 5;

      doc.setFontSize(10);
      const filterInfo = this.getFilterInfo();
      doc.text(filterInfo, 10, startY);
      startY += 5;

      const tableColumns = this.tableHeaders.map(header => header.display);
      const tableRows = this.dataList.map(row =>
        this.tableHeaders.map(header => {
          if (header.format === 'dateFormat') return this.formatDate(row[header.key]);
          if (header.format === 'currencyFormat') return this.formatNumber(row[header.key]);
          return row[header.key] || '';
        })
      );

      const columnStyles: any = {};
      for (let i = 0; i < tableColumns.length; i++) {
        columnStyles[i] = { cellWidth: 'auto', fontSize: 6 };
      }

      (doc as any).autoTable({
        head: [tableColumns],
        body: tableRows,
        startY: startY,
        styles: { fontSize: 6, overflow: 'linebreak' },
        columnStyles: columnStyles,
        theme: 'grid',
        headStyles: {
          fillColor: [41, 128, 185],
          textColor: [255, 255, 255],
          fontSize: 7,
          fontStyle: 'bold'
        },
      });

      doc.save(filename);
    } catch (error) {
      console.error('PDF Export Error:', error);
      this.toastr.error('Failed to generate PDF', 'Error');
    }
  }

  private getFilterInfo(): string {
    const parts: string[] = [];
    if (this.model.customer?.name) parts.push(`Customer: ${this.model.customer.name}`);
    if (this.model.sales_emp?.name) parts.push(`Employee: ${this.model.sales_emp.name}`);
    const branch = this.branch_list.find(b => b.id == this.model.branch_id);
    if (branch) parts.push(`Branch: ${branch.name}`);
    return parts.length ? parts.join(' | ') : 'All Filters Applied';
  }

  // ── Print Preview ──────────────────────────────────────────────────
  printPreview(): void {
    let printContent = document.getElementById('printSection');
    if (!printContent) {
      printContent = document.createElement('div');
      printContent.id = 'printSection';
      printContent.innerHTML = this.generatePrintHTML();
      document.body.appendChild(printContent);
    }

    const printContents = printContent.outerHTML;

    const printWindow = window.open('', '', 'height=600,width=1000');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Incoming Payments Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .report-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            .report-table th, .report-table td {
              text-align: center; padding: 4px 6px; border: 1px solid #000;
              font-size: 10px;
            }
            .report-table th { background-color: #f2f2f2; font-weight: bold; }
            .report-table .text-right { text-align: right; }
            .header-image { display: block; margin: 0 auto; width: 100%; max-width: 150px; height: auto; }
            .print-title { text-align: center; font-size: 16px; font-weight: bold; margin: 10px 0; }
            .filter-info { text-align: center; font-size: 11px; margin-bottom: 10px; }
          </style>
        </head>
        <body>
          ${this.generatePrintHTML()}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  }

  private generatePrintHTML(): string {
    let tableRows = '';
    this.dataList.forEach((item: any, index: number) => {
      tableRows += `
        <tr>
          <td>${index + 1}</td>
          <td>${this.formatDate(item.date)}</td>
          <td>${item.order_no || ''}</td>
          <td>${item.incoming_doc_no || ''}</td>
          <td>${item.customer_code || ''}</td>
          <td>${item.customer_name || ''}</td>
          <td>${item.sales_emp_name || ''}</td>
          <td>${item.branch_name || ''}</td>
          <td class="text-right">${this.formatNumber(item.bank || 0)}</td>
          <td class="text-right">${this.formatNumber(item.cash || 0)}</td>
        </tr>
      `;
    });

    return `
      <div style="text-align: center; margin-bottom: 15px;">
        <img src="${this.imageUrl}" class="header-image" alt="Header" />
        <h4 style="margin: 5px 0;">Incoming Payments Report</h4>
        <p style="margin: 0; font-size: 12px;">
          Period: ${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)}
        </p>
        <p style="margin: 0; font-size: 11px;">${this.getFilterInfo()}</p>
      </div>
      <table class="report-table">
        <thead>
          <tr>
            ${this.tableHeaders.map(h => `<th>${h.display}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${tableRows}
        </tbody>
      </table>
    `;
  }

  private fetchBase64(url: string): Promise<string> {
    return fetch(url)
      .then(response => response.blob())
      .then(blob => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      }));
  }

  // ── Format Helpers ──────────────────────────────────────────────────
  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}.${month}.${year}`;
  }

  formatNumber(value: any): string {
    if (value === null || value === undefined || value === '') return '';
    const num = parseFloat(value);
    if (isNaN(num)) return '';
    return num.toFixed(2);
  }
}