import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import * as ExcelJS from 'exceljs';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { ToastrService } from 'ngx-toastr';
import { saveAs } from 'file-saver';
import { NumberFormatPipe } from 'src/app/_pipe/number-format.pipe';
import { DecimalPipe } from '@angular/common';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';
import { BpViewHandoffService } from 'src/app/_services/bp-view-handoff.service';
import { AddpartnerComponent } from 'src/app/masters/businesspartner/addpartner/addpartner.component';
interface DocumentGroup {
  type: string;
  documents: any[];
  opening_balance: number;
  totals: {
    doc_total: number;
    opening_balance: number;
    collected_amount: number;
    balance_due: number;
    debit_amount: number;
    credit_amount: number;
    closing_balance: number;
    aging_1: number;
    aging_2: number;
    aging_3: number;
    aging_4: number;
    aging_5: number;
  };
  showChildren: boolean;
}
@Component({
  selector: 'app-customer-aging-report',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './customer-aging-report.component.html',
  styleUrl: './customer-aging-report.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class CustomerAgingReportComponent {
  imageUrl: any = "../../assets/images/haima_header.png";
  item_list: any = [];
  // Update the model to include new fields
  model: any = {
    businessPartnerID: [],
    intervalType: 'Days',
    intervals: [30, 60, 90, 120, 150, 180, 210, 240],
    dateType: 'invoice_date',
    fromDate: '',
    toDate: '',
    agingDate: new Date().toISOString().slice(0, 10),
    branch_showroom_id: '',
    sales_emp_id: '',
    sales_emp: null
  };

  options = { excel: true, title: 'Customer Aging Report', is_grandTotal: false };
  dataList: any = [];
  public userPermissions: any = {};
  enableFlg: number = 0;
  items: any;
  filterForm: FormGroup;
  current_date = new Date();
  selectedYear: number;
  monthyear: any = '';
  dateError: string = '';
  groupedLPOData: any[] = [];
  startDate: any;
  endDate: any;
  item_details: any;
  warehouse_list: any = [];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  branchshowroom_list: any = [];
  sales_emp_list: any = [];
  searchIconActive: boolean = false;
  isAccountSelected: boolean = false;
  isBusinessPartnerSelected: boolean = false;
  selectedAccounts: any[] = [];
  selectedPartners: any[] = [];
  companyPDF: any;
  buttonConfig = {
    name: 'Add New',
    onclickevent: () => this.addNew()
  };
  dateFrom: string;
  dateTo: string;
  currency: string = 'Omani Rial';
  warehouses: string = 'All';
  auditData = [];
  agingHeaders: { key: string, label: string }[] = [];
  showChildren: boolean = false;
  filteredWarehouses: any[];
  currency_list: any;
  agingForm!: FormGroup;
  currentPage = 1;
  itemsPerPage = 50;
  itemsPerPageOptions = [25, 50, 75, 100];

  constructor(private apiService: ApiService,
    private mService: NgbModal,
    private toastr: ToastrService,
    private loadingService: LoadingService,
    private fb: FormBuilder,
    private modalService: ModalService,
    private tabService: TabService,
    private bpViewHandoff: BpViewHandoffService,
  ) {
    let companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
    }
  }

  ngOnInit(): void {

    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();
    this.model.fromDate = startDate;
    this.model.toDate = endDate;
    this.getDropdownData();
  }



  filterWarehouses() {
    this.filteredWarehouses = this.auditData.filter(a => a.whse);
  }


  toggleExpand(customer: any) {
    customer.showChildren = !customer.showChildren;
  }

  toggleWchild(whse: any) {
    whse.showWchild = !whse.showWchild;
  }


  changeItems(model) { }


  setDynamicAgingColumns(): void {
    const raw = this.model.intervals || [];
    const intervals = raw.map(i => Number(i)).filter(n => !isNaN(n)).sort((a, b) => a - b);

    const intervalType = this.model.intervalType || 'Days';
    const unit = intervalType === 'Months' ? 'Months' : 'Days';

    if (intervals.length > 0) {
      this.agingHeaders = [];
      let previous = 0;

      intervals.forEach((interval, index) => {
        const start = previous + 1;
        const end = interval;
        const label = `${start}-${end} ${unit}`;
        this.agingHeaders.push({ key: `aging_${index + 1}`, label });
        previous = interval;
      });


      this.agingHeaders.push({
        key: `aging_${intervals.length + 1}`,
        label: `>${previous} ${unit}`
      });
    } else {

      if (unit === 'Days') {
        this.agingHeaders = [
          { key: 'aging_1', label: '0-30 Days' },
          { key: 'aging_2', label: '31-60 Days' },
          { key: 'aging_3', label: '61-90 Days' },
          { key: 'aging_4', label: '91-120 Days' },
          { key: 'aging_5', label: '>120 Days' }
        ];
      } else {
        this.agingHeaders = [
          { key: 'aging_1', label: '0-1 Months' },
          { key: 'aging_2', label: '2-2 Months' },
          { key: 'aging_3', label: '3-3 Months' },
          { key: 'aging_4', label: '4-4 Months' },
          { key: 'aging_5', label: '>4 Months' }
        ];
      }
    }
  }
  calculateCustomerTotals(docs: any[]): any {
    const bucketCount = (this.model.intervals?.length || 0) + 1;
    const totals: any = { collected_amount: 0, balance_due: 0, debit_amount: 0, credit_amount: 0, credit_other_amount: 0, closing_balance: 0 };
    for (let i = 1; i <= bucketCount; i++) {
      totals[`aging_${i}`] = 0;
    }
    docs.forEach(doc => {
      totals.collected_amount += doc.collected_amount || 0;
      totals.balance_due += doc.balance_due || 0;
      totals.debit_amount += doc.debit_amount || 0;
      totals.credit_amount += doc.credit_amount || 0;
      if (doc.type === 'Credit Memo') {
        totals.credit_other_amount += doc.credit_amount || 0;
      } else if (doc.type === 'Journal Entry') {
        totals.credit_other_amount += Math.abs(doc.balance_due || 0);
      }
      for (let i = 1; i <= bucketCount; i++) {
        totals[`aging_${i}`] += doc[`aging_${i}`] || 0;
      }
    });
    totals.closing_balance = docs.length ? (docs[docs.length - 1].closing_balance || 0) : 0;
    return totals;
  }
  splitDebitCredit(doc: any): { debit_amount: number; credit_amount: number } {
    const bal = doc.balance_due || 0;
    if (doc.type === 'Invoice') {
      return {
        debit_amount: doc.doc_total || 0,
        credit_amount: 0
      };
    }
    if (doc.type === 'Credit Memo') {
      return {
        debit_amount: 0,
        credit_amount: -(doc.doc_total || 0)
      };
    }

    return {
      debit_amount: bal > 0 ? bal : 0,
      credit_amount: bal < 0 ? bal : 0
    };
  }
  applyFilters(): void {
    const filters = {
      ...this.model,
      businessPartnerID: this.selectedPartners.map(p => p.id),
      branch_showroom_id: this.model.branch_showroom_id || null,
      sales_emp_id: this.model.sales_emp_id || null
    };

    this.loadingService.show();

    this.apiService.post('reports/getCustomerAging', filters)
      .subscribe((response: any) => {
        this.auditData = response.data.map((customer: any) => {
          // Per-document opening/closing balance — used only by the expand/
          // drill-down rows. The customer-level totals/closing balance below
          // come straight from the backend's own one-row-per-customer summary
          // (computed once in SQL), not reconstructed here anymore.
          let runningBalance = (customer.opening_balance || 0) - (customer.opening_balance_collected || 0);
          const enrichedDocs = (customer.documents || []).map((doc: any) => {
            const opening_balance = runningBalance;
            const net = doc.balance_due || 0;
            const closing_balance = opening_balance + net;
            runningBalance = closing_balance;

            return {
              ...doc,
              opening_balance,
              closing_balance
            };
          });

          return {
            ...customer,
            documents: enrichedDocs,
            showChildren: false
          };
        });
        this.enableFlg = 1;
        this.currentPage = 1;
        this.setDynamicAgingColumns();
        this.loadingService.hide();
      }, error => {
        console.error(error);
        this.loadingService.hide();
      });
  }
  groupDocumentsByType(documents: any[]): DocumentGroup[] {
    const grouped = new Map<string, any[]>();


    documents.forEach(doc => {
      const type = doc.type || 'Other';
      if (!grouped.has(type)) {
        grouped.set(type, []);
      }
      grouped.get(type).push(doc);
    });


    const groups: DocumentGroup[] = [];

    grouped.forEach((docs, type) => {
      const totals = {
        doc_total: 0,
        opening_balance: 0,
        collected_amount: 0,
        balance_due: 0,
        debit_amount: 0,
        credit_amount: 0,
        closing_balance: 0,
        aging_1: 0,
        aging_2: 0,
        aging_3: 0,
        aging_4: 0,
        aging_5: 0
      };


      docs.forEach(doc => {
        totals.doc_total += doc.doc_total || 0;
        totals.opening_balance += doc.opening_balance || 0;
        totals.collected_amount += doc.collected_amount || 0;
        totals.balance_due += doc.balance_due || 0;
        totals.debit_amount += doc.debit_amount || 0;
        totals.credit_amount += doc.credit_amount || 0;
        totals.closing_balance += doc.closing_balance || 0;
        totals.aging_1 += doc.aging_1 || 0;
        totals.aging_2 += doc.aging_2 || 0;
        totals.aging_3 += doc.aging_3 || 0;
        totals.aging_4 += doc.aging_4 || 0;
        totals.aging_5 += doc.aging_5 || 0;
      });

      groups.push({
        type: type,
        documents: docs,
        opening_balance: docs[0]?.opening_balance || 0,
        totals: totals,
        showChildren: false
      });
    });

    return groups;
  }


  toggleGroup(group: DocumentGroup) {
    group.showChildren = !group.showChildren;
  }


  viewItem(doc: any) {
    const docTypeMap: { [key: string]: string } = {
      'Invoice': 'Sales Invoice',
      'Credit Memo': 'Sales Credit Memo',
      'Journal Entry': 'Journal Entry',
      'Advance Payment': 'Sales Advance Payment',
      'Incoming Payment (On Account)': 'Incoming Payment',
      'Opening Balance': 'Bp Opening'
    };

    const docType = (doc.type || '').trim();
    const modalDocType = docTypeMap[docType];

    if (!modalDocType) {
      console.warn('No modal mapping found for document type:', doc.type);
      return;
    }
    if (!doc.doc_id) {
      console.warn('viewItem called but doc_id is missing for document:', doc);
      return;
    }

    this.modalService.viewDocument(modalDocType, doc.doc_id);
  }
  viewCustomerHistory(customer: any): void {
    if (!customer.businessPartnerID) return;

    this.bpViewHandoff.set({
      bp_id: customer.businessPartnerID,
      openTab: 'history'
    });

    this.tabService.changeMenuType(
      'Edit Business Partner',
      AddpartnerComponent,
      'masters/businesspartner/edit',
      customer.businessPartnerID,
      18
    );
  }

  expandAll() {
    this.auditData.forEach(customer => {
      customer.showChildren = true;
    });
  }
  collapseAll() {
    this.auditData.forEach(customer => {
      customer.showChildren = false;
    });
  }
  removePartner(partner: any): void {
    const index = this.selectedPartners.indexOf(partner);
    if (index > -1) {
      this.selectedPartners.splice(index, 1);
    }
    this.syncPartnerModel();
  }

  clearAllPartners(): void {
    this.selectedPartners = [];
    this.syncPartnerModel();
  }

  // Keeps the read-only input / model in sync with the selectedPartners list
  private syncPartnerModel(): void {
    const count = this.selectedPartners.length;
    if (count === 0) {
      this.model.businessPartnerCode = '';
      this.model.businessPartnerName = '';
      this.model.businessPartnerID = [];
    } else if (count === 1) {
      this.model.businessPartnerCode = this.selectedPartners[0].code;
      this.model.businessPartnerName = this.selectedPartners[0].name;
      this.model.businessPartnerID = this.selectedPartners[0].id;
    } else {
      this.model.businessPartnerCode = `${count} partners selected`;
      this.model.businessPartnerName = '';
    }
  }

  ok() {

  }
  addNew() {

  }

  printPreview(): void {
    let printContents = document.getElementById('auditTable')?.innerHTML;
    let popupWin = window.open('', '_blank', 'width=800,height=600');

    if (popupWin) {
      popupWin.document.open();
      popupWin.document.write(`
        <html>
          <head>
            <title>Print Preview</title>
            <style>
              body {
                font-family: Arial, sans-serif;
              }
              table {
                width: 100%;
                border-collapse: collapse;
              }
              th, td {
                border: 1px solid #ddd;
                padding: 8px;
                text-align: left;
              }
              th {
                background-color: #f2f2f2;
              }
              @media print {
                button {
                  display: none;
                }
              }
            </style>
          </head>
          <body>
            <h2>Customer Receivable Aging Report</h2>
            ${printContents}
            <script>
            window.onload = function () { 
              window.print(); 
              setTimeout(() => { window.close(); }, 500); 
            }
          </script>
          </body>
        </html>
      `);
      popupWin.document.close();
    }
  }

  visibleSerial(index: number): number {
    let count = 0;
    for (let i = 0; i <= index; i++) {
      const c = this.pagedAuditData[i];
      const closing = this.getClosingDisplay(c);
      if (!this.isZero(closing)) count++;
    }
    return count;
  }


  exportToExcel(): void {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Customer Receivable Aging Report');

    this.setDynamicAgingColumns();

    // Headers match exactly what is visible in the UI table (Credit Other is commented out in UI)
    const baseHeaders = [
      '#', 'Customer Code', 'Customer Name', 'Sales Executive Name ( BP )',
      'Invoice Document (Sales Employee)', 'Branch',
      'Opening Balance', 'Debit Amount', 'Collected Amount',
      'Closing Balance'
    ];
    const agingLabels = this.agingHeaders.map(h => h.label);
    const headers = [...baseHeaders, ...agingLabels];
    const lastCol = headers.length;

    worksheet.mergeCells(1, 1, 1, lastCol);
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'Customer Receivable Aging Report';
    titleCell.font = { bold: true, size: 16, name: 'Times New Roman', color: { argb: 'FF000000' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

    worksheet.mergeCells(2, 1, 2, lastCol);
    const dateRangeCell = worksheet.getCell('A2');
    const fromDate = this.model.fromDate ? new Date(this.model.fromDate).toLocaleDateString() : '';
    const toDate = this.model.toDate ? new Date(this.model.toDate).toLocaleDateString() : '';
    dateRangeCell.value = `Date Range: ${fromDate} - ${toDate}`;
    dateRangeCell.font = { bold: true, size: 12, name: 'Times New Roman', color: { argb: 'FF000000' } };
    dateRangeCell.alignment = { horizontal: 'center', vertical: 'middle' };

    const headerRow = worksheet.addRow(headers);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, name: 'Times New Roman', color: { argb: 'FF000000' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA7E3EB' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    // Mirror the UI: only include rows where closing balance is non-zero (matching *ngIf="!isZero(getClosingDisplay(customer))")
    let serialNo = 0;
    this.auditData.forEach((customer) => {
      const closingBalance = this.getClosingDisplay(customer);
      if (this.isZero(closingBalance)) return; // skip zero-closing rows, same as UI

      serialNo++;
      // Use the same display formulas as the UI template
      const collectedAmount = this.getCollectedDisplay(customer);

      const rowValues: any[] = [
        serialNo,
        customer.customer_code,
        customer.customer_name,
        this.getCustomerSalesExecs(customer),
        this.getInvoiceDocumentSalesEmployees(customer),
        customer.BranchName || this.getInvoiceBranch(customer),
        customer.opening_balance ?? 0,
        customer.totals?.debit_amount ?? 0,
        collectedAmount,        // matches getCollectedDisplay() used in UI
        closingBalance          // matches getClosingDisplay() used in UI
      ];

      this.agingHeaders.forEach(h => {
        rowValues.push(customer.totals?.[h.key] ?? 0);
      });

      const row = worksheet.addRow(rowValues);
      row.font = { bold: true };
    });

    // Grand totals use the same display methods as the UI footer
    const grandTotals = this.getGrandTotals();
    const grandCollected = this.getGrandCollectedDisplay();
    const grandClosing = this.getGrandClosingDisplay();

    const grandTotalRowValues: any[] = [
      '', '', 'Grand Total', '', '', '',
      grandTotals.opening_balance ?? 0,
      grandTotals.debit_amount ?? 0,
      grandCollected,   // matches getGrandCollectedDisplay() used in UI footer
      grandClosing      // matches getGrandClosingDisplay() used in UI footer
    ];
    this.agingHeaders.forEach(h => {
      grandTotalRowValues.push(grandTotals[h.key] ?? 0);
    });

    const grandTotalRow = worksheet.addRow(grandTotalRowValues);
    grandTotalRow.eachCell((cell, colNumber) => {
      cell.font = { bold: true, name: 'Times New Roman' };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA7E3EB' } };
      if (colNumber > 6) cell.numFmt = '#,##0.00';
    });

    headers.forEach((header, i) => {
      const isNumeric = i >= 6;
      worksheet.getColumn(i + 1).width = isNumeric ? Math.max(header.length, 16) : Math.max(header.length, 14);
      if (isNumeric) worksheet.getColumn(i + 1).numFmt = '#,##0.00';
    });

    workbook.xlsx.writeBuffer().then(buffer => {
      FileSaver.saveAs(new Blob([buffer]), `Customer_Receivable_Aging_Report.xlsx`);
    });
  }
  async exportToPDF(): Promise<void> {
    const doc = new jsPDF('l', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();

    try {
      const headerImage = await this.fetchBase64(this.imageUrl);
      const headerHeight = 40;
      doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, headerHeight);
    } catch (err) {
      console.warn('Header image not found', err);
    }

    let startY = 50;


    const title = 'Customer Aging Report';
    doc.setFontSize(14);
    doc.setFont('times', 'bold');
    const titleX = (pageWidth - doc.getTextWidth(title)) / 2;
    doc.text(title, titleX, startY);
    startY += 10;


    const fromDate = this.model.fromDate ? new Date(this.model.fromDate).toLocaleDateString() : '';
    const toDate = this.model.toDate ? new Date(this.model.toDate).toLocaleDateString() : '';
    const dateRange = `Date Range: ${fromDate} - ${toDate}`;
    doc.setFontSize(10);
    doc.setFont('times', 'normal');
    const dateX = (pageWidth - doc.getTextWidth(dateRange)) / 2;
    doc.text(dateRange, dateX, startY);
    startY += 10;


    const tableColumns = [
      '#', 'Customer Code', 'Customer Name', 'Document No', 'Document Date', 'Posting Date',
      'Due Date', 'Payment Term', 'Customer Ref No', 'Type', 'Document Total', 'Balance Due',

    ];
    this.setDynamicAgingColumns();
    let age1 = this.agingHeaders.find(item => item.key == 'aging_1');
    tableColumns.push(age1.label);
    let age2 = this.agingHeaders.find(item => item.key == 'aging_2');
    tableColumns.push(age2.label)
    let age3 = this.agingHeaders.find(item => item.key == 'aging_3');
    tableColumns.push(age3.label)
    let age4 = this.agingHeaders.find(item => item.key == 'aging_4');
    tableColumns.push(age4.label)
    let age5 = this.agingHeaders.find(item => item.key == 'aging_5');
    tableColumns.push(age5.label)

    const tableRows: any[] = [];
    const numericColumns = ['Document Total', 'Balance Due', 'Aging 1', 'Aging 2', 'Aging 3', 'Aging 4', 'Aging 5'];
    const totals: any = {};
    numericColumns.forEach(col => totals[col] = 0);

    this.auditData.forEach((customer, custIndex) => {

      tableRows.push([
        custIndex + 1,
        customer.customer_code,
        customer.customer_name,
        '', '', '', '', '', '', '', '', '', '', '', '', '', ''
      ]);

      if (customer.showChildren && customer.documents) {
        customer.documents.forEach(doc => {
          const row = [
            '', '', '',
            doc.doc_no || '',
            doc.doc_date ? new Date(doc.doc_date).toLocaleDateString() : '',
            doc.posting_date ? new Date(doc.posting_date).toLocaleDateString() : '',
            doc.due_date ? new Date(doc.due_date).toLocaleDateString() : '',
            doc.payment_term || '',
            doc.customer_ref_no || '',
            doc.type || '',
            doc.doc_total ?? 0,
            doc.balance_due ?? 0,
            doc.aging_1 ?? 0,
            doc.aging_2 ?? 0,
            doc.aging_3 ?? 0,
            doc.aging_4 ?? 0,
            doc.aging_5 ?? 0
          ];


          numericColumns.forEach((col, i) => {
            const colIndex = tableColumns.indexOf(col);
            if (colIndex >= 0) totals[col] += row[colIndex] ?? 0;
          });

          tableRows.push(row);
        });
      }
    });


    const grandTotalRow = [
      '', '', 'Grand Total', '', '', '', '', '', '', '',
      totals['Document Total'], totals['Balance Due'],
      totals['Aging 1'], totals['Aging 2'], totals['Aging 3'], totals['Aging 4'], totals['Aging 5']
    ];


    (doc as any).autoTable({
      startY: startY,
      head: [tableColumns],
      body: tableRows,
      foot: [grandTotalRow],
      showFoot: 'lastPage',
      theme: 'grid',
      headStyles: { fillColor: [31, 78, 120], textColor: 255, fontStyle: 'bold', fontSize: 8 },
      footStyles: { fillColor: [189, 215, 238], textColor: 0, fontStyle: 'bold', fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      columnStyles: tableColumns.reduce((acc, col, idx) => {
        acc[idx] = { cellWidth: 'wrap', halign: numericColumns.includes(col) ? 'right' : 'left' };
        return acc;
      }, {} as any)
    });


    const fileName = `Customer_Aging_Report_${fromDate}_to_${toDate}.pdf`;
    doc.save(fileName);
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
    let modalOptions: NgbModalOptions = {

      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "items") {
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 1;

      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        let item_id = item.id;
        this.filterForm.patchValue({
          item_id: item_id
        });
        this.items = item;


        modalRef.close();
      });
    }

    else if (type == "businessPartner") {

      modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = "Customer";

      modalRef.componentInstance.method = "multipleSelect";

      modalRef.componentInstance.selectedWarehouse.subscribe((selectedItems: any[]) => {

        if (selectedItems && selectedItems.length > 0) {

          this.selectedPartners = [];


          selectedItems.forEach(item => {
            this.selectedPartners.push({
              code: item.code,
              name: item.name,
              id: item.id
            });
          });


          if (selectedItems.length === 1) {
            this.model.businessPartnerCode = selectedItems[0].code;
            this.model.businessPartnerName = selectedItems[0].name;
            this.model.businessPartnerID = selectedItems[0].id;
          } else {

            this.model.businessPartnerCode = `${selectedItems.length} partners selected`;
            this.model.businessPartnerName = '';
          }
        }
        modalRef.close();
      });

    }

    else if (type == 'sales_emp') {
      modalOptions = {
        backdrop: true,
        keyboard: false,
        size: 'xl'
      };
      modalRef = this.mService.open(FindempComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'AllEmployee';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (item) {
          this.model.sales_emp = item;
          this.model.sales_emp_id = item.id;
        }
        modalRef.close();
      });
    }
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.branchshowroom_list = dataList?.branchshowroom_list || [];
          this.sales_emp_list = dataList?.sales_emp_list || [];
          this.currency_list = dataList?.currency_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.item_list = dataList?.item_list;
        },
        error => {
          console.error('Error fetching dropdown data:', error);
        }
      );
  }


  toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
  }


  onKeyDown(event: KeyboardEvent, modelType: string, index: any = '') {
    const inputElement = event.target as HTMLInputElement;
    if (event.key === 'Tab' && inputElement.value.trim() === '') {
      event.preventDefault();
      this.openAddModal(modelType, index);
    }
  }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
    }
    return '';
  }
  viewDocument1(item: any) { }

  viewIncomingPayment(doc: any) {
    if (doc.incoming_payment_id) {
      this.modalService.viewDocument('Incoming Payment', doc.incoming_payment_id);
    }
  }

  getGrandTotals() {
    const bucketCount = (this.model.intervals?.length || 0) + 1;
    const totals: any = { opening_balance: 0, collected_amount: 0, debit_amount: 0, credit_amount: 0, credit_other_amount: 0, balance_due: 0, closing_balance: 0 };
    for (let i = 1; i <= bucketCount; i++) {
      totals[`aging_${i}`] = 0;
    }
    (this.auditData || []).forEach((customer: any) => {
      totals.opening_balance += customer.opening_balance || 0;
      totals.collected_amount += customer.totals?.collected_amount || 0;
      totals.debit_amount += customer.totals?.debit_amount || 0;
      totals.credit_amount += customer.totals?.credit_amount || 0;
      totals.credit_other_amount += customer.totals?.credit_other_amount || 0;
      totals.balance_due += customer.totals?.balance_due || 0;
      totals.closing_balance += customer.totals?.closing_balance || 0;
      for (let i = 1; i <= bucketCount; i++) {
        totals[`aging_${i}`] += customer.totals?.[`aging_${i}`] || 0;
      }
    });

    return totals;
  }

  get pagedAuditData(): any[] {
    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    return this.auditData.slice(startIndex, startIndex + this.itemsPerPage);
  }

  totalPages(): number {
    return Math.ceil(this.auditData.length / this.itemsPerPage);
  }

  changePageSize(event: any): void {
    this.itemsPerPage = parseInt(event.target.value, 10);
    this.currentPage = 1;
  }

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
  getDocPrefix(type: string): string {
    const prefixMap: { [key: string]: string } = {
      'Invoice': 'SI',
      'Credit Memo': 'SCM',
      'Advance Payment': 'SAP',
      'Journal Entry': 'JE',
      'Incoming Payment (On Account)': 'IP'
    };
    return prefixMap[type] || '';
  }

  clearSalesEmp(): void {
    this.model.sales_emp = null;
    this.model.sales_emp_id = '';
  }

  trackByIndex(index: number, val: any): number {
    return index;
  }

  isZero(value: any): boolean {
    return Math.abs(Number(value) || 0) < 0.005;
  }

  getClosingDisplay(customer: any): number {
    return Number(customer?.closing_balance) || 0;
  }

  getClosingClass(value: any): string {
    const v = Number(value) || 0;
    if (this.isZero(v)) return '';
    return v > 0 ? 'text-debit-green' : 'text-credit-red';
  }


  getCollectedDisplay(customer: any): number {
    return (customer?.opening_balance || 0)
      + (Number(customer?.totals?.debit_amount) || 0)
      - this.getClosingDisplay(customer);
  }

  getGrandCollectedDisplay(): number {
    return (this.auditData || []).reduce((s: number, c: any) => s + this.getCollectedDisplay(c), 0);
  }

  getGrandClosingDisplay(): number {
    return (this.auditData || []).reduce((s: number, c: any) => s + this.getClosingDisplay(c), 0);
  }

  getCustomerSalesExecs(customer: any): string {
    return customer.SalesPerson || '';
  }

  getInvoiceDocumentSalesEmployees(customer: any): string {
    if (customer?.invoice_sales_employee) return customer.invoice_sales_employee;
    if (!customer?.documents || customer.documents.length === 0) return '';
    const names = customer.documents
      .filter((doc: any) => doc.type === 'Invoice' && doc.SalesPerson)
      .map((doc: any) => doc.SalesPerson);
    return Array.from(new Set(names)).join(', ');
  }

  getInvoiceBranch(customer: any): string {
    if (!customer?.documents || customer.documents.length === 0) return '';
    const branches = customer.documents
      .filter((doc: any) => doc.type === 'Invoice' && doc.BranchName)
      .map((doc: any) => doc.BranchName);
    return Array.from(new Set(branches)).join(', ');
  }

}