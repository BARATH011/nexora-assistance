import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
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

@Component({
  selector: 'app-stock-ledger-report',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './stock-ledger-report.component.html',
  styleUrl: './stock-ledger-report.component.scss'
})
export class StockLedgerReportComponent implements OnInit {


  imageUrl: any = "../../assets/images/haima_header.png";
  item_list: any = [];
  isLoading: boolean = false;
  model: any = {

    startDate: '',
    endDate: '',

  };
  voucher_list: any = ['All', 'Purchase Receipt PO', 'Fuel Distribution', 'Jobcard', 'Maintenance Carriedout', 'Direct']

  rowBtnConfig = [

  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'document_date', display: 'Document Date', format: 'dateFormat' },
    // { key: 'voucher_no', display: 'Transaction No' },
    {
      key: 'voucher_no',
      display: 'Transaction No',
      format: 'view',
      onclick: (item: any) => this.viewDocument(item)
    },
    { key: 'voucher_name', display: 'Transaction Name' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'customer_order_no', display: 'Customer Order No' },
    { key: 'city', display: 'City' },
    { key: 'item_no', display: 'Item Code', format: 'view', onclick: (item: any) => this.viewDocumentItem(item) },
    { key: 'item_name', display: 'Item Description' },
    { key: 'in_qty', display: 'Received Qty', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'received_price', display: 'Received Rate', format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'received_value', display: 'Received Value', format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'out_qty', display: 'Issued Qty', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'issued_price', display: 'Issued Rate', format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'issued_value', display: 'Issued Value', format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'stock_available', display: 'Balance Qty', format: 'indianCurrency', decimalPlaces: 0, onlyStock: true, noTotal: true },
    { key: 'item_cost', display: 'Avg Cost', format: 'indianCurrency', decimalPlaces: 2, onlyStock: true, noTotal: true },
    // { key: 'total_cost', display: 'Balance Value', format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'warehouse_name', display: 'Warehouse' },
    { key: 'item_group_name', display: 'Item Group' },
    // { key: 'screen_type', display: 'Screen Type' },
    { key: 'remarks', display: 'Remarks' },
  ];
  options = { excel: true, title: 'Stock Leger Reports', is_grandTotal: true };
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

  showHelp = false;

  reportNotes: string[] = [
    'This report is a ledger of stock movements. Each row is one transaction (a receipt, delivery, invoice, transfer and so on) for one item in one warehouse. Rows are listed item by item and, within each item, by date.',
    'Only transactions with a Document Date between the Start Date and End Date are shown. For Sales Credit Memos the credit memo date is used.',
    'Item No is optional. If no item is selected, all items are shown. If Warehouses is "All", all warehouses are shown.',
    'Received Qty is stock that came in and Issued Qty is stock that went out. Rate is the price per unit recorded on that entry, and Value = Qty x Rate.',
    'Balance Qty is the stock left after that transaction, as recorded when the entry was posted. If a document was entered later with an earlier date, the balance follows the order in which entries were posted.',
    'Click a Transaction No to open the document, or an Item Code to open the item.',
    'Only items enabled for listing are included.'
  ];

  columnGuide = [
    {
      column: 'Document Date',
      source: 'The document',
      explanation: 'The date of the document. The Start Date and End Date filters are applied on this date.'
    },
    {
      column: 'Transaction No',
      source: 'The document',
      explanation: 'Document number with a prefix showing its type: PRP (Purchase Receipt), PI (Purchase Invoice), PRT (Purchase Return), SD (Sales Delivery), SI (Sales Invoice), MR (Material Receipt), MI (Material Issue), MT (Material Transfer), OSB (Opening Stock Balance), SCM (Sales Credit Memo). Click it to open the document.'
    },
    {
      column: 'Transaction Name',
      source: 'The document',
      explanation: 'The kind of transaction, for example Sales Delivery or Purchase Invoice. For a Material Issue it shows the issue type.'
    },
    {
      column: 'Customer',
      source: 'The document',
      explanation: 'The party on the document: the vendor for purchase documents, the customer for sales documents and credit memos, and the party on a material transfer. It is blank for material receipts, material issues, purchase returns and opening stock.'
    },
    {
      column: 'Customer Order No',
      source: 'The document',
      explanation: 'The customer\'s own order (PO) number. Shown only for Sales Delivery and Sales Invoice.'
    },
    {
      column: 'City',
      source: 'Party master',
      explanation: 'The city of the party, taken from their billing address.'
    },
    {
      column: 'Item Code',
      source: 'Item master',
      explanation: 'The unique code of the item. Click it to open the item.'
    },
    {
      column: 'Item Description',
      source: 'Item master',
      explanation: 'The name of the item.'
    },
    {
      column: 'Received Qty',
      source: 'Stock records',
      explanation: 'Quantity that came into the warehouse in this transaction.'
    },
    {
      column: 'Received Rate',
      source: 'Stock records',
      explanation: 'Price per unit recorded on this entry. Shown only when stock was received.'
    },
    {
      column: 'Received Value',
      source: 'Calculated',
      explanation: 'Received Qty x Received Rate.'
    },
    {
      column: 'Issued Qty',
      source: 'Stock records',
      explanation: 'Quantity that went out of the warehouse in this transaction.'
    },
    {
      column: 'Issued Rate',
      source: 'Stock records',
      explanation: 'Price per unit recorded on this entry. Shown only when stock was issued.'
    },
    {
      column: 'Issued Value',
      source: 'Calculated',
      explanation: 'Issued Qty x Issued Rate.'
    },
    {
      column: 'Balance Qty',
      source: 'Stock records',
      explanation: 'Stock left in the warehouse after this transaction, as recorded when the entry was posted.'
    },
    {
      column: 'Warehouse',
      source: 'Warehouse master',
      explanation: 'The warehouse where the movement happened.'
    },
    {
      column: 'Item Group',
      source: 'Item master',
      explanation: 'The group or category of the item.'
    },
    {
      column: 'Remarks',
      source: 'The document',
      explanation: 'Remarks entered on the document for this item. For opening stock it reads "Opening Balance as on" followed by the date.'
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
    }
    this.startDate = this.apiService.getPrevMonth();

    this.endDate = this.current_date.toISOString().slice(0, 10);
    // Create or update the filterForm
    this.filterForm = this.filterForm || this.fb.group({
      search: [''],
      startDate: [this.startDate],
      endDate: [this.endDate],
      warehouse_id: ['All'],
      status: ['All'],
      item_id: [null],  // Initialize item_id with a default value (null or empty)
      voucher_name: ['All']
    });
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title + "";
    //this.onFilterChanged(this.filters)
    this.getDropdownData();
  }

  changeItems(item_no) {

    this.items.item_no = ""
    this.filterForm.patchValue({
      item_id: "All"
    });

  }

  getDropdownData() {
    this.loadingService.show();
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          this.warehouse_list = data.data?.warehouse_list;
          this.isLoading = false;
          this.loadingService.hide();
        },
        error => {
          this.isLoading = false;
          console.error('Error fetching dropdown data:', error);
          this.loadingService.hide();
        }
      );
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

  exportToExcel(): void {
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.dataList);
    const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    this.saveAsExcelFile(excelBuffer, 'StockLedger');
  }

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



  printPreview(): void {
    // Find the section to print
    const section = document.getElementById('printSection');
    const imageUrl = this.imageUrl;  // Assuming imageUrl is already set in the component

    if (section) {
      // Remove the 'hide' class to show the section for printing
      section.classList.remove('hide');

      // Create a new window for printing
      const printWindow = window.open('', '', 'height=600,width=800');
      const printContents = section.outerHTML;

      // Clone the section and add the image dynamically
      const clonedSection = section.cloneNode(true) as HTMLElement;
      const image = new Image();
      image.src = imageUrl;
      image.alt = 'Header Image';
      image.className = 'header-image'; // Apply your styles if needed
      image.onload = () => {
        // Add content to the new print window
        printWindow.document.write('<html><head><title>Print Preview</title>');
        printWindow.document.write(`<style>body { font-family: Arial, sans-serif;  }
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

          </style>`); // Optional: Add custom styles
        printWindow.document.write('</head><body>');
        // Inject the image into the print window
        //    printWindow.document.write('<img src="' + imageUrl + '" alt="Header Image" class="header-image" />');
        printWindow.document.write(clonedSection.outerHTML); // Include the cloned section

        // printWindow.document.write(printContents); // Print the section content
        printWindow.document.write('</body></html>');

        // Wait for the window content to load, then trigger the print
        printWindow.document.close(); // Close the document stream
        printWindow.focus(); // Focus on the print window to ensure it shows up
        printWindow.print(); // Trigger the print dialog

        // After printing, add the 'hide' class back to the section
        section.classList.add('hide');
      };

      image.onerror = () => {
        console.error('Image failed to load.');
      };
    }
  }

  applyFilters(filterForm: FormGroup): void {
    const filters = filterForm.value;
    this.isLoading = true;
    this.loadingService.show();
    this.apiService.post('reports/stock-ledger-reports', filters)
      .subscribe(
        data => {
          this.enableFlg = 1;
          this.dataList = data.data;
          this.item_details = data.items;
          this.isLoading = false;
          this.loadingService.hide();
        },
        error => {
          console.error('Error applying filters:', error);
          this.isLoading = false;
          this.loadingService.hide();
        }
      );
  }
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
    // Filter the data to include only relevant fields based on headers
    let filteredData = this.dataList.map(item => {
      const row: any = {};
      this.tableHeaders.forEach(header => {
        const keys = header.key.split('.'); // Handle nested keys
        row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
      });
      return row;
    });

    // Format specific date fields after the initial mapping
    filteredData = filteredData.map(row => ({
      ...row,
      'Date': this.formatDate(row['Date']),
      'Received Qty': this.formatNumber(row['Received Qty']),
      'Received Rate': this.formatNumber(row['Received Rate']),
      'Received Value': this.formatNumber(row['Received Value']),
      'Issued Qty': this.formatNumber(row['Issued Qty']),
      'Issued Rate': this.formatNumber(row['Issued Rate']),
      'Issued Value': this.formatNumber(row['Issued Value']),
      'Balance Qty': this.formatNumber(row['Balance Qty']),
      'Avg Cost': this.formatNumber(row['Avg Cost']),
      'Balance Value': this.formatNumber(row['Balance Value']),
    }));

    let filename: any;
    let title: any;

    filename = 'StockLedger_' + this.model.startDate + '.pdf';
    title = 'Stock Ledger (' + this.formatDate(this.startDate) + ' -  ' + this.formatDate(this.endDate) + ') - Reports';

    // Initialize jsPDF
    const doc = new jsPDF('l', 'mm', 'a4');
    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageWidth = pageWidth;
    const imageHeight = 40;

    // Add the header image at the top
    doc.addImage(headerImage, 'PNG', 0, 0, imageWidth, imageHeight);

    let startY = imageHeight + 10;

    // Title
    doc.setFontSize(14);
    doc.text(title, 10, startY);
    startY = startY + 5;

    const tableColumns = this.tableHeaders.map(header => header.display);
    const tableRows = filteredData.map(row => Object.values(row));

    const columnStyles = {};
    for (let i = 0; i < tableColumns.length; i++) {
      columnStyles[i] = { cellWidth: 'wrap' };
    }

    const totals: any[] = [];


    const latestItems = new Map();

    this.dataList.forEach(item => {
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

    const latestItemsArray = Array.from(latestItems.values());

    console.log("=== CORRECTED LATEST ITEMS ===");
    latestItemsArray.forEach(item => {
      console.log(`Item: ${item.item_no}, Voucher: ${item.voucher_no}, Doc ID: ${item.document_id}, Type: ${item.document_type}, Balance Qty: ${item.stock_available}`);
    });

    this.tableHeaders.forEach((header, index) => {
      if (['in_qty', 'received_price', 'received_value', 'out_qty', 'issued_price', 'issued_value'].includes(header.key)) {
        const sum = this.dataList.reduce((acc, item) => acc + (Number(item[header.key]) || 0), 0);
        totals[index] = this.formatNumber(sum);
      } else if (['total_cost'].includes(header.key)) {
        if (this.dataList.length > 0) {
          const lastItem = this.dataList[this.dataList.length - 1];
          totals[index] = this.formatNumber(lastItem[header.key] || 0);
        } else {
          totals[index] = '0.000';
        }
      } else if (header.key === 'item_cost') {

        const totalBalanceValue = latestItemsArray.reduce((sum, item) => sum + (Number(item.total_cost) || 0), 0);
        const totalBalanceQty = latestItemsArray.reduce((sum, item) => sum + (Number(item.stock_available) || 0), 0);

        console.log(`Total Balance Value for Avg Rate: ${totalBalanceValue}`);
        console.log(`Total Balance Qty for Avg Rate: ${totalBalanceQty}`);

        if (totalBalanceQty > 0) {
          const weightedAvgRate = totalBalanceValue / totalBalanceQty;
          console.log(`Weighted Avg Rate: ${weightedAvgRate}`);
          totals[index] = this.formatNumber(weightedAvgRate);
        } else {
          totals[index] = '0.000';
        }
      } else if (header.key === 'stock_available') {

        const totalBalanceQty = latestItemsArray.reduce((sum, item) => sum + (Number(item.stock_available) || 0), 0);
        console.log("Total Balance Qty: ", totalBalanceQty);

        totals[index] = this.formatNumber(totalBalanceQty);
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

  // Compute grand total for entire dataList
  getGrandTotal() {
    // let total = 0;
    // const grandTotal = this.dataList.reduce((acc, location) => {
    //   // Iterate over each month (from Jan to Dec)
    //   Object.keys(acc).forEach(month => {
    //     // If the value for the current month is not null, add it to the accumulator
    //     const value = location[month];
    //     if (value !== null) {
    //       acc[month] += value;
    //    //   total += value;
    //     }
    //   });
    //   return acc;
    // }, {


    //   "Total Amount":0
    // });


    // grandTotal.Location = "Grand Total";
    // this.dataList.push(grandTotal);
    this.groupedLPOData = Object.values(
      this.dataList.reduce((acc, curr) => {
        acc[curr.lpo_date] = acc[curr.lpo_date] || { date: curr.lpo_date, total: 0, items: [] };
        acc[curr.lpo_date].total += curr.amount;
        acc[curr.lpo_date].items.push(curr);
        return acc;
      }, {})
    );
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
  }

  formatNumber(value: any): string {

    if (value !== null && value !== undefined) {
      return parseFloat(value).toFixed(3);
      // return this.decimalPipe.transform(value, '1.2-2'); // Formats the number to 2 decimal places
    }
    return '';
  }
  viewDocumentItem(item: any) {

    if (!item?.id) {
      return;
    }
    this.modalService.viewDocument('Items', item.id);
  }

  viewDocument(item: any) {
    const documentType = this.mapDocumentTypeToLabel(item.document_type);
    this.modalService.viewDocument(documentType, item.document_id);
  }

  private mapDocumentTypeToLabel(documentType: string): string {
    const documentTypeMap: { [key: string]: string } = {
      'gl_opening': 'G/L Opening Balance',

      'sales_invoice': 'Sales Invoice',
      'sales_delivery': 'Sales Delivery',
      'sales_return': 'Sales Return',
      'sales_credit_memo': 'Sales Credit Memo',
      'sales_credit': 'Sales Credit Memo',
      'sales_enquiry': 'Sales Enquiry',
      'sales_quotation': 'Sales Quotation',
      'sales_orders': 'Sales Orders',

      'purchase_invoice': 'Purchase Invoice',
      'purchase_receipt': 'Purchase Receipt',
      'purchase_orders': 'Purchase Orders',
      'purchase_credit_memo': 'Purchase Credit Memo',
      'purchase_enquiry': 'Purchase Enquiry',
      'purchase_quotation': 'Purchase Quotation',
      'purchase_compare_quotation': 'Purchase Compare Quotation',
      'purchase_return': 'Purchase Return',

      'material_receipt': 'Material Receipt',
      'material_issue': 'Material Issue',
      'material_transfer': 'Material Transfer',

      'journal_voucher': 'Journal Voucher',
      'journal_entry': 'Journal Entry',
      'contra_entry': 'Contra Entry',

      'outgoing_payment': 'Outgoing Payment',
      'incoming_payment': 'Incoming Payment',
      'purchase_advance_pay': 'Purchase Advance Pay',
      'sales_advance': 'Sales Advance',

      'job_work_order': 'Job Work Order',
      'job_work_delivery': 'Job Work Delivery',
      'job_work_material_receipt': 'Job Work Material Receipt',
    };

    return documentTypeMap[documentType] || 'Journal Entry';
  }
  //   clearItemSelection(): void {
  //     this.items = null;
  //     this.filterForm.patchValue({
  //         item_id: null
  //     });
  //     const searchInput = document.querySelector('input[placeholder="Search..."]') as HTMLInputElement;
  //     if (searchInput) {
  //         searchInput.value = '';
  //     }
  // }
  clearItemSelection(): void {
    // Clear the item selection
    this.items = null;
    this.filterForm.patchValue({
      item_id: null
    });

    // Clear the input field value
    const searchInput = document.querySelector('input[placeholder="Search..."]') as HTMLInputElement;
    if (searchInput) {
      searchInput.value = '';
    }

    // Automatically apply filters to refresh the data
    this.applyFilters(this.filterForm);
  }
}
