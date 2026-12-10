import { Component, Input, OnInit } from '@angular/core';
import * as XLSX from 'xlsx';
// import * as FileSaver from 'file-saver';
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

@Component({
  selector: 'app-enquiry-closed-calls',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './enquiry-closed-calls.component.html',
  styleUrl: './enquiry-closed-calls.component.scss'
})
export class EnquiryClosedCallsComponent implements OnInit {
  @Input() state: any;
  @Input() title: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('menuId') menuId!: number;

  // Table data
  dataList: any[] = [];
  enableFlg: boolean = false;
  isLoading: boolean = false;
  dateError: string = '';
  searchIconActive: boolean = false;

  // Dropdown lists
  branch_list: any[] = [];
  source_list: any[] = [];
  executive_list: any[] = [];
  tele_caller_list: any[] = [];
  status_list: any[] = [];
  type_of_call_list: any[] = [];

  // Filter model
  model: any = {
    startDate: '',
    endDate: '',
    customer_id: '',
    customer: null,
    status: '',
    type_of_call: '',
    executive_id: '',
    executive: null,
    tele_caller_id: '',
    tele_caller: null,
    branch_id: '',
    source: '',
  };

  // Status options
  statusOptions = [
    { value: '', label: 'All' },
    { value: 'Hot', label: 'Hot' },
    { value: 'Warm', label: 'Warm' },
    { value: 'Cold', label: 'Cold' },
    { value: 'CLOSED/BOOKED', label: 'Closed/Booked' },
    { value: 'ORDER LOST', label: 'Order Lost' },
    { value: 'NO RESPONSE', label: 'No Response' },
    { value: 'CANCELED', label: 'Canceled' }
  ];

  // Type of Call options
  typeOfCallOptions = [
    { value: '', label: 'All' },
    { value: 'Domestic', label: 'Domestic' },
    { value: 'Commercial', label: 'Commercial' }
  ];

  // Source options
  sourceOptions: any[] = [];

  // ── Report Guide ────────────────────────────────────────────────────────
  showHelp = false;
  reportNotes: string[] = [
    'Tracks sales enquiries that have been successfully converted, closed, or concluded with sales orders.',
    'Provides complete end-to-end auditability from initial enquiry generation to tele-caller assignment, executive visit, and sales order creation.',
    'Filters by date range (applied on the Sales Order Posting Date, i.e. the date the enquiry was closed), Customer, enquiry Status, Type of Call (Domestic/Commercial), Sales Executive, Tele Caller, Branch, and Source channel.',
    'Displays booked order values and conversion metrics across sales channels and showroom branches.'
  ];
  columnGuide = [
    { column: 'ENQUIRY No', source: 'Sales Enquiry Header', explanation: 'Unique sequential reference number of the sales enquiry.' },
    { column: 'ENQUIRY DOC DATE', source: 'Sales Enquiry Header', explanation: 'Document date of the enquiry (the date it was created).' },
    { column: 'SALE ORDER NO', source: 'Sales Order Header', explanation: 'Resulting sales order number created upon successful closing/conversion.' },
    { column: 'SALE ORDER DATE', source: 'Sales Order Header', explanation: 'Document date of the converted sales order.' },
    { column: 'SALES ORDER POSTING DATE', source: 'Sales Order Header', explanation: 'Posting date of the converted sales order. This is the enquiry closing date, and the From/To date filters apply to it.' },
    { column: 'Customer', source: 'Customer Master / Enquiry', explanation: 'Full business or individual customer name.' },
    { column: 'SOURCE', source: 'Lead Source Master', explanation: 'Lead acquisition channel (e.g., IndiaMart, Website, Walk-in, Direct).' },
    { column: 'BRANCH', source: 'Branch Master', explanation: 'Branch showroom or territory managing the lead.' },
    { column: 'TYPE OF CALL', source: 'Sales Enquiry Header', explanation: 'Business categorization (e.g., Domestic, Commercial).' },
    { column: 'TELE CALLER', source: 'Employee Master', explanation: 'Name of the telemarketing executive assigned to initial call handling.' },
    { column: 'TELE CALLER STATUS', source: 'Sales Enquiry Follow-up', explanation: 'Tele-caller qualification status.' },
    { column: 'EXECUTIVE STATUS', source: 'Sales Enquiry Follow-up', explanation: 'Latest pipeline status recorded by the field executive (e.g., Hot, Closed/Booked, Lost).' },
    { column: 'EXECUTIVE', source: 'Employee Master', explanation: 'Field sales executive handling direct customer visits and negotiations.' },
    { column: 'PHONE NUMBER', source: 'Customer Master / Enquiry', explanation: 'Primary mobile or telephone contact number of the customer.' },
    { column: 'City', source: 'Customer Master / Enquiry', explanation: 'City location of the customer.' },
    { column: 'State', source: 'Customer Master / Enquiry', explanation: 'State location of the customer.' },
    { column: 'SR VISIT', source: 'Sales Enquiry Details', explanation: 'Showroom visit status or indicator.' },
    { column: 'VALUE', source: 'Sales Order / Enquiry Value', explanation: 'Total monetary value of the closed deal or sales order.' },
    { column: 'ORDER NO', source: 'Sales Enquiry Header', explanation: 'Order confirmation number linked to the closed enquiry.' },
    // { column: 'Booked Date', source: 'Sales Enquiry Header', explanation: 'Final transaction date when the order was confirmed/booked.' }
  ];

  // Table headers as per requirement
  tableHeaders = [
    // { key: 'sl_no', display: 'SL. NO' },
    { key: 'enquiry_no', display: 'ENQUIRY No' },
    { key: 'enquiry_date', display: 'ENQUIRY DOC DATE', format: 'dateFormat' },
    {
      key: 'sales_order_no',
      display: 'SALE ORDER NO',
      // format: 'view',
      // onclick: (row: any) => this.viewEnquiry(row),
    },
    {
      key: 'sales_order_date',
      display: 'SALE ORDER DOC DATE',
      format: 'dateFormat'
    },
    { key: 'sales_order_posting_date', display: 'SALES ORDER POSTING DATE', format: 'dateFormat' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'source_name', display: 'SOURCE' },
    { key: 'branch_name', display: 'BRANCH' },
    { key: 'type_of_call', display: 'TYPE OF CALL' },
    { key: 'tele_caller_name', display: 'TELE CALLER' },

    { key: 'tele_caller_status', display: 'TELE CALLER STATUS' },
    { key: 'executive_status', display: 'EXECUTIVE STATUS' },
    // { key: 'enquiry_brand', display: 'Model' },
    { key: 'executive_name', display: 'EXECUTIVE' },

    { key: 'customer_name', display: 'CUSTOMER NAME' },
    { key: 'customer_mobile', display: 'PHONE NUMBER' },
    { key: 'city', display: 'City' },
    { key: 'state', display: 'State' },

    { key: 'sr_visit', display: 'SR VISIT' },
    { key: 'total', display: 'VALUE', format: 'currencyFormat' },
    { key: 'enquiry_order_no', display: 'ORDER NO' },
    // { key: 'enquiry_date', display: 'Booked Date', format: 'dateFormat' }
  ];

  imageUrl: string = 'assets/images/haima_header.png';

  constructor(
    private apiService: ApiService,
    private loadingService: LoadingService,
    private modalService: NgbModal,
    private toastr: ToastrService
  ) { }

  ngOnInit(): void {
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
          this.source_list = res.data.source_list || [];
          this.tele_caller_list = res.data.employee_list || [];
          this.executive_list = res.data.employee_list || [];

          // Map source list for dropdown
          this.sourceOptions = [
            { value: '', label: 'All' },
            ...(this.source_list.map((s: any) => ({
              value: s.source_code,
              label: s.source
            })) || [])
          ];

          // Map tele caller list for dropdown
          this.tele_caller_list = res.data.employee_list || [];
          this.executive_list = res.data.employee_list || [];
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
      modalRef = this.modalService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = 'Customer';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.onCustomerSelect(item);
        modalRef.close();
      });
    } else if (type === 'executive') {
      modalRef = this.modalService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'AllEmployee';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.executive = item;
        this.model.executive_id = item.id;
        modalRef.close();
        this.applyFilters();
      });
    } else if (type === 'tele_caller') {
      modalRef = this.modalService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'AllEmployee';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.tele_caller = item;
        this.model.tele_caller_id = item.id;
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

  clearExecutive(): void {
    this.model.executive_id = '';
    this.model.executive = null;
    this.applyFilters();
  }

  clearTeleCaller(): void {
    this.model.tele_caller_id = '';
    this.model.tele_caller = null;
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
  resetFilters(): void {
    const currentDate = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);
    this.model = {
      startDate: this.formatDateForInput(lastMonth),
      endDate: this.formatDateForInput(currentDate),
      customer_id: '',
      customer: null,
      status: '',
      type_of_call: '',
      executive_id: '',
      executive: null,
      tele_caller_id: '',
      tele_caller: null,
      branch_id: '',
      source: '',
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

    this.enableFlg = true;
    this.loadData();
  }

  // ── Load Data ──────────────────────────────────────────────────────────
  // ── Load Data ──────────────────────────────────────────────────────────
  loadData(): void {
    this.loadingService.show();

    const payload = {
      startDate: this.model.startDate,
      endDate: this.model.endDate,
      customer_id: this.model.customer_id || null,
      status: this.model.status || null,
      type_of_call: this.model.type_of_call || null,
      executive_id: this.model.executive_id || null,
      tele_caller_id: this.model.tele_caller_id || null,
      branch_id: this.model.branch_id || null,
      source: this.model.source || null,
    };

    this.apiService.post('reports/getClosedEnquiryCalls', payload)
      .subscribe({
        next: (response: any) => {
          console.log('API Response:', response);

          if (response.status === 'success') {
            // Handle nested data structure
            if (response.data && response.data.records) {
              this.dataList = response.data.records;
            } else if (Array.isArray(response.data)) {
              this.dataList = response.data;
            } else {
              this.dataList = [];
            }

            // Add serial numbers - using index from the data itself or generate new ones
            this.dataList.forEach((item: any, index: number) => {
              // Use sl_no from response if available, otherwise generate
              if (!item.sl_no) {
                item.sl_no = index + 1;
              }
            });

            if (this.dataList.length === 0) {
              this.toastr.info('No closed enquiry calls found for the selected criteria', 'Info');
            } else {
              this.toastr.success(`Found ${this.dataList.length} records`, 'Success');
            }
          } else {
            this.dataList = [];
            this.toastr.info(response.message || 'No records found', 'Info');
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

  // ── Export to Excel ──────────────────────────────────────────────────
  // ── Export to Excel ──────────────────────────────────────────────────
  // exportToExcel(): void {
  //   if (!this.dataList || this.dataList.length === 0) {
  //     this.toastr.warning('No data to export', 'Warning');
  //     return;
  //   }

  //   const filteredData = this.dataList.map((item: any) => {
  //     const row: any = {};
  //     this.tableHeaders.forEach(header => {
  //       if (header.format === 'dateFormat') {
  //         row[header.display] = this.formatDate(item[header.key]);
  //       } else if (header.format === 'currencyFormat') {
  //         row[header.display] = this.formatNumber(item[header.key]);
  //       } else {
  //         row[header.display] = item[header.key] || '';
  //       }
  //     });
  //     return row;
  //   });

  //   const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(filteredData);
  //   const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
  //   const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  //   this.saveAsExcelFile(excelBuffer, 'EnquiryClosedCalls');
  // }

  // private saveAsExcelFile(buffer: any, fileName: string): void {
  //   const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
  //   FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  // }
  async exportToExcel(): Promise<void> {
    if (!this.dataList || this.dataList.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Enquiry Closed Calls', {
      views: [{ state: 'frozen', ySplit: 3 }] // freeze title/subtitle/header rows
    });

    const columns = this.tableHeaders;
    const colCount = columns.length;

    // ── Column widths ────────────────────────────────────────────────────
    sheet.columns = columns.map(h => ({
      width: Math.max(h.display.length + 4, 12)
    }));

    // ── Row 1: Title (merged, bold, centered) ──────────────────────────────
    sheet.mergeCells(1, 1, 1, colCount);
    const titleCell = sheet.getCell(1, 1);
    titleCell.value = 'Enquiry Closed Calls Report';
    titleCell.font = { name: 'Times New Roman', size: 16, bold: true };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(1).height = 24;

    // ── Row 2: Date range + active filters (merged, centered) ─────────────
    sheet.mergeCells(2, 1, 2, colCount);
    const subtitleCell = sheet.getCell(2, 1);
    const dateRangeText = `Date Range: ${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)}`;
    const filterText = this.getFilterInfo();
    subtitleCell.value = filterText && filterText !== 'All Filters Applied'
      ? `${dateRangeText}   |   ${filterText}`
      : dateRangeText;
    subtitleCell.font = { name: 'Times New Roman', size: 11, bold: true };
    subtitleCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // ── Row 3: Header row (bold, shaded, bordered) ─────────────────────────
    const headerRow = sheet.getRow(3);
    columns.forEach((h, i) => {
      const cell = headerRow.getCell(i + 1);
      cell.value = h.display;
      cell.font = { bold: true, size: 10 };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD9E1F2' } // light blue-grey, adjust to taste
      };
      cell.border = {
        top: { style: 'thin' }, left: { style: 'thin' },
        bottom: { style: 'thin' }, right: { style: 'thin' }
      };
    });
    headerRow.height = 18;

    // ── Data rows (bordered, right-aligned currency, dd.mm.yyyy dates) ─────
    const currencyCols = new Set(
      columns.map((h, i) => (h.format === 'currencyFormat' ? i : -1)).filter(i => i >= 0)
    );
    const dateCols = new Set(
      columns.map((h, i) => (h.format === 'dateFormat' ? i : -1)).filter(i => i >= 0)
    );

    this.dataList.forEach((item: any, rowIndex: number) => {
      const row = sheet.getRow(4 + rowIndex);
      columns.forEach((h, colIndex) => {
        const cell = row.getCell(colIndex + 1);
        const rawValue = item[h.key];

        if (dateCols.has(colIndex)) {
          cell.value = this.formatDate(rawValue);
          cell.alignment = { horizontal: 'center' };
        } else if (currencyCols.has(colIndex)) {
          const num = parseFloat(rawValue);
          cell.value = isNaN(num) ? 0 : num;
          cell.numFmt = '#,##0.00';
          cell.alignment = { horizontal: 'right' };
        } else {
          cell.value = rawValue ?? '';
          cell.alignment = { horizontal: 'left' };
        }

        cell.font = { size: 10 };
        cell.border = {
          top: { style: 'thin' }, left: { style: 'thin' },
          bottom: { style: 'thin' }, right: { style: 'thin' }
        };
      });
    });

    // ── Save ─────────────────────────────────────────────────────────────
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/octet-stream' });
    FileSaver.saveAs(blob, `EnquiryClosedCalls_${new Date().getTime()}.xlsx`);
  }
  // ── Export to PDF ──────────────────────────────────────────────────
  async exportToPDF(): Promise<void> {
    if (!this.dataList || this.dataList.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    const filename = `EnquiryClosedCalls_${this.model.startDate}_${this.model.endDate}.pdf`;
    const title = `Enquiry Closed Calls Report (${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)})`;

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
    if (this.model.status) parts.push(`Status: ${this.model.status}`);
    if (this.model.type_of_call) parts.push(`Type: ${this.model.type_of_call}`);
    if (this.model.customer?.name) parts.push(`Customer: ${this.model.customer.name}`);
    if (this.model.executive?.name) parts.push(`Executive: ${this.model.executive.name}`);
    if (this.model.tele_caller?.name) parts.push(`Tele Caller: ${this.model.tele_caller.name}`);
    if (this.model.source) parts.push(`Source: ${this.model.source}`);
    return parts.length ? parts.join(' | ') : 'All Filters Applied';
  }

  // ── Print Preview ──────────────────────────────────────────────────
  printPreview(): void {
    // Get the print section or create a temporary one
    let printContent = document.getElementById('printSection');
    if (!printContent) {
      // Create temporary print content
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
        <title>Enquiry Closed Calls Report</title>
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
          .badge-hot { background-color: #dc3545; color: white; padding: 2px 6px; border-radius: 3px; }
          .badge-warm { background-color: #ffc107; color: #000; padding: 2px 6px; border-radius: 3px; }
          .badge-cold { background-color: #17a2b8; color: white; padding: 2px 6px; border-radius: 3px; }
          .badge-closed { background-color: #28a745; color: white; padding: 2px 6px; border-radius: 3px; }
          .badge-lost { background-color: #6c757d; color: white; padding: 2px 6px; border-radius: 3px; }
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
      const statusClass = this.getStatusClass(item.status || item.tele_caller_status);
      tableRows += `
      <tr>
        <td>${index + 1}</td>
        <td>${this.formatDate(item.enquiry_date)}</td>
        <td>${item.source || item.source_name || ''}</td>
        <td>${item.branch_name || ''}</td>
        <td>${item.tele_caller_name || ''}</td>
        <td>${item.type_of_call || ''}</td>
        <td>${item.customer_name || ''}</td>
        <td>${item.customer_mobile || ''}</td>
        <td>${item.city || ''}</td>
        <td>${item.state || ''}</td>
        <td><span class="${statusClass}">${item.status || item.tele_caller_status || ''}</span></td>
        <td>${item.enquiry_brand || ''}</td>
        <td>${item.executive_name || ''}</td>
        <td>${item.sr_visit || 'No'}</td>
        <td class="text-right">${this.formatNumber(item.budget || item.value || 0)}</td>
        <td>${item.enquiry_order_no || ''}</td>
        <td>${this.formatDate(item.booked_date || item.enquiry_date)}</td>
      </tr>
    `;
    });

    return `
    <div style="text-align: center; margin-bottom: 15px;">
      <img src="${this.imageUrl}" class="header-image" alt="Header" />
      <h4 style="margin: 5px 0;">Enquiry Closed Calls Report</h4>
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

  private getStatusClass(status: string): string {
    const s = (status || '').toUpperCase();
    if (s === 'HOT') return 'badge-hot';
    if (s === 'WARM') return 'badge-warm';
    if (s === 'COLD') return 'badge-cold';
    if (s === 'CLOSED/BOOKED' || s === 'CLOSED') return 'badge-closed';
    if (s === 'ORDER LOST' || s === 'NO RESPONSE' || s === 'CANCELED') return 'badge-lost';
    return '';
  }


  // ── Export to PDF ──────────────────────────────────────────────────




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

  // ── Print Preview ──────────────────────────────────────────────────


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