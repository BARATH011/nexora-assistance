import { Component, OnInit, Input, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { FindwhseComponent } from 'src/app/masters/warehouses/findwhse/findwhse.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-stock-in-out-branch-report',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, SharedModule],
  templateUrl: './stock-in-out-branch-report.component.html',
  styleUrl: './stock-in-out-branch-report.component.scss'
})
export class StockInOutBranchReportComponent implements OnInit, OnDestroy {

  imageUrl: any = "../../assets/images/haima_header.png";
  company_name: string = 'HAIMA EQUIPMENTS';
  item_list: any = [];
  model: any = {
    startDate: '',
    endDate: '',
    item_group_id: '',
    warehouse_id: 'All',
    item_id: null
  };

  // Destroy subject for cleanup
  private destroy$ = new Subject<void>();

  // Warehouse filter & restriction properties matching closing-stock-branch-report
  isWarehouseLocked: boolean = false;
  allowedWarehouses: any[] = [];
  assignedWarehouseIds: string = '';
  showWarehouseDropdown = false;
  warehouse: any = null;
  selectedWarehouses: any[] = [];
  dropdown_warehouse_list: any[] = [];

  rowBtnConfig = [
    {
      name: 'View',
      class: 'btn-primary',
      icon: 'feather icon-eye',
      onclick: (item: any) => this.viewDocument(item)
    }
  ];

  tableHeaders = [
    // { key: 's_no', display: 'S.No' },
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'document_number_formatted', display: 'Document No' },
    { key: 'customer_vendor', display: 'Customer / Vendor' },
    { key: 'item_code', display: 'Item Code' },
    { key: 'item_name', display: 'Item Name' },
    { key: 'item_group', display: 'Item Group' },
    { key: 'warehouse', display: 'Warehouse' },
    { key: 'opening_stock', display: 'Opening Stock', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'in_qty', display: 'In Qty', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'out_qty', display: 'Out Qty', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'closing_stock', display: 'Closing Stock', format: 'indianCurrency', decimalPlaces: 0 },
  ];

  options = {
    excel: true,
    title: 'Stock In/Out Branch Report',
    is_grandTotal: false,
    buttonAlign: 'left'
  };
  dataList: any = [];
  public userPermissions: any = {};
  enableFlg: number = 0;
  isLoading: boolean = false;
  items: any;
  filterForm: FormGroup;
  current_date = new Date();
  selectedYear: number;
  monthyear: any = '';
  dateError: string = '';
  startDate: any;
  endDate: any;
  item_details: any;
  warehouse_list: any = [];
  item_groups_list: any = [];
  showHelp = false;

  reportNotes: string[] = [
    'Each row is one stock movement (one document line) for one item in one warehouse. This is a transaction-wise report, not a summary.',
    'Opening Stock and Closing Stock on a row are the balance before and after that single transaction, not for the whole period. To see the period position, take the Opening Stock of the first row and the Closing Stock of the last row for an item and warehouse.',
    'Example: Opening Stock 100 + In Qty 20 - Out Qty 0 = Closing Stock 120.',
    'Only movements dated between the Start Date and End Date are shown. Entries with no quantity movement are left out.',
    'Item, Item Group and Warehouse filters narrow the list. If you are assigned to specific warehouses, only those warehouses are shown.',
    'Only items enabled for listing are included. Rows are sorted by Item Code, then in the order the entries were posted.',
    'Rows are listed in the order the entries were posted in the system. If a document was entered later with an earlier date, it may appear out of date order, but the Opening and Closing balances always follow the posting order.'
  ];

  columnGuide = [
    {
      column: 'Item Group',
      source: 'Item master',
      explanation: 'The group or category the item belongs to, as set in the item master.'
    },
    {
      column: 'Item Code',
      source: 'Item master',
      explanation: 'The unique code of the item.'
    },
    {
      column: 'Item Name',
      source: 'Item master',
      explanation: 'The name of the item.'
    },
    {
      column: 'Warehouse',
      source: 'Warehouse master',
      explanation: 'The warehouse where this stock movement happened. Each row belongs to one item in one warehouse.'
    },
    {
      column: 'Opening Stock',
      source: 'Calculated',
      explanation: 'Stock available in that warehouse just before this transaction. Calculated as Closing Stock - In Qty + Out Qty.'
    },
    {
      column: 'In Qty',
      source: 'Stock ledger',
      explanation: 'Quantity that came into the warehouse in this transaction. Counted only for Purchase Receipt, Material Receipt, Opening Stock Balance, Material Transfer (receiving warehouse) and Sales Credit (customer returns). For every other document type it is 0.'
    },
    {
      column: 'Out Qty',
      source: 'Stock ledger',
      explanation: 'Quantity that went out of the warehouse in this transaction. Counted only for Sales Delivery, Sales Invoice, Material Issue, Material Transfer (sending warehouse) and Purchase Credit Memo (returns to vendor). For every other document type it is 0.'
    },
    {
      column: 'Closing Stock',
      source: 'Stock ledger',
      explanation: 'Stock available in that warehouse immediately after this transaction, as recorded when the document was posted. It equals Opening Stock + In Qty - Out Qty.'
    },
    {
      column: 'Customer / Vendor',
      source: 'The document',
      explanation: 'The party name on the document: vendor for Purchase Receipt and Material Issue, customer for Sales Delivery and Sales Invoice, and the transfer name for Material Transfer. Shows "Opening Balance" for opening stock entries. Blank for other document types.'
    },
    {
      column: 'Document No',
      source: 'The document',
      explanation: 'Document number with a prefix showing its type: PR (Purchase Receipt), SD (Sales Delivery), SI (Sales Invoice), MI (Material Issue), MT (Material Transfer), MR (Material Receipt), OSB (Opening Stock Balance).'
    },
    {
      column: 'Document Type',
      source: 'Stock ledger',
      explanation: 'The kind of transaction that moved the stock, for example purchase receipt, sales delivery or material transfer.'
    },
    {
      column: 'Document Date',
      source: 'Stock ledger',
      explanation: 'The posting date of the document. The Start Date and End Date filters are applied on this date.'
    }
  ];

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  companyPDF: any;

  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private mService: NgbModal,
    private modalService: ModalService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private tabService: TabService,
  ) {
    let companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
      this.company_name = companyPDF.company_name || 'HAIMA EQUIPMENTS';
    }
    this.startDate = this.apiService.getPrevMonth();
    this.endDate = this.current_date.toISOString().slice(0, 10);

    // Create the filterForm
    this.filterForm = this.fb.group({
      search: [''],
      startDate: [this.startDate],
      endDate: [this.endDate],
      warehouse_id: ['All'],
      item_group_id: [''],
      item_id: [null],
      status: ['All']
    });
  }

  ngOnInit(): void {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF?.company_name) {
      this.company_name = companyPDF.company_name;
    }
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = (this.userPermissions?.title || 'Stock In/Out Branch Report') + "";

    // Immediately lock warehouse if already assigned to employee in localStorage
    this.initWarehouseFromLocalStorage();

    // Load dropdown data to resolve warehouse display names
    this.getDropdownData();

    // Refresh employee record from backend (handles any recent updates to employee warehouse assignments)
    this.setDefaultWarehouseFromLoggedInUser();
  }

  initWarehouseFromLocalStorage(): void {
    const empDetailsStr = localStorage.getItem('empDetails');
    const userStr = localStorage.getItem('currentUser');
    let warehouseIdCsv: string = '';

    if (empDetailsStr) {
      try {
        const emp = JSON.parse(empDetailsStr);
        if (emp?.warehouse_id) {
          warehouseIdCsv = String(emp.warehouse_id).trim();
        }
      } catch (e) { }
    }

    if (!warehouseIdCsv && userStr) {
      try {
        const u = JSON.parse(userStr);
        if (u?.empDetails?.warehouse_id) {
          warehouseIdCsv = String(u.empDetails.warehouse_id).trim();
        }
      } catch (e) { }
    }

    if (warehouseIdCsv && warehouseIdCsv !== 'All') {
      this.filterForm.patchValue({ warehouse_id: warehouseIdCsv });
      this.assignedWarehouseIds = warehouseIdCsv;
      this.isWarehouseLocked = true;
    }
  }

  resolveWarehouseNames(): void {
    const currentWhId = this.filterForm.get('warehouse_id')?.value;
    if (!currentWhId || currentWhId === 'All') {
      return;
    }

    const combined = [
      ...(Array.isArray(this.warehouse_list) ? this.warehouse_list : []),
      ...(Array.isArray(this.dropdown_warehouse_list) ? this.dropdown_warehouse_list : [])
    ];

    if (combined.length > 0) {
      const toIds = (v: any) => String(v).split(',').map((x: string) => x.trim()).filter(Boolean);
      const currentIds = toIds(currentWhId);
      // Restricted employee: always resolve from the assigned list, not from the narrowed selection
      const assignedIds = (this.isWarehouseLocked && this.assignedWarehouseIds)
        ? toIds(this.assignedWarehouseIds)
        : currentIds;

      const uniqueMap = new Map<string, any>();
      for (const w of combined) {
        if (w && w.id !== undefined && w.id !== null && assignedIds.includes(String(w.id))) {
          if (!uniqueMap.has(String(w.id))) {
            uniqueMap.set(String(w.id), w);
          }
        }
      }

      if (uniqueMap.size > 0) {
        const all = Array.from(uniqueMap.values());
        if (this.isWarehouseLocked) {
          this.allowedWarehouses = all;
        }
        this.selectedWarehouses = all.filter((w: any) => currentIds.includes(String(w.id)));
      }
    }
  }

  setDefaultWarehouseFromLoggedInUser(): void {
    const userStr = localStorage.getItem('currentUser');
    const empDetailsStr = localStorage.getItem('empDetails');
    let employeeId: any = null;

    if (empDetailsStr) {
      try {
        const empDetails = JSON.parse(empDetailsStr);
        employeeId = empDetails?.id;
      } catch (e) { }
    }

    if (!employeeId && userStr) {
      try {
        const loggedInUser = JSON.parse(userStr);
        employeeId = loggedInUser?.empDetails?.id || loggedInUser?.data?.user?.emp_id;
      } catch (e) { }
    }

    if (!employeeId) {
      this.applyFilters(this.filterForm);
      return;
    }

    // Fetch the employee's fresh record from backend
    this.apiService.get('employees/' + employeeId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const employee = res?.data || res;
          const warehouseIdCsv = employee?.warehouse_id || '';

          if (warehouseIdCsv && warehouseIdCsv !== 'All') {
            const trimmed = String(warehouseIdCsv).trim();
            this.filterForm.patchValue({ warehouse_id: trimmed });
            this.assignedWarehouseIds = trimmed;
            this.isWarehouseLocked = true;

            // Resolve names using employees/getDropdownData like closing stock branch report
            this.apiService.get('employees/getDropdownData')
              .pipe(takeUntil(this.destroy$))
              .subscribe({
                next: (dropdownRes: any) => {
                  this.dropdown_warehouse_list = dropdownRes?.data?.warehouse_list || [];
                  this.resolveWarehouseNames();
                  this.applyFilters(this.filterForm);
                },
                error: () => {
                  this.resolveWarehouseNames();
                  this.applyFilters(this.filterForm);
                }
              });
            return;
          } else {
            this.isWarehouseLocked = false;
          }

          this.applyFilters(this.filterForm);
        },
        error: () => {
          this.resolveWarehouseNames();
          this.applyFilters(this.filterForm);
        }
      });
  }

  getWarehouseDisplayNames(): string {
    if (this.selectedWarehouses && this.selectedWarehouses.length > 0) {
      return this.selectedWarehouses
        .map((w: any) => w.warehouse_name || w.name || w.warehouse_code || w.code || '')
        .filter(Boolean)
        .join(', ');
    }
    if (this.warehouse) {
      return this.warehouse.warehouse_name || this.warehouse.name || this.warehouse.warehouse_code || this.warehouse.code || '';
    }
    return '';
  }

  isWarehouseSelected(w: any): boolean {
    return this.selectedWarehouses.some((s: any) => String(s.id) === String(w.id));
  }

  toggleWarehouse(w: any): void {
    if (this.isWarehouseSelected(w)) {
      if (this.selectedWarehouses.length === 1) return; // keep at least one
      this.selectedWarehouses = this.selectedWarehouses.filter((s: any) => String(s.id) !== String(w.id));
    } else {
      this.selectedWarehouses = [...this.selectedWarehouses, w];
    }
    this.syncWarehouseFilter();
  }

  selectAllAllowedWarehouses(): void {
    this.selectedWarehouses = [...this.allowedWarehouses];
    this.syncWarehouseFilter();
  }

  syncWarehouseFilter(): void {
    const csv = this.selectedWarehouses.map((w: any) => w.id).join(',');
    this.filterForm.patchValue({ warehouse_id: csv });
  }

  clearWarehouse(): void {
    if (this.isWarehouseLocked) {
      return;
    }
    this.filterForm.patchValue({ warehouse_id: 'All' });
    this.warehouse = null;
    this.selectedWarehouses = [];
    this.applyFilters(this.filterForm);
  }

  onItemGroupChange(item_group_id: any) {
    console.log('Item Group changed to:', item_group_id);
  }

  clearItem(): void {
    this.items = null;
    this.filterForm.patchValue({
      item_id: null
    });
  }

  changeItems(item_no?: any) {
    if (!item_no || item_no === '') {
      this.clearItem();
    }
  }

  getDropdownData() {
    this.loadingService.show();
    this.apiService.get('common/getDropdownData')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data: any) => {
          this.warehouse_list = data.data?.warehouse_list || [];
          this.item_groups_list = data.data?.item_groups_list || [];
          this.resolveWarehouseNames();
          this.loadingService.hide();
        },
        error: (error: any) => {
          console.error('Error fetching dropdown data:', error);
          this.loadingService.hide();
        }
      });

    this.apiService.get('employees/getDropdownData')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (dropdownRes: any) => {
          this.dropdown_warehouse_list = dropdownRes?.data?.warehouse_list || [];
          this.resolveWarehouseNames();
        },
        error: () => { }
      });
  }

  validateDates() {
    const startDate = new Date(this.model.startDate);
    const endDate = new Date(this.model.endDate);
    this.dateError = '';

    if (endDate < startDate) {
      this.dateError = 'To Date must be greater than or equal to the From date.';
      return;
    }

    if (this.model.endDate && endDate < startDate) {
      this.dateError = 'To Date must be greater than or equal to the From date.';
    }
  }

  applyFilters(filterForm: FormGroup): void {
    const filters = filterForm.getRawValue ? filterForm.getRawValue() : filterForm.value;
    this.isLoading = true;
    this.loadingService.show();
    this.apiService.post('reports/stocks-in-out-branch-report', filters)
      .pipe(takeUntil(this.destroy$))
      .subscribe(
        data => {
          this.enableFlg = 1;
          this.dataList = data.data || [];
          this.item_details = data.items;
          this.isLoading = false;
          this.loadingService.hide();
        },
        error => {
          this.isLoading = false;
          console.error('Error applying filters:', error);
          this.loadingService.hide();
        }
      );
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

  async exportToExcel(): Promise<void> {
    if (!this.dataList || this.dataList.length === 0) {
      alert('No data to export. Please apply filters first.');
      return;
    }

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Stock In Out Branch Report');

    const filters = this.filterForm.getRawValue ? this.filterForm.getRawValue() : this.filterForm.value;
    const fromDate = this.formatDateForExcel(filters.startDate || this.startDate);
    const toDate = this.formatDateForExcel(filters.endDate || this.endDate);
    const reportName = `Stock_In_Out_Branch_Report_${fromDate}_to_${toDate}`;
    const totalCols = this.tableHeaders.length;

    // Row 1: Title Banner
    const titleRow = worksheet.addRow(['DOCUMENT DATE WISE - STOCK IN / OUT BRANCH REPORT']);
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
      opening_stock: 0,
      in_qty: 0,
      out_qty: 0,
      closing_stock: 0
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

      const rowData = this.tableHeaders.map((h) => {
        const val = item[h.key];
        if (h.format === 'dateFormat') {
          return val ? this.formatDate(val) : '';
        }
        if (h.format === 'indianCurrency') {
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
        } else if (h?.format === 'indianCurrency') {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          cell.numFmt = '#,##0.000';
        } else {
          cell.alignment = {
            horizontal: colNumber === 1 ? 'center' : 'left',
            vertical: 'middle',
          };
        }
      });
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
    const tableElem = document.getElementById('stockBranchTable');
    if (!tableElem) return;
    const printContents = tableElem.outerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload();
  }

  printPreview(): void {
    const section = document.getElementById('printSectionBranch');
    const imageUrl = this.imageUrl;

    if (section) {
      section.classList.remove('hide');

      const printWindow = window.open('', '', 'height=600,width=800');
      if (!printWindow) return;

      const clonedSection = section.cloneNode(true) as HTMLElement;
      const image = new Image();
      image.src = imageUrl;
      image.alt = 'Header Image';
      image.className = 'header-image';
      image.onload = () => {
        printWindow.document.write('<html><head><title>Print Preview</title>');
        printWindow.document.write(`<style>
          body { font-family: Arial, sans-serif; }
          .report-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            border: 1px solid #000!important;
          }
          .report-table th,
          .report-table td {
            text-align: center;
            padding: 8px;
            border: 1px solid #000!important;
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

  async exportToPDF(): Promise<void> {
    let filteredData = this.dataList.map((item: any) => {
      const row: any = {};
      this.tableHeaders.forEach(header => {
        const keys = header.key.split('.');
        row[header.display] = keys.reduce((acc: any, key: string) => acc && acc[key], item);
      });
      return row;
    });

    filteredData = filteredData.map((row: any) => ({
      ...row,
      'In Qty': this.formatNumber(row['In Qty']),
      'Out Qty': this.formatNumber(row['Out Qty']),
    }));

    let filename = 'StocksInOutBranch_' + (this.model?.startDate || this.startDate) + '.pdf';
    let title = 'Stocks In/Out Branch (' + this.formatDate(this.startDate) + ' - ' + this.formatDate(this.endDate) + ') - Reports';

    const doc = new jsPDF('l', 'mm', 'a4');
    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageWidth = pageWidth;
    const imageHeight = 40;

    doc.addImage(headerImage, 'PNG', 0, 0, imageWidth, imageHeight);

    let startY = imageHeight + 10;

    doc.setFontSize(14);
    doc.text(title, 10, startY);
    startY = startY + 5;

    const tableColumns = this.tableHeaders.map(header => header.display);
    const tableRows = filteredData.map((row: any) => Object.values(row));

    const columnStyles: any = {};
    for (let i = 0; i < tableColumns.length; i++) {
      columnStyles[i] = { cellWidth: 'wrap' };
    }

    const totals: any[] = [];
    this.tableHeaders.forEach((header, index) => {
      if (['in_qty', 'out_qty'].includes(header.key)) {
        const sum = this.dataList.reduce((acc: number, item: any) => acc + (Number(item[header.key]) || 0), 0);
        totals[index] = this.formatNumber(sum);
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

  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    };
    return date.toLocaleDateString('en-US', options);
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

  openAddModal(type: string, index: any = ''): void {
    if (type === 'warehouse' && this.isWarehouseLocked) {
      return;
    }

    let modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type === 'items') {
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 1;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        const selected = Array.isArray(item) ? item[0] : item;
        if (selected) {
          const item_id = selected.id || selected.item_id;
          this.filterForm.patchValue({
            item_id: item_id
          });
          this.items = selected;
        }
        modalRef.close();
      });
    } else if (type === 'warehouse') {
      modalRef = this.mService.open(FindwhseComponent, modalOptions);
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (item) {
          this.filterForm.patchValue({ warehouse_id: item.id });
          this.warehouse = item;
          this.selectedWarehouses = [item];
        }
        modalRef.close();
      });
    }
  }

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
    }
    return '';
  }

  viewDocument(item: any) {
    this.modalService.viewDocument('Items', item.item_id || item.id);
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
