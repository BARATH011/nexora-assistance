import {
  Component, ElementRef, EventEmitter, HostListener, Input, OnDestroy,
  Output, ViewChild
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ContextMenuComponent } from 'src/app/context-menu/context-menu.component';
import { ToastrService } from 'ngx-toastr';
import { LoadingService } from 'src/app/_services/loading.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { DateFormatPipe } from 'src/app/_pipe/date-format.pipe';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DattaConfig } from 'src/app/app-config';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface TableHeader {
  key: string;
  display: string;
  format?: string;
  dateFormat?: string;
  condition?: (item: any) => any;   // returns the computed display value for the cell
  onclick?: (item: any) => void;
  disabled?: (item: any) => boolean;
  /** a static class string OR a function that returns the class(es) for a row */
  cellClass?: string | ((item: any) => string);
  /** internal-id / UI-only columns — set true to keep out of Excel/PDF export */
  excludeFromExport?: boolean;
  /** only used when format === 'codeIconName' */
  getCode?: (item: any) => string;
  /** only used when format === 'codeIconName' */
  getName?: (item: any) => string;
}

@Component({
  selector: 'app-dynamic-datatable',
  templateUrl: './dynamic-datatable.component.html',
  styleUrls: ['./dynamic-datatable.component.scss']
})
export class DynamicDatatableComponent implements OnDestroy {
  @ViewChild(ContextMenuComponent) contextMenu!: ContextMenuComponent;

  @Input() headers: TableHeader[] = [];
  @Input() exportHeaders?: TableHeader[];
  @Input() tableData: any = [];
  @Input() tableDataMap: any[] = [];

  @Output() editClicked: EventEmitter<any> = new EventEmitter<any>();
  @Output() rowClicked: EventEmitter<any> = new EventEmitter<any>();
  @Output() filterChanged: EventEmitter<any> = new EventEmitter<any>();
  @Output() selectedItemsChange: EventEmitter<any[]> = new EventEmitter<any[]>();

  @Input() enablefilter: boolean = false;
  @Input() buttonConfig: any[] = [];
  @Input() rowBtnConfig: any[] = [];
  @Input() showTypeField: boolean = false;
  @Input() showQuickSearch?: boolean;

  /**
   * When filter panel is enabled (enablefilter = true), common-filter already provides
   * the search input before the date fields. Hide the toolbar quick search by default
   * to avoid having two search options on list pages, unless explicitly overridden.
   */
  get isQuickSearchVisible(): boolean {
    if (this.showQuickSearch !== undefined && this.showQuickSearch !== null) {
      return this.showQuickSearch;
    }
    return !this.enablefilter;
  }

  /** default true so Export to PDF appears alongside Export to Excel by default, same as
   *  data-table.component.ts's single always-both Export menu. Screens that own a bespoke
   *  document PDF (quotation/orders) explicitly bind this to false to keep it hidden. */
  @Input() enablePdfDownload: boolean = true;
  @Output() pdfDownloadClicked: EventEmitter<void> = new EventEmitter<void>();

  @Input() discisionButtonConfig: any = {};
  @Input() type: any = 'Select';

  totalRecords: any;
  totalPages: any;
  currentPage: any;
  itemsPerPage = 50;
  itemsPerPageOptions = [25, 50, 75, 100]; // Options for items per page dropdown
  filteredData: any[] = [];
  searchTerm = '';
  sortBy = '';
  sortDirection = 'asc'; // 'asc' or 'desc'
  selectedItems: number[] = [];

  // ── filter / source inputs ────────────────────────────────────────────
  @Input() filterData: any = [];
  /** passed through to <app-common-filter>; default keeps the existing list for every other screen */
  @Input() statusList: any[] = [
    { label: 'Open', value: 'Open' },
    { label: 'Closed', value: 'Closed' },
    { label: 'Cancelled', value: 'Cancelled' },
    { label: 'Pending', value: 'Pending' },
  ];
  /** passed through to <app-common-filter> */
  @Input() showSourceFilter: boolean = false;
  /** passed through to <app-common-filter> */
  @Input() sourceList: any[] = [];

  selectedRow: any = null;

  @Input() contextMenuOptions: any[] = [
  ];

  @Output() contextMenuOptionSelected: EventEmitter<any> = new EventEmitter<any>();

  // ── toolbar redesign (presentation only — no change to data/API contract) ──
  /** Branded Excel export (same template as data-table.component.ts / IconButtonService.exportToExcel).
   *  Opt-out per screen with [enableCsvExport]="false". Input name kept for backward compatibility. */
  @Input() enableCsvExport: boolean = true;
  /** Branded print (same iframe/print pattern as data-table.component.ts's printTable()). Default on. */
  @Input() enablePrint: boolean = true;
  /** optional accessible name for the <table> (screen readers). Defaults to a generic label. */
  @Input() caption: string = '';
  /** report/master name (screen name) shown on Excel/PDF/Print — see `reportTitle` getter for fallback */
  @Input() title: string = '';
  /** shown on the branded Excel/PDF/Print footer — defaults to IconButtonService's own 'Tendering and Sales' */
  @Input() moduleName: string = '';
  isExportingExcel = false;
  isExportingPdf = false;
  private fileUrl = DattaConfig.fileUrl;

  /** the <app-common-filter> instance (via template ref — avoids a class import cycle through SharedModule) */
  @ViewChild('commonFilterRef') commonFilter?: any;
  @ViewChild('searchData') searchData?: ElementRef<HTMLInputElement>;
  @ViewChild('colMenu') colMenu?: ElementRef<HTMLElement>;
  @ViewChild('exportMenu') exportMenu?: ElementRef<HTMLElement>;

  filterPanelOpen = true;      // preserves today's "filters always visible" default; user can collapse
  columnMenuOpen = false;
  exportMenuOpen = false;
  hiddenColumnKeys = new Set<string>();   // local hide/show — `headers` is never mutated
  private colPrefsKey = '';
  private pristineData: any[] = [];        // unfiltered source for local search (fixes progressive-filter bug)
  private searchDebounce: any;

  // ── RxJS search pipeline (merged from file 2) ─────────────────────────
  private searchSubject = new Subject<string>();
  private searchSub!: Subscription;

  // ── state inputs (all optional — default = today's behaviour) ──────────
  /** parent binds its own in-flight flag; shows a spinner / skeleton without touching data */
  @Input() loading: boolean = false;
  /** truthy → render the error state instead of the grid */
  @Input() error: any = null;
  /** shown in the error state — keep it user-facing, never a raw exception */
  @Input() errorMessage: string = 'We couldn’t load this data.';
  readonly skeletonRows = Array.from({ length: 6 });

  // ── perf: values derived from @Inputs, recomputed only when those change
  //    (avoids re-running .filter() / Object.keys() on every change-detection pass) ──
  private _visibleHeaders: TableHeader[] = [];
  hasActionsColumn = false;
  activeFilterChips: { key: string; label: string }[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private masterService: MasterdataService,
    private toastr: ToastrService,
    private loadingService: LoadingService,
    private iconButtonService: IconButtonService,
  ) {
    // debounced server-side search pipeline (file 2)
    this.searchSub = this.searchSubject
      .pipe(debounceTime(400), distinctUntilChanged())
      .subscribe(term => this.performServerSearch(term));
  }

  /** the report/master name shown on Excel/PDF — set via `[title]="..."`, falls back to `caption` then 'Report' */
  private get reportTitle(): string {
    const t = this.title;
    if (t && t.trim()) { return t.trim(); }
    return (this.caption && this.caption.trim()) || 'Report';
  }

  ngOnChanges(): void {
    this.restoreColumnPrefs();
    this.recomputeDerived();
    this.recomputeChips();
    const records = (this.tableData && this.tableData.records) || [];
    this.pristineData = records.slice();
    this.filteredData = records.slice();
    this.totalRecords = this.tableData?.totalRecords;
    this.totalPages = this.tableData?.totalPages;
    this.currentPage = this.tableData?.currentPage || 1;
    if (this.searchTerm && this.searchTerm.trim()) {
      this.applyFilter();
    }
  }

  ngOnDestroy(): void {
    clearTimeout(this.searchDebounce);
    this.searchSub?.unsubscribe();
  }

  // ── perf: trackBy fns (stable DOM across re-fetch / sort / filter / paging) ──
  trackRow = (i: number, row: any): any => (row && row.id != null ? row.id : i);
  trackHeader = (_i: number, h: TableHeader): string => h.key;
  trackIndex = (i: number): number => i;

  /** recompute the visible-column list + action-column flag (cheap; only on input change) */
  private recomputeDerived(): void {
    this._visibleHeaders = (this.headers || []).filter(h => !this.hiddenColumnKeys.has(h.key));
    this.hasActionsColumn =
      (this.buttonConfig && this.buttonConfig.length > 0) ||
      (this.discisionButtonConfig && Object.keys(this.discisionButtonConfig).length > 0);
  }
  private recomputeChips(): void {
    const f = this.filterData || {};
    const chips: { key: string; label: string }[] = [];
    if (f.search && String(f.search).trim()) { chips.push({ key: 'search', label: `Search: "${String(f.search).trim()}"` }); }
    if (f.status && f.status !== 'All') { chips.push({ key: 'status', label: `Status: ${f.status}` }); }
    if (f.type && f.type !== 'All') { chips.push({ key: 'type', label: `Type: ${f.type}` }); }
    this.activeFilterChips = chips;
  }

  // ── toolbar: getters ──────────────────────────────────────────────────────
  get visibleHeaders(): TableHeader[] { return this._visibleHeaders; }
  get showExport(): boolean {
    return !!(this.enableCsvExport || this.enablePdfDownload);
  }
  /** exactly mirrors the <th> *ngIf conditions so the empty-state cell spans every rendered column */
  get emptyColspan(): number {
    return this.visibleHeaders.length
      + (this.type !== 'multiSelect' ? 1 : 0)   // # column
      + (this.hasActionsColumn ? 1 : 0)         // Actions column
      + (this.type === 'multiSelect' ? 1 : 0);  // Choose column
  }
  get searchActive(): boolean {
    return !!(this.searchTerm && this.searchTerm.trim());
  }
  get activeFilterCount(): number { return this.activeFilterChips.length; }
  get hasActiveFilters(): boolean { return this.activeFilterChips.length > 0; }

  // ── loading / empty / error state ─────────────────────────────────────────
  get showSkeleton(): boolean { return !this.error && !!this.loading && this.pagedData.length === 0; }
  get showBusyOverlay(): boolean { return !this.error && !!this.loading && this.pagedData.length > 0; }
  get showEmpty(): boolean { return !this.error && !this.loading && this.pagedData.length === 0; }
  get showRows(): boolean { return !this.error && !this.showSkeleton; }
  get emptyIsFiltered(): boolean { return this.searchActive || this.hasActiveFilters; }
  get skeletonCols(): any[] { return Array.from({ length: this.emptyColspan }); }

  // ── pagination footer (display only — pager methods & event contract unchanged) ──
  get rangeStart(): number {
    if (!this.pagedData.length) { return 0; }
    return (Number(this.currentPage || 1) - 1) * Number(this.itemsPerPage || 0) + 1;
  }
  get rangeEnd(): number {
    if (!this.pagedData.length) { return 0; }
    return this.rangeStart + this.pagedData.length - 1;
  }

  /** re-fires the last query through the existing `filterChanged` channel that every parent already handles */
  retryLoad(): void {
    this.filterChanged.emit({
      ...(this.filterData || {}),
      currentPage: this.currentPage || 1,
      perPage: this.itemsPerPage,
    });
  }

  // ── toolbar: search ───────────────────────────────────────────────────────
  /**
   * Search input handler.
   * Local client-side filter (file 1's debounce) runs immediately; the RxJS
   * pipeline (file 2) additionally fires the debounced server-side search so
   * parents that fetch fresh data still get notified.
   */
  onSearchInput(): void {
    // local filter (client-side)
    clearTimeout(this.searchDebounce);
    this.searchDebounce = setTimeout(() => this.applyFilter(), 250);

    // server-side search (rx pipeline)
    this.searchSubject.next((this.searchTerm || '').trim());
  }
  clearSearch(): void {
    this.searchTerm = '';
    clearTimeout(this.searchDebounce);
    this.applyFilter();
    this.searchData?.nativeElement?.focus();
  }

  /**
   * Server-side search emit (file 2). Resets to page 1 and includes the search
   * term in the outgoing payload so parents can fetch new data.
   */
  private performServerSearch(term: string): void {
    this.currentPage = 1;
    const updatedFilter = {
      ...this.filterData,
      search: term,
      currentPage: this.currentPage,
      perPage: this.itemsPerPage,
    };
    this.filterData = updatedFilter;
    this.recomputeChips();
    this.filterChanged.emit(updatedFilter);
  }

  // ── toolbar: filters ──────────────────────────────────────────────────────
  toggleFilterPanel(): void { this.filterPanelOpen = !this.filterPanelOpen; }

  clearAllFilters(): void {
    const cf = this.commonFilter;
    if (cf?.filterForm) {
      const today = new Date().toISOString().slice(0, 10);
      let startDate = today;
      try { startDate = cf.getPrevMonth(new Date()); } catch { /* keep today */ }
      cf.filterForm.reset({ search_based_on: '', search: '', startDate, endDate: today, status: 'All', type: 'All' });
      cf.applyFilters();
    } else {
      this.onFilterChanged({ currentPage: 1, perPage: this.itemsPerPage });
    }
  }
  removeFilterChip(key: string): void {
    const cf = this.commonFilter;
    if (cf?.filterForm) {
      if (key === 'search') { cf.filterForm.patchValue({ search: '' }); }
      else if (key === 'status') { cf.filterForm.patchValue({ status: 'All' }); }
      else if (key === 'type') { cf.filterForm.patchValue({ type: 'All' }); }
      cf.applyFilters();
    } else {
      const next = { ...(this.filterData || {}) };
      delete next[key];
      this.onFilterChanged(next);
    }
  }

  // ── toolbar: column visibility ────────────────────────────────────────────
  toggleColumnMenu(): void {
    this.columnMenuOpen = !this.columnMenuOpen;
    this.exportMenuOpen = false;
    if (this.columnMenuOpen) { this.focusInto(() => this.colMenu); }
  }
  /** move keyboard focus onto the first control of a just-opened popover */
  private focusInto(get: () => ElementRef<HTMLElement> | undefined): void {
    setTimeout(() => {
      const menu = get()?.nativeElement;
      const first = menu?.querySelector<HTMLElement>('.dt-menu__item input, .dt-menu__item, .dt-menu__head button');
      first?.focus();
    });
  }
  /** close both popovers and hand focus back to the trigger (keyboard: Esc / Tab-out) */
  closeMenusReturnFocus(trigger?: HTMLElement): void {
    this.columnMenuOpen = false;
    this.exportMenuOpen = false;
    trigger?.focus();
  }
  onMenuFocusOut(event: FocusEvent, which: 'columns' | 'export'): void {
    const wrap = event.currentTarget as HTMLElement;
    const next = event.relatedTarget as Node | null;
    if (wrap && !wrap.contains(next)) {
      if (which === 'columns') { this.columnMenuOpen = false; } else { this.exportMenuOpen = false; }
    }
  }
  isColumnVisible(key: string): boolean { return !this.hiddenColumnKeys.has(key); }
  toggleColumn(key: string): void {
    const next = new Set(this.hiddenColumnKeys);
    if (next.has(key)) { next.delete(key); } else { next.add(key); }
    this.hiddenColumnKeys = next;
    this.recomputeDerived();
    this.persistColumnPrefs();
  }
  resetColumns(): void {
    this.hiddenColumnKeys = new Set();
    this.recomputeDerived();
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

  // ── toolbar: export ───────────────────────────────────────────────────────
  toggleExportMenu(): void {
    this.exportMenuOpen = !this.exportMenuOpen;
    this.columnMenuOpen = false;
    if (this.exportMenuOpen) { this.focusInto(() => this.exportMenu); }
  }
  /**
   * If a parent has bound `(pdfDownloadClicked)` (e.g. Purchase Order / Quotation / Compare Quote —
   * each generates its own bespoke document PDF server-side), keep deferring to it, unchanged.
   * Otherwise generate the same branded report/master PDF as data-table.component.ts.
   */
  exportPdf(): void {
    this.exportMenuOpen = false;
    if (this.pdfDownloadClicked.observers.length > 0) {
      this.downloadPdf();
      return;
    }
    this.exportToPdf();
  }

  /**
   * Client-side CSV export of the current page — no dependency on any service,
   * just a Blob + a hidden <a> click. (merged from file 2)
   */
  exportCsv(): void {
    this.exportMenuOpen = false;
    const cols = this.visibleHeaders;
    const rows = this.pagedData || [];
    const esc = (v: any) => {
      const s = v == null ? '' : String(v);
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const lines = [
      cols.map(c => esc(c.display)).join(','),
      ...rows.map(r => cols.map(c => esc(this.getDisplayValue(r, c))).join(',')),
    ];
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'export_' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  /**
   * Exports the current search/filtered result set (all matching rows, not just the visible page)
   * to .xlsx — reuses IconButtonService.exportToExcel(), the same branded template (company logo,
   * report title, date range, styled header, grand-total row, employee signature) used by the app's
   * own report screens and by data-table.component.ts, so both shared tables produce identical output.
   */
  async exportToExcel(): Promise<void> {
    this.exportMenuOpen = false;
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
      // know about our `header.condition` transform, so resolve those into the data first.
      const exportRows = this.withResolvedConditions(rows, exportHeaders);
      await this.iconButtonService.exportToExcel(
        exportRows,
        this.reportTitle,
        exportHeaders,
        undefined,
        undefined,
        undefined,
        undefined,
        // this.moduleName || undefined,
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

  /**
   * Exports the current search/filtered result set to .pdf — same branded layout as
   * data-table.component.ts / the app's own report PDFs: company logo, centered title, blue grid
   * header, module name + employee name + signature footer. Landscape for wide tables, table
   * header repeats on every page.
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
        columnStyles[index] = { halign: header.format === 'numberFormat' ? 'right' : 'left' };
      });

      autoTable(doc, {
        head: [headerRow],
        body: dataRows,
        startY,
        theme: 'grid',
        styles: { fontSize: 7, cellPadding: 1.5, overflow: 'linebreak', valign: 'middle' },
        headStyles: { fillColor: [41, 128, 185], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7, halign: 'center', valign: 'middle' },
        columnStyles,
        showHead: 'everyPage',
      });

      const finalY = (doc as any).lastAutoTable.finalY;
      const footerHeight = 28;
      let currentY: number;
      if (finalY + footerHeight > pageHeight - 10) {
        doc.addPage();
        currentY = 20;
      } else {
        currentY = finalY + 10;
      }

      const moduleName = this.moduleName || 'Report';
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

  /** configured, currently-visible columns only — excludes UI-only (image) cells, anything explicitly
   *  opted out, and anything the user hid via the Columns toggle.
   *  If `exportHeaders` is explicitly provided, it is used for export. */
  private getExportableHeaders(): TableHeader[] {
    if (this.exportHeaders && this.exportHeaders.length > 0) {
      return this.exportHeaders.filter((header: TableHeader) => header.format !== 'image' && !header.excludeFromExport);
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
      return new NumberFormatPipe().transform(raw) ?? '';
    }
    return raw === null || raw === undefined ? '' : raw;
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

  /** fetches a URL (local asset or uploaded file) as a base64 data URL — used for the branded
   *  company logo / employee signature, same helper pattern as data-table.component.ts */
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

  private escapeHtml(value: string): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Prints the current search/filtered result set — same column rules as exportToExcel()/
   * exportToPdf() (configured, currently-visible headers only). Built in an off-screen iframe
   * with its own print stylesheet, so the browser print dialog only ever sees the title + table —
   * never the app shell (sidebar, header, dynamic tabs) or this component's own toolbar/pagination.
   * Same branded identity (company logo, blue header, module/employee footer) as
   * exportToExcel()/exportToPdf() — same implementation as data-table.component.ts's printTable().
   */
  async printTable(): Promise<void> {
    this.exportMenuOpen = false;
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
      const moduleName = this.moduleName || 'Report';
      const empDetails = JSON.parse(localStorage.getItem('empDetails') || '{}');

      let logoDataUrl = '';
      try { logoDataUrl = await this.fetchBase64('assets/images/chennai_logo.gif'); } catch { /* logo optional */ }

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
  @page { size: ${orientation}; margin: 14mm 10mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; margin: 0; color: #1a1a1a; }
  .print-header { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
  .print-header img { height: 40px; }
  .print-header h1 { font-size: 16px; margin: 0; flex: 1; text-align: center; }
  .print-meta { font-size: 10px; color: #555; margin-bottom: 10px; }
  table { width: 100%; border-collapse: collapse; table-layout: auto; }
  thead { display: table-header-group; }
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #999; padding: 4px 6px; font-size: 9px; text-align: left; word-break: break-word; }
  th { background: rgb(41, 128, 185); color: #fff; }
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

  // ── toolbar: dismiss menus ────────────────────────────────────────────────
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.columnMenuOpen && !this.exportMenuOpen) { return; }   // nothing open → skip the DOM walk
    const target = event.target as HTMLElement;
    if (target && !target.closest('.dt-toolbar')) {
      this.columnMenuOpen = false;
      this.exportMenuOpen = false;
    }
  }
  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (!this.columnMenuOpen && !this.exportMenuOpen) { return; }
    this.columnMenuOpen = false;
    this.exportMenuOpen = false;
  }

  getButtonConfig(item: any) {


    const buttons = this.discisionButtonConfig[item.status];


    return buttons;
  }

  hasButtons(item: any): boolean {
    return (this.buttonConfig && this.buttonConfig.length > 0) ||
      (this.discisionButtonConfig && this.discisionButtonConfig[item.status]?.length > 0);
  }

  /**
   * CSS class that colours the status text (replaces the old status badge).
   * Covers both the statutory-compliance auto statuses (Overdue / Expired /
   * Due Soon / Completed) and the existing workflow statuses, using the same
   * colour meaning the badge used to convey.
   */
  cellHighlightClass(status: string): string {
    switch (status) {
      case 'Open':
      case 'Rejected':
      case 'Overdue':
      case 'Expired':
        return 'sc-status-danger';
      case 'Draft':
      case 'Draft Estimated':
      case 'Pending':
      case 'WIP':
      case 'Due Soon':
        return 'sc-status-warning';
      case 'Submitted':
      case 'Estimate Submitted':
      case 'Estimated':
      case 'Estimate Prepare':
      case 'Not Applicable':
        return 'sc-status-muted';
      case 'Reviewed':
      case 'Revised':
      case 'In Progress':
        return 'sc-status-info';
      case 'Closed':
      case 'Approved':
      case 'Quoted':
      case 'Cancelled':
      case 'Awaiting Order':
      case 'Completed':
      case 'Filed':
        return 'sc-status-success';
      default:
        return '';
    }
  }

  /**
   * Resolve the class(es) for a data cell:
   *   - caller-supplied `cellClass` (string OR function — merged from both versions)
   *   - plus the status highlight for the `status` column
   */
  getCellClass(item: any, header: any): string {
    const classes: string[] = [];

    // cellClass can be a string OR a function
    if (header?.cellClass) {
      const c = typeof header.cellClass === 'function' ? header.cellClass(item) : header.cellClass;
      if (c) classes.push(c);
    }

    // status highlight
    if (header?.key === 'status') {
      const hl = this.cellHighlightClass(this.getDisplayValue(item, header));
      if (hl) classes.push(hl);
    }
    return classes.join(' ');
  }

  getDisplayValue(item: any, header: any): string {
    if (header.condition) {
      if (typeof header.condition === 'function') {
        return header.condition(item);
      }
    }
    return this.getNestedProperty(item, header.key);
  }

  getNestedProperty(obj: any, key: string): any {
    if (obj == null || key == null) { return undefined; }
    // fast path — the overwhelming majority of keys have no dot
    if (key.indexOf('.') === -1) { return obj[key]; }
    return key.split('.').reduce((o, p) => o && o[p], obj);
  }

  onEdit(item: any): void {
    this.editClicked.emit(item);
  }

  onRowClick(item: any) {
    this.selectedRow = item;
    this.rowClicked.emit(item);
  }

  onFilterChanged(item: any): void {
    // item.currentPage = this.currentPage;
    item.currentPage = 1;
    this.currentPage = 1;
    item.perPage = this.itemsPerPage;
    this.filterData = item;
    this.recomputeChips();
    this.filterChanged.emit(item);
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
    //console.log('Selected Items:', this.selectedItems);
  }

  applyFilter(): void {
    const source = this.pristineData || [];
    const lowerCaseTerm = (this.searchTerm || '').toLowerCase().trim();

    if (!lowerCaseTerm) {
      // clearing the search restores every row (was previously irreversible —
      // it filtered the already-filtered set)
      this.filteredData = source.slice();
    } else {
      this.filteredData = source.filter(item => {
        return this.headers.some(header => {
          const value = this.getDisplayValue(item, header);
          return value && value.toString().toLowerCase().includes(lowerCaseTerm);
        });
      });
    }

    if (this.sortBy) { this.sortData(this.sortBy); } // re-apply an active sort only (skip the no-op sort when unsorted)
    this.currentPage = 1; // Reset to first page when filtering changes
  }

  changePageSize(event: any): void {
    this.itemsPerPage = parseInt(event.target.value, 10);
    this.applyPagination();
    this.filterChanged.emit({ ...this.filterData, currentPage: this.currentPage, perPage: this.itemsPerPage });

  }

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

  applyPagination(): void {
    // Apply the necessary logic to handle pagination
    this.currentPage = 1;
    this.filterChanged.emit({ ...this.filterData, currentPage: this.currentPage, perPage: this.itemsPerPage });
  }

  get pagedData(): any[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    //return this.filteredData.slice(startIndex, startIndex + this.itemsPerPage);
    return this.filteredData;
  }

  getButtonIcon(name: string): string {
    switch (name.toLowerCase()) {
      case 'edit':
        return 'fa fa-edit';
      case 'view':
        return 'fa fa-eye';
      case 'delete':
        return 'fa fa-trash';
      case 'download':
        return 'fa fa-download';
      case 'excel':
        return 'fa fa-file-excel';
      case 'approve':
        return 'fa fa-check';
      case 'reject':
        return 'fa fa-times';
      case 'qr':
        return 'fa fa-qrcode';
      case 'cancel':
        return 'fa fa-ban';
      default:
        return 'fa fa-cog';
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      //console.log("nextfilterData:",this.filterData);
      this.filterChanged.emit({ ...this.filterData, currentPage: this.currentPage, perPage: this.itemsPerPage });
    }
  }

  prevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.filterChanged.emit({ ...this.filterData, currentPage: this.currentPage, perPage: this.itemsPerPage });
    }
  }

  firstPage(): void {
    this.currentPage = 1;
    this.filterChanged.emit({ ...this.filterData, currentPage: this.currentPage, perPage: this.itemsPerPage });
  }

  lastPage(): void {
    this.currentPage = this.totalPages;
    this.filterChanged.emit({ ...this.filterData, currentPage: this.currentPage, perPage: this.itemsPerPage });
  }

  toggleCheckbox(item: any): void {
    // operate on the rendered rows — `tableData` is the { records, … } envelope, not an array
    this.pagedData.forEach(i => i.selected = false); // single-select: clear the others
    item.selected = true;
    this.emitSelectedItems();
  }

  getSelectedItems(): any[] {
    return this.pagedData.filter(item => item.selected).map(item => item.id);
  }

  emitSelectedItems(): void {
    this.selectedItemsChange.emit(this.getSelectedItems());
  }

  showSelectedItems(): void {
    const selectedItems = this.getSelectedItems();
    //console.log('Selected Items:', selectedItems);
    alert('Selected Items: ' + JSON.stringify(selectedItems));
  }

  downloadPdf() {
    this.pdfDownloadClicked.emit();
  }
  onRightClick(event: MouseEvent, item: any): void {
    event.preventDefault();
    if (this.contextMenuOptions) {
      // Evaluate disabled for this specific item
      const resolvedOptions = this.contextMenuOptions.map(opt => ({
        ...opt,
        disabled: typeof opt.disabled === 'function' ? opt.disabled(item) : opt.disabled
      }));
      this.contextMenu.show(event, item, resolvedOptions);
    }
  }

  onOptionSelected(data: any): void {
    this.contextMenuOptionSelected.emit(data);
  }
}