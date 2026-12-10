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
  selector: 'app-sales-quotation-branch-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './sales-quotation-branch-report.component.html',
  styleUrl: './sales-quotation-branch-report.component.scss'
})
export class SalesQuotationBranchReportComponent implements OnInit, OnDestroy {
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
  isSuperAccess: boolean = false; // user id 1 and 21 have super access

  statusOptions = [
    { value: 'All', label: 'All' },
    { value: 'Open', label: 'Open' },
    { value: 'Closed', label: 'Closed' },
    { value: 'Cancelled', label: 'Cancelled' }
  ];

  typeOptions = [
    { value: 'All', label: 'All' },
    { value: 'Trading', label: 'Trading' },
    { value: 'Service', label: 'Service' }
  ];

  rowBtnConfig = [
    {
      name: 'View',
      class: 'btn-primary',
      icon: 'feather icon-eye',
      onclick: (item: any) => this.viewSalesQuotation(item)
    },
    {
      name: '',
      title: 'Download Excel',
      class: 'btn-success',
      icon: 'feather icon-download',
      onclick: (item: any) => this.downloadSingleExcel(item)
    }
  ];

  // Document-wise table headers (one row per Sales Quotation document)
  tableHeaders = [
    { key: 'quotation_no', display: 'Quotation No' },
    { key: 'quotation_date', display: 'Doc Date', format: 'dateFormat' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'sales_employee_name', display: 'Sales Employee' },
    { key: 'branch_name', display: 'Branch' },
    // { key: 'sales_type', display: 'Type' },
    { key: 'total_quantity', display: 'Total Qty', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'mrp_price', display: 'MRP Price', format: 'indianCurrency' },
    { key: 'discount_percent', display: 'Discount %', format: 'numberFormat' },
    { key: 'discount', display: 'Discount', format: 'indianCurrency' },
    { key: 'gross_amount', display: 'Gross Amount', format: 'indianCurrency' },
    { key: 'freight', display: 'Freight', format: 'indianCurrency' },
    { key: 'tax', display: 'Tax', format: 'indianCurrency' },
    { key: 'total', display: 'Total', format: 'indianCurrency' },
    { key: 'due_date', display: 'Due Date', format: 'dateFormat' },
    { key: 'order_status', display: 'Status' }
  ];

  options = {
    excel: false,
    title: 'Sales Quotation Branch Report (Doc Wise)',
    is_grandTotal: true,
    buttonAlign: 'left',
    actionColumnWidth: '125px'
  };

  showHelp = false;

  reportNotes: string[] = [
    'This report displays document-wise sales quotation transactions across company branches and showrooms.',
    'Each row represents a single quotation document detailing quoted quantities, list prices, discounts, freight, tax, and quotation validity.',
    'Click View to inspect the full Quotation document, or Download Excel to export the document format.',
    'Filter by Date range, Customer, Sales Employee, Branch, Status, and Sales Type. Summary totals at the bottom calculate cumulative values across all displayed quotes.'
  ];

  columnGuide = [
    {
      column: 'Quotation No',
      source: 'Sales Quotation header',
      explanation: 'The unique reference number of the sales quotation. Click the View icon to open it.'
    },
    {
      column: 'Doc Date',
      source: 'Sales Quotation header',
      explanation: 'The date on which the quotation was created.'
    },
    {
      column: 'Customer',
      source: 'Business partner master',
      explanation: 'The customer or prospective client to whom the quotation was issued.'
    },
    {
      column: 'Sales Employee',
      source: 'Employee master',
      explanation: 'The sales executive responsible for issuing and managing the quotation.'
    },
    {
      column: 'Branch',
      source: 'Branch master',
      explanation: 'The branch or showroom location where the quotation was created.'
    },
    {
      column: 'Total Qty',
      source: 'Sales Quotation line items',
      explanation: 'Total number of item units included in the quotation.'
    },
    {
      column: 'MRP Price',
      source: 'Sales Quotation line items',
      explanation: 'Total catalog / list price of quoted items before discounts.'
    },
    {
      column: 'Discount %',
      source: 'Sales Quotation document',
      explanation: 'Effective overall discount percentage applied on the quotation.'
    },
    {
      column: 'Discount',
      source: 'Sales Quotation document',
      explanation: 'Total price discount deducted from the list price.'
    },
    {
      column: 'Gross Amount',
      source: 'Sales Quotation document',
      explanation: 'Taxable amount of the quotation after discount (MRP Price - Discount).'
    },
    {
      column: 'Freight',
      source: 'Sales Quotation document',
      explanation: 'Quoted shipping, freight, or handling charges.'
    },
    {
      column: 'Tax',
      source: 'Sales Quotation document',
      explanation: 'Total VAT / tax calculated for the quotation.'
    },
    {
      column: 'Total',
      source: 'Sales Quotation document',
      explanation: 'Final quoted value payable by the customer (Gross Amount + Freight + Tax).'
    },
    {
      column: 'Due Date',
      source: 'Sales Quotation header',
      explanation: 'The quotation validity or expiry date.'
    },
    {
      column: 'Status',
      source: 'Sales Quotation header',
      explanation: 'The current status of the quotation (e.g., Open, Closed, Cancelled).'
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
    const empDetails = this.usersService.getEmpDetails() || {};
    this.currentUserEmpId = this.currentUser?.emp_id || empDetails?.id || null;

    // Check if the user has management / admin / super access
    this.isSuperAccess = this.checkSuperAccess();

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
      status: ['All'],
      type: ['All'],
      customer_id: [''],
      customer_name: [''],
      company_id: [''],
      branch_id: [''],
      sales_emp_id: [initialEmpId],
      sales_emp_name: [initialEmpName],
      search: ['']
    });
  }

  checkSuperAccess(): boolean {
    const empDetails = this.usersService.getEmpDetails() || {};
    const userId = Number(this.currentUserId);
    const empId = Number(this.currentUserEmpId || empDetails?.id || 0);
    const userDeptId = Number(this.currentUser?.department_id || 0);
    const empDeptId = Number(empDetails?.department_id || 0);

    const isSuperUser = this.currentUser?.is_super_user === 1 || this.currentUser?.is_super_user === true;
    const isFullAccessUser = [1, 21, 22, 23, 34, 35].includes(userId);
    const isSpecialEmp = empId === 563;
    const isManagementOrAdminDept = [1002, 1016].includes(userDeptId) || [1002, 1016].includes(empDeptId);

    const userDeptName = (this.currentUser?.dept_name || this.currentUser?.department_name || '').toLowerCase();
    const empDeptName = (empDetails?.dept_name || empDetails?.department_name || '').toLowerCase();
    const isDeptNameMatch = userDeptName.includes('manage') || userDeptName.includes('admin') ||
                            empDeptName.includes('manage') || empDeptName.includes('admin');

    const menuPerm = this.menuId ? this.userAccessService.getPermissionForMenu(this.menuId) : null;
    const hasMenuFullAccess = !!(menuPerm?.is_fullaccess);

    return isFullAccessUser || isSuperUser || isSpecialEmp || isManagementOrAdminDept || isDeptNameMatch || hasMenuFullAccess;
  }

  ngOnInit(): void {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF?.company_name) {
      this.company_name = companyPDF.company_name;
    }
    if (!this.isSuperAccess && this.checkSuperAccess()) {
      this.isSuperAccess = true;
      this.filterForm.patchValue({
        sales_emp_id: '',
        sales_emp_name: ''
      });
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
    this.apiService.get('salesquotation/getDropdownData').pipe(takeUntil(this.destroy$)).subscribe({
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
  viewSalesQuotation(item: any): void {
    const docId = item.id || item.quotation_id;
    if (docId) {
      this.modalService.viewDocument('Sales Quotation', docId);
    }
  }

  downloadSingleExcel(item: any): void {
    const docId = item.id || item.quotation_id;
    if (!docId) {
      this.toastr.warning('Quotation ID not found', 'Warning');
      return;
    }
    this.loadingService.show();
    this.apiService.get('salesquotation/' + docId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: async (res: any) => {
          try {
            const modelData = res?.data || res;
            const prefix = item.quotation_no ? item.quotation_no.replace(/[\/\\]/g, '_') : 'salesquotation';
            await this.iconButtonService.excelRecordSalesQuotation(modelData, prefix);
            this.toastr.success('Sales Quotation Excel downloaded successfully', 'Success');
          } catch (err) {
            console.error('Error generating Excel:', err);
            this.toastr.error('Failed to generate Excel file', 'Error');
          } finally {
            this.loadingService.hide();
          }
        },
        error: (err: any) => {
          console.error('Error fetching quotation details:', err);
          this.toastr.error('Failed to fetch quotation details', 'Error');
          this.loadingService.hide();
        }
      });
  }

  viewCustomer(item: any): void {
    if (item?.customer_id) {
      this.modalService.viewDocument('Customer', item.customer_id);
    }
  }

  // ── Total Row Calculations ──────────────────────────────────────────────
  get totalQuantity(): number {
    return this.dataList.reduce((acc, item) => acc + (parseFloat(item.total_quantity) || 0), 0);
  }

  get totalMrpPrice(): number {
    return this.dataList.reduce((acc, item) => acc + (parseFloat(item.mrp_price) || 0), 0);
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
      status: 'All',
      type: 'All',
      customer_id: '',
      customer_name: '',
      company_id: '',
      branch_id: '',
      sales_emp_id: initialEmpId,
      sales_emp_name: initialEmpName,
      search: ''
    });
    this.dateError = '';
    this.applyFilters();
  }

  // ── Load Data ──────────────────────────────────────────────────────────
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
      status: f.status || 'All',
      type: f.type || 'All',
      customer_id: f.customer_id || null,
      company_id: f.company_id || null,
      branch_id: this.isSuperAccess ? (f.branch_id || null) : null,
      sales_emp_id: this.isSuperAccess ? (f.sales_emp_id || null) : (this.currentUserEmpId || null),
      search: f.search ? f.search.trim() : null
    };

    this.apiService.post('reports/getSalesQuotationBranchReport', payload)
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
            this.toastr.info('No sales quotations found for the selected criteria', 'Info');
          } else {
            this.toastr.success(`Found ${this.dataList.length} records`, 'Success');
          }
          this.isLoading = false;
          this.loadingService.hide();
        },
        error: (error: any) => {
          console.error('HTTP Error:', error);
          this.toastr.error('Failed to load sales quotation branch report. Please try again.', 'Error');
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

      const worksheet = workbook.addWorksheet('Sales Quotation Branch Report', {
        views: [{ state: 'frozen', xSplit: 0, ySplit: 5, showGridLines: true }]
      });

      // Styling tokens
      const brandHeaderFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1E40AF' }
      };

      const tableHeaderFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF2563EB' }
      };

      const zebraFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF8FAFC' }
      };

      const totalRowFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFE2E8F0' }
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
      const titleRow = worksheet.addRow([`${this.company_name.toUpperCase()} - SALES QUOTATION BRANCH REPORT (DOCUMENT WISE)`]);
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
      const typeText = `Type: ${f.type || 'All'}`;
      const empText = f.sales_emp_name ? `Sales Employee: ${f.sales_emp_name}` : (this.isSuperAccess ? 'Sales Employee: All' : `Sales Employee: ${this.currentUser?.name || ''}`);
      const subtitle = `${dateRangeText}  |  ${statusText}  |  ${typeText}  |  ${empText}  |  Total Quotations: ${this.dataList.length}`;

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
      const filename = `SalesQuotationBranchReport_${new Date().toISOString().slice(0, 10)}.xlsx`;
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
      const doc = new jsPDF('l', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();
      const f = this.filterForm.value;

      let startY = 15;
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text(`${this.company_name} - SALES QUOTATION BRANCH REPORT`, pageWidth / 2, startY, { align: 'center' });

      startY += 7;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      const subtitle = `Period: ${this.formatDate(f.startDate)} to ${this.formatDate(f.endDate)} | Status: ${f.status} | Total Records: ${this.dataList.length}`;
      doc.text(subtitle, pageWidth / 2, startY, { align: 'center' });

      startY += 8;

      const pdfHeaders = [
        'S.No', 'Quotation No', 'Date', 'Customer', 'Sales Employee',
        'Branch', 'Total Qty', 'MRP Price', 'Discount %', 'Discount', 'Gross Amount', 'Freight', 'Tax', 'Total', 'Due Date', 'Status'
      ];

      const pdfRows = this.dataList.map((item, idx) => [
        idx + 1,
        item.quotation_no || '',
        this.formatDate(item.quotation_date),
        item.customer_name || '',
        item.sales_employee_name || '',
        item.branch_name || '',
        parseFloat(item.total_quantity || 0).toFixed(2),
        parseFloat(item.mrp_price || 0).toFixed(2),
        parseFloat(item.discount_percent || 0).toFixed(2),
        parseFloat(item.discount || 0).toFixed(2),
        parseFloat(item.gross_amount || 0).toFixed(2),
        parseFloat(item.freight || 0).toFixed(2),
        parseFloat(item.tax || item.tax_amount || 0).toFixed(2),
        parseFloat(item.total || item.grand_total || 0).toFixed(2),
        this.formatDate(item.due_date),
        item.order_status || ''
      ]);

      const totalQty = this.dataList.reduce((acc, i) => acc + (parseFloat(i.total_quantity) || 0), 0).toFixed(2);
      const totalMrp = this.dataList.reduce((acc, i) => acc + (parseFloat(i.mrp_price) || 0), 0).toFixed(2);
      const totalDiscount = this.dataList.reduce((acc, i) => acc + (parseFloat(i.discount) || 0), 0).toFixed(2);
      const totalGross = this.dataList.reduce((acc, i) => acc + (parseFloat(i.gross_amount) || 0), 0).toFixed(2);
      const totalFreight = this.dataList.reduce((acc, i) => acc + (parseFloat(i.freight) || 0), 0).toFixed(2);
      const totalTax = this.dataList.reduce((acc, i) => acc + (parseFloat(i.tax || i.tax_amount) || 0), 0).toFixed(2);
      const totalGrand = this.dataList.reduce((acc, i) => acc + (parseFloat(i.total || i.grand_total) || 0), 0).toFixed(2);

      const footRow = [
        'Total', '', '', '', '', '',
        totalQty, totalMrp, '', totalDiscount, totalGross, totalFreight, totalTax, totalGrand, '', ''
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

      doc.save(`SalesQuotationBranchReport_${new Date().toISOString().slice(0, 10)}.pdf`);
      this.toastr.success('PDF exported successfully!', 'Success');
    } catch (err) {
      console.error('PDF Error:', err);
      this.toastr.error('Failed to export PDF', 'Error');
    }
  }

  // ── Print Preview ───────────────────────────────────────────────────────
  printPreview(): void {
    const section = document.getElementById('salesQuotationBranchTable');
    if (section) {
      const printWindow = window.open('', '', 'height=700,width=1000');
      if (printWindow) {
        printWindow.document.write('<html><head><title>Sales Quotation Branch Report</title>');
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
        printWindow.document.write(`<h3>${this.company_name} - SALES QUOTATION BRANCH REPORT</h3>`);
        const f = this.filterForm.value;
        printWindow.document.write(`<p>Period: ${this.formatDate(f.startDate)} to ${this.formatDate(f.endDate)} | Total Quotations: ${this.dataList.length}</p>`);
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
