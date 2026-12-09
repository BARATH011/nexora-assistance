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
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';

@Component({
  selector: 'app-sales-order-consolidate-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './sales-order-consolidate-report.component.html',
  styleUrl: './sales-order-consolidate-report.component.scss'
})
export class SalesOrderConsolidateReportComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  imageUrl: any = '../../assets/images/haima_header.png';
  company_name: string = 'HAIMA EQUIPMENTS';
  enableFlg: number = 0;
  dateError: string = '';
  fromDate: string = '';
  toDate: string = '';

  dataList: any[] = [];
  isLoading: boolean = false;
  branch_list: any[] = [];
  filterForm!: FormGroup;

  currentUser: any = {};
  currentUserId: number | null = null;
  currentUserEmpId: number | null = null;
  isSuperAccess: boolean = false; // user id 1 and 21 have super access

  rowBtnConfig = [
    {
      name: 'View',
      class: 'btn-primary',
      icon: 'feather icon-eye',
      onclick: (item: any) => this.viewSalesOrder(item)
    },
    {
      name: '',
      title: 'Download Excel',
      class: 'btn-success',
      icon: 'feather icon-download',
      onclick: (item: any) => this.downloadSingleExcel(item)
    }
  ];

  // Consolidate Report Table Headers matching requested fields with Sales Employee and Branch
  tableHeaders = [
    { key: 'order_no', display: 'Order No' },
    { key: 'order_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'posting_date', display: 'Posting Date', format: 'dateFormat' },
    { key: 'customer_name', display: 'Customer Name' },
    { key: 'sales_employee_name', display: 'Sales Employee' },
    { key: 'branch_name', display: 'Branch' },
    { key: 'mrp_price', display: 'Total MRP Price', format: 'numberFormat' },
    { key: 'discount_percent', display: 'Discount %', format: 'numberFormat' },
    { key: 'discount', display: 'Discount Price', format: 'numberFormat' },
    { key: 'gross_amount', display: 'Gross Amount', format: 'numberFormat' },
    { key: 'freight', display: 'Freight', format: 'numberFormat' },
    { key: 'tax', display: 'Tax', format: 'numberFormat' },
    { key: 'total', display: 'Total', format: 'numberFormat' }
  ];

  options = {
    excel: false,
    title: 'Sales Order Consolidate Report',
    is_grandTotal: true,
    buttonAlign: 'left',
    actionColumnWidth: '125px'
  };

  showHelp = false;

  reportNotes: string[] = [
    'This report displays consolidated sales orders on a document-by-document level, including customer details, assigned sales employee, branch, and complete commercial breakdown.',
    'Financial columns capture Total MRP Price, discount percentage, discount amount, taxable Gross Amount, freight charges, VAT, and final Total.',
    'Click the View icon in any row to open the complete Sales Order document, or click Download Excel to export that individual order.',
    'Filter orders by Date range, Customer, Sales Employee, Branch, and Status. Grand totals at the bottom summarize values across all listed orders.'
  ];

  columnGuide = [
    {
      column: 'Order No',
      source: 'Sales Order document',
      explanation: 'The unique reference number of the sales order. Click the View icon to open the document.'
    },
    {
      column: 'Document Date',
      source: 'Sales Order document',
      explanation: 'The date on which the sales order was created.'
    },
    {
      column: 'Posting Date',
      source: 'Sales Order document',
      explanation: 'The financial posting date of the sales order.'
    },
    {
      column: 'Customer Name',
      source: 'Business partner master',
      explanation: 'The name of the customer placing the order.'
    },
    {
      column: 'Sales Employee',
      source: 'Employee master',
      explanation: 'The sales representative credited with securing the order.'
    },
    {
      column: 'Branch',
      source: 'Branch master',
      explanation: 'The branch or showroom location where the order was booked.'
    },
    {
      column: 'Total MRP Price',
      source: 'Sales Order line items',
      explanation: 'The cumulative catalog/list MRP value before discounts.'
    },
    {
      column: 'Discount %',
      source: 'Sales Order document',
      explanation: 'Effective overall discount percentage applied to the order.'
    },
    {
      column: 'Discount Price',
      source: 'Sales Order document',
      explanation: 'Total monetary discount amount deducted from the list price.'
    },
    {
      column: 'Gross Amount',
      source: 'Sales Order document',
      explanation: 'Taxable subtotal after deducting discounts (Total MRP Price - Discount Price).'
    },
    {
      column: 'Freight',
      source: 'Sales Order document',
      explanation: 'Shipping, delivery, or freight charges added to the order.'
    },
    {
      column: 'Tax',
      source: 'Sales Order document',
      explanation: 'Total VAT / tax calculated on the order.'
    },
    {
      column: 'Total',
      source: 'Sales Order document',
      explanation: 'Final net order value payable (Gross Amount + Freight + Tax).'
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
    private modalService: ModalService,
    private usersService: UsersService,
    private ngbModalService: NgbModal,
    private toastr: ToastrService,
    private iconButtonService: IconButtonService
  ) {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header || this.imageUrl;
      this.company_name = companyPDF.company_name || 'HAIMA EQUIPMENTS';
    }

    this.currentUser = this.tabService.getUserDetails() || {};
    this.currentUserId = this.usersService.getLoggedInUserId() || this.currentUser?.id || null;
    this.currentUserEmpId = this.currentUser?.emp_id || null;

    // Management / Admin / Super users are exempt from employee-only restriction (same rules as backend)
    {
      const uid = Number(this.currentUserId);
      const u: any = this.currentUser || {};
      const deptName = String(u.department_name || u.dept_name || '').trim().toLowerCase();
      this.isSuperAccess =
        [1, 21, 22, 23, 34, 35].includes(uid) ||
        u.is_super_user === 1 || u.is_super_user === true ||
        Number(u.emp_id) === 563 ||
        [1002, 1016].includes(Number(u.department_id)) ||
        deptName === 'admin' || deptName === 'management';
    }

    const currentDate = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);
    this.fromDate = lastMonth.toISOString().slice(0, 10);
    this.toDate = currentDate.toISOString().slice(0, 10);

    const initialEmpId = this.isSuperAccess ? '' : (this.currentUserEmpId || '');
    const initialEmpName = this.isSuperAccess ? '' : (this.currentUser?.name || '');

    this.filterForm = this.fb.group({
      startDate: [this.fromDate],
      endDate: [this.toDate],
      customer_id: [''],
      customer_name: [''],
      sales_emp_id: [initialEmpId],
      sales_emp_name: [initialEmpName],
      branch_id: [''],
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
          this.branch_list = res.data.branchshowroom_list || res.data.branch_list || [];
        }
      },
      error: (err) => console.error('Fallback dropdown error:', err)
    });
  }

  // ── Modals ─────────────────────────────────────────────────────────────
  openCustomerModal(): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.ngbModalService.open(FindpartnerComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.partner_type = 'Customer';
    modalRef.componentInstance.selectedWarehouse.subscribe((customer: any) => {
      if (customer && customer.id) {
        this.filterForm.patchValue({
          customer_id: customer.id,
          customer_name: customer.name || customer.customer_name || ''
        });
      }
      modalRef.close();
    });
  }

  openExecutiveModal(): void {
    if (!this.isSuperAccess) {
      return;
    }
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    const modalRef = this.ngbModalService.open(FindempComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = 'AllEmployee';
    modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
      if (item?.id) {
        this.filterForm.patchValue({
          sales_emp_id: item.id,
          sales_emp_name: item.name || `${item.first_name || ''} ${item.last_name || ''}`.trim()
        });
      }
      modalRef.close();
    });
  }

  clearCustomer(): void {
    this.filterForm.patchValue({ customer_id: '', customer_name: '' });
  }

  clearExecutive(): void {
    if (!this.isSuperAccess) {
      return;
    }
    this.filterForm.patchValue({ sales_emp_id: '', sales_emp_name: '' });
  }

  // ── Route / View Actions ────────────────────────────────────────────────
  viewSalesOrder(item: any): void {
    const docId = item.id || item.so_id;
    if (docId) {
      this.modalService.viewDocument('Sales Orders', docId);
    }
  }

  downloadSingleExcel(item: any): void {
    const docId = item.id || item.so_id;
    if (!docId) {
      this.toastr.warning('Sales Order ID not found', 'Warning');
      return;
    }
    this.loadingService.show();
    this.apiService.get('salesorder/' + docId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (res: any) => {
          try {
            const modelData = res?.data || res;
            const prefix = item.order_no || item.so_no ? (item.order_no || item.so_no).replace(/[\/\\]/g, '_') : 'salesorder';
            await this.iconButtonService.excelRecordSalesOrders(modelData, prefix, this.branch_list);
            this.toastr.success('Sales Order Excel downloaded successfully', 'Success');
          } catch (err) {
            console.error('Error generating Excel:', err);
            this.toastr.error('Failed to generate Excel file', 'Error');
          } finally {
            this.loadingService.hide();
          }
        },
        error: (err: any) => {
          console.error('Error fetching sales order details:', err);
          this.toastr.error('Failed to fetch sales order details', 'Error');
          this.loadingService.hide();
        }
      });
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
    const currentDate = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);
    this.fromDate = lastMonth.toISOString().slice(0, 10);
    this.toDate = currentDate.toISOString().slice(0, 10);

    const initialEmpId = this.isSuperAccess ? '' : (this.currentUserEmpId || '');
    const initialEmpName = this.isSuperAccess ? '' : (this.currentUser?.name || '');

    this.filterForm.patchValue({
      startDate: this.fromDate,
      endDate: this.toDate,
      customer_id: '',
      customer_name: '',
      sales_emp_id: initialEmpId,
      sales_emp_name: initialEmpName,
      branch_id: '',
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

    this.isLoading = true;
    this.loadingService.show();
    this.enableFlg = 1;

    const f = this.filterForm.value;
    const payload = {
      startDate: f.startDate || null,
      endDate: f.endDate || null,
      customer_id: f.customer_id || null,
      sales_emp_id: this.isSuperAccess ? (f.sales_emp_id || null) : (this.currentUserEmpId || null),
      branch_id: f.branch_id || null,
      search: f.search ? f.search.trim() : null
    };

    this.apiService.post('reports/getSalesOrderConsolidateReport', payload)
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
            s_no: idx + 1,
            sales_employee_name: item.sales_employee_name || '',
            branch_name: item.branch_name || '',
            mrp_price: item.mrp_price !== undefined && item.mrp_price !== null ? item.mrp_price : (item.sub_total || 0),
            discount_percent: item.discount_percent || 0,
            discount: item.discount || 0,
            gross_amount: item.gross_amount || 0,
            freight: item.freight || 0,
            tax: item.tax !== undefined && item.tax !== null ? item.tax : (item.tax_amount || 0),
            total: item.total !== undefined && item.total !== null ? item.total : (item.grand_total || 0)
          }));

          if (this.dataList.length === 0) {
            this.toastr.info('No sales orders found for the selected criteria', 'Info');
          } else {
            this.toastr.success(`Found ${this.dataList.length} records`, 'Success');
          }
          this.isLoading = false;
          this.loadingService.hide();
        },
        error: (error: any) => {
          console.error('HTTP Error:', error);
          this.toastr.error('Failed to load sales order consolidate report. Please try again.', 'Error');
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

      const worksheet = workbook.addWorksheet('Sales Order Consolidate Report', {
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

      const cols = [
        { key: 's_no', display: 'S.No' },
        ...this.tableHeaders
      ];
      const totalCols = cols.length;

      // 1. Title Banner
      const titleRow = worksheet.addRow([`${this.company_name.toUpperCase()} - SALES ORDER CONSOLIDATE REPORT`]);
      titleRow.height = 32;
      worksheet.mergeCells(1, 1, 1, totalCols);
      const titleCell = titleRow.getCell(1);
      titleCell.fill = brandHeaderFill;
      titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

      // 2. Subtitle Filter info
      const f = this.filterForm.value;
      const dateRangeText = `Period: ${this.formatDate(f.startDate) || 'All'} to ${this.formatDate(f.endDate) || 'All'}`;
      const custText = f.customer_name ? `Customer: ${f.customer_name}` : 'Customer: All';
      const empText = f.sales_emp_name ? `Sales Employee: ${f.sales_emp_name}` : (this.isSuperAccess ? 'Sales Employee: All' : `Sales Employee: ${this.currentUser?.name || ''}`);
      const branchObj = this.branch_list.find((b: any) => String(b.id) === String(f.branch_id));
      const branchText = branchObj ? `Branch: ${branchObj.name}` : 'Branch: All';
      const subtitle = `${dateRangeText}  |  ${custText}  |  ${empText}  |  ${branchText}  |  Total Orders: ${this.dataList.length}`;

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
          if (h.key === 's_no') {
            return rowIndex + 1;
          }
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
          } else if (header.format === 'dateFormat' || header.key === 's_no') {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
        });
      });

      // 6. Grand Total Row
      const totalsRowData: any[] = [];
      const sumKeys = ['mrp_price', 'discount', 'gross_amount', 'freight', 'tax', 'total'];

      cols.forEach((h, idx) => {
        if (idx === 0) {
          totalsRowData.push('TOTAL');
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
      const filename = `SalesOrderConsolidateReport_${new Date().toISOString().slice(0, 10)}.xlsx`;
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
      doc.text(`${this.company_name} - SALES ORDER CONSOLIDATE REPORT`, pageWidth / 2, startY, { align: 'center' });

      startY += 7;
      doc.setFontSize(9);
      const custText = f.customer_name ? ` | Customer: ${f.customer_name}` : '';
      const empText = f.sales_emp_name ? ` | Sales Employee: ${f.sales_emp_name}` : '';
      const branchObj = this.branch_list.find((b: any) => String(b.id) === String(f.branch_id));
      const branchText = branchObj ? ` | Branch: ${branchObj.name}` : '';
      const subtitle = `Period: ${this.formatDate(f.startDate)} to ${this.formatDate(f.endDate)}${custText}${empText}${branchText} | Total Records: ${this.dataList.length}`;
      doc.text(subtitle, pageWidth / 2, startY, { align: 'center' });

      startY += 8;

      const pdfHeaders = [
        '#', 'Order No', 'Document Date', 'Posting Date', 'Customer Name',
        'Sales Employee', 'Branch',
        'Total MRP Price', 'Discount %', 'Discount Price', 'Gross Amount', 'Freight', 'Tax', 'Total'
      ];

      const pdfRows = this.dataList.map((item, idx) => [
        idx + 1,
        item.order_no || '',
        this.formatDate(item.order_date),
        this.formatDate(item.posting_date),
        item.customer_name || '',
        item.sales_employee_name || '',
        item.branch_name || '',
        parseFloat(item.mrp_price || 0).toFixed(2),
        parseFloat(item.discount_percent || 0).toFixed(2),
        parseFloat(item.discount || 0).toFixed(2),
        parseFloat(item.gross_amount || 0).toFixed(2),
        parseFloat(item.freight || 0).toFixed(2),
        parseFloat(item.tax || item.tax_amount || 0).toFixed(2),
        parseFloat(item.total || item.grand_total || 0).toFixed(2)
      ]);

      const totalMrp = this.dataList.reduce((acc, i) => acc + (parseFloat(i.mrp_price) || 0), 0).toFixed(2);
      const totalDiscount = this.dataList.reduce((acc, i) => acc + (parseFloat(i.discount) || 0), 0).toFixed(2);
      const totalGross = this.dataList.reduce((acc, i) => acc + (parseFloat(i.gross_amount) || 0), 0).toFixed(2);
      const totalFreight = this.dataList.reduce((acc, i) => acc + (parseFloat(i.freight) || 0), 0).toFixed(2);
      const totalTax = this.dataList.reduce((acc, i) => acc + (parseFloat(i.tax || i.tax_amount) || 0), 0).toFixed(2);
      const totalGrand = this.dataList.reduce((acc, i) => acc + (parseFloat(i.total || i.grand_total) || 0), 0).toFixed(2);

      const footRow = [
        'Total', '', '', '', '', '', '',
        totalMrp, '', totalDiscount, totalGross, totalFreight, totalTax, totalGrand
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

      doc.save(`SalesOrderConsolidateReport_${new Date().toISOString().slice(0, 10)}.pdf`);
      this.toastr.success('PDF exported successfully!', 'Success');
    } catch (err) {
      console.error('PDF Error:', err);
      this.toastr.error('Failed to export PDF', 'Error');
    }
  }

  // ── Print Preview ───────────────────────────────────────────────────────
  printPreview(): void {
    const section = document.getElementById('salesOrderConsolidateTable');
    if (section) {
      const printWindow = window.open('', '', 'height=700,width=1000');
      if (printWindow) {
        printWindow.document.write('<html><head><title>Sales Order Consolidate Report</title>');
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
        printWindow.document.write(`<h3>${this.company_name} - SALES ORDER CONSOLIDATE REPORT</h3>`);
        const f = this.filterForm.value;
        printWindow.document.write(`<p>Period: ${this.formatDate(f.startDate)} to ${this.formatDate(f.endDate)} | Total Orders: ${this.dataList.length}</p>`);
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
