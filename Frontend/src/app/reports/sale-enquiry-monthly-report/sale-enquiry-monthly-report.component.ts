import { Component, OnInit, Input } from '@angular/core';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import * as ExcelJS from 'exceljs';
import { ViewenquiryComponent } from 'src/app/sales/enquiry/viewenquiry/viewenquiry.component';

@Component({
  selector: 'app-sale-enquiry-monthly-report',
  templateUrl: './sale-enquiry-monthly-report.component.html',
  styleUrl: './sale-enquiry-monthly-report.component.scss',
})
export class SaleEnquiryMonthlyReportComponent implements OnInit {
  imageUrl: any = '../../assets/images/haima_header.png';
  yearList: number[] = [];
  productList: any[] = [];
  monthList: any[] = [
    { id: 1, name: 'Jan' },
    { id: 2, name: 'Feb' },
    { id: 3, name: 'Mar' },
    { id: 4, name: 'Apr' },
    { id: 5, name: 'May' },
    { id: 6, name: 'Jun' },
    { id: 7, name: 'Jul' },
    { id: 8, name: 'Aug' },
    { id: 9, name: 'Sep' },
    { id: 10, name: 'Oct' },
    { id: 11, name: 'Nov' },
    { id: 12, name: 'Dec' },
  ];

  model: any = {
    startDate: '',
    endDate: '',
    tele_caller_id: 'All',
    executive_id: 'All',
    source: 'All',
    company_id: 'All',
    enquiry_brand: 'All',
    product_id: 'All',
    customer_id: 'All',
     tele_caller_status: 'All',   
  executive_status: 'All',
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  };

  teleCaller: any = { name: '' };
  salesExecutive: any = { name: '' };
  customer: any = { name: '' };
  dateError: string = '';

  // Dropdown lists
  sourceList: any[] = [];
  companyList: any[] = [];
  enquiryBrandOptions: string[] = [
    'VIVA FITNESS',
    'INFINITYFIT',
    'CORE FITNESS USA',
    'LEXCO',
    'OTHERS',
  ];

  teleCallerStatusOptions: string[] = [
  'Cold', 'Warm', 'HOT', 'CLOSED/BOOKED', 'ORDER LOST', 'NO RESPONSE', 'CANCELED',
];
executiveStatusOptions: string[] = [
  'Cold', 'Warm', 'HOT', 'CLOSED/BOOKED', 'ORDER LOST', 'NO RESPONSE', 'CANCELED',
];

  searchIconActive: boolean = false;

  // Company name for Excel header
  company_name: string = 'HAIMA EQUIPMENTS';

  // ── Report Guide ────────────────────────────────────────────────────────
  showHelp = false;
  reportNotes: string[] = [
    'Comprehensive overall sales enquiry register capturing 360-degree lead intelligence across marketing channels, tele-callers, and sales executives.',
    'Tracks the full enquiry lifecycle: initial lead capture, tele-caller screening, branch assignment, executive follow-ups, quotation values, and final disposition.',
    'Analyzes conversion hurdles through dedicated tracking for cancellation reasons, competitor loss reasons, and pricing feedback.',
    'Filters by date range, Source, Company, Brand, Product, Customer, Tele Caller, Sales Executive, Tele Caller Status, and Executive Status.',
    'Clicking on the Enquiry No opens the complete enquiry transaction view.'
  ];
  columnGuide = [
    { column: 'DATE', source: 'Sales Enquiry Header', explanation: 'Initial registration date of the customer enquiry.' },
    { column: 'ENQUIRY NO', source: 'Sales Enquiry Header', explanation: 'Unique sequential enquiry tracking number (click to view details).' },
    { column: 'SOURCE', source: 'Lead Source Master', explanation: 'Lead channel (e.g., IndiaMart, TradeIndia, Walk-in, Direct, Website).' },
    { column: 'TELE CALLER', source: 'Employee Master', explanation: 'Assigned telemarketing executive conducting preliminary screening.' },
    { column: 'TELE CALLER REMARKS', source: 'Enquiry Follow-up', explanation: 'Detailed telephone conversation notes and prospect requirements.' },
    { column: 'TELE CALLER STATUS', source: 'Enquiry Follow-up', explanation: 'Call qualification status assigned by the tele-caller.' },
    { column: 'CUSTOMER NAME', source: 'Customer Master / Enquiry', explanation: 'Full business or individual customer name.' },
    { column: 'CONTACT NO', source: 'Customer Master / Enquiry', explanation: 'Customer primary telephone / mobile contact number.' },
    { column: 'CITY', source: 'Customer Master / Enquiry', explanation: 'Customer city / municipality location.' },
    { column: 'STATE', source: 'Customer Master / Enquiry', explanation: 'Customer state / province location.' },
    { column: 'STATUS', source: 'Sales Enquiry Header', explanation: 'Overall enquiry milestone state.' },
    { column: 'Company', source: 'Company Master', explanation: 'Operating company entity catering to the enquiry.' },
    { column: 'TYPE OF CALL', source: 'Sales Enquiry Header', explanation: 'Call segmentation: Domestic or Commercial.' },
    { column: 'PRODUCT', source: 'Product Master', explanation: 'Requested equipment or product category.' },
    { column: 'BRAND', source: 'Product Master', explanation: 'Brand or manufacturer of the requested equipment.' },
    { column: 'FORWARD', source: 'Enquiry Routing', explanation: 'Lead forwarding flag indicating routing to a branch/executive.' },
    { column: 'BRANCH', source: 'Branch Master', explanation: 'Branch showroom managing field sales and demo execution.' },
    { column: 'EXECUTIVE', source: 'Employee Master', explanation: 'Field sales executive assigned to negotiate and close the deal.' },
    { column: 'BUDGET', source: 'Sales Enquiry Details', explanation: 'Customer estimated budget capacity for the equipment.' },
    { column: 'NEXT FOLLOWUP DATE', source: 'Enquiry Follow-up', explanation: 'Scheduled date for upcoming customer interaction.' },
    { column: 'REMARKS', source: 'Sales Enquiry Details', explanation: 'General requirements, machine specifications, and scope notes.' },
    { column: 'RESPONSE', source: 'Enquiry Follow-up', explanation: 'Prospect feedback and sentiment.' },
    { column: 'SALES EXE STATUS', source: 'Enquiry Follow-up', explanation: 'Pipeline status assigned by field sales (Hot, Warm, Cold, Closed, Lost).' },
    { column: 'EXECUTIVE REMARKS', source: 'Enquiry Follow-up', explanation: 'Field visit summary, demonstration feedback, and commercial terms.' },
    { column: 'SR VISIT', source: 'Enquiry Follow-up', explanation: 'Showroom visit indicator / log.' },
    { column: 'VALUE', source: 'Sales Enquiry / Quotation', explanation: 'Total estimated monetary deal value or quotation amount.' },
    { column: 'ORDER NO', source: 'Sales Order Header', explanation: 'Converted sales order number when successfully booked.' },
    { column: 'REASON FOR CANCEL/AFTER PRICE', source: 'Enquiry Follow-up', explanation: 'Documented client reason for canceling inquiry after receiving pricing.' },
    { column: 'COLD BEFORE PRICE / AFTER PRICE', source: 'Enquiry Follow-up', explanation: 'Phase when prospect became cold (before or after price quotation).' },
    { column: 'LOST COMPET / ONLINE / USED MACHINE', source: 'Enquiry Follow-up', explanation: 'Competitive loss analysis: competitor brand, online channel, or used equipment alternative.' }
  ];

  // Updated table headers for detailed enquiry list
  tableHeaders = [
    // { key: 'sno', display: 'S.NO', format: 'number' },
    { key: 'date', display: 'DATE', format: 'date' },
    {
      key: 'enquiry_no',
      display: 'ENQUIRY NO',
      format: 'view',
      onclick: (row: any) => this.viewEnquiry(row),
    },
    { key: 'source', display: 'SOURCE' },
    { key: 'tele_caller', display: 'TELE CALLER' },
    { key: 'tele_caller_remarks', display: 'TELE CALLER REMARKS' },
    {key:'tele_caller_status', display:'TELE CALLER STATUS'},
    { key: 'customer_name', display: 'CUSTOMER NAME' },
    { key: 'contact_no', display: 'CONTACT NO' },
    // { key: 'area', display: 'AREA' },
    { key: 'city', display: 'CITY' },
    { key: 'state', display: 'STATE' },
    { key: 'status', display: 'STATUS' },
    { key: 'company', display: 'Company' },
    { key: 'type_of_call', display: 'TYPE OF CALL' },
    { key: 'product', display: 'PRODUCT' },
    { key: 'brand', display: 'BRAND' },
    { key: 'forward', display: 'FORWARD' },
    { key: 'branch', display: 'BRANCH' },
    { key: 'executive', display: 'EXECUTIVE' },
    { key: 'budget', display: 'BUDGET', format: 'number' },
    {
      key: 'next_followup_date',
      display: 'NEXT FOLLOWUP DATE',
      format: 'date',
    },
    { key: 'remarks', display: 'REMARKS' },
    { key: 'response', display: 'RESPONSE' },
    { key: 'executive_status', display: 'SALES EXE STATUS' },
    { key: 'executive_remarks', display: 'EXECUTIVE REMARKS' },
    { key: 'sr_visit', display: 'SR VISIT' },
    { key: 'value', display: 'VALUE', format: 'number' },
    { key: 'order_no', display: 'ORDER NO' },
    // { key: 'model', display: 'MODEL' },
    { key: 'reason_for_cancel', display: 'REASON FOR CANCEL/AFTER PRICE' },
    { key: 'cold_before_price', display: 'COLD BEFORE PRICE / AFTER PRICE' },
    {
      key: 'lost_compet_price',
      display: 'LOST COMPET / ONLINE / USED MACHINE',
    },
  ];

  dataList: any = [];
  public userPermissions: any = {};
  enableFlg: number = 0;
  isLoading: boolean = false;
  monthyear: string = '';
  item_details: any;

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  constructor(
    private apiService: ApiService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
    private modalService: NgbModal,
  ) {
    let companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
      this.company_name = companyPDF.company_name || 'HAIMA EQUIPMENTS';
    }
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(
      this.menuId,
    );
    this.populateYearList();
    this.setDefaultDates();
    this.updateMonthYearDisplay();
    this.loadDropdownData();
    this.applyFilters();
  }

  private populateYearList(): void {
    const currentYear = new Date().getFullYear();
    const startYear = 2020;
    for (let year = startYear; year <= currentYear; year++) {
      this.yearList.push(year);
    }
  }

  private setDefaultDates(): void {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    this.model.startDate = this.formatDateForInput(firstDayOfMonth);
    this.model.endDate = this.formatDateForInput(today);
  }

  private formatDateForInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  private updateMonthYearDisplay(): void {
    const year = new Date().getFullYear().toString().slice(-2);
    const currentMonth = this.monthList.find((m) => m.id === this.model.month);
    this.monthyear = `${currentMonth?.name}'${year}`;
  }

  private loadDropdownData(): void {
    this.apiService.get('common/getDropdownData').subscribe({
      next: (data) => {
        const dataList = data.data;
        this.sourceList = dataList?.source_list || [];
        this.companyList = dataList?.company_list || [];
        this.productList = dataList?.enquiry_product_code_list || [];
      },
      error: (error) => {
        console.error('Error loading dropdown data:', error);
      },
    });
  }

  validateDates(): void {
    const startDate = new Date(this.model.startDate);
    const endDate = new Date(this.model.endDate);

    if (endDate < startDate) {
      this.dateError = 'To Date must be greater than or equal to From Date';
    } else {
      this.dateError = '';
    }
  }

  openAddModal(type: string): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg',
    };

    if (type === 'tele_caller' || type === 'executive') {
      const modalRef = this.modalService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;

      if (type === 'tele_caller') {
        modalRef.componentInstance.method = 'Tele Caller';
      } else if (type === 'executive') {
        modalRef.componentInstance.method = 'AllEmployee';
      }

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (type === 'tele_caller') {
          this.teleCaller = item;
          this.model.tele_caller_id = item.id;
        } else if (type === 'executive') {
          this.salesExecutive = item;
          this.model.executive_id = item.id;
        }
        modalRef.close();
      });
    } else if (type === 'customer') {
      const modalRef = this.modalService.open(
        FindpartnerComponent,
        modalOptions,
      );
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = 'Customer';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.customer = item;
        this.model.customer_id = item.id;
        modalRef.close();
      });
    }
  }

  clearFilter(type: string): void {
    switch (type) {
      case 'tele_caller':
        this.teleCaller = { name: '' };
        this.model.tele_caller_id = 'All';
        break;
      case 'executive':
        this.salesExecutive = { name: '' };
        this.model.executive_id = 'All';
        break;
      case 'customer':
        this.customer = { name: '' };
        this.model.customer_id = 'All';
        break;
      case 'source':
        this.model.source = 'All';
        break;
      case 'product':
        this.model.product_id = 'All';
        break;
      case 'company':
        this.model.company_id = 'All';
        break;
      case 'enquiry_brand':
        this.model.enquiry_brand = 'All';
        break;
        case 'tele_caller_status':
  this.model.tele_caller_status = 'All';
  break;
case 'executive_status':
  this.model.executive_status = 'All';
  break;
    }
  }

    resetFilters(): void {
    this.setDefaultDates();
    this.model.source = 'All';
    this.model.company_id = 'All';
    this.model.enquiry_brand = 'All';
    this.model.product_id = 'All';
    this.model.tele_caller_status = 'All';
    this.model.executive_status = 'All';
    this.model.customer_id = 'All';
    this.model.tele_caller_id = 'All';
    this.model.executive_id = 'All';
    this.customer = { id: '', name: '' };
    this.teleCaller = { id: '', name: '' };
    this.salesExecutive = { id: '', name: '' };
    this.dateError = '';
    this.applyFilters();
  }

  applyFilters(): void {
    if (this.dateError) {
      return;
    }
    this.enableFlg = 1;
    this.getSaleEnquiryMonthlySummary(this.model);
  }

  formatDateForView(dateValue: any): string {
    if (!dateValue) return '';

    const date = new Date(dateValue);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
  }

  getSaleEnquiryMonthlySummary(filters: any): void {
    this.loadingService.show();

    // const payload = {
    //   fromDate: filters.startDate,
    //   toDate: filters.endDate,
    //   sourceCode: filters.source === 'All' ? null : filters.source,
    //   companyId:
    //     filters.company_id === 'All' ? null : Number(filters.company_id),
    //   customerId: filters.customer_id === 'All' ? null : filters.customer_id,
    //   teleCallerId:
    //     filters.tele_caller_id === 'All' ? null : filters.tele_caller_id,
    //   salesExecutiveId:
    //     filters.executive_id === 'All' ? null : filters.executive_id,
    //   branchShowroomId:
    //     filters.branch_showroom_id === 'All'
    //       ? null
    //       : filters.branch_showroom_id,
    //   productId: filters.product_id === 'All' ? null : filters.product_id,
    //   enquiryBrand:
    //     filters.enquiry_brand === 'All' ? null : filters.enquiry_brand,
    //   pageNumber: 1,
    //   pageSize: 50,
    //   search: '',
    // };
  const payload = {
  fromDate: filters.startDate,
  toDate: filters.endDate,
  sourceCode: filters.source === 'All' ? null : filters.source,
  companyId: filters.company_id === 'All' ? null : Number(filters.company_id),
  customerId: filters.customer_id === 'All' ? null : filters.customer_id,
  teleCallerId: filters.tele_caller_id === 'All' ? null : filters.tele_caller_id,
  salesExecutiveId: filters.executive_id === 'All' ? null : filters.executive_id,
  branchShowroomId: filters.branch_showroom_id === 'All' ? null : filters.branch_showroom_id,
  productId: filters.product_id === 'All' ? null : filters.product_id,
  enquiryBrand: filters.enquiry_brand === 'All' ? null : filters.enquiry_brand,
   teleCallerStatus: filters.tele_caller_status === 'All' ? null : filters.tele_caller_status,  
  executiveStatus: filters.executive_status === 'All' ? null : filters.executive_status,         
  pageNumber: 1,
  pageSize: 0,
  search: '',
};

    this.apiService
      .post('reports/getSalesEnquiryMonthlyReport', payload)
      .subscribe({
        next: (res: any) => {
          this.enableFlg = 1;
          this.dataList = (res.data || []).map((item: any, index: number) => ({
            ...item,
            sno: index + 1,
            date: this.formatDateForView(item.date),
            next_followup_date: this.formatDateForView(item.next_followup_date),
            budget:
            item.budget === 'NIL' || item.budget === null || item.budget === ''
            ? 'NIL'
            : Number(item.budget).toFixed(2),
            value: item.value ? Number(item.value).toFixed(2) : '',
            enquiry_no: item.enquiry_no,
          }));
          this.item_details = res.totalRecords || 0;
          this.isLoading = false;
          this.loadingService.hide();
          console.log('✅ Monthly Report Response:', this.dataList);
        },
        error: (error) => {
          console.error('Error fetching monthly report', error);
          this.dataList = [];
          this.isLoading = false;
          this.loadingService.hide();
        },
      });
  }

  // Export to Excel with the detailed format
  // exportToExcel(): void {
  //   const reportName = 'Sales_Enquiry_Report';
  //   this.iconButtonService.exportToExcelDetailed(
  //     this.dataList,
  //     reportName,
  //     this.tableHeaders,
  //     'date',
  //     this.model.startDate,
  //     this.model.endDate,
  //   );
  // }
  exportToExcel(): void {
  this.exportToExcelLocal();
  }

  async exportToExcelLocal(): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Sales Enquiry Report');

  const fromDate = this.formatDateForExcel(this.model.startDate);
  const toDate = this.formatDateForExcel(this.model.endDate);
  const reportName = `Sales_Enquiry_Report_${fromDate}_to_${toDate}`;
  const totalCols = this.tableHeaders.length;

  worksheet.addRow([this.company_name]);
  worksheet.mergeCells(1, 1, 1, totalCols);
  const companyCell = worksheet.getCell('A1');
  companyCell.font = { bold: true, size: 14 };
  companyCell.alignment = { horizontal: 'left' }; 

  worksheet.addRow(['Sales Enquiry Report']);
  worksheet.mergeCells(2, 1, 2, totalCols);
  const titleCell = worksheet.getCell('A2');
  titleCell.font = { bold: true, size: 12 };
  titleCell.alignment = { horizontal: 'left' };  

  worksheet.addRow([`${fromDate} - ${toDate}`]);
  worksheet.mergeCells(3, 1, 3, totalCols);
  const dateCell = worksheet.getCell('A3');
  dateCell.font = { size: 11 };
  dateCell.alignment = { horizontal: 'left' };  
    worksheet.addRow([]);
    
  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin' }, left: { style: 'thin' },
    bottom: { style: 'thin' }, right: { style: 'thin' }
  };

  const headerRow = worksheet.addRow(this.tableHeaders.map(h => h.display));
  headerRow.height = 30;
  headerRow.eachCell(cell => {
    cell.font = { bold: true };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA7E3EB' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = thinBorder;
  });

  worksheet.views = [{ state: 'frozen', xSplit: 0, ySplit: 5 }];

  this.dataList.forEach((item: any) => {
    const rowData = this.tableHeaders.map(header => {
      const val = item[header.key];
      if (header.format === 'date') {
        return val ? String(val) : '';
      }
      if (header.format === 'number') {
        return val !== null && val !== undefined && val !== '' && val !== 'NIL'
          ? Number(val)
          : (val === 'NIL' ? 'NIL' : '');
      }
      return val !== null && val !== undefined ? String(val) : '';
    });

    const row = worksheet.addRow(rowData);

    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.border = thinBorder;
      cell.alignment = { vertical: 'middle', wrapText: false };
      const header = this.tableHeaders[colNumber - 1];
      if (header?.format === 'date') {
        cell.numFmt = '@'; 
      }
    });
  });

  worksheet.columns.forEach((col, i) => {
    const header = this.tableHeaders[i];
    col.width = header ? Math.max(header.display.length + 4, 14) : 14;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  FileSaver.saveAs(blob, `${reportName}.xlsx`);
}
  

  private formatDateForExcel(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  async exportToPDF(): Promise<void> {
    const filename = `Sales_Enquiry_Report_${this.formatDateForExcel(this.model.startDate)}_to_${this.formatDateForExcel(this.model.endDate)}.pdf`;
    const title = `Sales Enquiry Report (${this.formatDateForExcel(this.model.startDate)} - ${this.formatDateForExcel(this.model.endDate)})`;

    const doc = new jsPDF('l', 'mm', 'a4'); // Landscape orientation for more columns
    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageHeight = 40;

    doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

    let startY = imageHeight + 10;
    doc.setFontSize(14);
    doc.text(title, pageWidth / 2, startY, { align: 'center' });
    startY += 10;

    const tableColumns = this.tableHeaders.map((header) => header.display);
    const tableRows = this.dataList.map((item, index) => {
      return this.tableHeaders.map((header) => {
        if (header.key === 'sno') return index + 1;
        let value = item[header.key];
        if (header.format === 'date' && value) {
          value = this.formatDateForExcel(value);
        }
        return value || '';
      });
    });

    // Add totals row
    const totals = this.calculateDetailedTotals();
    tableRows.push(totals);

    (doc as any).autoTable({
      head: [tableColumns],
      body: tableRows,
      startY: startY,
      styles: { fontSize: 7, overflow: 'linebreak', cellPadding: 2 },
      headStyles: {
        fillColor: [167, 227, 235],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        fontSize: 8,
      },
      footStyles: {
        fillColor: [167, 227, 235],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        fontSize: 8,
      },
      columnStyles: {
        0: { cellWidth: 10 }, // S.NO
        1: { cellWidth: 20 }, // DATE
        4: { cellWidth: 30 }, // CUSTOMER NAME
      },
      theme: 'grid',
      margin: { left: 5, right: 5 },
    });

    doc.save(filename);
  }

  private calculateDetailedTotals(): any[] {
    const totals: any[] = ['GRAND TOTAL'];
    let budgetTotal = 0;
    let valueTotal = 0;

    this.dataList.forEach((item) => {
      budgetTotal += Number(item.budget) || 0;
      valueTotal += Number(item.value) || 0;
    });

    // Skip the first column (S.NO) and add totals for numeric columns
    this.tableHeaders.forEach((header, index) => {
      if (index === 0) return;
      if (header.key === 'budget') {
        totals.push(budgetTotal.toFixed(3));
      } else if (header.key === 'value') {
        totals.push(valueTotal.toFixed(3));
      } else {
        totals.push('');
      }
    });

    return totals;
  }

  printPreview(): void {
    const section = document.getElementById('printSection');
    if (!section) return;

    section.classList.remove('hide');
    const printWindow = window.open('', '', 'height=600,width=800');

    if (printWindow) {
      printWindow.document.write(this.getPrintHTML(section));
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
      section.classList.add('hide');
    }
  }

  private getPrintHTML(section: HTMLElement): string {
    return `
      <!DOCTYPE html>
      <html>
        <head><title>Print Preview</title>
        <style>
          body { font-family: Arial, sans-serif; }
          .report-table { width: 100%; border-collapse: collapse; margin-top: 20px; border: 1px solid #000; }
          .report-table th, .report-table td { text-align: left; padding: 6px; border: 1px solid #000; font-size: 10px; }
          .report-table th { background-color: #A7E3EB; font-weight: bold; }
          .header-image { display: block; margin: 0 auto; width: 100%; max-width: 200px; height: auto; }
          @media print {
            body { margin: 0; padding: 0; }
            .report-table { font-size: 8px; }
          }
        </style>
        </head>
        <body>${section.outerHTML}</body>
      </html>
    `;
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

  formatNumber(value: any): string {
    return value !== null && value !== undefined
      ? parseFloat(value).toFixed(3)
      : '';
  }

  toggleSearchIcon(active: boolean): void {
    this.searchIconActive = active;
  }
  viewEnquiry(row: any): void {
    if (!row?.id) return;

    const modalRef = this.modalService.open(ViewenquiryComponent, {
      size: 'xl',
      keyboard: false,
    });

    modalRef.componentInstance.document_id = row.id;
  }
}
