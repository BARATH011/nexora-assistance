// showroom-source-wise-combined.component.ts
import { Component, Input, OnInit } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import * as ExcelJS from 'exceljs';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { ToastrService } from 'ngx-toastr';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';

@Component({
  selector: 'app-showroom-source-wise-combined',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './showroom-source-wise-combined.component.html',
  styleUrl: './showroom-source-wise-combined.component.scss'
})
export class ShowroomSourceWiseCombinedComponent implements OnInit {
  get dataList(): any[] {
    return this.getCurrentData() || [];
  }
  // Table data
  sourceWiseData: any[] = [];
  branchWiseData: any[] = [];
  combinedData: any[] = [];
  branchSourceWiseData: any[] = [];
  branchSourceMap: { [branchName: string]: any[] } = {};
  expandedBranchRows: Set<string> = new Set<string>();
  branchSearchTerm: string = '';
  branchCurrentPage: number = 1;
  branchItemsPerPage: number = 50;
  branchItemsPerPageOptions: number[] = [25, 50, 75, 100];
  branchSortBy: string = '';
  branchSortDirection: 'asc' | 'desc' = 'asc';
  executive_list: any[] = [];
tele_caller_list: any[] = [];
  enableFlg: boolean = false;
  isLoading: boolean = false;
  dateError: string = '';
    @Input() state: any;
    @Input() title: any;
    @Input('itemId') itemId!: number;
    @Input('tabId') tabId!: number;
    @Input('tabFlg') tabFlg!: number;
    @Input('menuId') menuId!: number;
  // View mode
  viewMode: string = 'source'; // 'source' | 'branch' | 'combined'
  
  // Dropdown lists
  branch_list: any[] = [];
  source_list: any[] = [];
  company_list: any[] = [];

  // Filter model
  model: any = {
    startDate: '',
    endDate: '',
    source: '',
    branch_id: '',
    company_id: '',
      executive_id: '',
  executive: null,
  tele_caller_id: '',
  tele_caller: null,
   type_of_call: '',
  };

  // Source options
  sourceOptions: any[] = [];

  // ── Report Guide ────────────────────────────────────────────────────────
  showHelp = false;
  reportNotes: string[] = [
    'Provides multi-dimensional analytical reporting on sales lead conversions across acquisition sources and branch showrooms.',
    'Features 3 switchable views: "Source Wise" (by channel), "Branch Wise" (expandable region accordion with sub-source breakdown), and "Combined View".',
    'Categorizes lead pipelines by status: Total leads, Hot, Warm, Cold, Closed/Booked, Lost, and Canceled alongside closed conversion values.',
    'Filters by date range, Source channel, Type of Call (Domestic/Commercial), Branch, Company, Sales Executive, and Tele Caller.'
  ];
  columnGuide = [
    { column: 'SOURCE', source: 'Lead Source Master', explanation: 'Marketing or lead acquisition channel (e.g., IndiaMart, TradeIndia, Walk-in, Website).' },
    { column: 'REGION / BRANCH', source: 'Branch Master', explanation: 'Operating showroom branch or regional sales territory.' },
    { column: 'TOTAL / Grand Total', source: 'Calculated Aggregate', explanation: 'Total count of customer enquiries received in the period.' },
    { column: 'HOT / HOT CALL VALUE', source: 'Enquiry Follow-up', explanation: 'Number and potential value of active high-interest opportunities close to booking.' },
    { column: 'WARM', source: 'Enquiry Follow-up', explanation: 'Number of interested prospects undergoing product discussions and quotations.' },
    { column: 'COLD', source: 'Enquiry Follow-up', explanation: 'Enquiries with low immediate purchase intent or extended decision timelines.' },
    { column: 'CLOSED / CLOSED VALUE', source: 'Sales Order / Enquiry', explanation: 'Number of successfully booked sales orders and their total booked transaction value.' },
    { column: 'LOST / LOST VALUE', source: 'Enquiry Follow-up', explanation: 'Number and estimated value of enquiries lost to competitors or dropped by client.' },
    { column: 'CANCEL / CANCELED', source: 'Enquiry Follow-up', explanation: 'Enquiries invalidated or formally canceled.' },
    { column: 'FORWARD CALL', source: 'Enquiry Follow-up', explanation: 'Leads forwarded to branches or field executives for on-site visits and demos.' },
    { column: 'EXE RESPONSE NOT RECEIVED', source: 'Enquiry Follow-up', explanation: 'Forwarded enquiries awaiting follow-up status feedback from assigned sales executives.' }
  ];

  // Table headers for Source Wise view
  sourceTableHeaders = [
    { key: 'source_name', display: 'SOURCE' },
    { key: 'total', display: 'TOTAL' },
    // { key: 'booked', display: 'BOOKED' },
    // { key: 'booked_value', display: 'BOOKED VALUE' },
    { key: 'closed', display: 'CLOSED' },
    { key: 'closed_value', display: 'CLOSED VALUE' },
    { key: 'hot', display: 'HOT' },
    { key: 'hot_value', display: 'HOT CALL VALUE' },
    { key: 'warm', display: 'WARM' },
    { key: 'cold', display: 'COLD' },
    { key: 'cancel', display: 'CANCEL' },
    { key: 'lost', display: 'LOST' },
    { key: 'forward_call', display: 'FORWARD CALL' }
  ];

  // Table headers for Branch Wise view
  branchTableHeaders = [
    { key: 'branch_name', display: 'REGION' },
    { key: 'total', display: 'TOTAL' },
    { key: 'hot', display: 'HOT' },
    { key: 'warm', display: 'WARM' },
    // { key: 'booked', display: 'BOOKED' },
    // { key: 'booked_value', display: 'BOOKED VALUE' },
    { key: 'closed', display: 'CLOSED' },
    { key: 'closed_value', display: 'CLOSED VALUE' },
    { key: 'lost', display: 'LOST' },
    { key: 'lost_value', display: 'LOST VALUE' },
    { key: 'cancel', display: 'Cancel' }
  ];

  typeOfCallOptions = [
  { value: '', label: 'All' },
  { value: 'Domestic', label: 'Domestic' },
  { value: 'Commercial', label: 'Commercial' },
  // { value: 'International', label: 'International' }
];


  // Table headers for Combined view
  combinedTableHeaders = [
    { key: 'source_name', display: 'SOURCE' },
    { key: 'grand_total', display: 'Grand Total' },
    // { key: 'booked', display: 'BOOKED' },
    // { key: 'booked_value', display: 'BOOKED VALUE' },
    { key: 'closed', display: 'CLOSED' },
    { key: 'closed_value', display: 'CLOSED VALUE' },
    { key: 'hot', display: 'HOT' },
    { key: 'warm', display: 'Warm' },
    { key: 'canceled', display: 'CANCELED' },
    { key: 'order_lost', display: 'ORDER LOST' },
    { key: 'exe_response_not_received', display: 'EXE RESPONSE NOT RECEIVED' }
  ];

  imageUrl: string = 'assets/images/haima_header.png';
  selectedBranchName: string = '';
  searchIconActive: boolean;

  constructor(
    private apiService: ApiService,
    private loadingService: LoadingService,
    private toastr: ToastrService,
       private modalService: NgbModal,
  ) { }

  ngOnInit(): void {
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
        this.company_list = res.data.company_list || [];
        this.source_list = res.data.source_list || [];
        this.executive_list = res.data.employee_list || [];
        this.tele_caller_list = res.data.employee_list || [];
        
        this.sourceOptions = [
          { value: '', label: 'All' },
          ...(this.source_list.map((s: any) => ({ 
            value: s.source_code, 
            label: s.source 
          })) || [])
        ];
      }
    },
    error: () => {
      this.toastr.error('Failed to load dropdown data', 'Error');
    }
  });
}

// Add modal methods for executive and telecaller
openAddModal(type: string): void {
  const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
  let modalRef: any;

  if (type === 'executive') {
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
      source: '',
      type_of_call: '',
      branch_id: '',
      company_id: '',
      executive_id: '',
      executive: null,
      tele_caller_id: '',
      tele_caller: null,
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

  // ── View Mode Change ──────────────────────────────────────────────────
  changeViewMode(mode: string): void {
    this.viewMode = mode;
    if (mode === 'combined' && this.model.branch_id) {
      const selectedBranch = this.branch_list.find(b => b.id === this.model.branch_id);
      this.selectedBranchName = selectedBranch?.name || '';
    }
    // Data is already loaded, just switch view
  }

  // ── Load Data ──────────────────────────────────────────────────────────
  loadData(): void {
    this.loadingService.show();

    const payload = {
      startDate: this.model.startDate,
      endDate: this.model.endDate,
      source: this.model.source || null,
      branch_id: this.model.branch_id || null,
      company_id: this.model.company_id || null,
       executive_id: this.model.executive_id || null,
    tele_caller_id: this.model.tele_caller_id || null,
     type_of_call: this.model.type_of_call || null,
    };

    this.apiService.post('reports/getShowroomSourceWiseCombined', payload)
      .subscribe({
        next: (response: any) => {
          if (response.status === 'success') {
            const data = response.data;
            
            // Source Wise Data
            this.sourceWiseData = data.source_wise || [];
            
            // Branch Wise Data
            this.branchWiseData = data.branch_wise || [];
            
            // Combined Data
            this.combinedData = data.combined_data || [];

            // Branch Source Wise Data
            this.branchSourceWiseData = data.branch_source_wise || [];
            this.buildBranchSourceMap();
            
            if (this.sourceWiseData.length === 0 && this.branchWiseData.length === 0 && this.combinedData.length === 0) {
              this.toastr.info('No records found for the selected criteria', 'Info');
            } else {
              this.toastr.success('Data loaded successfully', 'Success');
            }
          } else {
            this.sourceWiseData = [];
            this.branchWiseData = [];
            this.combinedData = [];
            this.branchSourceWiseData = [];
            this.branchSourceMap = {};
            this.expandedBranchRows.clear();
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

  // ── Branch Accordion & Breakdown Methods ────────────────────────────
  buildBranchSourceMap(): void {
    this.branchSourceMap = {};
    (this.branchSourceWiseData || []).forEach((item: any) => {
      const bName = item.branch_name || 'Not Forwarded';
      if (!this.branchSourceMap[bName]) {
        this.branchSourceMap[bName] = [];
      }
      this.branchSourceMap[bName].push(item);
    });
  }

  toggleBranchRow(branchName: string): void {
    if (this.expandedBranchRows.has(branchName)) {
      this.expandedBranchRows.delete(branchName);
    } else {
      this.expandedBranchRows.add(branchName);
    }
  }

  isBranchExpanded(branchName: string): boolean {
    return this.expandedBranchRows.has(branchName);
  }

  expandAllBranches(): void {
    const list = this.getFilteredBranchData();
    list.forEach((b: any) => {
      if (b.branch_name) {
        this.expandedBranchRows.add(b.branch_name);
      }
    });
  }

  collapseAllBranches(): void {
    this.expandedBranchRows.clear();
  }

  areAllBranchesExpanded(): boolean {
    const list = this.getFilteredBranchData();
    return list.length > 0 && list.every((b: any) => this.expandedBranchRows.has(b.branch_name));
  }

  toggleAllBranches(): void {
    if (this.areAllBranchesExpanded()) {
      this.collapseAllBranches();
    } else {
      this.expandAllBranches();
    }
  }

  getBranchSources(branchName: string): any[] {
    return this.branchSourceMap[branchName] || [];
  }

  getBranchTotal(branchName: string, field: string): number {
    const sources = this.getBranchSources(branchName);
    return sources.reduce((sum: number, item: any) => sum + (parseFloat(item[field]) || 0), 0);
  }

  getBranchGrandTotal(field: string): number {
    const data = this.getFilteredBranchData();
    return data.reduce((sum: number, item: any) => sum + (parseFloat(item[field]) || 0), 0);
  }

  sortBranchData(key: string): void {
    if (this.branchSortBy === key) {
      this.branchSortDirection = this.branchSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.branchSortBy = key;
      this.branchSortDirection = 'asc';
    }
  }

  getFilteredBranchData(): any[] {
    let list = this.branchWiseData || [];
    if (this.branchSearchTerm && this.branchSearchTerm.trim()) {
      const q = this.branchSearchTerm.trim().toLowerCase();
      list = list.filter((b: any) => (b.branch_name || '').toLowerCase().includes(q));
    }
    if (this.branchSortBy) {
      list = [...list].sort((a: any, b: any) => {
        const valA = a[this.branchSortBy];
        const valB = b[this.branchSortBy];
        const numA = parseFloat(valA);
        const numB = parseFloat(valB);
        let comp = 0;
        if (!isNaN(numA) && !isNaN(numB)) {
          comp = numA - numB;
        } else {
          comp = String(valA || '').localeCompare(String(valB || ''));
        }
        return this.branchSortDirection === 'asc' ? comp : -comp;
      });
    }
    return list;
  }

  getPagedBranchData(): any[] {
    const data = this.getFilteredBranchData();
    const start = (this.branchCurrentPage - 1) * this.branchItemsPerPage;
    return data.slice(start, start + this.branchItemsPerPage);
  }

  get branchTotalPages(): number {
    const data = this.getFilteredBranchData();
    return Math.ceil(data.length / this.branchItemsPerPage) || 1;
  }

  get branchRangeStart(): number {
    const data = this.getFilteredBranchData();
    if (!data.length) return 0;
    return (this.branchCurrentPage - 1) * this.branchItemsPerPage + 1;
  }

  get branchRangeEnd(): number {
    const data = this.getFilteredBranchData();
    if (!data.length) return 0;
    return Math.min(this.branchCurrentPage * this.branchItemsPerPage, data.length);
  }

  onBranchSearchChange(): void {
    this.branchCurrentPage = 1;
  }

  onBranchPageSizeChange(event: any): void {
    this.branchItemsPerPage = Number(event.target.value);
    this.branchCurrentPage = 1;
  }

  changeBranchPage(page: number): void {
    if (page >= 1 && page <= this.branchTotalPages) {
      this.branchCurrentPage = page;
    }
  }

  // ── Get Current Table Headers ──────────────────────────────────────
  getCurrentHeaders(): any[] {
    switch (this.viewMode) {
      case 'branch':
        return this.branchTableHeaders;
      case 'combined':
        return this.combinedTableHeaders;
      default:
        return this.sourceTableHeaders;
    }
  }

  // ── Get Current Data ──────────────────────────────────────────────────
  getCurrentData(): any[] {
    switch (this.viewMode) {
      case 'branch':
        return this.branchWiseData;
      case 'combined':
        return this.combinedData;
      default:
        return this.sourceWiseData;
    }
  }

  // ── Get Current Title ──────────────────────────────────────────────────
  getCurrentTitle(): string {
    switch (this.viewMode) {
      case 'branch':
        return 'Enquiry Report Branch Wise';
      case 'combined':
        return `Enquiry Report Combined${this.selectedBranchName ? ` - ${this.selectedBranchName}` : ''}`;
      default:
        return 'Enquiry Source Wise Report';
    }
  }

  // ── Export to Excel ──────────────────────────────────────────────────
  async exportToExcel(): Promise<void> {
    const currentData = this.getCurrentData();
    if (!currentData || currentData.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    const headers = this.getCurrentHeaders();
    const title = this.getCurrentTitle();
    const dateRange = `Date Range: ${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)}`;
    const filterInfo = this.getFilterInfo();
    const displayFilterInfo = (filterInfo && filterInfo !== 'All Filters Applied') ? filterInfo : '';

    const colCount = headers.length;

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Report');

    // ── Column widths ──────────────────────────────────────────────────
    sheet.columns = headers.map(h => ({ width: Math.max(h.display.length + 4, 12) }));

    let currentRow = 1;

    // ── Title row (merged, bold, centered) ───────────────────────────────
    sheet.mergeCells(currentRow, 1, currentRow, colCount);
    const titleCell = sheet.getCell(currentRow, 1);
    titleCell.value = title;
    titleCell.font = { name: 'Times New Roman', size: 16, bold: true };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(currentRow).height = 24;
    currentRow++;

    // ── Date range row (merged, centered) ─────────────────────────────────
    sheet.mergeCells(currentRow, 1, currentRow, colCount);
    const dateCell = sheet.getCell(currentRow, 1);
    dateCell.value = dateRange;
    dateCell.font = { name: 'Times New Roman', size: 12, bold: true };
    dateCell.alignment = { horizontal: 'center', vertical: 'middle' };
    currentRow++;

    // ── Filter row (merged, centered) — only if filters are active ────────
    if (displayFilterInfo) {
      sheet.mergeCells(currentRow, 1, currentRow, colCount);
      const filterCell = sheet.getCell(currentRow, 1);
      filterCell.value = displayFilterInfo;
      filterCell.font = { name: 'Times New Roman', size: 10, italic: true, color: { argb: 'FF555555' } };
      filterCell.alignment = { horizontal: 'center', vertical: 'middle' };
      currentRow++;
    }

    // ── Spacer row ──────────────────────────────────────────────────────
    currentRow++;

    // ── Header row (bold, blue fill, white text, bordered) ─────────────────
    const headerRowIndex = currentRow;
    const headerRow = sheet.getRow(headerRowIndex);
    headers.forEach((h, i) => {
      const cell = headerRow.getCell(i + 1);
      cell.value = h.display;
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
      cell.border = {
        top: { style: 'thin' }, left: { style: 'thin' },
        bottom: { style: 'thin' }, right: { style: 'thin' }
      };
    });
    headerRow.height = 20;
    currentRow++;

    // ── Data rows (bordered) ────────────────────────────────────────────
    currentData.forEach((item: any) => {
      const row = sheet.getRow(currentRow);
      headers.forEach((h, i) => {
        const cell = row.getCell(i + 1);
        const rawValue = item[h.key];
        const num = parseFloat(rawValue);
        if (!isNaN(num) && rawValue !== '' && rawValue !== null && rawValue !== undefined) {
          cell.value = num;
          cell.alignment = { horizontal: 'right' };
        } else {
          cell.value = rawValue ?? '';
          cell.alignment = { horizontal: 'left' };
        }
        cell.font = { size: 10, bold: this.viewMode === 'branch' };
        if (this.viewMode === 'branch') {
          cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFEBF5FB' }
          };
        }
        cell.border = {
          top: { style: 'thin' }, left: { style: 'thin' },
          bottom: { style: 'thin' }, right: { style: 'thin' }
        };
      });
      currentRow++;

      // In branch view, include the detailed sources under each branch
      if (this.viewMode === 'branch') {
        const sources = this.getBranchSources(item.branch_name);
        sources.forEach((src: any) => {
          const srcRow = sheet.getRow(currentRow);
          headers.forEach((h, i) => {
            const cell = srcRow.getCell(i + 1);
            let val = '';
            if (h.key === 'branch_name') {
              val = `    ↳ ${src.source_name || 'Not Assigned'}`;
            } else {
              val = src[h.key] ?? 0;
            }
            const num = parseFloat(val);
            if (!isNaN(num) && h.key !== 'branch_name' && val !== '' && val !== null) {
              cell.value = num;
              cell.alignment = { horizontal: 'right' };
            } else {
              cell.value = val;
              cell.alignment = { horizontal: 'left' };
            }
            cell.font = { size: 9, italic: h.key === 'branch_name' };
            cell.border = {
              top: { style: 'dotted' }, left: { style: 'thin' },
              bottom: { style: 'dotted' }, right: { style: 'thin' }
            };
          });
          currentRow++;
        });
      }
    });

    // ── Auto-filter on header row ────────────────────────────────────────
    sheet.autoFilter = {
      from: { row: headerRowIndex, column: 1 },
      to: { row: headerRowIndex, column: colCount }
    };

    // ── Save ─────────────────────────────────────────────────────────────
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    FileSaver.saveAs(blob, `${title.replace(/ /g, '_')}_${new Date().getTime()}.xlsx`);
  }


  // ── Export to PDF ──────────────────────────────────────────────────
  async exportToPDF(): Promise<void> {
    const currentData = this.getCurrentData();
    if (!currentData || currentData.length === 0) {
      this.toastr.warning('No data to export', 'Warning');
      return;
    }

    const filename = `${this.getCurrentTitle().replace(/ /g, '_')}_${this.model.startDate}_${this.model.endDate}.pdf`;
    const title = `${this.getCurrentTitle()} (${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)})`;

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

      const headers = this.getCurrentHeaders();
      const tableColumns = headers.map(h => h.display);
      const tableRows = currentData.map(row =>
        headers.map(h => row[h.key] || '')
      );

      const columnStyles: any = {};
      for (let i = 0; i < tableColumns.length; i++) {
        columnStyles[i] = { cellWidth: 'auto', fontSize: 7 };
      }

      (doc as any).autoTable({
        head: [tableColumns],
        body: tableRows,
        startY: startY,
        styles: { fontSize: 7, overflow: 'linebreak' },
        columnStyles: columnStyles,
        theme: 'grid',
        headStyles: {
          fillColor: [41, 128, 185],
          textColor: [255, 255, 255],
          fontSize: 8,
          fontStyle: 'bold'
        },
      });

      doc.save(filename);
    } catch (error) {
      console.error('PDF Export Error:', error);
      this.toastr.error('Failed to generate PDF', 'Error');
    }
  }

public getFilterInfo(): string {
  const parts: string[] = [];
  if (this.model.source) {
    const sourceLabel = this.sourceOptions.find(s => s.value === this.model.source)?.label || this.model.source;
    parts.push(`Source: ${sourceLabel}`);
  }
  if (this.model.branch_id) {
    const branch = this.branch_list.find(b => b.id === this.model.branch_id);
    parts.push(`Branch: ${branch?.name || this.model.branch_id}`);
  }
  if (this.model.company_id) {
    const company = this.company_list.find(c => c.id === this.model.company_id);
    parts.push(`Company: ${company?.name || this.model.company_id}`);
  }
  if (this.model.executive_id) {
    parts.push(`Executive: ${this.model.executive?.name || this.model.executive_id}`);
  }
  if (this.model.tele_caller_id) {
    parts.push(`Tele Caller: ${this.model.tele_caller?.name || this.model.tele_caller_id}`);
  }
   if (this.model.type_of_call) {  
    parts.push(`Type of Call: ${this.model.type_of_call}`);
  }
  return parts.length ? parts.join(' | ') : 'All Filters Applied';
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

  // ── Print Preview ──────────────────────────────────────────────────
  printPreview(): void {
    const currentData = this.getCurrentData();
    if (!currentData || currentData.length === 0) {
      this.toastr.warning('No data to print', 'Warning');
      return;
    }

    const printWindow = window.open('', '', 'height=600,width=1000');
    if (!printWindow) return;

    const headers = this.getCurrentHeaders();
    let tableRows = '';
    
    currentData.forEach((item: any) => {
      tableRows += `<tr>
        ${headers.map(h => `<td>${item[h.key] || ''}</td>`).join('')}
      </tr>`;
    });

    const title = this.getCurrentTitle();

    printWindow.document.write(`
      <html>
        <head>
          <title>${title}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; }
            .report-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            .report-table th, .report-table td { 
              text-align: center; padding: 6px 8px; border: 1px solid #000; 
              font-size: 11px;
            }
            .report-table th { background-color: #f2f2f2; font-weight: bold; }
            .report-table .text-right { text-align: right; }
            .header-image { display: block; margin: 0 auto; width: 100%; max-width: 150px; height: auto; }
            .print-title { text-align: center; font-size: 16px; font-weight: bold; margin: 10px 0; }
            .filter-info { text-align: center; font-size: 12px; margin-bottom: 15px; }
          </style>
        </head>
        <body>
          <div style="text-align: center; margin-bottom: 15px;">
            <img src="${this.imageUrl}" class="header-image" alt="Header" />
            <h4 style="margin: 5px 0;">${title}</h4>
            <p style="margin: 0; font-size: 12px;">
              Period: ${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)}
            </p>
            <p style="margin: 0; font-size: 11px;">${this.getFilterInfo()}</p>
          </div>
          <table class="report-table">
            <thead>
              <tr>
                ${headers.map(h => `<th>${h.display}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${tableRows}
            </tbody>
          </table>
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 500);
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