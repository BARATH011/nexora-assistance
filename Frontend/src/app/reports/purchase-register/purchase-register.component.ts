import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { format } from 'date-fns';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { ModalService } from 'src/app/_services/modal.service';


import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-purchase-register',
  // standalone: true,
  // imports: [],
  templateUrl: './purchase-register.component.html',
  styleUrl: './purchase-register.component.scss'
})
export class PurchaseRegisterComponent {

  yearList: number[] = [];
  monthList: any[] = [
    { id: 1, name: 'Jan' },
    { id: 2, name: 'Feb' },
    { id: 3, name: 'Mar' },
    { id: 4, name: 'Apr' },
    { id: 5, name: 'May' },
    { id: 6, name: 'Jun' },
    { id: 7, name: 'Jul' },
    { id: 8, name: 'Aug' },
    { id: 9, name: 'Sep' },
    { id: 10, name: 'Oct' },
    { id: 11, name: 'Nov' },
    { id: 12, name: 'Dec' },
  ];

  monthyear: any = '';
  options = { is_grandTotal: true };
  model: any = {
    search: '',
    startDate: '2024-01-01',
    endDate: '2024-08-08',
    status: 'All',
    supplier_id: 'All',
    item_id: 'All',
    location_id: 'All',
    project_id: 'All'
  };

  rowBtnConfig = [

  ];

 
tableHeaders = [
  // { key: 'id', display: '#' },
  { key: 'DocNo', display: 'Document No', format: 'view', onclick: (item: any) => this.viewDocument(item) },
  { key: 'DocDate', display: 'Document Date', format: 'dateFormat' },
  { key: 'PostingDate', display: 'Posting Date', format: 'dateFormat' },
  { key: 'DueDate', display: 'Due Date', format: 'dateFormat' },
  { key: 'SupplierCode', display: 'Supplier Code' },
  { key: 'SupplierName', display: 'Supplier Name' },
  { key: 'GrossAmount', display: 'Gross Amount', format: 'numberFormat' },
  { key: 'VATAmount', display: 'VAT Amount', format: 'numberFormat' },
  { key: 'NetAmount', display: 'Net Amount', format: 'numberFormat' },
  { key: 'PaymentTerms', display: 'Payment Terms' },
  { key: 'ProjectName', display: 'Project Name' },
  { key: 'BillNo', display: 'Sales Order No' },
  { key: 'Currency', display: 'Currency' },
  { key: 'DocType', display: 'Document Type' },
];

  dataList: any = [];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  //private menuId = 2166; // The ID for this menu
  public userPermissions: any = {};
  enableFlg: any = 0
  //title: string;
  items: any = { item_no: '' };
  supplier: any = { code: '' };
  location_list: any = [];
  warehouse_list: any = [];
  branch_list: any = [];
  dateError: string = '';
  current_date = new Date();
  project_list: any;
  imageUrl: any;

  showHelp = false;

  reportNotes: string[] = [
    'This report displays the purchase register documenting all purchase transactions and vendor invoices recorded within the chosen date range.',
    'Filter by From Date and To Date to specify the period, and optionally filter by Supplier to view purchases from a specific vendor.',
    'Click on the Document No link to open and view the details of the purchase transaction.',
    'Financial columns capture Gross Amount, VAT Amount, and Net Amount along with payment terms and linked sales order numbers (if applicable).'
  ];

  columnGuide = [
    {
      column: 'Document No',
      source: 'Purchase document',
      explanation: 'The unique purchase invoice / voucher number. Click it to view the document.'
    },
    {
      column: 'Document Date',
      source: 'Purchase document',
      explanation: 'The date on which the purchase document was issued.'
    },
    {
      column: 'Posting Date',
      source: 'Purchase document',
      explanation: 'The accounting date on which the purchase entry was posted to the general ledger.'
    },
    {
      column: 'Due Date',
      source: 'Purchase document',
      explanation: 'The payment due date agreed upon with the supplier.'
    },
    {
      column: 'Supplier Code',
      source: 'Business partner master',
      explanation: 'The unique identification code of the supplier.'
    },
    {
      column: 'Supplier Name',
      source: 'Business partner master',
      explanation: 'The registered business name of the supplier.'
    },
    {
      column: 'Gross Amount',
      source: 'Purchase document lines',
      explanation: 'Total cost of purchased items before tax and other charges.'
    },
    {
      column: 'VAT Amount',
      source: 'Purchase document',
      explanation: 'Value Added Tax (VAT) charged on the purchase.'
    },
    {
      column: 'Net Amount',
      source: 'Purchase document',
      explanation: 'Total payable amount to the supplier (Gross Amount + VAT Amount).'
    },
    {
      column: 'Payment Terms',
      source: 'Purchase document / Supplier master',
      explanation: 'The agreed credit and payment terms (e.g., Net 30, Cash on Delivery).'
    },
    {
      column: 'Project Name',
      source: 'Project reference',
      explanation: 'The project or cost center associated with this purchase (if assigned).'
    },
    {
      column: 'Sales Order No',
      source: 'Document reference',
      explanation: 'The related sales order or bill number if this purchase was made for a customer order.'
    },
    {
      column: 'Currency',
      source: 'Purchase document',
      explanation: 'The transaction currency in which the purchase was made.'
    },
    {
      column: 'Document Type',
      source: 'Purchase document',
      explanation: 'The classification or category of the purchase transaction.'
    }
  ];
  constructor(private apiService: ApiService,
    private mService: NgbModal,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private modalService: ModalService,
    private iconButtonService: IconButtonService,
    private tabService: TabService,
  ) {
    let companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
    }
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    //this.title = this.userPermissions.title + "";
    this.getDropdownData();
    //this.getSummary(this.filters)
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();

    //let startDate = this.current_date.toISOString().slice(0, 10);
    this.model.startDate = startDate;
    this.model.endDate = endDate;



    const currentDate = new Date();
    const currentYear = currentDate.getFullYear(); // Get the current year
    const startYear = 2020; // Set the start year

    // Populate the year list from startYear to currentYear
    for (let year = startYear; year <= currentYear; year++) {
      this.yearList.push(year);
    }
    this.model.year = currentYear;
    const year = new Intl.DateTimeFormat('en-US', { year: '2-digit' }).format(new Date());

    // this.tableHeaders = [
    //   // {key:'id', display:'#'},
    //   { key: 'Location', display: 'Location' },
    //   { key: 'Total Amount', display: 'Total Amount', format:'number' },
    //   //
    // ];

    this.model.month = (new Date().getMonth()) + 1;

    const current_Month = this.monthList.find(item => item.id === currentDate.getMonth() + 1);
    console.log("current_Month:", current_Month);

    const currentMonth = current_Month ? current_Month.name : null;

    // Format as "Jan'25"
    this.monthyear = `${currentMonth}'${year}`;

  }

  applyFilters(): void {
    this.enableFlg = 1;
    this.getSummary(this.model);
  }

  changeItems(item_no) {

    this.items.item_no = ""

    this.model.item_id = "All"


  }

  changeSupplier(item_no) {

    this.supplier.code = ""

    this.model.supplier_id = "All"


  }

  validateDates() {
    //this.modalService.validateDates(this);
    const startDate = new Date(this.model.startDate);
    const endDate = new Date(this.model.endDate);
    const today = new Date();

    // Clear previous error
    this.dateError = '';

    // Check if the enquiry_date is in the future
    if (endDate < startDate) {
      this.dateError = 'To Date must be in the From Date.';
      return;
    }

    // Check if the enquiry_date >= valid_until
    if (this.model.endDate && endDate < startDate) {
      this.dateError =
        'To Date must be greater than or equal to the From date.';
    }
  }

  getDropdownData() {
    this.loadingService.show();

    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.location_list = dataList?.location_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.branch_list = dataList?.branch_list;
          this.project_list = dataList?.project_list;
        },
        error => {
          console.error('Error fetching dropdown data:', error);
        },
        () => {
          this.loadingService.hide();
        }
      );
  }

  // Trigger export with dynamic report name
  exportToExcel(): void {
    const reportName = 'Purchase Register Reports'; // Dynamically set the report name
    this.iconButtonService.exportToExcel(this.dataList, reportName, this.tableHeaders, 'date', this.model.startDate, this.model.endDate);
  }


  // exportToExcel(): void {


  //     // Filter the dataList to include only the selected keys in tableHeaders
  //     const filteredData = this.dataList.map(item => {
  //         const row: any = {};
  //         this.tableHeaders.forEach(header => {
  //             const keys = header.key.split('.'); // Handle nested keys
  //             row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
  //         });
  //         return row;
  //     });

  //     // Create a worksheet with the filtered data
  //     const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(filteredData);

  //     // Generate the workbook
  //     const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };

  //     // Write the workbook to an Excel buffer
  //     const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });

  //     // Save the Excel file
  //     this.saveAsExcelFile(excelBuffer, 'PurchaseOrderRegister');
  // }


async exportToPDF(): Promise<void> {
  // Map the data to display only columns defined in tableHeaders
  const filteredData = this.dataList.map(item => {
    const row: any = {};
    this.tableHeaders.forEach(header => {
      const keys = header.key.split('.');
      row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
    });
    return row;
  });

  // Format date columns if needed
  const formattedData = filteredData.map(row => ({
    ...row,
    'Document Date': this.formatDate(row['DocDate']),
    'Posting Date': this.formatDate(row['PostingDate']),
    'Due Date': this.formatDate(row['DueDate']),
  }));

  const filename = 'PurchaseRegister_' + this.model.startDate + '.pdf';
  const title = `Purchase Register (${this.formatDate(this.model.startDate)} - ${this.formatDate(this.model.endDate)})`;

  const doc = new jsPDF('l', 'mm', 'a4');

  // Add header image
  const headerImage = await this.fetchBase64(this.imageUrl);
  const pageWidth = doc.internal.pageSize.getWidth();
  const imageHeight = 40;
  doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

  let startY = imageHeight + 10;

  // Add title
  doc.setFontSize(14);
  const titleX = (pageWidth - doc.getTextWidth(title)) / 2;
  doc.text(title, titleX, startY);
  startY += 5;

  const tableColumns = this.tableHeaders.map(h => h.display);
  const tableRows = formattedData.map(r => Object.values(r));

  // Column styles
  const columnStyles: any = {};
  tableColumns.forEach((col, i) => columnStyles[i] = { cellWidth: 'wrap' });

  // Calculate grand totals for numeric columns
  const totals: any[] = [];
  this.tableHeaders.forEach((header, idx) => {
    if (['GrossAmount', 'VATAmount', 'NetAmount'].includes(header.key)) {
      const sum = this.dataList.reduce((acc, item) => acc + (Number(item[header.key]) || 0), 0);
      totals[idx] = this.formatNumber(sum);
    } else if (idx === 0) {
      totals[idx] = 'Total';
    } else {
      totals[idx] = '';
    }
  });

  // Add table with autoTable plugin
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

  // Save PDF
  doc.save(filename);
}


  // async exportToPDF(): Promise<void> {

  //   // Filter the data to include only relevant fields based on headers
  //   let filteredData = this.dataList.map(item => {
  //     const row: any = {};
  //     this.tableHeaders.forEach(header => {
  //       const keys = header.key.split('.'); // Handle nested keys
  //       row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
  //     });


  //     return row;
  //   });

  //   // Format specific date fields after the initial mapping
  //   filteredData = filteredData.map(row => ({
  //     ...row,
  //     'Date': this.formatDate(row['Date']),
  //     'Job Completion Date': this.formatDate(row['Job Completion Date']),
  //   }));

  //   let filename: any;
  //   let title: any;


  //   filename = 'POandReturn' + this.model.startDate + '.pdf';
  //   title = 'PO and Return (' + this.formatDate(this.model.startDate) + ' -  ' + this.formatDate(this.model.endDate) + ') - Reports';

  //   // Initialize jsPDF
  //   const doc = new jsPDF('l', 'mm', 'a4');
  //   // const imageUrl = 'assets/images/haima_header.png';
  //   // Add Header Image
  //   const headerImage = await this.fetchBase64(this.imageUrl);
  //   //const headerImage = 'data:image/png;base64,...'; // Replace with your Base64 image string
  //   // doc.addImage(headerImage, 'PNG', 10, 5, 190, 20); // Position: x=10, y=5; Width: 190mm, Height: 20mm
  //   const pageWidth = doc.internal.pageSize.getWidth();
  //   const imageWidth = pageWidth; // Full width
  //   const imageHeight = 40; // Set a fixed height, adjust as needed

  //   // Add the header image at the top
  //   doc.addImage(headerImage, 'PNG', 0, 0, imageWidth, imageHeight);

  //   // Add a margin below the header image for the table
  //   let startY = imageHeight + 10;

  //   // Title
  //   doc.setFontSize(14);

  //   // Calculate center alignment for the title

  //   const titleWidth = doc.getTextWidth(title);
  //   const titleX = (pageWidth - titleWidth) / 2; // Calculate X position to center the title



  //   //doc.text(title, 10, startY);
  //   doc.text(title, titleX, startY); // Use the centered position


  //   startY = startY + 5;


  //   // Step 5: Add Custom HTML Table Data (Fleet Details Table)


  //   // if (filters.type_id == "3") {
  //   //   filteredData = filteredData.map(row => ({
  //   //     ...row,
  //   //     document_date: this.formatDate(row.document_date), // Format the date here
  //   //     expected_date: this.formatDate(row.expected_date), // Format the date here
  //   //   }));
  //   // } else {
  //   //   filteredData = filteredData.map(row => ({
  //   //     ...row,
  //   //     document_date: this.formatDate(row.document_date), // Format the date here
  //   //     expected_date: this.formatDate(row.expected_date), // Format the date here
  //   //     //last_recondition_date: this.formatDate(row.last_recondition_date), // Uncomment if needed
  //   //   }));
  //   // }
  //   //console.log("filteredData:", filteredData);return;
  //   // Define table content for jsPDF autoTable
  //   const tableColumns = this.tableHeaders.map(header => header.display);
  //   const tableRows = filteredData.map(row => Object.values(row));

  //   const columnStyles = {};
  //   for (let i = 0; i < tableColumns.length; i++) {
  //     columnStyles[i] = { cellWidth: 'wrap' };
  //   }




  //   // Add table to PDF using autoTable plugin
  //   (doc as any).autoTable({
  //     head: [tableColumns],
  //     body: tableRows,
  //     startY: startY,
  //     styles: { fontSize: 5, overflow: 'linebreak' },
  //     columnStyles: columnStyles,
  //     theme: 'grid',
  //   });



  //   // Save the PDF
  //   doc.save(filename);
  // }

    formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
      
    }
    return '';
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




  // exportToExcel(): void {
  //   const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.dataList);
  //   const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
  //   const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  //   this.saveAsExcelFile(excelBuffer, 'PurchaseOrderRegister');
  // }

  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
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

  getSummary(filters: any): void {
    this.loadingService.show();

    this.apiService.post('reports/purchase-register-reports', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
        },
        error => {
          console.error('Error fetching data:', error);
        },
        () => {
          this.loadingService.hide();
        }
      );
  }


  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "supplier") {
      modalRef = this.mService.open(FindpartnerComponent, modalOptions);
      modalRef.componentInstance.partner_type = "supplier_vendor";
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        let supplier_id = item.id;
        this.model.supplier_id = supplier_id
        this.supplier = item;


        modalRef.close();
      });
    }
    else if (type == "items") {
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        let item_id = item.id;
        this.model.item_id = item_id
        this.items = item;


        modalRef.close();
      });
    }
  }

 viewDocument(item: any) {
  if (!item) {
    console.error('viewDocument called with undefined item');
    return;
  }

  const docType = (item.DocType || '').toLowerCase();

  switch (docType) {
    case 'invoice':
      this.modalService.viewDocument('Purchase Invoice', item.id);
      break;

    case 'credit memo':
    case 'creditmemo':
    case 'credit note':
      this.modalService.viewDocument('Purchase Credit Memo', item.id);
      break;

    default:
      console.warn('Unknown document type:', item.DocType, 'for record:', item);
      break;
  }
}

}
