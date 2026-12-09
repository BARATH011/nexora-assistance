import {
  AfterViewInit,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  Output,
  ViewChild
} from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { DateFormatPipe } from 'src/app/_pipe/date-format.pipe';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { IndianCurrencyPipe } from 'src/app/_pipe/indian-currency.pipe';
import { DattaConfig } from 'src/app/app-config';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface TableHeader {
  key: string;
  display: string;
  format?: string;
  condition?: (item: any) => void;
  onclick?: (item: any) => void;
  onlyStock?: boolean;
  cellClass?: (row: any) => string;
  type?: string;
  options?: any[];
  disabled?: (row: any) => boolean;
  /** internal-id / UI-only columns (e.g. raw id, image) — set true to keep out of Excel export */
  excludeFromExport?: boolean;

  // ── merged in from file 2 ──
  /** fixed column width, applied via [style.max-width] on the cell */
  width?: string;
  /** when true, cell content wraps instead of truncating with ellipsis */
  wrap?: boolean;
  /** opt-in: sum this column in the grand total row */
  sumTotal?: boolean;
  align?: 'left' | 'center' | 'right' | string;
  decimalPlaces?: number;
}

export interface TableOptions {
  excel?: boolean;
  title?: string;
  is_grandTotal?: boolean;
  // any other options...
  buttonAlign?: string;
  actionColumnWidth?: string;
  /** shown on the branded Excel export footer (IconButtonService.exportToExcel) — defaults to its own 'Tendering and Sales' */
  moduleName?: string;

  // ── merged in from file 2 (legacy toggles, still honoured) ──
  /** when false, hides the search input */
  search?: boolean;
  /** when false, hides the rows-per-page control */
  page_length?: boolean;
  /** when false, hides the whole pagination footer */
  pagination?: boolean;
}

@Component({
  selector: 'app-data-table',

  templateUrl: './data-table.component.html',
  styleUrl: './data-table.component.scss'
})
export class DataTableComponent implements AfterViewInit {
  @Input() headers: TableHeader[] = [];
  @Input() exportHeaders?: TableHeader[];
  @Input() tableData: any[] = [];
  @Input() tableDataMap: any[] = [];
  @Output() editClicked: EventEmitter<any> = new EventEmitter<any>();
  //@Output() checkboxClicked: EventEmitter<any> = new EventEmitter<any>();
  @Output() selectedItemsChange: EventEmitter<any[]> = new EventEmitter<any[]>(); // New output emitter
  /** parent can (optionally) refetch on Refresh; the toolbar button also does a local reset either way */
  @Output() refreshClicked: EventEmitter<void> = new EventEmitter<void>();

  @Input() options: TableOptions = {
    excel: false,
    title: '', // falls back to `reportTitle`'s 'Report' default when a screen doesn't set its own report/master name
    is_grandTotal: false,
    buttonAlign: 'right',
    search: true,
    page_length: true
  };

  @Input() buttonConfig: any[] = [];
  @Input() showIndexColumn: boolean = true;
  @Input() type: any = 'Select';
  currentPage = 1;
  itemsPerPage = 50;
  itemsPerPageOptions = [25, 50, 75, 100]; // Options for items per page dropdown
  filteredData: any[] = [];
  searchTerm = '';
  sortBy = '';
  sortDirection = 'asc'; // 'asc' or 'desc'
  selectedItems: any[] = [];
  @ViewChild('searchData', { static: false }) searchData!: ElementRef;
  singleSelectedItem: any;
  isExportingExcel = false;
  isExportingPdf = false;
  private fileUrl = DattaConfig.fileUrl;

  // ── merged in from file 2: image cache-busting key, bumped on every ngOnChanges ──
  refreshKey = Date.now();

  // ── pagination footer (display only — pager methods & event contract unchanged) ──
  get rangeStart(): number {
    if (!this.pagedData.length) { return 0; }
    return (this.currentPage - 1) * this.itemsPerPage + 1;
  }
  get rangeEnd(): number {
    if (!this.pagedData.length) { return 0; }
    return this.rangeStart + this.pagedData.length - 1;
  }

  // ── toolbar: column visibility (same UX/persistence pattern as dynamic-datatable) ──
  columnMenuOpen = false;
  hiddenColumnKeys = new Set<string>();   // local hide/show — `headers` is never mutated
  private colPrefsKey = '';

  get visibleHeaders(): TableHeader[] {
    return (this.headers || []).filter(h => !this.hiddenColumnKeys.has(h.key));
  }
  isColumnVisible(key: string): boolean { return !this.hiddenColumnKeys.has(key); }
  toggleColumnMenu(): void { this.columnMenuOpen = !this.columnMenuOpen; }
  toggleColumn(key: string): void {
    const next = new Set(this.hiddenColumnKeys);
    if (next.has(key)) { next.delete(key); } else { next.add(key); }
    this.hiddenColumnKeys = next;
    this.persistColumnPrefs();
  }
  resetColumns(): void {
    this.hiddenColumnKeys = new Set();
    this.persistColumnPrefs();
  }
  private restoreColumnPrefs(): void {
    if (this.colPrefsKey || !this.headers || !this.headers.length) { return; }
    this.colPrefsKey = 'dt-cols:' + this.headers.map(h => h.key).join('|');
    try {
      const raw = localStorage.getItem(this.colPrefsKey);
      if (raw) {
        const valid = new Set(this.headers.map(h => h.key));
        this.hiddenColumnKeys = new Set((JSON.parse(raw) as string[]).filter(k => valid.has(k)));
      }
    } catch { /* ignore unreadable prefs */ }
  }
  private persistColumnPrefs(): void {
    try {
      if (this.colPrefsKey) { localStorage.setItem(this.colPrefsKey, JSON.stringify([...this.hiddenColumnKeys])); }
    } catch { /* ignore quota / private mode */ }
  }
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.columnMenuOpen) { return; }
    const target = event.target as HTMLElement;
    if (target && !target.closest('.dt-menu-wrap--columns')) {
      this.columnMenuOpen = false;
    }
  }
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.columnMenuOpen = false;
  }
  onMenuFocusOut(event: FocusEvent): void {
    const wrap = event.currentTarget as HTMLElement;
    const next = event.relatedTarget as Node | null;
    if (wrap && !wrap.contains(next)) { this.columnMenuOpen = false; }
  }

  // ── toolbar: refresh ──────────────────────────────────────────────────────
  /**
   * Local reset (search/sort/page) always runs. The parent should also bind `(refreshClicked)`
   * to its own fetch method (e.g. `(refreshClicked)="getAll()"`) to actually re-pull fresh data
   * from the server — this component only ever receives `tableData` as an @Input, so without
   * that binding it can reset/re-filter what it already has but can't fetch anything new.
   */
  refreshTable(): void {
    this.searchTerm = '';
    this.sortBy = '';
    this.sortDirection = 'asc';
    this.currentPage = 1;
    this.applyFilter();
    this.refreshClicked.emit();
    this.toastr.success('Table refreshed', 'Success');
  }

  constructor(
    private toastr: ToastrService,
    private loadingService: LoadingService,
    private iconButtonService: IconButtonService,
  ) { }

  ngOnInit() {

    console.log("DatatableType", this.type);


  }
  get buttonAlign(): string {
    return this.options.buttonAlign || 'right';
  }

  /** the report/master name shown on Excel/PDF/Print — set by the consuming screen via
   *  `[options]="{ title: '...' }"` (e.g. items.component.ts sets `title: this.title`).
   *  Single fallback used consistently across all three outputs. */
  private get reportTitle(): string {
    const title = this.options?.title;
    return title && title.trim() ? title.trim() : 'Report';
  }
  ngAfterViewInit() {
    if (this.searchData) {
      // preventScroll: do NOT let focusing the (often off-screen) search box
      // scroll the page/container. The Dashboard renders ~16 of these tables
      // and without this the last one to init drags the window down on load.
      this.searchData.nativeElement.focus({ preventScroll: true });
    }
  }

  ngOnChanges(): void {
    this.refreshKey = Date.now();                 // merged in from file 2 — bust image cache on data change
    this.restoreColumnPrefs();
    this.filteredData = (this.tableData || []).slice();
    this.selectedItems = this.filteredData.filter(
      item => item.selected || item.is_selected
    );

    this.applyFilter();
  }

  getDisplayValue(item: any, header: any): string {
    if (header.condition) {
      if (typeof header.condition === 'function') {
        return header.condition(item);
      }
    }
    return this.getNestedProperty(item, header.key);
  }

  // getNestedProperty(obj: any, key: string): any {
  //   return key.split('.').reduce((o, i) => (o ? o[i] : null), obj);
  // }
  getNestedProperty(obj: any, key: string): any {
    return key.split('.').reduce((o, p) => o && o[p], obj);
  }

  // Calculate total pages based on filtered data and items per page
  totalPages(): number {
    return Math.ceil(this.filteredData.length / this.itemsPerPage);
  }

  // Emit event to parent component (or container component) to handle edit action
  onEdit(item: any): void {
    this.editClicked.emit(item);
  }

  onCheckboxChange(event: any, itemId: number): void {
    if (event.target.checked) {
      this.selectedItems.push(itemId);
    } else {
      const index = this.selectedItems.indexOf(itemId);
      if (index > -1) {
        this.selectedItems.splice(index, 1);
      }
    }
    //this.checkboxClicked.emit(this.selectedItems);
    console.log('Selected Items:', this.selectedItems);
    this.selectedItemsChange.emit([...this.selectedItems]);

  }

  // Apply filter based on searchTerm
  applyFilter(): void {
    if (!this.tableData) {
      this.filteredData = [];
      return;
    }

    const lowerCaseTerm = this.searchTerm.toLowerCase().trim();

    this.filteredData = this.tableData.filter(item => {
      return this.headers.some(header => {
        //const value = this.getNestedProperty(item, header.key.toLowerCase());
        const value = this.getDisplayValue(item, header);
        return value && value.toString().toLowerCase().includes(lowerCaseTerm);
      });
    });

    this.sortData(this.sortBy); // Re-apply sorting after filtering

    // Reset to first page when filtering changes
    this.currentPage = 1;
  }

  // Change items per page
  changePageSize(event: any): void {
    this.itemsPerPage = parseInt(event.target.value, 10);
    this.currentPage = 1; // Reset to first page when page size changes
  }

  // Sort table data based on column header
  sortData(header: string): void {
    if (header === this.sortBy) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortBy = header;
      this.sortDirection = 'asc';
    }

    this.filteredData.sort((a, b) => {
      const valueA = this.getNestedProperty(a, this.sortBy);
      const valueB = this.getNestedProperty(b, this.sortBy);

      if (valueA < valueB) {
        return this.sortDirection === 'asc' ? -1 : 1;
      } else if (valueA > valueB) {
        return this.sortDirection === 'asc' ? 1 : -1;
      } else {
        return 0;
      }
    });
  }

  // Calculate paged data based on current page and items per page
  get pagedData(): any[] {
    // const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    // return this.filteredData.slice(startIndex, startIndex + this.itemsPerPage);

    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const currentPageData = this.filteredData.slice(startIndex, startIndex + this.itemsPerPage);

    // Sync selected state with the global selectedItems array
    // currentPageData.forEach(item => {
    //   item.selected = this.selectedItems.some(fitem => fitem.id === item.id);
    // });

    return currentPageData;
  }

  // Pagination controls
  nextPage(): void {
    if (this.currentPage < this.totalPages()) {
      this.currentPage++;
    }
  }

  prevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  firstPage(): void {
    this.currentPage = 1;
  }

  lastPage(): void {
    this.currentPage = this.totalPages();
  }

  // Toggle all checkboxes
  toggleAllCheckboxes(event: any): void {
    const checked = event.target.checked;
    this.filteredData.forEach(item => {
      item.selected = checked;

      if (checked) {
        if (!this.selectedItems.some(selectedItem => selectedItem.id === item.id)) {
          this.selectedItems.push(item);
        }
      } else {
        this.selectedItems = this.selectedItems.filter(selectedItem => selectedItem.id !== item.id);
      }
    });

    this.emitSelectedItems(); // Emit selected items when toggling all checkboxes
  }

  toggleCheckbox(item: any): void {
    console.log("this.type", this.type);
    if (this.type == 'multiSelect') {
      this.tableData.forEach(i => i.selected = false); // Uncheck all checkboxes
      item.selected = true; // Check the selected checkbox
      this.selectedItems = this.tableData.filter(item => item.selected).map(item => item.id);
    }
    else if (this.type == 'multipleSelect') {
      item.selected = !item.selected;
      // Add or remove the item from selectedItems array
      console.log("this.selectedItems", this.selectedItems);
      if (item.selected) {
        if (!this.selectedItems.includes(item.id)) {
          this.selectedItems.push(item);
        }
      } else {
        this.selectedItems = this.selectedItems.filter(sitem => sitem.id && sitem.id !== item.id);
      }
    }
    this.emitSelectedItems(); // Emit selected items
  }

  // Get selected items
  getSelectedItems(): any[] {
    // return this.tableData.filter(item => item.selected);
    return this.tableData.filter(item => item.selected).map(item => item.id);
  }

  // Emit selected items
  emitSelectedItems(): void {
    this.selectedItemsChange.emit(this.selectedItems);
  }

  // Show selected items (for debugging or demonstration)
  showSelectedItems(): void {
    const selectedItems = this.getSelectedItems();
    console.log('Selected Items:', selectedItems);
    alert('Selected Items: ' + JSON.stringify(selectedItems));
  }

  // toggleSelected(event: any, item: any) {
  //   item.is_selected = !item.is_selected; // Update item.is_selected with the new checkbox value
  //   this.selectedItems = this.tableData.filter(item => item.selected);
  //   console.log('Selected Items:', this.selectedItems);
  //   this.selectedItemsChange.emit(this.selectedItems);
  // }

  toggleSelected(event: any, item: any) {

    item.is_selected = !item.is_selected; // Toggle the selected state
    item.selected = item.is_selected;

    if (!item.selected) {
      item.status = '';
      item.remarks = '';
    }
    
    // Check if item is selected
    if (item.is_selected) {
      
      // Add only if not already present in selectedItems
      if (!this.selectedItems.some(selected => selected.id === item.id)) {
        this.selectedItems.push(item);
      }
    } else {
      // Remove item if unselected
      this.selectedItems = this.selectedItems.filter(selected => selected.id !== item.id);
    }

    console.log("Selected Items multiple:", this.selectedItems);
    this.selectedItemsChange.emit(this.selectedItems);
  }


  // chella change


  toggleSelectedItems(event: any, item: any): void {
    console.log("selectedItemsMultipleDataTable");

    const isChecked = event.target.checked;
    item.is_selected = isChecked;

    if (isChecked) {

      this.selectedItems.push(item);

    } else {

      this.selectedItems = this.selectedItems.filter(
        x => x.item_id !== item.item_id
      );
    }

    console.log('Selected Items multipleitems:', this.selectedItems);
    this.selectedItemsChange.emit(this.selectedItems);

  }

  onSingleSelect(item: any): void {
    // Ensure only one item is selected at a time
    this.pagedData.forEach((i: any) => i.selected = false);
    item.selected = true;

    // Emit the selected item
    this.selectedItemsChange.emit([item]);
  }

  // ── merged in from file 2: clear all selection state on demand ──
  /**
   * Clears the selectedItems array and resets the `selected` / `is_selected` flags on
   * every row in both `tableData` and `filteredData`, then emits an empty selection.
   * Useful for parent components that need to programmatically clear the table selection
   * (e.g. after a bulk action completes).
   */
  resetSelections(): void {
    this.selectedItems = [];

    if (this.tableData) {
      this.tableData.forEach(item => {
        item.selected = false;
        item.is_selected = false;
      });
    }

    if (this.filteredData) {
      this.filteredData.forEach(item => {
        item.selected = false;
        item.is_selected = false;
      });
    }

    this.selectedItemsChange.emit([]);
    console.log('Selections reset in data table');
  }

  // ── merged in from file 2: image URL with cache-busting ──
  /**
   * Returns an image URL with a `?t=<refreshKey>` cache-buster so that when the underlying
   * file at the same path is re-uploaded / replaced, the browser re-fetches it instead of
   * serving the stale cached copy. Falls back to a no-image placeholder when the path is empty.
   */
  getImageUrl(item: any, header: any): string {
    const imagePath = this.getDisplayValue(item, header);
    if (!imagePath) {
      return 'assets/images/noimage.png';
    }
    return imagePath + '?t=' + this.refreshKey;
  }

  //  exportToExcel(): void {
  //   const lowerCaseTerm = this.searchTerm.toLowerCase().trim();
  //   this.filteredData = this.tableData.filter(item => {
  //     return this.headers.some(header => {
  //       //const value = this.getNestedProperty(item, header.key.toLowerCase());
  //       const value = this.getDisplayValue(item, header);
  //       return value && value.toString().toLowerCase().includes(lowerCaseTerm);
  //     });
  //   });

  //     const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.filteredData);
  //     const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
  //     const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  //     this.saveAsExcelFile(excelBuffer, 'PurchaseOrderRegister');
  //   }

  //   private saveAsExcelFile(buffer: any, fileName: string): void {
  //     const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
  //     FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  //   }


  /**
   * Exports the table's current search/filtered result set (all matching rows, not just the
   * visible page) to .xlsx — reuses IconButtonService.exportToExcel(), the same branded template
   * (company logo, report title, date range, styled header, grand-total row, employee signature)
   * used by the app's own report screens (e.g. Bin Report's "Export to Excel" button), so the
   * DataTable's export looks identical to those. Respects configured column headers, skips
   * checkbox/actions columns (they're never part of `headers`) and any column explicitly flagged
   * `excludeFromExport` or hidden via the Columns toggle.
   */
  async exportToExcel(): Promise<void> {
    if (this.isExportingExcel) { return; } // prevent duplicate/overlapping clicks

    const rows = this.filteredData || [];
    if (!rows.length) {
      this.toastr.info('No data available to export', 'Export');
      return;
    }

    this.isExportingExcel = true;
    this.loadingService.show();

    try {
      const exportHeaders = this.getExportableHeaders();
      // IconButtonService.exportToExcel() reads each column by raw `header.key` path — it doesn't
      // know about our `header.condition` transform (e.g. Status: is_active → 'Active'/'Inactive'),
      // so resolve those into the data first or condition-based columns would export as raw 1/0.
      const exportRows = this.withResolvedConditions(rows, exportHeaders);
      await this.iconButtonService.exportToExcel(
        exportRows,
        this.reportTitle,
        exportHeaders,
        undefined,
        undefined,
        undefined,
        undefined,
        // this.options?.moduleName,
      );
      this.toastr.success('Excel file exported successfully', 'Success');
    } catch (error) {
      console.error('Excel export failed', error);
      this.toastr.error('Failed to export Excel file', 'Error');
    } finally {
      this.loadingService.hide();
      this.isExportingExcel = false;
    }
  }

  /** clones rows with any `header.condition` result written into that header's own key path, so a
   *  raw-key consumer (IconButtonService.exportToExcel) still shows the resolved display text */
  private withResolvedConditions(rows: any[], headers: TableHeader[]): any[] {
    const conditionHeaders = headers.filter(h => typeof h.condition === 'function');
    if (!conditionHeaders.length) { return rows; }

    return rows.map(item => {
      const clone: any = { ...item };
      conditionHeaders.forEach(header => {
        const value = (header.condition as (item: any) => any)(item);
        const parts = header.key.split('.');
        let target = clone;
        for (let i = 0; i < parts.length - 1; i++) {
          target[parts[i]] = { ...(target[parts[i]] || {}) };
          target = target[parts[i]];
        }
        target[parts[parts.length - 1]] = value;
      });
      return clone;
    });
  }

  /** configured, currently-visible columns only — excludes UI-only (image) cells, anything explicitly
   *  opted out, and anything the user hid via the Columns toggle (Excel/PDF/Print stay in sync with it).
   *  If `exportHeaders` is explicitly provided, it is used for export. */
  private getExportableHeaders(): TableHeader[] {
    const customExportHeaders = this.exportHeaders || (this.options as any)?.exportHeaders;
    if (customExportHeaders && customExportHeaders.length > 0) {
      return customExportHeaders.filter((header: TableHeader) => header.format !== 'image' && !header.excludeFromExport);
    }
    return this.visibleHeaders.filter(header => header.format !== 'image' && !header.excludeFromExport);
  }

  /** mirrors on-screen formatting (dateFormat / numberFormat pipes) so the export stays readable */
  private getExportValue(item: any, header: TableHeader): any {
    const raw = this.getDisplayValue(item, header);
    if (header.format === 'dateFormat') {
      return new DateFormatPipe().transform(raw) ?? '';
    }
    if (header.format === 'numberFormat') {
      return new NumberFormatPipe().transform(raw, this.getNumberFormatOptions(header)) ?? '';
    }
    if (header.format === 'indianCurrency') {
      return new IndianCurrencyPipe().transform(raw, this.getNumberFormatOptions(header)) ?? '';
    }
    return raw === null || raw === undefined ? '' : raw;
  }

  private buildExportFileName(extension: 'xlsx' | 'pdf'): string {
    return `${this.sanitizeFileNamePart(this.reportTitle)}_${this.formatDateForFileName(new Date())}.${extension}`;
  }

  private sanitizeFileNamePart(text: string | undefined): string {
    return (text || 'Export').trim().replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '');
  }

  private formatDateForFileName(date: Date): string {
    const y = date.getFullYear();
    const m = ('0' + (date.getMonth() + 1)).slice(-2);
    const d = ('0' + date.getDate()).slice(-2);
    return `${y}-${m}-${d}`;
  }

  /**
   * Prints the table's current search/filtered result set — same column rules as
   * exportToExcel()/exportToPdf() (configured headers only, checkbox/actions/hidden columns
   * never included). Built in an off-screen iframe with its own print stylesheet, so the
   * browser print dialog only ever sees the title + table — never the app shell (sidebar,
   * header, dynamic tabs) or this component's own toolbar/pagination. Uses the same branded
   * identity (company logo, blue header, module/employee footer) as exportToExcel()/exportToPdf().
   */
  async printTable(): Promise<void> {
    const rows = this.filteredData || [];
    if (!rows.length) {
      this.toastr.info('No data available to print', 'Print');
      return;
    }

    try {
      const exportHeaders = this.getExportableHeaders();
      const title = this.reportTitle;
      const generatedOn = this.formatDateForFileName(new Date());
      const orientation: 'landscape' | 'portrait' = exportHeaders.length > 5 ? 'landscape' : 'portrait';
      const moduleName = this.options?.moduleName || 'Report';
      const empDetails = JSON.parse(localStorage.getItem('empDetails') || '{}');

      let logoDataUrl = '';
      try { logoDataUrl = await this.fetchBase64('assets/images/chennai_logo.gif'); } catch { /* logo optional — print without it if it can't be fetched */ }

      const headerHtml = exportHeaders.map(header => `<th>${this.escapeHtml(header.display)}</th>`).join('');
      const bodyHtml = rows
        .map(item => '<tr>' + exportHeaders.map(header => `<td>${this.escapeHtml(String(this.getExportValue(item, header)))}</td>`).join('') + '</tr>')
        .join('');

      const printDocument = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${this.escapeHtml(title)}</title>
<style>
  @page { size: ${orientation}; margin: 14mm 10mm; } /* proper print margins + landscape for wide tables */
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; margin: 0; color: #1a1a1a; }
  .print-header { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
  .print-header img { height: 40px; }
  .print-header h1 { font-size: 16px; margin: 0; flex: 1; text-align: center; }
  .print-meta { font-size: 10px; color: #555; margin-bottom: 10px; }
  table { width: 100%; border-collapse: collapse; table-layout: auto; } /* fits page width — no horizontal scroll/cut-off */
  thead { display: table-header-group; } /* repeat table header on every printed page */
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #999; padding: 4px 6px; font-size: 9px; text-align: left; word-break: break-word; }
  th { background: rgb(41, 128, 185); color: #fff; } /* same brand blue as exportToExcel()/exportToPdf() */
  .print-footer { margin-top: 16px; font-size: 11px; page-break-inside: avoid; }
  .print-footer .module-name { font-weight: bold; margin-bottom: 6px; }
  .print-footer .row { margin-bottom: 4px; }
  .print-footer .label { font-weight: bold; display: inline-block; width: 130px; }
  @media print {
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
</style>
</head>
<body>
  <div class="print-header">
    ${logoDataUrl ? `<img src="${logoDataUrl}" alt="Company logo">` : ''}
    <h1>${this.escapeHtml(title)}</h1>
  </div>
  <div class="print-meta">Generated on: ${generatedOn}</div>
  <table>
    <thead><tr>${headerHtml}</tr></thead>
    <tbody>${bodyHtml}</tbody>
  </table>
  <div class="print-footer">
    <div class="module-name">${this.escapeHtml(moduleName)}</div>
    <div class="row"><span class="label">Employee Name:</span> ${this.escapeHtml(empDetails.name || '')}</div>
  </div>
</body>
</html>`;

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const cleanup = () => { if (iframe.parentNode) { iframe.parentNode.removeChild(iframe); } };
      // 'afterprint' is the normal cleanup path; the timeout is only a safety net for browsers
      // that don't fire it reliably — long enough to never race an open print dialog.
      setTimeout(cleanup, 60000);

      iframe.onload = () => {
        try {
          iframe.contentWindow?.addEventListener('afterprint', cleanup);
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch (error) {
          console.error('Print failed', error);
          this.toastr.error('Failed to open the print dialog', 'Error');
          cleanup();
        }
      };
      iframe.srcdoc = printDocument;
    } catch (error) {
      console.error('Print failed', error);
      this.toastr.error('Failed to open the print dialog', 'Error');
    }
  }

  private escapeHtml(value: string): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** fetches a URL (local asset or uploaded file) as a base64 data URL — used for the branded
   *  company logo / employee signature, same helper pattern as the app's other report PDFs */
  private async fetchBase64(url: string): Promise<string> {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  private getFilePath(filename: string): string {
    return this.fileUrl + '' + filename;
  }

  /**
   * Exports the table's current search/filtered result set to .pdf — reuses the same branded
   * layout as the app's own report PDFs (e.g. Bin Report's "PDF" button): company logo, centered
   * title, blue grid header, module name + employee name + signature footer. Landscape for wide
   * tables, table header repeats on every page. Same column rules as exportToExcel().
   */
  async exportToPdf(): Promise<void> {
    if (this.isExportingPdf) { return; } // prevent duplicate/overlapping clicks

    const rows = this.filteredData || [];
    if (!rows.length) {
      this.toastr.info('No data available to export', 'Export');
      return;
    }

    this.isExportingPdf = true;
    this.loadingService.show();

    try {
      const exportHeaders = this.getExportableHeaders();
      const headerRow = exportHeaders.map(header => header.display);
      const dataRows = rows.map(item => exportHeaders.map(header => String(this.getExportValue(item, header))));

      const title = this.reportTitle;
      const orientation: 'landscape' | 'portrait' = exportHeaders.length > 5 ? 'landscape' : 'portrait';
      const doc = new jsPDF(orientation === 'landscape' ? 'l' : 'p', 'mm', 'a4');
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      // same branded header as the app's own report PDFs — company logo + centered title
      try {
        const headerImage = await this.fetchBase64('assets/images/chennai_logo.gif');
        doc.addImage(headerImage, 'GIF', 10, 10, 50, 20);
      } catch { /* logo optional — proceed without it if it can't be fetched */ }

      let startY = 32;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.text(title, pageWidth / 2, startY, { align: 'center' });
      startY += 8;

      const columnStyles: any = {};
      exportHeaders.forEach((header, index) => {
        columnStyles[index] = { halign: header.align || (header.format === 'numberFormat' || header.format === 'indianCurrency' ? 'right' : 'left') };
      });

      autoTable(doc, {
        head: [headerRow],
        body: dataRows,
        startY,
        theme: 'grid',
        styles: { fontSize: 7, cellPadding: 1.5, overflow: 'linebreak', valign: 'middle' }, // readable size + wraps instead of cutting text off
        headStyles: { fillColor: [41, 128, 185], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7, halign: 'center', valign: 'middle' }, // same brand blue as the app's other report PDFs
        columnStyles,
        showHead: 'everyPage', // repeat table header on every page
      });

      // module name + employee name + signature footer — same block as the app's other report PDFs
      const finalY = (doc as any).lastAutoTable.finalY;
      const footerHeight = 28;
      let currentY: number;
      if (finalY + footerHeight > pageHeight - 10) {
        doc.addPage();
        currentY = 20;
      } else {
        currentY = finalY + 10;
      }

      const moduleName = this.options?.moduleName || 'Report';
      const empDetails = JSON.parse(localStorage.getItem('empDetails') || '{}');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(moduleName, 14, currentY);
      currentY += 8;

      const labelX = 14;
      const valueX = 55;

      doc.setFont('helvetica', 'bold');
      doc.text('Employee Name :', labelX, currentY);
      doc.setFont('helvetica', 'normal');
      doc.text(empDetails.name || '', valueX, currentY);
      currentY += 8;

      doc.setFont('helvetica', 'bold');
      doc.text('Signature Image :', labelX, currentY);

      if (empDetails.signature) {
        try {
          const signatureUrl = this.getFilePath(String(empDetails.signature).replace(/\\/g, '/'));
          const signature = await this.fetchBase64(signatureUrl);
          if (currentY + 25 > pageHeight) { doc.addPage(); currentY = 20; }
          doc.addImage(signature, 'JPEG', valueX, currentY - 5, 18, 9);
        } catch (error) {
          console.error('Signature image could not be loaded.', error);
        }
      }

      // footer page numbers — total page count is only known once every page (table + footer) is laid out
      const totalPages = doc.getNumberOfPages();
      for (let page = 1; page <= totalPages; page++) {
        doc.setPage(page);
        doc.setFontSize(8);
        doc.setTextColor(120);
        doc.text(`Page ${page} of ${totalPages}`, pageWidth - 30, pageHeight - 8);
      }

      doc.save(this.buildExportFileName('pdf'));
      this.toastr.success('PDF file exported successfully', 'Success');
    } catch (error) {
      console.error('PDF export failed', error);
      this.toastr.error('Failed to export PDF file', 'Error');
    } finally {
      this.loadingService.hide();
      this.isExportingPdf = false;
    }
  }


  getNumberFormatOptions(header: any): any {
    if (!header) return {};
    const opts: any = header.formatOptions ? { ...header.formatOptions } : {};
    if (header.decimalPlaces !== undefined) {
      opts.decimalPlaces = header.decimalPlaces;
    }
    if (header.locale !== undefined) {
      opts.locale = header.locale;
    }
    if (header.useGrouping !== undefined) {
      opts.useGrouping = header.useGrouping;
    }
    return opts;
  }

  isNumericColumn(header: any): boolean {
    return header.format === 'numberFormat' || header.format === 'indianCurrency';
  }

  getLatestItemsForStock(): any[] {
    const latestItems = new Map();

    this.tableData.forEach(item => {
      const itemNo = item.item_no;
      const existingItem = latestItems.get(itemNo);

      if (!existingItem) {
        latestItems.set(itemNo, { ...item });
      } else {
        const currentDate = new Date(item.document_date);
        const existingDate = new Date(existingItem.document_date);

        if (currentDate > existingDate) {
          latestItems.set(itemNo, { ...item });
        } else if (currentDate.getTime() === existingDate.getTime()) {
          const currentIsReceipt = item.document_type === 'purchase_receipt';
          const existingIsReceipt = existingItem.document_type === 'purchase_receipt';

          if (currentIsReceipt && !existingIsReceipt) {
            latestItems.set(itemNo, { ...item });
          } else if (!currentIsReceipt && existingIsReceipt) {

          } else {
            if (item.document_id > existingItem.document_id) {
              latestItems.set(itemNo, { ...item });
            }
          }
        }
      }
    });

    return Array.from(latestItems.values());
  }

  // getGrandTotalForColumn(columnKey: string): number {
  //   if (!this.tableData || this.tableData.length === 0) return 0;


  //   return this.tableData.reduce((total, item) => {
  //     const value = this.getDisplayValue(item, { key: columnKey });
  //     const numValue = Number(value) || 0;
  //     return total + numValue;
  //   }, 0);
  // }

  getGrandTotalForColumn(columnKey: string): number | string {
    if (!this.tableData || this.tableData.length === 0) return 0;


    const header = this.headers.find(h => h.key === columnKey);

    if (header && header.sumTotal) {
      return this.tableData.reduce(
        (total, item) => total + (Number(this.getNestedProperty(item, columnKey)) || 0), 0);
    }


    if (header && header.onlyStock) {
      const latestItemsArray = this.getLatestItemsForStock();

      if (columnKey === 'stock_available') {

        const totalBalanceQty = latestItemsArray.reduce((sum, item) => sum + (Number(item[columnKey]) || 0), 0);
        return totalBalanceQty;
      } else if (columnKey === 'item_cost') {

        const totalBalanceValue = latestItemsArray.reduce((sum, item) => sum + (Number(item.total_cost) || 0), 0);
        const totalBalanceQty = latestItemsArray.reduce((sum, item) => sum + (Number(item.stock_available) || 0), 0);

        if (totalBalanceQty > 0) {
          const weightedAvgRate = totalBalanceValue / totalBalanceQty;
          return weightedAvgRate;
        } else {
          return 0;
        }
      } else if (columnKey === 'total_cost') {

        if (this.tableData.length > 0) {
          const lastItem = this.tableData[this.tableData.length - 1];
          return Number(lastItem[columnKey]) || 0;
        }
        return 0;
      }
    }


    if (header && (header.format === 'numberFormat' || header.format === 'indianCurrency')) {
      const hideTotalCols = ['unit_price', 'selling_price', 'discount_percent', 'mrp_unit_price', 'tax_rate'];
      if (!hideTotalCols.includes(columnKey)) {
        return this.tableData.reduce((total, item) => {
          const value = this.getDisplayValue(item, { key: columnKey });
          const numValue = Number(value) || 0;
          return total + numValue;
        }, 0);
      }
    }

    if (['in_qty', 'received_price', 'received_value', 'out_qty', 'issued_price', 'issued_value', 'GrossAmount', 'VATAmount', 'NetAmount',
      'opening_balance_qty', 'received_qty', 'issued_qty', 'balance_qty', 'balance_stock_value',
      'total_quantity', 'mrp_price', 'sub_total', 'discount', 'gross_amount', 'freight', 'tax', 'tax_amount', 'total', 'grand_total', 'applied_amount', 'paid_amount', 'balance_amount'
    ].includes(columnKey)) {
      return this.tableData.reduce((total, item) => {
        const value = this.getDisplayValue(item, { key: columnKey });
        const numValue = Number(value) || 0;
        return total + numValue;
      }, 0);
    }

    return 0;
  }
  
  shouldHideTotal(columnKey: string): boolean {
    const hideTotalColumns = ['unit_price', 'selling_price', 'discount_percent', 'mrp_unit_price', 'tax_rate'];
    const header = this.headers.find(h => h.key === columnKey);

    if (hideTotalColumns.includes(columnKey)) {
      return true;
    }

    const isNumeric = header?.format === 'numberFormat' || header?.format === 'indianCurrency';
    const isStockColumn = header?.onlyStock === true;

    return !isNumeric && !isStockColumn;
  }


}