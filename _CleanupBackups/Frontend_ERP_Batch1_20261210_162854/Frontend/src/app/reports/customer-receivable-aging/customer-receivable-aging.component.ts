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
  selector: 'app-customer-receivable-aging',
  // standalone: true,
  // imports: [],
  templateUrl: './customer-receivable-aging.component.html',
  styleUrl: './customer-receivable-aging.component.scss',
  providers: [DecimalPipe, NumberFormatPipe]
})
export class CustomerReceivableAgingComponent {


  imageUrl: any = "../../assets/images/haima_header.png";
  item_list: any = [];
// Update the model to include new fields
model: any = {
    businessPartnerID: [],
    intervalType: 'Days',
    intervals: [60, 90, 100, 200],
    dateType: 'invoice_date',
    fromDate: '',
    toDate: '',
    agingDate: new Date().toISOString().slice(0, 10),
    branch_showroom_id: '', 
    sales_emp_id: '', 
    sales_emp: null 
};

  // 

  options = { excel: true, title: 'Customer Receivable Aging Reports', is_grandTotal: false };
  dataList: any = [];
  //private menuId = 2165; // The ID for this menu
  public userPermissions: any = {};
  //title: any;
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
  //  items: string = 'FG001';
  warehouses: string = 'All';


  auditData = [

  ];
  agingHeaders: { key: string, label: string }[] = [];

  showChildren: boolean = false;
  filteredWarehouses: any[];
  currency_list: any;
  agingForm!: FormGroup;
  // NEW: pagination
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
    // Load initial dropdowns or filters if needed
    //this.filterWarehouses();

    // Delay getAll() to ensure model is ready
    //setTimeout(() => this.getAll(this.model), 100);
    //this.getAll(this.model);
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


  changeItems(model) {
    // console.log(model);
    // this.getAll(model)
  }

  // Called after applying filters
  setDynamicAgingColumns(): void {
    const raw = this.model.intervals || [];
    const intervals = raw.map(i => Number(i)).filter(n => !isNaN(n)).sort((a, b) => a - b);

    const intervalType = this.model.intervalType || 'Days'; // 'Days' or 'Months'
    const unit = intervalType === 'Months' ? 'Months' : 'Days'; // Label unit

    if (intervals.length > 0) {
      this.agingHeaders = [];
      let previous = 0;

      intervals.forEach((interval, index) => {
        const start = previous + 1;
        const end = interval;
        const label = `${start}-${end} ${unit}`;                 // Use dynamic unit
        this.agingHeaders.push({ key: `aging_${index + 1}`, label });
        previous = interval;                                     // Move previous to current interval
      });

      // column for greater than last interval
      this.agingHeaders.push({
        key: `aging_${intervals.length + 1}`,
        label: `>${previous} ${unit}`
      });
    } else {
      // fallback default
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




//   applyFilters(): void {
//   const filters = { ...this.model };
//   filters.businessPartnerID = this.selectedPartners.map(p => p.id);

//   this.loadingService.show();

//   this.apiService.post('reports/getCustomerReceviableAging', filters)
//     .subscribe((response: any) => {
//       // Transform the data to group by document type
//       this.auditData = response.data.map((customer: any) => {
//         // Group documents by type
//         const groupedDocs = this.groupDocumentsByType(customer.documents || []);
        
//         return {
//           ...customer,
//           groupedDocuments: groupedDocs,
//           showChildren: false
//         };
//       });
//       this.enableFlg = 1;
//       this.setDynamicAgingColumns();
//       this.loadingService.hide();
//     }, error => {
//       console.error(error);
//       this.loadingService.hide();
//     });
  // }
  calculateCustomerTotals(docs: any[]): { collected_amount: number; balance_due: number; debit_amount: number; credit_amount: number; closing_balance: number } {
  const totals = { collected_amount: 0, balance_due: 0, debit_amount: 0, credit_amount: 0, closing_balance: 0 };
  docs.forEach(doc => {
    totals.collected_amount += doc.collected_amount || 0;
    totals.balance_due += doc.balance_due || 0;
    totals.debit_amount += doc.debit_amount || 0;
    totals.credit_amount += doc.credit_amount || 0;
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

  this.apiService.post('reports/getCustomerReceviableAging', filters)
    .subscribe((response: any) => {
 this.auditData = response.data.map((customer: any) => {
  let runningBalance = (customer.opening_balance || 0) - (customer.opening_balance_collected || 0);

  const enrichedDocs = (customer.documents || []).map((doc: any) => {
    const opening_balance = runningBalance;
    const net = (doc.debit_amount || 0) - (doc.credit_amount || 0);   // 🆕 net effect, not balance_due
    const closing_balance = opening_balance + net;
    runningBalance = closing_balance;                                 // carry forward

    return {
      ...doc,
      opening_balance,        // recompute here instead of trusting backend's doc.opening_balance
      closing_balance
    };
  });

  const totals = this.calculateCustomerTotals(enrichedDocs);

  const openingCollected = customer.opening_balance_collected || 0;
  const openingClosingBalance = (customer.opening_balance || 0) - openingCollected;

  totals.collected_amount += openingCollected;
  totals.debit_amount += (customer.opening_balance || 0);

  return {
    ...customer,
    documents: enrichedDocs,
    opening_closing_balance: openingClosingBalance,
    totals,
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
// applyFilters(): void {
//     const filters = { 
//         ...this.model,
//         businessPartnerID: this.selectedPartners.map(p => p.id),
//         branch_showroom_id: this.model.branch_showroom_id || null,
//         sales_emp_id: this.model.sales_emp_id || null
//     };

//     this.loadingService.show();

//     this.apiService.post('reports/getCustomerReceviableAging', filters)
//         .subscribe((response: any) => {
// //           this.auditData = response.data.map((customer: any) => {
// //             const enrichedDocs = (customer.documents || []).map((doc: any) => {
// //   const split = this.splitDebitCredit(doc);
// //   const opening_balance = doc.opening_balance || 0;   // trust the backend's own chain
// //   const closing_balance = opening_balance + (doc.balance_due || 0);   // <-- changed
// //   return {
// //     ...doc,
// //     ...split,
// //     closing_balance
// //   };
// // });
// //             const groupedDocs = this.groupDocumentsByType(enrichedDocs);
// //               const totals = this.calculateCustomerTotals(groupedDocs);
// //                 return {
// //                   ...customer,
// //                   documents: enrichedDocs,
// //                   groupedDocuments: groupedDocs,
// //                   totals,
// //                   showChildren: false
// //                 };
//           //             });
//           this.auditData = response.data.map((customer: any) => {
//   const enrichedDocs = (customer.documents || []).map((doc: any) => {
//     const split = this.splitDebitCredit(doc);
//     const opening_balance = doc.opening_balance || 0;
//     const closing_balance = opening_balance + (doc.balance_due || 0);
//     return {
//       ...doc,
//       ...split,
//       closing_balance
//     };
//   });

//   const totals = this.calculateCustomerTotals(enrichedDocs);

//   const openingCollected = customer.opening_balance_collected || 0;
//   const openingClosingBalance = (customer.opening_balance || 0) - openingCollected;   // NEW
            
//     totals.collected_amount += openingCollected;
//     totals.debit_amount += (customer.opening_balance || 0);

//   return {
//     ...customer,
//     documents: enrichedDocs,
//     opening_closing_balance: openingClosingBalance,   
//     totals,
//     showChildren: false
//   };
// });
//             this.enableFlg = 1;
//             this.currentPage = 1;
//             this.setDynamicAgingColumns();
//             this.loadingService.hide();
//         }, error => {
//             console.error(error);
//             this.loadingService.hide();
//         });
// }
// Add this method to group documents by type
groupDocumentsByType(documents: any[]): DocumentGroup[] {
  const grouped = new Map<string, any[]>();
  
  // Group documents by type
  documents.forEach(doc => {
    const type = doc.type || 'Other';
    if (!grouped.has(type)) {
      grouped.set(type, []);
    }
    grouped.get(type).push(doc);
  });
  
  // Create groups with totals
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
    
    // Calculate totals for this document type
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

// Add method to toggle document group expansion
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



  // expandAll() {
  //   this.auditData.forEach(customer => {
  //     customer.showChildren = true;
  //   });
  // }
  expandAll() {
  this.auditData.forEach(customer => {
    customer.showChildren = true;
  });
}

//   expandAll() {
//   this.auditData.forEach(customer => {
//     customer.showChildren = true;
//     customer.groupedDocuments?.forEach((group: DocumentGroup) => {
//       group.showChildren = true;
//     });
//   });
// }

  // collapseAll() {
  //   this.auditData.forEach(customer => {
  //     customer.showChildren = false;
  //   });
  // }
  collapseAll() {
  this.auditData.forEach(customer => {
    customer.showChildren = false;
  });
}

//   collapseAll() {
//   this.auditData.forEach(customer => {
//     customer.showChildren = false;
//     customer.groupedDocuments?.forEach((group: DocumentGroup) => {
//       group.showChildren = false;
//     });
//   });
// }
  removePartner(partner: any): void {
    const index = this.selectedPartners.indexOf(partner);
    if (index > -1) {
      this.selectedPartners.splice(index, 1);
    }
  }

  ok() {
    // Implement ok button logic
  }
  addNew() {

  }






  // getDropdownData() {
  //   this.loadingService.show();
  //   this.apiService.get('reports/getDropdownData')
  //     .subscribe(
  //       data => {
  //         const dataList = data.data;
  //         this.currency_list = dataList?.currency_list;
  //         this.warehouse_list = dataList?.warehouse_list;
  //         this.item_list = dataList?.item_list;
  //         this.loadingService.hide();
  //       },
  //       error => {
  //         this.toastr.error('Error fetching dropdown data');
  //         this.loadingService.hide();
  //       }
  //     );
  // }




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



  exportToExcel(): void {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Customer Receivable Aging Report');

    // --- Report Title ---
    worksheet.mergeCells('A1:P1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = 'Customer Receivable Aging Report';
    titleCell.font = { bold: true, size: 16, name: 'Times New Roman', color: { argb: 'FF000000' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // --- Date Range Row ---
    worksheet.mergeCells('A2:P2');
    const dateRangeCell = worksheet.getCell('A2');
    const fromDate = this.model.fromDate ? new Date(this.model.fromDate).toLocaleDateString() : '';
    const toDate = this.model.toDate ? new Date(this.model.toDate).toLocaleDateString() : '';
    dateRangeCell.value = `Date Range: ${fromDate} - ${toDate}`;
    dateRangeCell.font = { bold: true, size: 12, name: 'Times New Roman', color: { argb: 'FF000000' } };
    dateRangeCell.alignment = { horizontal: 'center', vertical: 'middle' };

    // --- Header Row ---
    const headers = [
      '#', 'Customer Code', 'Customer Name', 'Document No', 'Document Date', 'Posting Date', 'Due Date',
      'Payment Term', 'Customer Ref No', 'Type', 'Document Total', 'Balance Due', 'Sales Executive Name', 'Branch', 'Remarks'
       
    ];
        this.setDynamicAgingColumns();
 let age1 = this.agingHeaders.find(item => item.key =='aging_1');
 headers.push(age1.label) ;
  let age2 = this.agingHeaders.find(item => item.key =='aging_2');
 headers.push(age2.label) 
  let age3 = this.agingHeaders.find(item => item.key =='aging_3');
 headers.push(age3.label) 
  let age4= this.agingHeaders.find(item => item.key =='aging_4');
 headers.push(age4.label) 
  let age5 = this.agingHeaders.find(item => item.key =='aging_5');
 headers.push(age5.label) 
    const headerRow = worksheet.addRow(headers);

    // Header styling
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, name: 'Times New Roman', color: { argb: 'FF000000' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA7E3EB' } }; // Light blue
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
    });

    // --- Data Rows ---
    const numericColumns = ['Document Total', 'Balance Due', 'Aging 1', 'Aging 2', 'Aging 3', 'Aging 4', 'Aging 5'];
    const totals: Record<string, number> = {};

    numericColumns.forEach(col => totals[col] = 0);

    this.auditData.forEach((customer, custIndex) => {
      // Customer header row
      const custRow = worksheet.addRow([
        custIndex + 1, customer.customer_code, customer.customer_name, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''
      ]);
      custRow.font = { bold: true };

      if (customer.showChildren && customer.documents) {
        customer.documents.forEach(doc => {
          const rowValues = [
            '', '', '', doc.doc_no || '',
            doc.doc_date ? new Date(doc.doc_date).toLocaleDateString() : '',
            doc.posting_date ? new Date(doc.posting_date).toLocaleDateString() : '',
            doc.due_date ? new Date(doc.due_date).toLocaleDateString() : '',
            doc.payment_term || '', doc.customer_ref_no || '', doc.type || '', 
            doc.doc_total ?? 0, doc.balance_due ?? 0, doc.SalesPerson, doc.BranchName , doc.remarks,
            doc.aging_1 ?? 0, doc.aging_2 ?? 0, doc.aging_3 ?? 0, doc.aging_4 ?? 0, doc.aging_5 ?? 0
          ];

          // Add numeric values to totals
          numericColumns.forEach((col, idx) => {
            const colIndex = headers.indexOf(col);
            if (colIndex >= 0) totals[col] += rowValues[colIndex] ?? 0;
          });

          worksheet.addRow(rowValues);
        });
      }
    });

    // --- Grand Total Row ---
    const grandTotalRow = worksheet.addRow([
      '', '', 'Grand Total', '', '', '', '', '', '', '',
      totals['Document Total'], totals['Balance Due'], '', '', '',
      totals['Aging 1'], totals['Aging 2'], totals['Aging 3'], totals['Aging 4'], totals['Aging 5']
    ]);

    grandTotalRow.eachCell((cell, colNumber) => {
      cell.font = { bold: true, name: 'Times New Roman' };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA7E3EB' } }; // Light blue
      if (colNumber > 10) cell.numFmt = '#,##0.00'; // Number format for totals
    });

    // --- Column Widths ---
    headers.forEach((header, i) => {
      worksheet.getColumn(i + 1).width = Math.max(header.length, 12);
    });

    // --- Save File ---
    workbook.xlsx.writeBuffer().then(buffer => {
      FileSaver.saveAs(new Blob([buffer]), `Customer_Receivable_Aging_Report.xlsx`);
    });
  }
  // exportToExcel(): void {
  //   const dataToExport: any[] = [];

  //   // Loop through each customer
  //   this.auditData.forEach((customer, custIndex) => {
  //     // --- Customer header row ---
  //     dataToExport.push({
  //       '#': custIndex + 1,
  //       'Customer Code': customer.customer_code,
  //       'Customer Name': customer.customer_name,
  //       'Document No': '',
  //       'Document Date': '',
  //       'Posting Date': '',
  //       'Due Date': '',
  //       'Payment Term': '',
  //       'Customer Ref No': '',
  //       'Type': '',
  //       'Document Total': '',
  //       'Balance Due': '',
  //       'Aging 1': '',
  //       'Aging 2': '',
  //       'Aging 3': '',
  //       'Aging 4': '',
  //       'Aging 5': ''
  //     });

  //     // --- Document rows (if expanded) ---
  //     if (customer.showChildren && customer.documents && customer.documents.length > 0) {
  //       customer.documents.forEach((doc) => {
  //         dataToExport.push({
  //           '#': '',
  //           'Customer Code': '',
  //           'Customer Name': '',
  //           'Document No': doc.doc_no,
  //           'Document Date': doc.doc_date ? new Date(doc.doc_date).toLocaleDateString() : '',
  //           'Posting Date': doc.posting_date ? new Date(doc.posting_date).toLocaleDateString() : '',
  //           'Due Date': doc.due_date ? new Date(doc.due_date).toLocaleDateString() : '',
  //           'Payment Term': doc.payment_term || '',
  //           'Customer Ref No': doc.customer_ref_no || '',
  //           'Type': doc.type || '',
  //           'Document Total': doc.doc_total ?? 0,
  //           'Balance Due': doc.balance_due ?? 0,
  //           'Aging 1': doc.aging_1 ?? 0,
  //           'Aging 2': doc.aging_2 ?? 0,
  //           'Aging 3': doc.aging_3 ?? 0,
  //           'Aging 4': doc.aging_4 ?? 0,
  //           'Aging 5': doc.aging_5 ?? 0
  //         });
  //       });
  //     }
  //   });

  //   // --- Convert JSON to Excel worksheet ---
  //   const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(dataToExport);

  //   // --- Create workbook ---
  //   const workbook: XLSX.WorkBook = {
  //     Sheets: { 'Customer Receivable Aging': worksheet },
  //     SheetNames: ['Customer Receivable Aging']
  //   };

  //   // --- Write workbook to buffer ---
  //   const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  //   const data: Blob = new Blob([excelBuffer], { type: 'application/octet-stream' });

  //   // --- Download file ---
  //   saveAs(data, 'Customer_Receivable_Aging.xlsx');
  // }


  // getAll(): void {
  //   if (!this.agingForm) {
  //     console.warn('Aging form not initialized yet');
  //     return;
  //   }

  //   const filters = this.agingForm.value;

  //   filters.businessPartnerCodes = this.selectedPartners.map(p => p.code);

  //   this.loadingService.show();

  //   this.apiService.post('reports/getCustomerReceviableAging', filters)
  //     .subscribe(
  //       (response: any) => {
  //         this.auditData = response.data || [];
  //         this.loadingService.hide();
  //       },
  //       (error: any) => {
  //         console.error('Error fetching data:', error);
  //         this.toastr.error('Error fetching data');
  //         this.loadingService.hide();
  //       }
  //     );
  // }


  // applyFilters(filterForm: FormGroup): void {
  //   const filters = filterForm.value;
  //   this.loadingService.show();
  //   this.apiService.post('reports/getCustomerReceviableAging', filters)
  //     .subscribe(
  //       data => {
  //         this.enableFlg = 1;
  //         this.dataList = data.data;
  //         this.item_details = data.items;
  //         this.loadingService.hide();
  //       },
  //       error => {
  //         console.error('Error applying filters:', error);
  //         this.loadingService.hide();
  //       }
  //     );
  // }

  // applyFilters(form: FormGroup) {
  //   if (form.valid) {
  //     const filters = {
  //       businessPartnerCodes: this.selectedPartners.map(p => p.code),
  //       agingDate: form.value.agingDate,
  //       intervalType: form.value.intervalType,
  //       dateType: this.model.dateType,
  //       fromDate: this.model.fromDate,
  //       toDate: this.model.toDate
  //     };

  //     console.log('Filters Sent:', filters);

  //     this.apiService.post('reports/getCustomerReceviableAging', filters).subscribe({
  //       next: (res: any) => {
  //         if (res.status === 'success') {
  //           this.dataList = res.data;
  //           //this.enableFlg = true;
  //         }
  //       },
  //       error: (err) => {
  //         console.error('Error fetching report:', err);
  //       }
  //     });
  //   }
  // }

  //   async exportToPDF(): Promise<void> {

  //     // Filter the data to include only relevant fields based on headers
  //     let filteredData = this.dataList.map(item => {
  //       const row: any = {};
  //       this.tableHeaders.forEach(header => {
  //         const keys = header.key.split('.'); // Handle nested keys
  //         row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
  //       });


  //       return row;
  //     });

  //     // Format specific date fields after the initial mapping
  //     filteredData = filteredData.map(row => ({
  //       ...row,
  //       'Date': this.formatDate(row['Date']),
  //       //'Job Completion Date': this.formatDate(row['Job Completion Date']),
  //       'Received Qty': this.formatNumber(row['Received Qty']),
  //       'Received Rate': this.formatNumber(row['Received Rate']),
  //       'Received Value': this.formatNumber(row['Received Value']),
  //       'Issued Qty': this.formatNumber(row['Issued Qty']),
  //       'Issued Rate': this.formatNumber(row['Issued Rate']),
  //       'Issued Value': this.formatNumber(row['Issued Value']),
  //       'Balance Qty': this.formatNumber(row['Balance Qty']),
  //       'Avg Rate': this.formatNumber(row['Avg Rate']),
  //       'Balance Value': this.formatNumber(row['Balance Value']),
  //     }));

  //     let filename: any;
  //     let title: any;


  //     filename = 'StockLedger_' + this.model.startDate + '.pdf';
  //     title = 'Stock Ledger (' + this.formatDate(this.startDate) + ' -  ' + this.formatDate(this.endDate) + ') - Reports';

  //     // Initialize jsPDF
  //     const doc = new jsPDF('l', 'mm', 'a4');
  //     //const imageUrl = 'assets/images/haima_header.png';
  //     // Add Header Image
  //     const headerImage = await this.fetchBase64(this.imageUrl);
  //     //const headerImage = 'data:image/png;base64,...'; // Replace with your Base64 image string
  //     // doc.addImage(headerImage, 'PNG', 10, 5, 190, 20); // Position: x=10, y=5; Width: 190mm, Height: 20mm
  //     const pageWidth = doc.internal.pageSize.getWidth();
  //     const imageWidth = pageWidth; // Full width
  //     const imageHeight = 40; // Set a fixed height, adjust as needed

  //     // Add the header image at the top
  //     doc.addImage(headerImage, 'PNG', 0, 0, imageWidth, imageHeight);

  //     // Add a margin below the header image for the table
  //     let startY = imageHeight + 10;

  //     // Title
  //     doc.setFontSize(14);
  //     doc.text(title, 10, startY);
  //     startY = startY + 5;


  //     // Step 5: Add Custom HTML Table Data (Fleet Details Table)


  //     // if (filters.type_id == "3") {
  //     //   filteredData = filteredData.map(row => ({
  //     //     ...row,
  //     //     document_date: this.formatDate(row.document_date), // Format the date here
  //     //     expected_date: this.formatDate(row.expected_date), // Format the date here
  //     //   }));
  //     // } else {
  //     //   filteredData = filteredData.map(row => ({
  //     //     ...row,
  //     //     document_date: this.formatDate(row.document_date), // Format the date here
  //     //     expected_date: this.formatDate(row.expected_date), // Format the date here
  //     //     //last_recondition_date: this.formatDate(row.last_recondition_date), // Uncomment if needed
  //     //   }));
  //     // }
  //     //console.log("filteredData:", filteredData);return;
  //     // Define table content for jsPDF autoTable
  //     const tableColumns = this.tableHeaders.map(header => header.display);
  //     const tableRows = filteredData.map(row => Object.values(row));

  //     const columnStyles = {};
  //     for (let i = 0; i < tableColumns.length; i++) {
  //       columnStyles[i] = { cellWidth: 'wrap' };
  //     }


  // const totals: any[] = [];
  // this.tableHeaders.forEach((header, index) => {
  //   if (
  //     ['in_qty', 'received_price', 'received_value', 'out_qty', 'issued_price', 'issued_value', 'stock_available', 'item_cost', 'total_cost'].includes(header.key)
  //   ) {
  //     const sum = this.dataList.reduce((acc, item) => acc + (Number(item[header.key]) || 0), 0);
  //     totals[index] = this.formatNumber(sum);
  //   } else if (index === 0) {
  //     totals[index] = 'Total';
  //   } else {
  //     totals[index] = '';
  //   }
  // });

  // (doc as any).autoTable({
  //   head: [tableColumns],
  //   body: tableRows,
  //   foot: [totals],          
  //   showFoot: 'lastPage',    
  //   startY: startY,
  //   styles: { fontSize: 5, overflow: 'linebreak' },
  //   columnStyles: columnStyles,
  //   theme: 'grid',
  //   footStyles: {
  //     fillColor: [220, 220, 220], 
  //     textColor: [0, 0, 0],
  //     fontStyle: 'bold',
  //   },
  // });


  //     doc.save(filename);
  //   }

  async exportToPDF(): Promise<void> {
    const doc = new jsPDF('l', 'mm', 'a4'); // Landscape A4
    const pageWidth = doc.internal.pageSize.getWidth();

    // --- Header Image (Optional) ---
    //const headerImageUrl = this.imageUrl + 'company_header.png'; // your header image URL
    //const headerImage = await this.fetchBase64(this.imageUrl);
    try {
      const headerImage = await this.fetchBase64(this.imageUrl);// convert to base64
      const headerHeight = 40;
      doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, headerHeight);
    } catch (err) {
      console.warn('Header image not found', err);
    }

    let startY = 50;

    // --- Title ---
    const title = 'Customer Aging Report';
    doc.setFontSize(14);
    doc.setFont('times', 'bold');
    const titleX = (pageWidth - doc.getTextWidth(title)) / 2;
    doc.text(title, titleX, startY);
    startY += 10;

    // --- Date Range ---
    const fromDate = this.model.fromDate ? new Date(this.model.fromDate).toLocaleDateString() : '';
    const toDate = this.model.toDate ? new Date(this.model.toDate).toLocaleDateString() : '';
    const dateRange = `Date Range: ${fromDate} - ${toDate}`;
    doc.setFontSize(10);
    doc.setFont('times', 'normal');
    const dateX = (pageWidth - doc.getTextWidth(dateRange)) / 2;
    doc.text(dateRange, dateX, startY);
    startY += 10;

    // --- Table Columns ---
    const tableColumns = [
      '#', 'Customer Code', 'Customer Name', 'Document No', 'Document Date', 'Posting Date',
      'Due Date', 'Payment Term', 'Customer Ref No', 'Type', 'Document Total', 'Balance Due',
       
    ];
 this.setDynamicAgingColumns();
 let age1 = this.agingHeaders.find(item => item.key =='aging_1');
 tableColumns.push(age1.label) ;
  let age2 = this.agingHeaders.find(item => item.key =='aging_2');
 tableColumns.push(age2.label) 
  let age3 = this.agingHeaders.find(item => item.key =='aging_3');
 tableColumns.push(age3.label) 
  let age4= this.agingHeaders.find(item => item.key =='aging_4');
 tableColumns.push(age4.label) 
  let age5 = this.agingHeaders.find(item => item.key =='aging_5');
 tableColumns.push(age5.label) 
    // --- Table Body ---
    const tableRows: any[] = [];
    const numericColumns = ['Document Total', 'Balance Due', 'Aging 1', 'Aging 2', 'Aging 3', 'Aging 4', 'Aging 5'];
    const totals: any = {};
    numericColumns.forEach(col => totals[col] = 0);

    this.auditData.forEach((customer, custIndex) => {
      // Customer header row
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

          // Sum totals
          numericColumns.forEach((col, i) => {
            const colIndex = tableColumns.indexOf(col);
            if (colIndex >= 0) totals[col] += row[colIndex] ?? 0;
          });

          tableRows.push(row);
        });
      }
    });

    // --- Grand Total Row ---
    const grandTotalRow = [
      '', '', 'Grand Total', '', '', '', '', '', '', '',
      totals['Document Total'], totals['Balance Due'],
      totals['Aging 1'], totals['Aging 2'], totals['Aging 3'], totals['Aging 4'], totals['Aging 5']
    ];

    // --- Generate Table ---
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

    // --- Save PDF ---
    const fileName = `Customer_Aging_Report_${fromDate}_to_${toDate}.pdf`;
    doc.save(fileName);
  }


  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short', // Abbreviated month name (e.g., "Dec")
      day: '2-digit',
    };
    return date.toLocaleDateString('en-US', options); // Customize the locale and options as needed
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
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "items") {
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      // modalRef.componentInstance.overall_amount = this.model.total;
      // modalRef.componentInstance.status_id = 'All';
      modalRef.componentInstance.item_listed = 1;
      //modalRef.componentInstance.payment_means = this.model.payment_means || {};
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
        // Handle multiple selected business partners
        if (selectedItems && selectedItems.length > 0) {
          // Clear previous selections
          this.selectedPartners = [];

          // Add new selections
          selectedItems.forEach(item => {
            this.selectedPartners.push({
              code: item.code,
              name: item.name,
              id: item.id
            });
          });

          // Update the model with the first item for display in the input field
          if (selectedItems.length === 1) {
            this.model.businessPartnerCode = selectedItems[0].code;
            this.model.businessPartnerName = selectedItems[0].name;
            this.model.businessPartnerID = selectedItems[0].id;
          } else {
            // For multiple selections, show a summary in the input field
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

// Add toggleSearchIcon method
toggleSearchIcon(active: boolean) {
    this.searchIconActive = active;
}

// Add onKeyDown method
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
      // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
    }
    return '';
  }
  viewDocument1(item: any) {

    //this.modalService.viewDocument('Items', item.id);
  }

  viewIncomingPayment(doc: any) {
  if (doc.incoming_payment_id) {
    this.modalService.viewDocument('Incoming Payment', doc.incoming_payment_id);
  }
  }
  
  getGrandTotals() {
  const totals = { collected_amount: 0, debit_amount: 0, credit_amount: 0, balance_due: 0, closing_balance: 0 };
  (this.auditData || []).forEach((customer: any) => {
    totals.collected_amount += customer.totals?.collected_amount || 0;
    totals.debit_amount += customer.totals?.debit_amount || 0;
    totals.credit_amount += customer.totals?.credit_amount || 0;
    totals.balance_due += customer.totals?.balance_due || 0;
    totals.closing_balance += customer.totals?.closing_balance || 0;
  });

  return totals;
  }
// NEW: paginate 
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
  getCustomerSalesExecs(customer: any): string {
  const names = (customer.documents || [])
    .map((d: any) => d.SalesPerson)
    .filter((n: any) => !!n);
  const unique = Array.from(new Set(names));
  return unique.join(', ');
}
}
