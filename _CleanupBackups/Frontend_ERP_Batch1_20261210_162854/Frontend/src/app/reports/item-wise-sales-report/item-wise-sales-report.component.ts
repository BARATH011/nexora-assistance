import { Component, OnInit, OnDestroy, Input } from '@angular/core';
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
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';

@Component({
  selector: 'app-item-wise-sales-report',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, SharedModule],
  templateUrl: './item-wise-sales-report.component.html',
  styleUrl: './item-wise-sales-report.component.scss'
})
export class ItemWiseSalesReportComponent implements OnInit, OnDestroy {
  imageUrl: any = '../../assets/images/haima_header.png';
  private destroy$ = new Subject<void>();

  dataList: any[] = [];
  filteredData: any[] = [];
  pagedData: any[] = [];

  public userPermissions: any = {};
  @Input() title: string = 'Item Wise Sales Report';
  @Input() menuId: any;
  @Input() itemId: any;
  @Input() tabId: any;
  @Input() state: any;
  enableFlg: boolean = false;
  isLoading: boolean = false;
  showHelp: boolean = false;

  filterForm: FormGroup;
  fromDate: string = '';
  toDate: string = '';
  item_groups_list: any[] = [];
  selectedItem: any = null;

  searchTerm: string = '';
  sortBy: string = 'item_no';
  sortDirection: 'asc' | 'desc' = 'asc';

  currentPage: number = 1;
  itemsPerPage: number = 50;
  itemsPerPageOptions: number[] = [10, 25, 50, 100];
  pageSize: number = 50;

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

  monthsList = [
    { key: 'All', name: 'All Months', purQtyKey: '', purValKey: '', salQtyKey: '', salValKey: '' },
    { key: '4', name: 'April', purQtyKey: 'apr_purchase_qty', purValKey: 'apr_purchase_val', salQtyKey: 'apr_sales_qty', salValKey: 'apr_sales_val' },
    { key: '5', name: 'May', purQtyKey: 'may_purchase_qty', purValKey: 'may_purchase_val', salQtyKey: 'may_sales_qty', salValKey: 'may_sales_val' },
    { key: '6', name: 'June', purQtyKey: 'jun_purchase_qty', purValKey: 'jun_purchase_val', salQtyKey: 'jun_sales_qty', salValKey: 'jun_sales_val' },
    { key: '7', name: 'July', purQtyKey: 'jul_purchase_qty', purValKey: 'jul_purchase_val', salQtyKey: 'jul_sales_qty', salValKey: 'jul_sales_val' },
    { key: '8', name: 'August', purQtyKey: 'aug_purchase_qty', purValKey: 'aug_purchase_val', salQtyKey: 'aug_sales_qty', salValKey: 'aug_sales_val' },
    { key: '9', name: 'September', purQtyKey: 'sep_purchase_qty', purValKey: 'sep_purchase_val', salQtyKey: 'sep_sales_qty', salValKey: 'sep_sales_val' },
    { key: '10', name: 'October', purQtyKey: 'oct_purchase_qty', purValKey: 'oct_purchase_val', salQtyKey: 'oct_sales_qty', salValKey: 'oct_sales_val' },
    { key: '11', name: 'November', purQtyKey: 'nov_purchase_qty', purValKey: 'nov_purchase_val', salQtyKey: 'nov_sales_qty', salValKey: 'nov_sales_val' },
    { key: '12', name: 'December', purQtyKey: 'dec_purchase_qty', purValKey: 'dec_purchase_val', salQtyKey: 'dec_sales_qty', salValKey: 'dec_sales_val' },
    { key: '1', name: 'January', purQtyKey: 'jan_purchase_qty', purValKey: 'jan_purchase_val', salQtyKey: 'jan_sales_qty', salValKey: 'jan_sales_val' },
    { key: '2', name: 'February', purQtyKey: 'feb_purchase_qty', purValKey: 'feb_purchase_val', salQtyKey: 'feb_sales_qty', salValKey: 'feb_sales_val' },
    { key: '3', name: 'March', purQtyKey: 'mar_purchase_qty', purValKey: 'mar_purchase_val', salQtyKey: 'mar_sales_qty', salValKey: 'mar_sales_val' }
  ];

  visibleMonths: any[] = [];
  grandTotals: any = {};

  reportNotes: string[] = [
    'This report displays item-wise stock opening balances, monthly purchase and sales transactions across the financial year (April through March), and closing balances.',
    'Purchase Quantity and Value are calculated from Purchase Receipts (positive) and Purchase Credit Memos (negative), grouped by document date (Receipt Date / Credit Memo Date).',
    'Sales Quantity and Value are calculated from Sales Deliveries (positive) and Sales Credit Memos (negative), grouped by document date (Delivery Date / Credit Memo Date).',
    'All values are item line amounts after discount and exclude tax and freight, so they will not match invoice-based reports such as the Employee Monthly Sales Report, which includes tax and freight.',
    'All quantity columns strictly display whole integer figures without decimal places.',
    'Opening Stock represents the cumulative available stock balance and valuation prior to the selected From Date.',
    'Use the Individual Month Filter to switch between viewing all 12 financial year months or drilling down into an individual month.',
    'Use Export to Excel, Print, or PDF to download formatted reports.'
  ];

  columnGuide = [
    { column: 'S.No', source: 'System generated', explanation: 'Sequential line serial number.' },
    { column: 'Item No', source: 'Items master', explanation: 'Unique item code / product identification number.' },
    { column: 'Item Name', source: 'Items master', explanation: 'Full description and item name.' },
    { column: 'Item Group', source: 'Item groups master', explanation: 'Category or product classification.' },
    { column: 'Opening Stock', source: 'Stock ledger (prior to From Date)', explanation: 'Physical stock available prior to the period start (integer, no decimals).' },
    { column: 'Value', source: 'Stock ledger valuation', explanation: 'Valuation of opening inventory based on weighted average unit cost.' },
    { column: 'Purchase Qty & Value', source: 'Purchase Receipts & Credit Memos (by document date)', explanation: 'Net received quantity (Receipts minus Credit Memos) and value during that month, based on Receipt Date / Credit Memo Date. Value is the item line amount after discount, excluding tax and freight (quantity has 0 decimals).' },
    { column: 'Sales Qty & Value', source: 'Sales Deliveries & Credit Memos (by document date)', explanation: 'Net delivered quantity (Deliveries minus Credit Memos) and value during that month, based on Delivery Date / Credit Memo Date. Value is the item line amount after discount, excluding tax and freight (quantity has 0 decimals).' },
    { column: 'Total Purchase / Sales', source: 'Calculated period sums', explanation: 'Cumulative purchases and sales achieved across the filtered period.' },
    { column: 'Closing Stock & Value', source: 'Calculated ending balance', explanation: 'Opening Stock + Total Purchases - Total Sales (and total ending valuation).' }
  ];

  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private tabService: TabService,
    private modalService: NgbModal
  ) {
    const companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF && companyPDF.pdf_header) {
      this.imageUrl = companyPDF.pdf_header;
    }

    this.initDefaultDates();

    this.filterForm = this.fb.group({
      fromDate: [this.fromDate],
      toDate: [this.toDate],
      item_id: ['All'],
      item_no: [''],
      item_name: [''],
      item_group_id: ['All'],
      month: ['All']
    });

    this.visibleMonths = this.monthsList.filter(m => m.key !== 'All');
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title || 'Item Wise Sales Report';
    this.getDropdownData();
    this.applyFilters();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  initDefaultDates(): void {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    const startFY = currentMonth >= 4 ? currentYear : currentYear - 1;
    this.fromDate = `${startFY}-04-01`;
    this.toDate = `${startFY + 1}-03-31`;
  }

  getDropdownData(): void {
    this.apiService.get('common/getDropdownData')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const d = res.data;
          this.item_groups_list = d?.item_groups_list || [];
        },
        error: (err: any) => {
          console.error('Error fetching dropdown data:', err);
        }
      });
  }

  openItemModal(): void {
    const modalOptions: NgbModalOptions = {
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.modalService.open(FinditemComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    modalRef.componentInstance.method = 'Single';
    modalRef.componentInstance.selectedWarehouse
      .pipe(takeUntil(this.destroy$))
      .subscribe((item: any) => {
        const selected = Array.isArray(item) ? item[0] : item;
        if (selected) {
          this.selectedItem = selected;
          this.filterForm.patchValue({
            item_id: selected.id || selected.item_id,
            item_no: selected.item_no || selected.item_code,
            item_name: selected.name || selected.item_name
          });
        }
        modalRef.close();
      });
  }

  clearItem(): void {
    this.selectedItem = null;
    this.filterForm.patchValue({
      item_id: 'All',
      item_no: '',
      item_name: ''
    });
  }

  onMonthChange(): void {
    const selectedMonth = this.filterForm.value.month;
    if (!selectedMonth || selectedMonth === 'All') {
      this.visibleMonths = this.monthsList.filter(m => m.key !== 'All');
    } else {
      this.visibleMonths = this.monthsList.filter(m => m.key === selectedMonth);
    }
    this.calculateGrandTotals();
  }

  applyFilters(): void {
    const val = this.filterForm.value;
    const payload: any = {
      fromDate: val.fromDate,
      toDate: val.toDate,
      item_id: val.item_id !== 'All' ? val.item_id : null,
      item_no: val.item_no ? val.item_no.trim() : null,
      item_group_id: val.item_group_id !== 'All' ? val.item_group_id : null,
      month: val.month
    };

    this.isLoading = true;
    this.loadingService.show();

    this.apiService.post('reports/item-wise-sales-report', payload)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          this.isLoading = false;
          this.loadingService.hide();
          this.dataList = res.data || [];
          this.onMonthChange();
          this.applySearchFilter();
          this.enableFlg = true;
        },
        error: (err: any) => {
          this.isLoading = false;
          this.loadingService.hide();
          console.error('Error fetching Item Wise Sales Report:', err);
        }
      });
  }

  resetFilters(): void {
    this.initDefaultDates();
    this.selectedItem = null;
    this.filterForm.reset({
      fromDate: this.fromDate,
      toDate: this.toDate,
      item_id: 'All',
      item_no: '',
      item_name: '',
      item_group_id: 'All',
      month: 'All'
    });
    this.visibleMonths = this.monthsList.filter(m => m.key !== 'All');
    this.applyFilters();
  }

  applySearchFilter(): void {
    if (!this.searchTerm || this.searchTerm.trim() === '') {
      this.filteredData = [...this.dataList];
    } else {
      const term = this.searchTerm.toLowerCase().trim();
      this.filteredData = this.dataList.filter((item: any) =>
        (item.item_no && String(item.item_no).toLowerCase().includes(term)) ||
        (item.item_name && String(item.item_name).toLowerCase().includes(term)) ||
        (item.item_group && String(item.item_group).toLowerCase().includes(term))
      );
    }
    this.calculateGrandTotals();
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

    this.filteredData.sort((a: any, b: any) => {
      let aVal = a[key];
      let bVal = b[key];

      if (aVal === undefined || aVal === null) aVal = '';
      if (bVal === undefined || bVal === null) bVal = '';

      if (typeof aVal === 'number' || (!isNaN(Number(aVal)) && !isNaN(Number(bVal)) && aVal !== '' && bVal !== '')) {
        return this.sortDirection === 'asc' ? Number(aVal) - Number(bVal) : Number(bVal) - Number(aVal);
      }

      return this.sortDirection === 'asc'
        ? String(aVal).localeCompare(String(bVal))
        : String(bVal).localeCompare(String(aVal));
    });

    this.updatePagedData();
  }

  updatePagedData(): void {
    const start = (this.currentPage - 1) * this.itemsPerPage;
    const end = start + this.itemsPerPage;
    this.pagedData = this.filteredData.slice(start, end);
  }

  onItemsPerPageChange(): void {
    this.pageSize = this.itemsPerPage;
    this.currentPage = 1;
    this.updatePagedData();
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      this.updatePagedData();
    }
  }

  setPage(page: number): void {
    this.goToPage(page);
  }

  calculateGrandTotals(): void {
    const totals: any = {
      opening_stock: 0,
      opening_value: 0,
      total_purchase_qty: 0,
      total_purchase_val: 0,
      total_sales_qty: 0,
      total_sales_val: 0,
      closing_stock: 0,
      closing_value: 0
    };

    this.monthsList.forEach(m => {
      if (m.key !== 'All') {
        totals[m.purQtyKey] = 0;
        totals[m.purValKey] = 0;
        totals[m.salQtyKey] = 0;
        totals[m.salValKey] = 0;
      }
    });

    this.filteredData.forEach(item => {
      totals.opening_stock += Math.round(Number(item.opening_stock) || 0);
      totals.opening_value += Number(item.opening_value) || 0;

      this.visibleMonths.forEach(m => {
        totals[m.purQtyKey] += Math.round(Number(item[m.purQtyKey]) || 0);
        totals[m.purValKey] += Number(item[m.purValKey]) || 0;
        totals[m.salQtyKey] += Math.round(Number(item[m.salQtyKey]) || 0);
        totals[m.salValKey] += Number(item[m.salValKey]) || 0;
      });

      totals.total_purchase_qty += Math.round(Number(item.total_purchase_qty) || 0);
      totals.total_purchase_val += Number(item.total_purchase_val) || 0;
      totals.total_sales_qty += Math.round(Number(item.total_sales_qty) || 0);
      totals.total_sales_val += Number(item.total_sales_val) || 0;
      totals.closing_stock += Math.round(Number(item.closing_stock) || 0);
      totals.closing_value += Number(item.closing_value) || 0;
    });

    this.grandTotals = totals;
  }

  // Strictly integer display without decimals for all quantities
  formatQty(val: any): string {
    if (val === null || val === undefined || val === '') return '0';
    const num = Math.round(Number(val));
    if (isNaN(num)) return '0';
    return num.toLocaleString('en-IN');
  }

  // 2 decimal currency display for all values
  formatCurrency(val: any): string {
    if (val === null || val === undefined || val === '') return '0.00';
    const num = Number(val);
    if (isNaN(num)) return '0.00';
    return num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return String(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  // ── Excel Export ──
  async exportToExcel(): Promise<void> {
    if (!this.filteredData || this.filteredData.length === 0) {
      alert('No data to export. Please apply filters first.');
      return;
    }

    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Item Wise Sales Report');

      // Title Block
      worksheet.mergeCells('A1:L1');
      const titleCell = worksheet.getCell('A1');
      titleCell.value = this.title.toUpperCase();
      titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF1877F2' } };
      titleCell.alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(1).height = 25;

      const fDate = this.formatDate(this.filterForm.value.fromDate);
      const tDate = this.formatDate(this.filterForm.value.toDate);
      const mText = this.filterForm.value.month === 'All' ? 'All Months' : (this.visibleMonths[0]?.name || '');
      const igText = this.filterForm.value.item_group_id !== 'All'
        ? (this.item_groups_list.find(g => String(g.id) === String(this.filterForm.value.item_group_id))?.name || 'Selected Group')
        : 'All Item Groups';

      worksheet.mergeCells('A2:L2');
      const subCell = worksheet.getCell('A2');
      subCell.value = `Period: ${fDate} to ${tDate}  |  Month: ${mText}  |  Item Group: ${igText}`;
      subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF555555' } };
      subCell.alignment = { horizontal: 'left', vertical: 'middle' };
      worksheet.getRow(2).height = 18;

      // Two-tier Headers
      // Row 4: Top Level
      // Row 5: Sub Level
      const topHeaderRow = worksheet.getRow(4);
      const subHeaderRow = worksheet.getRow(5);
      topHeaderRow.height = 22;
      subHeaderRow.height = 20;

      let colIdx = 1;
      const staticCols = [
        { label: 'S.NO', width: 8 },
        { label: 'ITEM NO', width: 20 },
        { label: 'ITEM NAME', width: 32 },
        { label: 'ITEM GROUP', width: 20 },
        { label: 'OPENING STOCK', width: 16 },
        { label: 'VALUE', width: 16 }
      ];

      staticCols.forEach(sc => {
        worksheet.mergeCells(4, colIdx, 5, colIdx);
        const cell = worksheet.getCell(4, colIdx);
        cell.value = sc.label;
        colIdx++;
      });

      // Monthly Headers
      this.visibleMonths.forEach(m => {
        const startC = colIdx;
        const endC = colIdx + 3;
        worksheet.mergeCells(4, startC, 4, endC);
        worksheet.getCell(4, startC).value = m.name.toUpperCase();

        worksheet.getCell(5, startC).value = 'Purchase Qty';
        worksheet.getCell(5, startC + 1).value = 'Purchase Value';
        worksheet.getCell(5, startC + 2).value = 'Sales Qty';
        worksheet.getCell(5, startC + 3).value = 'Sales Value';
        colIdx += 4;
      });

      /* Commented out as of now: Period Totals & Closing Balance
      // Totals Header
      const totStart = colIdx;
      worksheet.mergeCells(4, totStart, 4, totStart + 3);
      worksheet.getCell(4, totStart).value = 'PERIOD TOTALS';
      worksheet.getCell(5, totStart).value = 'Total Purchase Qty';
      worksheet.getCell(5, totStart + 1).value = 'Total Purchase Value';
      worksheet.getCell(5, totStart + 2).value = 'Total Sales Qty';
      worksheet.getCell(5, totStart + 3).value = 'Total Sales Value';
      colIdx += 4;

      // Closing Header
      const clsStart = colIdx;
      worksheet.mergeCells(4, clsStart, 4, clsStart + 1);
      worksheet.getCell(4, clsStart).value = 'CLOSING BALANCE';
      worksheet.getCell(5, clsStart).value = 'Closing Stock';
      worksheet.getCell(5, clsStart + 1).value = 'Closing Value';
      colIdx += 2;
      */
      const totalColCount = colIdx - 1;

      // Styling Headers
      const headerFill: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1877F2' } };
      const subHeaderFill: ExcelJS.Fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1465CC' } };
      const whiteBorder: Partial<ExcelJS.Borders> = {
        top: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        bottom: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
        right: { style: 'thin', color: { argb: 'FFFFFFFF' } }
      };

      for (let c = 1; c <= totalColCount; c++) {
        const topCell = worksheet.getCell(4, c);
        topCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FFFFFFFF' } };
        topCell.fill = headerFill;
        topCell.border = whiteBorder;
        topCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };

        const subCellEl = worksheet.getCell(5, c);
        subCellEl.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
        subCellEl.fill = subHeaderFill;
        subCellEl.border = whiteBorder;
        subCellEl.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      }

      // Add Data Rows
      this.filteredData.forEach((item, idx) => {
        const rowVals: any[] = [
          idx + 1,
          item.item_no || '',
          item.item_name || '',
          item.item_group || '',
          Math.round(Number(item.opening_stock) || 0),
          parseFloat(item.opening_value) || 0
        ];

        this.visibleMonths.forEach(m => {
          rowVals.push(Math.round(Number(item[m.purQtyKey]) || 0));
          rowVals.push(parseFloat(item[m.purValKey]) || 0);
          rowVals.push(Math.round(Number(item[m.salQtyKey]) || 0));
          rowVals.push(parseFloat(item[m.salValKey]) || 0);
        });

        /* Commented out as of now: Period Totals & Closing Balance
        rowVals.push(Math.round(Number(item.total_purchase_qty) || 0));
        rowVals.push(parseFloat(item.total_purchase_val) || 0);
        rowVals.push(Math.round(Number(item.total_sales_qty) || 0));
        rowVals.push(parseFloat(item.total_sales_val) || 0);

        rowVals.push(Math.round(Number(item.closing_stock) || 0));
        rowVals.push(parseFloat(item.closing_value) || 0);
        */

        const dataRow = worksheet.addRow(rowVals);
        dataRow.height = 20;

        const isEven = idx % 2 === 0;
        const rowFill: ExcelJS.Fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isEven ? 'FFFFFFFF' : 'FFF9FAFB' }
        };

        dataRow.eachCell((cell, cNum) => {
          cell.fill = rowFill;
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
            right: { style: 'thin', color: { argb: 'FFE5E7EB' } }
          };

          if (cNum === 1) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else if (cNum >= 2 && cNum <= 4) {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          } else {
            cell.alignment = { horizontal: 'right', vertical: 'middle' };
            // Format: Qty is odd relative col, Value is even
            // Col 5 is opening stock (Qty -> #,##0), Col 6 is Value (Value -> #,##0.00)
            const isValCol = (cNum % 2 === 0);
            cell.numFmt = isValCol ? '#,##0.00' : '#,##0';
          }
        });
      });

      // Grand Total Row
      const gtVals: any[] = [
        'Grand Total', '', '', '',
        Math.round(this.grandTotals.opening_stock || 0),
        parseFloat(this.grandTotals.opening_value) || 0
      ];

      this.visibleMonths.forEach(m => {
        gtVals.push(Math.round(this.grandTotals[m.purQtyKey] || 0));
        gtVals.push(parseFloat(this.grandTotals[m.purValKey]) || 0);
        gtVals.push(Math.round(this.grandTotals[m.salQtyKey] || 0));
        gtVals.push(parseFloat(this.grandTotals[m.salValKey]) || 0);
      });

      /* Commented out as of now: Period Totals & Closing Balance
      gtVals.push(Math.round(this.grandTotals.total_purchase_qty || 0));
      gtVals.push(parseFloat(this.grandTotals.total_purchase_val) || 0);
      gtVals.push(Math.round(this.grandTotals.total_sales_qty || 0));
      gtVals.push(parseFloat(this.grandTotals.total_sales_val) || 0);

      gtVals.push(Math.round(this.grandTotals.closing_stock || 0));
      gtVals.push(parseFloat(this.grandTotals.closing_value) || 0);
      */

      const gtRow = worksheet.addRow(gtVals);
      gtRow.height = 24;

      const lastRow = worksheet.rowCount;
      worksheet.mergeCells(lastRow, 1, lastRow, 4);

      gtRow.eachCell((cell, cNum) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.border = {
          top: { style: 'medium', color: { argb: 'FF0D58BA' } },
          bottom: { style: 'double', color: { argb: 'FF0D58BA' } },
          left: { style: 'thin', color: { argb: 'FFFFFFFF' } },
          right: { style: 'thin', color: { argb: 'FFFFFFFF' } }
        };

        if (cNum === 1) {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
        } else if (cNum >= 5) {
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          const isValCol = (cNum % 2 === 0);
          cell.numFmt = isValCol ? '#,##0.00' : '#,##0';
        }
      });

      // Set column widths
      for (let c = 1; c <= totalColCount; c++) {
        if (c === 1) worksheet.getColumn(c).width = 8;
        else if (c === 2) worksheet.getColumn(c).width = 18;
        else if (c === 3) worksheet.getColumn(c).width = 28;
        else if (c === 4) worksheet.getColumn(c).width = 18;
        else worksheet.getColumn(c).width = 14;
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      FileSaver.saveAs(blob, `Item_Wise_Sales_Report_${new Date().getTime()}.xlsx`);
    } catch (err) {
      console.error('Error generating Excel file:', err);
      alert('Failed to generate Excel export.');
    }
  }

  // ── Print Preview ──
  printPreview(): void {
    if (!this.filteredData || this.filteredData.length === 0) {
      alert('No data to print. Please apply filters first.');
      return;
    }

    const printWindow = window.open('', '', 'height=800,width=1200');
    if (!printWindow) {
      alert('Pop-up blocked. Please allow pop-ups for print preview.');
      return;
    }

    let topMonthHeadersHtml = '';
    let subMonthHeadersHtml = '';
    this.visibleMonths.forEach(m => {
      topMonthHeadersHtml += `<th colspan="4" style="background:#1877f2;color:#fff;border:1px solid #ccc;padding:4px;text-align:center;">${m.name.toUpperCase()}</th>`;
      subMonthHeadersHtml += `
        <th style="background:#1465cc;color:#fff;border:1px solid #ccc;padding:3px;text-align:right;">Purchase Qty</th>
        <th style="background:#1465cc;color:#fff;border:1px solid #ccc;padding:3px;text-align:right;">Purchase Value</th>
        <th style="background:#1465cc;color:#fff;border:1px solid #ccc;padding:3px;text-align:right;">Sales Qty</th>
        <th style="background:#1465cc;color:#fff;border:1px solid #ccc;padding:3px;text-align:right;">Sales Value</th>
      `;
    });

    let rowsHtml = '';
    this.filteredData.forEach((item, idx) => {
      let monthCellsHtml = '';
      this.visibleMonths.forEach(m => {
        monthCellsHtml += `
          <td style="text-align:right;border:1px solid #ddd;padding:3px;">${this.formatQty(item[m.purQtyKey])}</td>
          <td style="text-align:right;border:1px solid #ddd;padding:3px;">${this.formatCurrency(item[m.purValKey])}</td>
          <td style="text-align:right;border:1px solid #ddd;padding:3px;">${this.formatQty(item[m.salQtyKey])}</td>
          <td style="text-align:right;border:1px solid #ddd;padding:3px;">${this.formatCurrency(item[m.salValKey])}</td>
        `;
      });

      rowsHtml += `
        <tr style="${idx % 2 === 1 ? 'background:#f9fafb;' : ''}">
          <td style="text-align:center;border:1px solid #ddd;padding:3px;">${idx + 1}</td>
          <td style="text-align:left;border:1px solid #ddd;padding:3px;font-family:monospace;font-weight:600;">${item.item_no || ''}</td>
          <td style="text-align:left;border:1px solid #ddd;padding:3px;">${item.item_name || ''}</td>
          <td style="text-align:left;border:1px solid #ddd;padding:3px;">${item.item_group || ''}</td>
          <td style="text-align:right;border:1px solid #ddd;padding:3px;">${this.formatQty(item.opening_stock)}</td>
          <td style="text-align:right;border:1px solid #ddd;padding:3px;">${this.formatCurrency(item.opening_value)}</td>
          ${monthCellsHtml}
          <!-- Commented out as of now: Period Totals & Closing Balance
          <td style="text-align:right;border:1px solid #ddd;padding:3px;font-weight:bold;">${this.formatQty(item.total_purchase_qty)}</td>
          <td style="text-align:right;border:1px solid #ddd;padding:3px;font-weight:bold;">${this.formatCurrency(item.total_purchase_val)}</td>
          <td style="text-align:right;border:1px solid #ddd;padding:3px;font-weight:bold;">${this.formatQty(item.total_sales_qty)}</td>
          <td style="text-align:right;border:1px solid #ddd;padding:3px;font-weight:bold;">${this.formatCurrency(item.total_sales_val)}</td>
          <td style="text-align:right;border:1px solid #ddd;padding:3px;font-weight:bold;color:#0d58ba;">${this.formatQty(item.closing_stock)}</td>
          <td style="text-align:right;border:1px solid #ddd;padding:3px;font-weight:bold;color:#0d58ba;">${this.formatCurrency(item.closing_value)}</td>
          -->
        </tr>
      `;
    });

    let gtMonthCellsHtml = '';
    this.visibleMonths.forEach(m => {
      gtMonthCellsHtml += `
        <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatQty(this.grandTotals[m.purQtyKey])}</td>
        <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatCurrency(this.grandTotals[m.purValKey])}</td>
        <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatQty(this.grandTotals[m.salQtyKey])}</td>
        <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatCurrency(this.grandTotals[m.salValKey])}</td>
      `;
    });

    const fDate = this.formatDate(this.filterForm.value.fromDate);
    const tDate = this.formatDate(this.filterForm.value.toDate);
    const mText = this.filterForm.value.month === 'All' ? 'All Months' : (this.visibleMonths[0]?.name || '');

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Item Wise Sales Report</title>
        <style>
          @page { size: landscape; margin: 8mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; font-size: 8px; margin: 10px; color: #333; }
          .header { text-align: center; margin-bottom: 10px; }
          .header h2 { margin: 0 0 4px 0; font-size: 14px; color: #1877f2; text-transform: uppercase; }
          .header p { margin: 0; font-size: 9px; color: #666; }
          .header-image { max-height: 40px; margin-bottom: 6px; }
          table { width: 100%; border-collapse: collapse; margin-top: 6px; }
          th, td { font-size: 8px; }
          tfoot tr { background-color: #1877f2; color: #fff; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="header">
          ${this.imageUrl ? `<img src="${this.imageUrl}" class="header-image" />` : ''}
          <h2>${this.title}</h2>
          <p>Period: ${fDate} to ${tDate}  |  Month: ${mText}</p>
        </div>
        <table>
          <thead>
            <tr>
              <th rowspan="2" style="background:#1877f2;color:#fff;border:1px solid #ccc;padding:4px;text-align:center;">S.No</th>
              <th rowspan="2" style="background:#1877f2;color:#fff;border:1px solid #ccc;padding:4px;text-align:left;">Item No</th>
              <th rowspan="2" style="background:#1877f2;color:#fff;border:1px solid #ccc;padding:4px;text-align:left;">Item Name</th>
              <th rowspan="2" style="background:#1877f2;color:#fff;border:1px solid #ccc;padding:4px;text-align:left;">Item Group</th>
              <th rowspan="2" style="background:#1877f2;color:#fff;border:1px solid #ccc;padding:4px;text-align:right;">Opening Stock</th>
              <th rowspan="2" style="background:#1877f2;color:#fff;border:1px solid #ccc;padding:4px;text-align:right;">Value</th>
              ${topMonthHeadersHtml}
              <!-- Commented out as of now: Period Totals & Closing Balance
              <th colspan="4" style="background:#1e3a5f;color:#fff;border:1px solid #cbd5e1;padding:4px;text-align:center;">TOTALS</th>
              <th colspan="2" style="background:#1e3a5f;color:#fff;border:1px solid #cbd5e1;padding:4px;text-align:center;">CLOSING</th>
              -->
            </tr>
            <tr>
              ${subMonthHeadersHtml}
              <!-- Commented out as of now: Period Totals & Closing Balance
              <th style="background:#2b4c7e;color:#fff;border:1px solid #cbd5e1;padding:3px;text-align:right;">Total Purchase Qty</th>
              <th style="background:#2b4c7e;color:#fff;border:1px solid #cbd5e1;padding:3px;text-align:right;">Total Purchase Value</th>
              <th style="background:#2b4c7e;color:#fff;border:1px solid #cbd5e1;padding:3px;text-align:right;">Total Sales Qty</th>
              <th style="background:#2b4c7e;color:#fff;border:1px solid #cbd5e1;padding:3px;text-align:right;">Total Sales Value</th>
              <th style="background:#2b4c7e;color:#fff;border:1px solid #cbd5e1;padding:3px;text-align:right;">Closing Stock</th>
              <th style="background:#2b4c7e;color:#fff;border:1px solid #cbd5e1;padding:3px;text-align:right;">Closing Value</th>
              -->
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr style="background:#1877f2;color:#fff;font-weight:bold;">
              <td colspan="4" style="text-align:right;border:1px solid #ccc;padding:4px;">Grand Total:</td>
              <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatQty(this.grandTotals.opening_stock)}</td>
              <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatCurrency(this.grandTotals.opening_value)}</td>
              ${gtMonthCellsHtml}
              <!-- Commented out as of now: Period Totals & Closing Balance
              <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatQty(this.grandTotals.total_purchase_qty)}</td>
              <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatCurrency(this.grandTotals.total_purchase_val)}</td>
              <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatQty(this.grandTotals.total_sales_qty)}</td>
              <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatCurrency(this.grandTotals.total_sales_val)}</td>
              <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatQty(this.grandTotals.closing_stock)}</td>
              <td style="text-align:right;border:1px solid #ccc;padding:4px;">${this.formatCurrency(this.grandTotals.closing_value)}</td>
              -->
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
    }, 400);
  }

  // ── PDF Export ──
  async exportToPDF(): Promise<void> {
    if (!this.filteredData || this.filteredData.length === 0) {
      alert('No data to export. Please apply filters first.');
      return;
    }

    try {
      const doc = new jsPDF('l', 'mm', 'a4');
      const headerImage = await this.fetchBase64(this.imageUrl);
      const pageWidth = doc.internal.pageSize.getWidth();
      const imageWidth = pageWidth;
      const imageHeight = 32;

      if (headerImage) {
        doc.addImage(headerImage, 'PNG', 0, 0, imageWidth, imageHeight);
      }

      let startY = imageHeight + 6;
      doc.setFontSize(11);
      doc.setTextColor(24, 119, 242);
      const fDate = this.formatDate(this.filterForm.value.fromDate);
      const tDate = this.formatDate(this.filterForm.value.toDate);
      const mText = this.filterForm.value.month === 'All' ? 'All Months' : (this.visibleMonths[0]?.name || '');

      doc.text(`${this.title} (${fDate} - ${tDate})  |  Month: ${mText}`, 10, startY);
      startY += 5;

      // Two-tier Headers for AutoTable
      const topHead: any[] = [
        { content: 'S.No', rowSpan: 2, styles: { halign: 'center' } },
        { content: 'Item No', rowSpan: 2, styles: { halign: 'left' } },
        { content: 'Item Name', rowSpan: 2, styles: { halign: 'left' } },
        { content: 'Item Group', rowSpan: 2, styles: { halign: 'left' } },
        { content: 'Opening Stock', rowSpan: 2, styles: { halign: 'right' } },
        { content: 'Opening Value', rowSpan: 2, styles: { halign: 'right' } }
      ];

      const subHead: any[] = [];

      this.visibleMonths.forEach(m => {
        topHead.push({ content: m.name.toUpperCase(), colSpan: 4, styles: { halign: 'center' } });
        subHead.push({ content: 'Purchase Qty', styles: { halign: 'right' } });
        subHead.push({ content: 'Purchase Value', styles: { halign: 'right' } });
        subHead.push({ content: 'Sales Qty', styles: { halign: 'right' } });
        subHead.push({ content: 'Sales Value', styles: { halign: 'right' } });
      });

      /* Commented out as of now: Period Totals & Closing Balance
      topHead.push({ content: 'PERIOD TOTALS', colSpan: 4, styles: { halign: 'center' } });
      subHead.push({ content: 'Total Purchase Qty', styles: { halign: 'right' } });
      subHead.push({ content: 'Total Purchase Value', styles: { halign: 'right' } });
      subHead.push({ content: 'Total Sales Qty', styles: { halign: 'right' } });
      subHead.push({ content: 'Total Sales Value', styles: { halign: 'right' } });

      topHead.push({ content: 'CLOSING BALANCE', colSpan: 2, styles: { halign: 'center' } });
      subHead.push({ content: 'Closing Stock', styles: { halign: 'right' } });
      subHead.push({ content: 'Closing Value', styles: { halign: 'right' } });
      */

      const tableData = this.filteredData.map((item, idx) => {
        const row: any[] = [
          String(idx + 1),
          item.item_no || '',
          item.item_name || '',
          item.item_group || '',
          this.formatQty(item.opening_stock),
          this.formatCurrency(item.opening_value)
        ];

        this.visibleMonths.forEach(m => {
          row.push(this.formatQty(item[m.purQtyKey]));
          row.push(this.formatCurrency(item[m.purValKey]));
          row.push(this.formatQty(item[m.salQtyKey]));
          row.push(this.formatCurrency(item[m.salValKey]));
        });

        /* Commented out as of now: Period Totals & Closing Balance
        row.push(this.formatQty(item.total_purchase_qty));
        row.push(this.formatCurrency(item.total_purchase_val));
        row.push(this.formatQty(item.total_sales_qty));
        row.push(this.formatCurrency(item.total_sales_val));

        row.push(this.formatQty(item.closing_stock));
        row.push(this.formatCurrency(item.closing_value));
        */

        return row;
      });

      const footRow: any[] = [
        { content: 'Grand Total', colSpan: 4, styles: { halign: 'right', fontStyle: 'bold' } },
        this.formatQty(this.grandTotals.opening_stock),
        this.formatCurrency(this.grandTotals.opening_value)
      ];

      this.visibleMonths.forEach(m => {
        footRow.push(this.formatQty(this.grandTotals[m.purQtyKey]));
        footRow.push(this.formatCurrency(this.grandTotals[m.purValKey]));
        footRow.push(this.formatQty(this.grandTotals[m.salQtyKey]));
        footRow.push(this.formatCurrency(this.grandTotals[m.salValKey]));
      });

      /* Commented out as of now: Period Totals & Closing Balance
      footRow.push(this.formatQty(this.grandTotals.total_purchase_qty));
      footRow.push(this.formatCurrency(this.grandTotals.total_purchase_val));
      footRow.push(this.formatQty(this.grandTotals.total_sales_qty));
      footRow.push(this.formatCurrency(this.grandTotals.total_sales_val));

      footRow.push(this.formatQty(this.grandTotals.closing_stock));
      footRow.push(this.formatCurrency(this.grandTotals.closing_value));
      */

      (doc as any).autoTable({
        startY: startY,
        head: [topHead, subHead],
        body: tableData,
        foot: [footRow],
        theme: 'grid',
        styles: { fontSize: 6.5, cellPadding: 1 },
        headStyles: { fillColor: [30, 58, 95], textColor: 255, fontStyle: 'bold' },
        footStyles: { fillColor: [30, 58, 95], textColor: 255, fontStyle: 'bold' }
      });

      doc.save(`Item_Wise_Sales_Report_${new Date().getTime()}.pdf`);
    } catch (err) {
      console.error('Error exporting PDF:', err);
      alert('Failed to export PDF.');
    }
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
}
