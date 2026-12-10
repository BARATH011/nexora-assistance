import { Component, OnInit, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FindJournalentryComponent } from 'src/app/finance/journal-entry/find-journalentry/find-journalentry.component';

@Component({
  selector: 'app-expenditure-consolidate-branch-wise-report',
  standalone: true,
  imports: [CommonModule, FormsModule, SharedModule, FindJournalentryComponent],
  templateUrl: './expenditure-consolidate-branch-wise-report.component.html',
  styleUrl: './expenditure-consolidate-branch-wise-report.component.scss'
})
export class ExpenditureConsolidateBranchWiseReportComponent implements OnInit {
  public userPermissions: any = {};
  isLoading: boolean = false;
  enableFlg: number = 0;

  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  @Input() state: any;

  financialYears: string[] = ['2026-2027', '2025-2026', '2024-2025', 'Custom Range'];
  selectedFinancialYear: string = '2026-2027';

  periodTypes: { label: string; value: string }[] = [
    { label: 'Month Wise', value: 'monthly' },
    { label: 'Quarterly Wise', value: 'quarterly' },
    { label: 'Half Yearly Wise', value: 'half-yearly' },
    { label: 'Yearly Wise', value: 'yearly' }
  ];
  selectedPeriodType: string = 'monthly';

  periodOptions: { label: string; value: string; startDate?: string; endDate?: string }[] = [];
  selectedPeriodOption: string = 'all';

  filters: any = {
    financialYear: '2026-2027',
    startDate: '2026-04-01',
    endDate: '2027-03-31',
    periodType: 'monthly'
  };

  searchTerm: string = '';
  branchColumns: { id: number; key: string; label: string; code?: string }[] = [];

  purchaseExpenses: any = {
    title: 'PURCHASE EXPENSES',
    rows: [],
    subtotal: {}
  };

  directExpenses: any = {
    title: 'DIRECT EXPENSES',
    rows: [],
    subtotal: {}
  };

  indirectExpenses: any = {
    title: 'INDIRECT EXPENSES',
    rows: [],
    subtotal: {}
  };

  grandTotal: any = {};

  filteredPurchaseRows: any[] = [];
  filteredDirectRows: any[] = [];
  filteredIndirectRows: any[] = [];

  collapsedSubheadings: { [code: string]: boolean } = {};

  showHelp = false;

  reportNotes: string[] = [
    'This report displays consolidated expenditure compared across branches side by side for each expense account.',
    'Accounts are structured by category: Purchase Expenses, Direct Expenses, and Indirect Expenses.',
    'You can filter by Financial Year, Period Type (Monthly, Quarterly, Half-Yearly, Yearly), or a custom date range.',
    'Click the eye icon next to any GL Code to drill down into the GL Account Ledger for that account.',
    'Each section provides category subtotals across all branches, culminating in the Grand Total row at the bottom.'
  ];

  columnGuide = [
    {
      column: 'GL Code',
      source: 'Chart of Accounts',
      explanation: 'The unique code of the expense account. Click the eye icon to open the GL ledger.'
    },
    {
      column: 'GL Name',
      source: 'Chart of Accounts',
      explanation: 'The name or description of the expense account.'
    },
    {
      column: 'Branch Columns (Branch 1, Branch 2, ...)',
      source: 'General Ledger / Branch transactions',
      explanation: 'Total expenditure recorded under each respective branch during the selected period.'
    },
    {
      column: 'Total',
      source: 'Calculated row sum',
      explanation: 'The combined total expenditure for that expense account across all active branches.'
    }
  ];

  constructor(
    private apiService: ApiService,
    private userAccessService: UserAccessService,
    private modal: NgbModal
  ) {}

  canViewLedger(row: any): boolean {
    if (!row || !row.id) return false;
    if (row.is_subheading || row.is_title || row.category_type === 1) {
      return false;
    }
    return true;
  }

  openGLLedger(row: any, event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    if (!this.canViewLedger(row)) {
      return;
    }
    const accId = row?.id;
    if (!accId) {
      return;
    }

    const opts: NgbModalOptions = {
      size: 'xl',
      backdrop: 'static',
      keyboard: false,
      centered: true
    };

    const modalRef = this.modal.open(FindJournalentryComponent, opts);
    modalRef.componentInstance.gl_account_id = accId;
    modalRef.componentInstance.title = 'G/L Account Ledger';
    if (this.filters.startDate) {
      modalRef.componentInstance.fromDate = this.filters.startDate;
    }
    if (this.filters.endDate) {
      modalRef.componentInstance.toDate = this.filters.endDate;
    }
  }

  ngOnInit(): void {
    if (this.menuId) {
      this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    }
    this.title = this.userPermissions?.title || 'Expenditure Consolidate Branch Wise Report';

    this.onFinancialYearChange(this.selectedFinancialYear);
    this.applyFilters();
  }

  getStartYear(): number {
    if (this.selectedFinancialYear && this.selectedFinancialYear.includes('-')) {
      const parts = this.selectedFinancialYear.split('-');
      const y = parseInt(parts[0], 10);
      if (!isNaN(y)) return y;
    }
    if (this.filters.startDate) {
      const d = new Date(this.filters.startDate);
      const m = d.getMonth();
      const y = d.getFullYear();
      return m >= 3 ? y : y - 1;
    }
    return 2026;
  }

  updatePeriodOptions(resetSelection: boolean = true): void {
    const y = this.getStartYear();
    const nextY = y + 1;
    const yStr = String(y);
    const nextYStr = String(nextY);
    const yShort = yStr.slice(-2);
    const nextYShort = nextYStr.slice(-2);

    if (this.selectedPeriodType === 'monthly') {
      const monthDefs = [
        { name: 'April', m: '04', days: '30', year: yStr },
        { name: 'May', m: '05', days: '31', year: yStr },
        { name: 'June', m: '06', days: '30', year: yStr },
        { name: 'July', m: '07', days: '31', year: yStr },
        { name: 'August', m: '08', days: '31', year: yStr },
        { name: 'September', m: '09', days: '30', year: yStr },
        { name: 'October', m: '10', days: '31', year: yStr },
        { name: 'November', m: '11', days: '30', year: yStr },
        { name: 'December', m: '12', days: '31', year: yStr },
        { name: 'January', m: '01', days: '31', year: nextYStr },
        { name: 'February', m: '02', days: (nextY % 4 === 0 && (nextY % 100 !== 0 || nextY % 400 === 0) ? '29' : '28'), year: nextYStr },
        { name: 'March', m: '03', days: '31', year: nextYStr }
      ];

      this.periodOptions = [
        { label: 'All Months', value: 'all', startDate: `${yStr}-04-01`, endDate: `${nextYStr}-03-31` },
        ...monthDefs.map((md, idx) => ({
          label: `${md.name} ${md.year}`,
          value: `m_${idx + 1}`,
          startDate: `${md.year}-${md.m}-01`,
          endDate: `${md.year}-${md.m}-${md.days}`
        }))
      ];
    } else if (this.selectedPeriodType === 'quarterly') {
      this.periodOptions = [
        { label: 'All Quarters', value: 'all', startDate: `${yStr}-04-01`, endDate: `${nextYStr}-03-31` },
        { label: `Q1 (Apr - Jun ${yShort})`, value: 'q1', startDate: `${yStr}-04-01`, endDate: `${yStr}-06-30` },
        { label: `Q2 (Jul - Sep ${yShort})`, value: 'q2', startDate: `${yStr}-07-01`, endDate: `${yStr}-09-30` },
        { label: `Q3 (Oct - Dec ${yShort})`, value: 'q3', startDate: `${yStr}-10-01`, endDate: `${yStr}-12-31` },
        { label: `Q4 (Jan - Mar ${nextYShort})`, value: 'q4', startDate: `${nextYStr}-01-01`, endDate: `${nextYStr}-03-31` }
      ];
    } else if (this.selectedPeriodType === 'half-yearly') {
      this.periodOptions = [
        { label: 'All (Full Year)', value: 'all', startDate: `${yStr}-04-01`, endDate: `${nextYStr}-03-31` },
        { label: `H1 (Apr - Sep ${yShort})`, value: 'h1', startDate: `${yStr}-04-01`, endDate: `${yStr}-09-30` },
        { label: `H2 (Oct - Mar ${nextYShort})`, value: 'h2', startDate: `${yStr}-10-01`, endDate: `${nextYStr}-03-31` }
      ];
    } else if (this.selectedPeriodType === 'yearly') {
      this.periodOptions = [
        { label: `Full Year (${yStr}-${nextYStr})`, value: 'all', startDate: `${yStr}-04-01`, endDate: `${nextYStr}-03-31` }
      ];
    }

    if (resetSelection) {
      this.selectedPeriodOption = 'all';
      const opt = this.periodOptions.find(o => o.value === 'all');
      if (opt && opt.startDate && opt.endDate) {
        this.filters.startDate = opt.startDate;
        this.filters.endDate = opt.endDate;
      }
    }
  }

  onPeriodTypeChange(pt: string): void {
    this.selectedPeriodType = pt;
    this.filters.periodType = pt;
    this.updatePeriodOptions(true);
    this.applyFilters();
  }

  onPeriodOptionChange(poVal: string): void {
    this.selectedPeriodOption = poVal;
    const opt = this.periodOptions.find(o => o.value === poVal);
    if (opt && opt.startDate && opt.endDate) {
      this.filters.startDate = opt.startDate;
      this.filters.endDate = opt.endDate;
    }
    this.applyFilters();
  }

  onDateChange(): void {
    this.selectedFinancialYear = 'Custom Range';
    this.filters.financialYear = 'Custom Range';
    this.selectedPeriodOption = 'custom';
  }

  onFinancialYearChange(fy: string): void {
    this.selectedFinancialYear = fy;
    this.filters.financialYear = fy;

    if (fy === '2026-2027') {
      this.filters.startDate = '2026-04-01';
      this.filters.endDate = '2027-03-31';
    } else if (fy === '2025-2026') {
      this.filters.startDate = '2025-04-01';
      this.filters.endDate = '2026-03-31';
    } else if (fy === '2024-2025') {
      this.filters.startDate = '2024-04-01';
      this.filters.endDate = '2025-03-31';
    }
    this.updatePeriodOptions(true);
  }

  toggleSubheading(code: string): void {
    this.collapsedSubheadings[code] = !this.collapsedSubheadings[code];
  }

  isSubheadingCollapsed(code: string): boolean {
    return !!this.collapsedSubheadings[code];
  }

  applyFilters(): void {
    this.isLoading = true;
    this.apiService.post('reports/getExpenditureConsolidateBranchwise', this.filters).subscribe({
      next: (res: any) => {
        const payload = res?.data || {};
        this.branchColumns = payload.branchColumns || [];
        this.purchaseExpenses = payload.purchaseExpenses || { title: 'PURCHASE EXPENSES', rows: [], subtotal: {} };
        this.directExpenses = payload.directExpenses || { title: 'DIRECT EXPENSES', rows: [], subtotal: {} };
        this.indirectExpenses = payload.indirectExpenses || { title: 'INDIRECT EXPENSES', rows: [], subtotal: {} };
        this.grandTotal = payload.grandTotal || {};

        this.applySearch();
        this.enableFlg = 1;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error fetching expenditure consolidate branchwise report:', err);
        this.isLoading = false;
      }
    });
  }

  applySearch(): void {
    const term = (this.searchTerm || '').trim().toLowerCase();
    if (!term) {
      this.filteredDirectRows = [...(this.directExpenses.rows || [])];
      this.filteredIndirectRows = [...(this.indirectExpenses.rows || [])];
      this.filteredPurchaseRows = [...(this.purchaseExpenses.rows || [])];
      return;
    }

    const matches = (r: any) =>
      (r.gl_code && r.gl_code.toLowerCase().includes(term)) ||
      (r.gl_name && r.gl_name.toLowerCase().includes(term));

    this.filteredDirectRows = (this.directExpenses.rows || []).filter(matches);
    this.filteredPurchaseRows = (this.purchaseExpenses.rows || []).filter(matches);

    // Smart filtering for indirect rows with subheadings
    const allIndirect = this.indirectExpenses.rows || [];
    const matchedParentCodes = new Set<string>();

    allIndirect.forEach((r: any) => {
      if (matches(r)) {
        if (r.is_subheading) {
          matchedParentCodes.add(r.gl_code);
        } else if (r.parent_code) {
          matchedParentCodes.add(r.parent_code);
        }
      }
    });

    this.filteredIndirectRows = allIndirect.filter((r: any) => {
      if (matches(r)) return true;
      if (r.is_subheading && matchedParentCodes.has(r.gl_code)) return true;
      if (r.is_child && matchedParentCodes.has(r.parent_code)) {
        const parent = allIndirect.find((p: any) => p.is_subheading && p.gl_code === r.parent_code);
        if (parent && matches(parent)) return true;
      }
      return false;
    });
  }

  getValue(row: any, key: string): number {
    return row && row[key] !== undefined ? row[key] : 0;
  }

  async exportToExcel(): Promise<void> {
    try {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'EFS ERP';
      workbook.created = new Date();

      const worksheet = workbook.addWorksheet('Expenditure Branch Wise');
      worksheet.views = [{ showGridLines: true }];

      // Title row
      const titleRow = worksheet.addRow(['EXPENDITURE CONSOLIDATED BRANCH WISE REPORT']);
      titleRow.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FF1F497D' } };
      worksheet.addRow([`Period: ${this.filters.startDate} to ${this.filters.endDate}`]);
      worksheet.addRow([]);

      // Table Header Row: GL Code | GL Name | [Branch Columns] | Total
      const headerValues = ['GL Code', 'GL Name', ...this.branchColumns.map((b) => b.label), 'Total'];
      const headerRow = worksheet.addRow(headerValues);
      headerRow.height = 24;

      const navyHeaderFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF1F497D' }
      };

      headerRow.eachCell((cell, colNum) => {
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = navyHeaderFill;
        cell.alignment = {
          horizontal: colNum <= 2 ? 'left' : 'right',
          vertical: 'middle'
        };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFD9D9D9' } },
          bottom: { style: 'medium', color: { argb: 'FFFFFFFF' } }
        };
      });

      const sectionFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFEBF1F5' }
      };

      const subheadingFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF1F5F9' }
      };

      const subtotalFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF2F2F2' }
      };

      const grandTotalFill: ExcelJS.Fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFD9E1F2' }
      };

      const addSection = (sectionTitle: string, rows: any[], subtotal: any) => {
        // Section Header Row
        const secRow = worksheet.addRow([sectionTitle]);
        secRow.height = 22;
        worksheet.mergeCells(`A${secRow.number}:B${secRow.number}`);
        secRow.eachCell((cell) => {
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF002060' } };
          cell.fill = sectionFill;
          cell.alignment = { horizontal: 'left', vertical: 'middle' };
        });

        // Data Rows
        rows.forEach((r) => {
          const isSubhead = !!r.is_subheading;
          const isChild = !!r.is_child;

          const glCodeDisplay = isChild ? `    ${r.gl_code || ''}` : (r.gl_code || '');
          const glNameDisplay = isChild ? `    ${r.gl_name || ''}` : (r.gl_name || '');

          const rowVals = [
            glCodeDisplay,
            glNameDisplay,
            ...this.branchColumns.map((b) => r[b.key] || 0),
            r.total || 0
          ];
          const dataRow = worksheet.addRow(rowVals);
          dataRow.height = isSubhead ? 21 : 19;
          dataRow.eachCell((cell, colNum) => {
            cell.font = {
              name: 'Calibri',
              size: isSubhead ? 9.5 : 9,
              bold: isSubhead,
              color: isSubhead ? { argb: 'FF1E293B' } : { argb: 'FF333333' }
            };
            if (isSubhead) {
              cell.fill = subheadingFill;
            }
            cell.alignment = {
              horizontal: colNum <= 2 ? 'left' : 'right',
              vertical: 'middle'
            };
            if (colNum > 2) {
              cell.numFmt = '#,##0.00';
            }
            cell.border = {
              top: isSubhead ? { style: 'thin', color: { argb: 'FFE2E8F0' } } : undefined,
              bottom: { style: 'thin', color: { argb: isSubhead ? 'FFE2E8F0' : 'FFEFEFEF' } },
              right: { style: 'thin', color: { argb: 'FFEFEFEF' } }
            };
          });
        });

        // Subtotal Row
        const subtotalVals = [
          '',
          `Total ${sectionTitle}`,
          ...this.branchColumns.map((b) => subtotal[b.key] || 0),
          subtotal.total || 0
        ];
        const subRow = worksheet.addRow(subtotalVals);
        subRow.height = 20;
        subRow.eachCell((cell, colNum) => {
          cell.font = { name: 'Calibri', size: 9, bold: true };
          cell.fill = subtotalFill;
          cell.alignment = {
            horizontal: colNum <= 2 ? 'left' : 'right',
            vertical: 'middle'
          };
          if (colNum > 2) {
            cell.numFmt = '#,##0.00';
          }
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFBFBFBF' } },
            bottom: { style: 'thin', color: { argb: 'FFBFBFBF' } }
          };
        });

        worksheet.addRow([]);
      };

      // Add Purchase Expenses
      addSection(this.purchaseExpenses.title || 'PURCHASE EXPENSES', this.purchaseExpenses.rows || [], this.purchaseExpenses.subtotal || {});

      // Add Direct Expenses
      addSection(this.directExpenses.title || 'DIRECT EXPENSES', this.directExpenses.rows || [], this.directExpenses.subtotal || {});

      // Add Indirect Expenses
      addSection(this.indirectExpenses.title || 'INDIRECT EXPENSES', this.indirectExpenses.rows || [], this.indirectExpenses.subtotal || {});

      // Grand Total Row
      const grandVals = [
        '',
        'GRAND TOTAL',
        ...this.branchColumns.map((b) => this.grandTotal[b.key] || 0),
        this.grandTotal.total || 0
      ];
      const grandRow = worksheet.addRow(grandVals);
      grandRow.height = 22;
      grandRow.eachCell((cell, colNum) => {
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF002060' } };
        cell.fill = grandTotalFill;
        cell.alignment = {
          horizontal: colNum <= 2 ? 'left' : 'right',
          vertical: 'middle'
        };
        if (colNum > 2) {
          cell.numFmt = '#,##0.00';
        }
        cell.border = {
          top: { style: 'double', color: { argb: 'FF1F497D' } },
          bottom: { style: 'double', color: { argb: 'FF1F497D' } }
        };
      });

      // Auto-fit column widths
      worksheet.columns.forEach((column, i) => {
        if (i === 0) {
          column.width = 18;
        } else if (i === 1) {
          column.width = 38;
        } else {
          column.width = 20;
        }
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      FileSaver.saveAs(blob, `Expenditure_Consolidate_BranchWise_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (err) {
      console.error('Error generating Excel:', err);
    }
  }

  print(): void {
    const printContents = document.getElementById('expenditureConsolidateBranchwiseTable')?.outerHTML;
    if (!printContents) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>${this.title}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; font-size: 11px; padding: 15px; color: #333; }
            h2 { margin: 0 0 5px 0; font-size: 16px; color: #1f497d; }
            p { margin: 0 0 15px 0; font-size: 11px; color: #666; }
            table { width: 100%; border-collapse: collapse; font-size: 10px; }
            th, td { border: 1px solid #ccc; padding: 4px 6px; }
            th { background-color: #1f497d; color: #fff; text-align: right; }
            th:first-child, th:nth-child(2) { text-align: left; }
            .section-header { background-color: #ebf1f5; font-weight: bold; color: #002060; }
            .subheading-row { background-color: #f1f5f9; font-weight: bold; }
            .subtotal-row { background-color: #f2f2f2; font-weight: bold; }
            .grand-total-row { background-color: #d9e1f2; font-weight: bold; font-size: 11px; }
            .text-right { text-align: right; }
            .text-left { text-align: left; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <h2>${this.title}</h2>
          <p>Period: ${this.filters.startDate} to ${this.filters.endDate}</p>
          ${printContents}
        </body>
      </html>
    `);
    printWindow.document.close();
  }
}
