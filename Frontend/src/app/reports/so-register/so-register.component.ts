// import { Component, OnInit, Input } from '@angular/core';
// import * as XLSX from 'xlsx';
// import * as FileSaver from 'file-saver';
// import { ApiService } from 'src/app/_services/api.service';
// import { SharedModule } from 'src/app/theme/shared/shared.module';
// import { LoadingService } from 'src/app/_services/loading.service';

// import { jsPDF } from 'jspdf';
// import 'jspdf-autotable';

// interface PurchaseOrder {
//   poNumber: string;
//   date: string;
//   supplier: string;
//   itemDescription: string;
//   quantity: number;
//   unitPrice: number;
//   totalAmount: number;
//   status: string;
//   expectedDeliveryDate: string;
//   deliveryStatus: string;
//   remarks: string;
// }


// @Component({
//   selector: 'app-so-register',
//   standalone: true,
//   imports: [SharedModule],
//   templateUrl: './so-register.component.html',
//   styleUrl: './so-register.component.scss'
// })



// export class SoRegisterComponent  {

//   purchaseOrders:any = [];
//   // purchaseOrders: PurchaseOrder[] = [
//   //   {
//   //     poNumber: 'PO001',
//   //     date: '2024-06-27',
//   //     supplier: 'Supplier A',
//   //     itemDescription: 'Item X',
//   //     quantity: 100,
//   //     unitPrice: 10.00,
//   //     totalAmount: 1000.00,
//   //     status: 'Approved',
//   //     expectedDeliveryDate: '2024-07-01',
//   //     deliveryStatus: 'Pending',
//   //     remarks: 'Urgent delivery'
//   //   },
//   //   {
//   //     poNumber: 'PO002',
//   //     date: '2024-06-28',
//   //     supplier: 'Supplier B',
//   //     itemDescription: 'Item Y',
//   //     quantity: 50,
//   //     unitPrice: 20.00,
//   //     totalAmount: 1000.00,
//   //     status: 'Shipped',
//   //     expectedDeliveryDate: '2024-07-05',
//   //     deliveryStatus: 'In Transit',
//   //     remarks: 'Special discount'
//   //   }
//   // ];
//   filters: any = {
//     // search:'',
//     // startDate:'2024-01-01',
//     // endDate:'2024-08-08',
//     // status:'All'
//   };
//   rowBtnConfig = [

//   ];

//   tableHeaders = [
//     // {key:'id', display:'#'},
//     {key:'order_no', display:'SO Number'},
//     {key:'order_date', display:'Date', format:'dateFormat'},
//     {key:'vendor_id', display:'Supplier'},
//     {key:'item_no', display:'Item Description'},
//     {key:'quantity', display:'Quantity'},
//     {key:'unit_price', display:'Unit Price'},
//      { key: 'tax_rate', display: 'VAT %' },
//     { key: 'tax_amount', display: 'VAT Amount', format: 'numberFormat' },
//     {key:'total', display:'Total Amount'},
//     {key:'is_active', display:'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive'},
//     {key:'expectedDeliveryDate', display:'Expected Delivery Date'},
//     {key:'deliveryStatus', display:'Delivery Status'},
//     {key:'remarks', display:'Remarks'},


//   ];
//   dataList: any = [];
//   startDate!: string;
//   endDate!: string;
//   imageUrl: string = 'assets/images/haima_header.png';

//   @Input() state: any;
//         @Input('itemId') itemId!: number;
//         @Input('tabId') tabId!: number;
//         @Input('tabFlg') tabFlg!: number;
//   constructor( private apiService : ApiService, private loadingService: LoadingService) { }

//   ngOnInit(): void {
//     this.onFilterChanged(this.filters)
//   }

//   exportToExcel(): void {
//     const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.dataList);
//     const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
//     const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
//     this.saveAsExcelFile(excelBuffer, 'PurchaseOrderRegister');
//   }

//   private saveAsExcelFile(buffer: any, fileName: string): void {
//     const data: Blob = new Blob([buffer], {type: 'application/octet-stream'});
//     FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
//   }

//   print(): void {
//     const printContents = document.getElementById('poTable').outerHTML;
//     const originalContents = document.body.innerHTML;
//     document.body.innerHTML = printContents;
//     window.print();
//     document.body.innerHTML = originalContents;
//     window.location.reload();
//   }

//     async fetchBase64(url: string): Promise<string> {
//     const response = await fetch(url);
//     const blob = await response.blob();
//     return new Promise((resolve, reject) => {
//       const reader = new FileReader();
//       reader.onloadend = () => resolve(reader.result as string);
//       reader.onerror = reject;
//       reader.readAsDataURL(blob);
//     });
//   }
//   async exportToPDF(): Promise<void> {
//   const filteredData = this.dataList; // use dataList directly

//   const filename = 'SalesOrderRegister_' + this.startDate + '_' + this.endDate + '.pdf';
//   const title = `Sales Order Register (${this.formatDate(this.startDate)} - ${this.formatDate(this.endDate)})`;

//   const doc = new jsPDF('p', 'mm', 'a4');

//   // Add header image
//   const headerImage = await this.fetchBase64(this.imageUrl);
//   const pageWidth = doc.internal.pageSize.getWidth();
//   const imageHeight = 40;
//   doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

//   let startY = imageHeight + 10;

//   // Title
//   doc.setFontSize(14);
//   doc.text(title, 10, startY);
//   startY += 5;


//   const tableColumns = this.tableHeaders.map(header => header.display);
//   const tableRows = filteredData.map(row =>
//     this.tableHeaders.map(header => {
//       if (header.condition) return header.condition(row);
//       if (header.format === 'dateFormat') return this.formatDate(row[header.key]);
//       if (header.format === 'numberFormat') return Number(row[header.key]).toFixed(2);
//       return row[header.key];
//     })
//   );

//   const columnStyles = {};
//   for (let i = 0; i < tableColumns.length; i++) {
//     columnStyles[i] = { cellWidth: 'wrap' };
//   }

//   const totals: any[] = [];
//   this.tableHeaders.forEach((header, index) => {
//     if (['quantity', 'unit_price', 'tax_amount', 'total'].includes(header.key)) {
//       const sum = this.dataList.reduce((acc, item) => acc + (Number(item[header.key]) || 0), 0);
//       totals[index] = sum.toFixed(2);
//     } else if (index === 0) {
//       totals[index] = 'Grand Total';
//     } else {
//       totals[index] = '';
//     }
//   });

//   (doc as any).autoTable({
//     head: [tableColumns],
//     body: tableRows,
//     foot: [totals],         
//     showFoot: 'lastPage',   
//     startY: startY,
//     styles: { fontSize: 5, overflow: 'linebreak' },
//     columnStyles: columnStyles,
//     theme: 'grid',
//     footStyles: {
//       fillColor: [220, 220, 220], 
//       textColor: [0, 0, 0],
//       fontStyle: 'bold',
//     },
//   });

//   doc.save(filename);
// }


//     formatNumber(value: any): string {

//     if (value !== null && value !== undefined) {
//       return parseFloat(value).toFixed(3);
//       // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
//     }
//     return '';
//   }

//     formatDate(dateStr: string): string {
//     const date = new Date(dateStr);
//     const options: Intl.DateTimeFormatOptions = {
//       year: 'numeric',
//       month: 'short', 
//       day: '2-digit',
//     };
//     return date.toLocaleDateString('en-US', options); 
//   }

//     printPreview(): void {
//     // Find the section to print
//     const section = document.getElementById('printSection');
//     const imageUrl = this.imageUrl;  // Assuming imageUrl is already set in the component

//     if (section) {
//       // Remove the 'hide' class to show the section for printing
//       section.classList.remove('hide');

//       // Create a new window for printing
//       const printWindow = window.open('', '', 'height=600,width=800');
//       const printContents = section.outerHTML;

//       // Clone the section and add the image dynamically
//       const clonedSection = section.cloneNode(true) as HTMLElement;
//       const image = new Image();
//       image.src = imageUrl;
//       image.alt = 'Header Image';
//       image.className = 'header-image'; // Apply your styles if needed
//       image.onload = () => {
//         // Add content to the new print window
//         printWindow.document.write('<html><head><title>Print Preview</title>');
//         printWindow.document.write(`<style>body { font-family: Arial, sans-serif;  }
//            .report-table {
//                 width: 100%;
//                 border-collapse: collapse;
//                 margin-top: 20px;
//                 border:1px solid #000!important;
//               }

//               .report-table th,
//               .report-table td {
//                 text-align: center;
//                 padding: 8px;
//                 border:1px solid #000!important;
//               }
//                 .header-image {
//               display: block;
//               margin: 0 auto;
//               width: 100%;
//               max-width: 200px;
//               height: auto;
//             }
//               .report-table40 {
//     width: 50%;
//     border-collapse: collapse;
//     margin-top: 20px;
//     border:1px solid #000!important;

// }
// .report-table40 th,
// .report-table40 td {
//     text-align: center;
//     padding: 8px;
//     border:1px solid #000!important;
//   }

//           </style>`); // Optional: Add custom styles
//         printWindow.document.write('</head><body>');
//         // Inject the image into the print window
//         //    printWindow.document.write('<img src="' + imageUrl + '" alt="Header Image" class="header-image" />');
//         printWindow.document.write(clonedSection.outerHTML); // Include the cloned section

//         // printWindow.document.write(printContents); // Print the section content
//         printWindow.document.write('</body></html>');

//         // Wait for the window content to load, then trigger the print
//         printWindow.document.close(); // Close the document stream
//         printWindow.focus(); // Focus on the print window to ensure it shows up
//         printWindow.print(); // Trigger the print dialog

//         // After printing, add the 'hide' class back to the section
//         section.classList.add('hide');
//       };

//       image.onerror = () => {
//         console.error('Image failed to load.');
//       };
//     }
//   }

//   onFilterChanged(filters: any): void {
//     this.loadingService.show();

//     this.apiService.post('reports/getSalesOrderReport', filters)
//       .subscribe(
//         data => {
//           this.dataList = data.data?.records;
//         },
//         error => {
//           console.error('Error fetching data:', error);
//         },
//         () => {
//           this.loadingService.hide();
//         }
//       );
//   }

// }

import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { LoadingService } from 'src/app/_services/loading.service';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { ToastrService } from 'ngx-toastr';
import { FindempComponent } from 'src/app/masters/employees/findemp/findemp.component';

interface PurchaseOrder {
  poNumber: string;
  date: string;
  supplier: string;
  itemDescription: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: string;
  expectedDeliveryDate: string;
  deliveryStatus: string;
  remarks: string;
}

@Component({
  selector: 'app-so-register',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './so-register.component.html',
  styleUrl: './so-register.component.scss'
})
export class SoRegisterComponent implements OnInit {
  purchaseOrders: any = [];
  enableFlg: any = 0;
  isLoading: boolean = false;
  dateError: string = '';
  dataList: any = [];
  searchIconActive: boolean = false;

  company_list: any[] = [];
  branch_list: any[] = [];
  warehouse_list: any[] = [];
  
  // Filter model
  model: any = {
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    type: 'All',
    customer_id: '',
    customer: null,
    item_no: '',
    company_id: '',
    branch_id: '',
    warehouse_id: '',
    executive_id: '',
    executive: null,
  };
  
  // Status options
  statusOptions = [
    { value: 'All', label: 'All' },
    { value: 'Open', label: 'Open' },
    { value: 'Closed', label: 'Closed' },
    { value: 'Cancelled', label: 'Cancelled' }
  ];
  
  // Type options
  typeOptions = [
    { value: 'All', label: 'All' },
    { value: 'Trading', label: 'Trading' },
    { value: 'Service', label: 'Service' }
  ];
  
  rowBtnConfig = [];
  
tableHeaders = [
  {key: 'order_no', display: 'SO Number'},
  {key: 'order_date', display: 'Document Date', format: 'dateFormat'},
  {key: 'customer_name', display: 'Customer'},
  {key: 'item_no', display: 'Item No'},
  { key: 'item_name', display: 'Item Description' },
  
  {key: 'warehouse_name', display: 'Warehouse'},
  // { key: 'stock', display: ' In Stock', condition: (item: any) => Math.round(Number(item.stock || 0)) },
  { key: 'quantity', display: 'Sales Order Quantity', condition: (item: any) => Math.round(Number(item.quantity || 0)) },
  // {
  //   key: 'delivered_qty',
  //   display: 'Delivered Qty',
  //   condition: (item: any) =>
  //     Math.round(Number(item.quantity || 0) - Number(item.delivery_remaining_qty || 0))
  // },
  // {
  //   key: 'committed_qty',
  //   display: 'Remaining Committed Qty',
  //   condition: (item: any) => Math.round(Number(item.delivery_remaining_qty || 0))
  // },
  // {
  //   key: 'available',
  //   display: 'Available',
  //   condition: (item: any) => Math.round(Number(item.available || 0))
  // },
  // {key: 'current_available', display: 'Current Available', format: 'numberFormat'},
  {key: 'unit_price', display: 'MRP', format: 'currencyFormat'},
  // {key: 'tax_rate', display: 'Tax Rate %', format: 'percentFormat'},
  // {key: 'tax_amount', display: 'Tax Amount', format: 'currencyFormat'},
  {
    key: 'sold_price',
    display: 'Sold Price',
    format: 'currencyFormat',
    condition: (item: any) => {
      if (item.sold_price !== undefined && item.sold_price !== null && Number(item.sold_price) !== 0) {
        return item.sold_price;
      }
      if (item.quantity && Number(item.quantity) > 0) {
        return (Number(item.line_total || 0) / Number(item.quantity)).toFixed(2);
      }
      return item.unit_price || 0;
    }
  },
  {key: 'line_total', display: 'Line Total', format: 'currencyFormat'},
  // {key: 'is_active', display: 'Status', condition: (item) => item.is_active === 1 ? 'Active' : 'Inactive'},
  {key: 'order_status', display: 'Status'},
  {key: 'company_name', display: 'Company'},
  {key: 'branch_name', display: 'Branch'},
  {key: 'sales_employee_name', display: 'Sales Employee'},
  // {key: 'project_name', display: 'Project'},
  // { key: 'due_date', display: 'Due Date', format: 'dateFormat' },
  // { key: 'preferred_vendor', display: 'Preferred Vendor' },
];

  
    
  startDate!: string;
  endDate!: string;
  imageUrl: string = 'assets/images/haima_header.png';

  showHelp = false;

  reportNotes: string[] = [
    'This report displays the comprehensive sales order register with line-item ordering details, pricing, fulfillment status, and company assignments.',
    'Columns track ordered quantities, catalog MRP, actual sold price per unit, and calculated line totals.',
    'Filter orders by Date range, Customer, Item No, Company, Branch, Warehouse, Executive, Status, and Type.',
    'Export records to Excel, Print, or generate a formatted PDF report.'
  ];

  columnGuide = [
    {
      column: 'SO Number',
      source: 'Sales Order document',
      explanation: 'The unique reference number of the sales order.'
    },
    {
      column: 'Document Date',
      source: 'Sales Order document',
      explanation: 'The date on which the sales order was created.'
    },
    {
      column: 'Customer',
      source: 'Business partner master',
      explanation: 'The customer account placing the order.'
    },
    {
      column: 'Item No',
      source: 'Item master',
      explanation: 'The unique SKU / item code.'
    },
    {
      column: 'Item Description',
      source: 'Item master',
      explanation: 'The description of the ordered item.'
    },
    {
      column: 'Warehouse',
      source: 'Warehouse master',
      explanation: 'The warehouse assigned to fulfill the item line.'
    },
    {
      column: 'Sales Order Quantity',
      source: 'Sales Order line item',
      explanation: 'The quantity ordered by the customer.'
    },
    {
      column: 'MRP',
      source: 'Item master / Price list',
      explanation: 'Standard catalog or list price per unit.'
    },
    {
      column: 'Sold Price',
      source: 'Sales Order line item',
      explanation: 'Effective unit price billed after applying discounts.'
    },
    {
      column: 'Line Total',
      source: 'Sales Order line item',
      explanation: 'Total taxable net value for this item line.'
    },
    {
      column: 'Status',
      source: 'Sales Order document',
      explanation: 'Current order status (e.g., Open, Closed, Cancelled).'
    },
    {
      column: 'Company',
      source: 'Company master',
      explanation: 'The operating company entity.'
    },
    {
      column: 'Branch',
      source: 'Branch master',
      explanation: 'The branch or showroom handling the order.'
    },
    {
      column: 'Sales Employee',
      source: 'Employee master',
      explanation: 'The sales representative credited with the sale.'
    }
  ];
  

   @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  constructor(
    private apiService: ApiService,
    private loadingService: LoadingService,
    private modalService: NgbModal,
    private toastr: ToastrService
  ) { }

  ngOnInit(): void {
    // Set default dates (last month to current date)
    const currentDate = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);
    
    this.model.startDate = this.formatDateForInput(lastMonth);
    this.model.endDate = this.formatDateForInput(currentDate);
    this.loadDropdowns();
    // Initialize with default filters
    this.applyFilters();
  }

  // ── Dropdowns ──────────────────────────────────────────────────────────
  loadDropdowns(): void {
    this.apiService.get('common/getDropdownData').subscribe({
      next: (res) => {
        if (res?.data) {
          this.company_list = res.data.company_list || [];
          this.branch_list = res.data.branchshowroom_list || res.data.branch_list || [];
          this.warehouse_list = res.data.warehouse_list || [];
        }
      },
      error: () => this.loadDropdownsFallback()
    });
  }

  loadDropdownsFallback(): void {
    this.apiService.get('salesinvoice/getDropdownData').subscribe({
      next: (res) => {
        if (res?.data) {
          this.company_list = res.data.company_list || [];
          this.branch_list = res.data.branchshowroom_list || res.data.branch_list || [];
          this.warehouse_list = res.data.warehouse_list || [];
        }
      },
      error: (err) => console.error('Fallback dropdown error:', err)
    });
  }

    // ── Modals ─────────────────────────────────────────────────────────────
  openAddModal(type: string): void {
    const modalOptions: NgbModalOptions = { keyboard: false, size: 'lg' };
    let modalRef: any;

    if (type === 'customer') {
      modalRef = this.modalService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.partner_type = 'Customer';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.onCustomerSelect(item);
        modalRef.close();
      });
    } else if (type === 'items') {
      modalRef = this.modalService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.item_listed = 1;
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        if (item?.item_no) {
          this.model.item_no = item.item_no;
          this.applyFilters();
        }
        modalRef.close();
      });
    }
    else if (type === 'executive') {
      const modalRef = this.modalService.open(FindempComponent, { keyboard: false, size: 'lg' });
      modalRef.componentInstance.modalRef = modalRef;
      modalRef.componentInstance.method = 'AllEmployee';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        this.model.executive = item;
        this.model.executive_id = item.id;
        modalRef.close();
        this.applyFilters();
      });
    }
  }

  onCustomerSelect(customer: any): void {
    this.model.customer_id = customer.id;
    this.model.customer = customer;
    this.applyFilters();
  }

  clearCustomer(): void {
    this.model.customer_id = '';
    this.model.customer = null;
    this.applyFilters();
  }

  clearItemNo(): void {
  this.model.item_no = '';
  this.applyFilters();
}

  toggleSearchIcon(val: boolean): void {
    this.searchIconActive = val;
  }
  clearExecutive(): void {
    this.model.executive_id = '';
    this.model.executive = null;
    this.applyFilters();
  }


  // Helper method to format date as YYYY-MM-DD for input
  private formatDateForInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  // Validate dates
  validateDates(): void {
    this.dateError = '';
    if (this.model.startDate && this.model.endDate) {
      if (new Date(this.model.endDate) < new Date(this.model.startDate)) {
        this.dateError = 'To Date must be greater than or equal to From Date.';
      }
    }
  }

  resetFilters(): void {
    const currentDate = new Date();
    const lastMonth = new Date();
    lastMonth.setMonth(currentDate.getMonth() - 1);
    this.model.startDate = this.formatDateForInput(lastMonth);
    this.model.endDate = this.formatDateForInput(currentDate);
    this.model.status = 'All';
    this.model.type = 'All';
    this.model.customer_id = '';
    this.model.customer = null;
    this.model.item_no = '';
    this.model.company_id = '';
    this.model.branch_id = '';
    this.model.warehouse_id = '';
    this.model.executive_id = '';
    this.model.executive = null;
    this.model.search = '';
    this.dateError = '';
    this.applyFilters();
  }

  // Apply filters
  applyFilters(): void {
      this.validateDates();
      if (this.dateError) {
        this.toastr.error(this.dateError, 'Validation Error');
        return;
    }
    
    this.enableFlg = 1;
    // this.onFilterChanged(this.model);
    this.loadData();
  }

  // ── Load Data ──────────────────────────────────────────────────────────
  loadData(): void {
    this.isLoading = true;
    this.loadingService.show();

    const payload = {
      search: this.model.search || null,
      startDate: this.model.startDate,
      endDate: this.model.endDate,
      status: this.model.status,
      type: this.model.type,
      customer_id: this.model.customer_id || null,
      item_no: this.model.item_no || null,
      company_id: this.model.company_id || null,
      branch_id: this.model.branch_id || null,
      warehouse_id: this.model.warehouse_id || null,
      sales_emp_id: this.model.executive_id || null,
    };

    console.log('Sending payload:', payload);

    this.apiService.post('reports/getSalesOrderReport', payload)
      .subscribe({
        next: (response: any) => {
          console.log('API Response:', response);
          
          if (response.status === 'success') {
            this.dataList = response.data || [];
          } else if (response.data) {
            this.dataList = response.data.records || response.data || [];
          } else {
            this.dataList = [];
          }
          
          if (this.dataList.length === 0) {
            this.toastr.info('No records found for the selected criteria', 'Info');
          } else {
            this.toastr.success(`Found ${this.dataList.length} records`, 'Success');
          }
          this.isLoading = false;
          this.loadingService.hide();
        },
        error: (error: any) => {
          console.error('HTTP Error:', error);
          this.toastr.error('Failed to load data. Please try again.', 'Error');
          this.isLoading = false;
          this.loadingService.hide();
        }
      });
  }

  // Filter changed method
  onFilterChanged(filters: any): void {
    this.loadingService.show();
    
    this.apiService.post('reports/getSalesOrderReport', filters)
      .subscribe(
        data => {
          // this.dataList = data.data?.records;
          this.dataList = data.data;
          this.startDate = filters.startDate;
          this.endDate = filters.endDate;
        },
        error => {
          console.error('Error fetching data:', error);
        },
        () => {
          this.loadingService.hide();
        }
      );
  }

  // Export to Excel
  exportToExcel(): void {
    const filteredData = this.dataList.map((item: any) => {
      const row: any = {};
      this.tableHeaders.forEach(header => {
        // Some headers may define a condition function; guard access for TS
        const h: any = header;
        if (h.condition) {
          row[header.display] = h.condition(item);
        } else if (header.format === 'dateFormat') {
          row[header.display] = this.formatDate(item[header.key]);
        } else if (header.format === 'numberFormat') {
          row[header.display] = Number(item[header.key]).toFixed(2);
        } else {
          row[header.display] = item[header.key];
        }
      });
      return row;
    });

    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(filteredData);
    const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, 'SalesOrderRegister');
  }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], {type: 'application/octet-stream'});
    FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  }

  print(): void {
    const printContents = document.getElementById('poTable').outerHTML;
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
    window.location.reload();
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
  
  async exportToPDF(): Promise<void> {
    const filteredData = this.dataList;
    const statusLabel = this.model.status === 'All' ? 'All Status' : this.model.status;
    const typeLabel = this.model.type === 'All' ? 'All Types' : this.model.type;
    const filename = 'SalesOrderRegister_' + this.model.startDate + '_' + this.model.endDate + '.pdf';
    const title = `Sales Order Register (${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)})`;

    const doc = new jsPDF('p', 'mm', 'a4');

    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageHeight = 40;
    doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

    let startY = imageHeight + 10;

    doc.setFontSize(14);
    doc.text(title, 10, startY);
    startY += 5;
    
    // Add filter information
    doc.setFontSize(10);
    doc.text(`Status: ${statusLabel} | Type: ${typeLabel}`, 10, startY);
    startY += 5;

    const tableColumns = this.tableHeaders.map(header => header.display);
    const tableRows = filteredData.map(row =>
      this.tableHeaders.map(header => {
        // Use "in" type guard to avoid accessing a property that may not exist on all union members
        if ("condition" in header && (header as any).condition) return (header as any).condition(row);
        if (header.format === 'dateFormat') return this.formatDate(row[header.key]);
        if (header.format === 'numberFormat') return Number(row[header.key]).toFixed(2);
        return row[header.key];
      })
    );

    const columnStyles = {};
    for (let i = 0; i < tableColumns.length; i++) {
      columnStyles[i] = { cellWidth: 'wrap' };
    }

    const totals: any[] = [];
    this.tableHeaders.forEach((header, index) => {
      if (['quantity', 'unit_price', 'tax_amount', 'total'].includes(header.key)) {
        const sum = this.dataList.reduce((acc, item) => acc + (Number(item[header.key]) || 0), 0);
        totals[index] = sum.toFixed(2);
      } else if (index === 0) {
        totals[index] = 'Grand Total';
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

  formatNumber(value: any): string {
    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
    }
    return '';
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    };
    return date.toLocaleDateString('en-US', options);
  }

  printPreview(): void {
    const section = document.getElementById('printSection');
    const imageUrl = this.imageUrl;

    if (section) {
      section.classList.remove('hide');

      const printWindow = window.open('', '', 'height=600,width=800');
      const printContents = section.outerHTML;

      const clonedSection = section.cloneNode(true) as HTMLElement;
      const image = new Image();
      image.src = imageUrl;
      image.alt = 'Header Image';
      image.className = 'header-image';
      image.onload = () => {
        printWindow.document.write('<html><head><title>Print Preview</title>');
        printWindow.document.write(`<style>body { font-family: Arial, sans-serif; }
           .report-table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 20px;
                border:1px solid #000!important;
              }
              .report-table th,
              .report-table td {
                text-align: center;
                padding: 8px;
                border:1px solid #000!important;
              }
              .header-image {
                display: block;
                margin: 0 auto;
                width: 100%;
                max-width: 200px;
                height: auto;
              }
              .report-table40 {
                width: 50%;
                border-collapse: collapse;
                margin-top: 20px;
                border:1px solid #000!important;
              }
              .report-table40 th,
              .report-table40 td {
                text-align: center;
                padding: 8px;
                border:1px solid #000!important;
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
}