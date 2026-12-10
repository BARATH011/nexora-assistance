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
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';

@Component({
  selector: 'app-employee-wise-consolidate-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './employee-wise-consolidate-report.component.html',
  styleUrl: './employee-wise-consolidate-report.component.scss'
})
export class EmployeeWiseConsolidateReportComponent implements OnInit, OnDestroy {
  imageUrl: any = "../../assets/images/haima_header.png";
  private destroy$ = new Subject<void>();

  dataList: any[] = [];
  filteredData: any[] = [];
  pagedData: any[] = [];

  public userPermissions: any = {};
  enableFlg: number = 0;
  filterForm: FormGroup;
  current_date = new Date();
  dateError: string = '';
  fromDate: any;
  toDate: any;
  branch_list: any[] = [];
  selectedEmployee: any = null;
  isLoading: boolean = false;

  showHelp = false;

  reportNotes: string[] = [
    'This report presents a consolidated sales performance summary for each sales employee within the selected date period.',
    'It contrasts sales generated through Invoice Documents against returns and reversals recorded through Sales Credit Memo Documents.',
    'The NET SALES column is calculated by subtracting the Credit Memo Total from the Invoice Total (Net Sales = Invoice Total - Credit Memo Total).',
    'Use the filters at the top to refine by Date Range, Sales Employee, and Branch.',
    'Click on any column header to sort data ascending or descending. The live search box filters rows across employees and branches.'
  ];

  columnGuide = [
    {
      column: 'SNO',
      source: 'System generated',
      explanation: 'Sequential index number for the employee record.'
    },
    {
      column: 'EMPLOYEE NAME',
      source: 'Employee master',
      explanation: 'The name of the sales representative.'
    },
    {
      column: 'BRANCH',
      source: 'Branch master',
      explanation: 'The branch or showroom to which the employee is assigned.'
    },
    {
      column: 'INVOICE: GROSS AMOUNT',
      source: 'Sales invoices',
      explanation: 'Total invoice sales before discounts, freight, and VAT.'
    },
    {
      column: 'INVOICE: SPECIAL DISCOUNT',
      source: 'Sales invoices',
      explanation: 'Cumulative special discounts granted across all sales invoices.'
    },
    {
      column: 'INVOICE: FREIGHT',
      source: 'Sales invoices',
      explanation: 'Total freight and delivery charges billed to customers.'
    },
    {
      column: 'INVOICE: TAX',
      source: 'Sales invoices',
      explanation: 'Total VAT / sales tax charged on invoices.'
    },
    {
      column: 'INVOICE: TOTAL',
      source: 'Sales invoices',
      explanation: 'Net invoiced billing (Gross Amount - Special Discount + Freight + Tax).'
    },
    {
      column: 'CREDIT MEMO: GROSS AMOUNT',
      source: 'Sales credit memos',
      explanation: 'Gross value of returned goods or credited sales before deductions.'
    },
    {
      column: 'CREDIT MEMO: SPECIAL DISCOUNT',
      source: 'Sales credit memos',
      explanation: 'Discounts reversed on sales credit memos.'
    },
    {
      column: 'CREDIT MEMO: FREIGHT',
      source: 'Sales credit memos',
      explanation: 'Freight credited or refunded on sales credit memos.'
    },
    {
      column: 'CREDIT MEMO: TAX',
      source: 'Sales credit memos',
      explanation: 'VAT / tax credited or refunded on returns.'
    },
    {
      column: 'CREDIT MEMO: TOTAL',
      source: 'Sales credit memos',
      explanation: 'Total value of sales credit memos issued.'
    },
    {
      column: 'NET SALES',
      source: 'Calculated (Invoice Total - Credit Memo Total)',
      explanation: 'The net revenue contribution of the sales employee after deducting all sales returns and credit adjustments.'
    }
  ];

  // Search, Sort & Pagination
  searchTerm: string = '';
  currentPage: number = 1;
  itemsPerPage: number = 50;
  itemsPerPageOptions: number[] = [10, 25, 50, 100];
  sortBy: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';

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
      sales_employee_id: ['All'],
      sales_employee_name: [''],
      branch_id: ['All']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title || 'Employee Wise Consolidate';
    this.getDropdownData();
  }

  getDropdownData(): void {
    this.apiService.get('common/getDropdownData')
      .pipe(takeUntil(this.destroy$))
      .subscribe(data => {
        const d = data.data;
        this.branch_list = d?.branchshowroom_list || d?.branch_list || [];
      });
  }

  openSalesEmployeeModal(): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.mService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = 'AllEmployee';
    modalRef.componentInstance.selectedWarehouse.subscribe((employee: any) => {
      if (employee && employee.id) {
        this.selectedEmployee = employee;
        this.filterForm.patchValue({
          sales_employee_id: employee.id,
          sales_employee_name: employee.name || `${employee.first_name || ''} ${employee.last_name || ''}`.trim()
        });
      }
      modalRef.close();
    });
  }

  clearEmployee(): void {
    this.selectedEmployee = null;
    this.filterForm.patchValue({
      sales_employee_id: 'All',
      sales_employee_name: ''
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

  applyFilters(form: FormGroup): void {
    if (!this.validateDates()) {
      return;
    }

    const filters = form.value;
    this.isLoading = true;
    this.loadingService.show();

    this.apiService.post('reports/employee-wise-consolidate-report', filters)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data: any) => {
          this.isLoading = false;
          this.enableFlg = 1;
          this.dataList = data.data || [];
          this.dataList.forEach((item: any, index: number) => {
            item.s_no = index + 1;
          });
          this.applySearchFilter();
          this.loadingService.hide();
        },
        error: (error: any) => {
          this.isLoading = false;
          console.error('Error applying filters:', error);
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
      sales_employee_id: 'All',
      sales_employee_name: '',
      branch_id: 'All'
    });
    this.dateError = '';
    this.enableFlg = 0;
    this.dataList = [];
    this.filteredData = [];
    this.pagedData = [];
    this.searchTerm = '';
    this.currentPage = 1;
    this.selectedEmployee = null;
  }

  // ── Search, Sort & Pagination ──
  applySearchFilter(): void {
    if (!this.searchTerm.trim()) {
      this.filteredData = [...this.dataList];
    } else {
      const term = this.searchTerm.toLowerCase().trim();
      this.filteredData = this.dataList.filter(item => {
        return (
          (item.employee_name && item.employee_name.toLowerCase().includes(term)) ||
          (item.branch_name && item.branch_name.toLowerCase().includes(term)) ||
          (String(item.inv_gross_amount || '').includes(term)) ||
          (String(item.inv_special_discount || '').includes(term)) ||
          (String(item.inv_freight_amount || '').includes(term)) ||
          (String(item.inv_tax_amount || '').includes(term)) ||
          (String(item.inv_total_amount || '').includes(term)) ||
          (String(item.credit_gross_amount || '').includes(term)) ||
          (String(item.credit_special_discount || '').includes(term)) ||
          (String(item.credit_freight_amount || '').includes(term)) ||
          (String(item.credit_tax_amount || '').includes(term)) ||
          (String(item.credit_total_amount || '').includes(term)) ||
          (String(item.net_sales || '').includes(term))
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
      const worksheet = workbook.addWorksheet('Consolidate Report');

      // Title
      const titleRow = worksheet.addRow(['EMPLOYEE-WISE CONSOLIDATED REPORT']);
      titleRow.height = 30;
      worksheet.mergeCells('A1:N1');
      titleRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1877F2' } };
      titleRow.getCell(1).font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
      titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };

      // Subtitle
      const f = this.filterForm.value;
      const subtitle = `Period: ${this.formatDate(f.fromDate)} to ${this.formatDate(f.toDate)} | Employee: ${f.sales_employee_name || 'All'} | Total Records: ${this.filteredData.length}`;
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
        'EMPLOYEE NAME',
        'BRANCH',
        'INVOICE DOCUMENT', '', '', '', '',
        'SALES CREDIT MEMO DOCUMENT', '', '', '', '',
        'NET SALES'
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
        const row = worksheet.addRow([
          idx + 1,
          item.employee_name || '',
          item.branch_name || '',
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
          parseFloat(item.net_sales) || 0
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

      // Grand Total Row
      const totalRow = worksheet.addRow([
        'Grand Total', '', '',
        this.getGrandTotal('inv_gross_amount'),
        this.getGrandTotal('inv_special_discount'),
        this.getGrandTotal('inv_freight_amount'),
        this.getGrandTotal('inv_tax_amount'),
        this.getGrandTotal('inv_total_amount'),
        this.getGrandTotal('credit_gross_amount'),
        this.getGrandTotal('credit_special_discount'),
        this.getGrandTotal('credit_freight_amount'),
        this.getGrandTotal('credit_tax_amount'),
        this.getGrandTotal('credit_total_amount'),
        this.getGrandTotal('net_sales')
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
        { width: 26 },
        { width: 20 },
        { width: 15 },
        { width: 16 },
        { width: 14 },
        { width: 14 },
        { width: 16 },
        { width: 15 },
        { width: 16 },
        { width: 14 },
        { width: 14 },
        { width: 16 },
        { width: 18 }
      ];

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      FileSaver.saveAs(blob, `Employee_Wise_Consolidated_Report_${new Date().getTime()}.xlsx`);
    } catch (err) {
      console.error('Excel export error:', err);
      alert('Failed to export Excel file.');
    }
  }

  // ── Clean Dynamic Print Preview (No DOM Duplication) ──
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
      rowsHtml += `
        <tr>
          <td style="text-align: center;">${idx + 1}</td>
          <td style="text-align: left;">${item.employee_name || ''}</td>
          <td style="text-align: left;">${item.branch_name || ''}</td>
          <td style="text-align: right;">${this.formatNumber(item.inv_gross_amount)}</td>
          <td style="text-align: right;">${this.formatNumber(item.inv_special_discount)}</td>
          <td style="text-align: right;">${this.formatNumber(item.inv_freight_amount)}</td>
          <td style="text-align: right;">${this.formatNumber(item.inv_tax_amount)}</td>
          <td style="text-align: right;">${this.formatNumber(item.inv_total_amount)}</td>
          <td style="text-align: right;">${this.formatNumber(item.credit_gross_amount)}</td>
          <td style="text-align: right;">${this.formatNumber(item.credit_special_discount)}</td>
          <td style="text-align: right;">${this.formatNumber(item.credit_freight_amount)}</td>
          <td style="text-align: right;">${this.formatNumber(item.credit_tax_amount)}</td>
          <td style="text-align: right;">${this.formatNumber(item.credit_total_amount)}</td>
          <td style="text-align: right;"><strong>${this.formatNumber(item.net_sales)}</strong></td>
        </tr>
      `;
    });

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Employee Wise Consolidate Report</title>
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
              <th rowspan="2">EMPLOYEE NAME</th>
              <th rowspan="2">BRANCH</th>
              <th colspan="5">INVOICE DOCUMENT</th>
              <th colspan="5">SALES CREDIT MEMO DOCUMENT</th>
              <th rowspan="2">NET SALES</th>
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
              <td colspan="3" style="text-align: right;">Grand Total:</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('inv_gross_amount'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('inv_special_discount'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('inv_freight_amount'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('inv_tax_amount'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('inv_total_amount'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('credit_gross_amount'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('credit_special_discount'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('credit_freight_amount'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('credit_tax_amount'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('credit_total_amount'))}</td>
              <td style="text-align: right;">${this.formatNumber(this.getGrandTotal('net_sales'))}</td>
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

    const tableData = this.filteredData.map((item: any, index: number) => [
      String(index + 1),
      item.employee_name || '',
      item.branch_name || '',
      this.formatNumber(item.inv_gross_amount),
      this.formatNumber(item.inv_special_discount),
      this.formatNumber(item.inv_freight_amount),
      this.formatNumber(item.inv_tax_amount),
      this.formatNumber(item.inv_total_amount),
      this.formatNumber(item.credit_gross_amount),
      this.formatNumber(item.credit_special_discount),
      this.formatNumber(item.credit_freight_amount),
      this.formatNumber(item.credit_tax_amount),
      this.formatNumber(item.credit_total_amount),
      this.formatNumber(item.net_sales)
    ]);

    const totals = [
      'Total',
      '', '',
      this.formatNumber(this.getGrandTotal('inv_gross_amount')),
      this.formatNumber(this.getGrandTotal('inv_special_discount')),
      this.formatNumber(this.getGrandTotal('inv_freight_amount')),
      this.formatNumber(this.getGrandTotal('inv_tax_amount')),
      this.formatNumber(this.getGrandTotal('inv_total_amount')),
      this.formatNumber(this.getGrandTotal('credit_gross_amount')),
      this.formatNumber(this.getGrandTotal('credit_special_discount')),
      this.formatNumber(this.getGrandTotal('credit_freight_amount')),
      this.formatNumber(this.getGrandTotal('credit_tax_amount')),
      this.formatNumber(this.getGrandTotal('credit_total_amount')),
      this.formatNumber(this.getGrandTotal('net_sales'))
    ];

    (doc as any).autoTable({
      head: [
        [
          { content: 'SNO', rowSpan: 2, styles: { halign: 'center', valign: 'middle' } },
          { content: 'EMPLOYEE NAME', rowSpan: 2, styles: { halign: 'left', valign: 'middle' } },
          { content: 'BRANCH', rowSpan: 2, styles: { halign: 'left', valign: 'middle' } },
          { content: 'INVOICE DOCUMENT', colSpan: 5, styles: { halign: 'center' } },
          { content: 'SALES CREDIT MEMO DOCUMENT', colSpan: 5, styles: { halign: 'center' } },
          { content: 'NET SALES', rowSpan: 2, styles: { halign: 'right', valign: 'middle' } }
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
        1: { cellWidth: 26 },
        2: { cellWidth: 22 },
        3: { cellWidth: 18, halign: 'right' },
        4: { cellWidth: 18, halign: 'right' },
        5: { cellWidth: 16, halign: 'right' },
        6: { cellWidth: 16, halign: 'right' },
        7: { cellWidth: 18, halign: 'right' },
        8: { cellWidth: 18, halign: 'right' },
        9: { cellWidth: 18, halign: 'right' },
        10: { cellWidth: 16, halign: 'right' },
        11: { cellWidth: 16, halign: 'right' },
        12: { cellWidth: 18, halign: 'right' },
        13: { cellWidth: 20, halign: 'right', fontStyle: 'bold' }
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

    doc.save(`EmployeeWiseConsolidateReport_${this.fromDate}_to_${this.toDate}.pdf`);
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
