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
import { format } from 'date-fns';
import { LoadingService } from 'src/app/_services/loading.service';

import { IconButtonService } from 'src/app/_services/icon-button.service';

import { ModalService } from 'src/app/_services/modal.service';
import { TabService } from 'src/app/_services/tab.service';


@Component({
  selector: 'app-closing-stock-report',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './closing-stock-report.component.html',
  styleUrl: './closing-stock-report.component.scss'
})
export class ClosingStockReportComponent implements OnInit {

  imageUrl: any = "../../assets/images/haima_header.png";
  item_list: any = [];
  isLoading: boolean = false;
  model: any = {

    startDate: '2024-01-01',
    endDate: '2024-08-08',
    warehouse_id: 'All',
    item_id: '',
    item_no:'',
    item_group_id:'All'
  };

  rowBtnConfig = [

  ];

  tableHeaders: any = [
    { key: 'item_no', display: 'Item Code', format: 'view', onclick: (item: any) => this.viewDocument(item) },
    { key: 'item_name', display: 'Item Description' },
    { key: 'stock_available', display: 'Stock Qty', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'item_cost', display: 'Unit Price', format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'total_cost', display: 'Stock Value', format: 'indianCurrency', decimalPlaces: 2 },
    { key: 'warehouse_name', display: 'Warehouse' },
    { key: 'item_group_name', display: 'Item Group' },

  ];
  dataList: any = [];
  //private menuId = 2163; // The ID for this menu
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

  item_groups_list:any = [];

  warehouse_list: any = [];
  item_details: any;

    showHelp = false;

  reportNotes: string[] = [
    'This report shows the closing stock of each item: the stock left after the item\'s last movement within the selected dates, along with its unit price and stock value.',
    'Example: if an item\'s last movement in the selected dates left 90 in stock, the report shows 90. If you shorten the To Date to before that movement, it shows the stock left after the previous movement.',
    'Each item is shown once. When Warehouses is "All" and the item is held in more than one warehouse, only the warehouse of the item\'s most recent movement is shown, with that warehouse\'s stock. This is not the total of all warehouses. To see the closing stock of a particular warehouse, select that warehouse.',
    'An item is listed only if it had at least one stock movement between the From Date and the To Date. An item with stock but no movement in these dates does not appear. To include such items, choose an earlier From Date.',
    'Item and Item Group narrow the list. Click Apply Filters to load the report.',
    'Stock Qty, Unit Price and Stock Value are the figures recorded in the system when that last entry was posted.'
  ];

  columnGuide = [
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
      column: 'Stock Qty',
      source: 'Stock records',
      explanation: 'The stock left after the item\'s last movement within the selected dates, as recorded when that entry was posted. It is the stock of the warehouse shown in the Warehouse column.'
    },
    {
      column: 'Unit Price',
      source: 'Stock records',
      explanation: 'The cost per unit recorded on that last entry.'
    },
    {
      column: 'Stock Value',
      source: 'Stock records',
      explanation: 'The total value of the remaining stock, as recorded on that last entry.'
    },
    {
      column: 'Warehouse',
      source: 'Warehouse master',
      explanation: 'The warehouse in which the last movement of the item happened.'
    },
    {
      column: 'Item Group',
      source: 'Item master',
      explanation: 'The group or category of the item.'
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
    // private fb: FormBuilder,
    private mService: NgbModal,
    private userAccessService: UserAccessService,
    private modalService: ModalService,
    private loadingService: LoadingService,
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
    this.title = this.userPermissions.title + "";
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.current_date.toISOString().slice(0, 10);

    //alert(endDate);
    //this.onFilterChanged(this.filters)
    this.getDropdownData();

    this.tableHeaders = [
      { key: 'item_no', display: 'Item Code', format: 'view', onclick: (item: any) => this.viewDocument(item) },
      { key: 'item_name', display: 'Item Description' },
      { key: 'stock_available', display: 'Stock Qty', format: 'indianCurrency', decimalPlaces: 0 },
      { key: 'item_cost', display: 'Unit Price', format: 'indianCurrency', decimalPlaces: 2 },
      { key: 'total_cost', display: 'Stock Value', format: 'indianCurrency', decimalPlaces: 2 },
      { key: 'warehouse_name', display: 'Warehouse' },
      { key: 'item_group_name', display: 'Item Group' },
    ];
    this.model.startDate = startDate;
    this.model.endDate = endDate;

  }

  changeItems(item_no) {
    console.log("item_no:",item_no)
    if (item_no == '') {
      this.model.item_no = ""
      // this.filterForm.patchValue({
      //   item_id: "All"
      // });
      this.model.item_id = '';
    }
  }

  getDropdownData() {
    this.loadingService.show();
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.warehouse_list = dataList?.warehouse_list;
          this.item_groups_list = dataList?.item_groups_list;
          this.isLoading = false;
          this.loadingService.hide();
        },
        error => {
          this.isLoading = false;
          console.error(error);
          this.loadingService.hide();
        }
      );
  }


  validateDates() {

    //this.modalService.validateDates(this);
    const startDate = new Date(this.model.startDate);
    const endDate = new Date(this.model.endDate);
    const today = new Date();
    // alert(this.model.endDate);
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

  // Trigger export with dynamic report name
  exportToExcel(): void {
    const reportName = 'Closing Stock'; // Dynamically set the report name
    this.iconButtonService.exportToExcel(this.dataList, reportName, this.tableHeaders, 'date', this.model.startDate, this.model.endDate);
  }
  /*
    exportToExcel(): void {
      const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.dataList);
      const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
      const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      this.saveAsExcelFile(excelBuffer, 'ClosingStockReports');
    }
  */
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

  applyFilters(): void {
    this.enableFlg = 1;
    this.getSummary(this.model);
  }

  getSummary(filters: any) {
    this.isLoading = true;
    this.loadingService.show();
    this.apiService.post('reports/closing-stock-reports', filters)
      .subscribe(
        data => {
          this.enableFlg = 1;
          this.dataList = data.data;
          this.isLoading = false;
          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.isLoading = false;
          this.loadingService.hide();
        }
      );
  }

  async exportToPDF(): Promise<void> {

    let filteredData = this.dataList.map(item => {
      const row: any = {};
      this.tableHeaders.forEach(header => {
        const keys = header.key.split('.');
        row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
      });
      return row;
    });

    let stockQtyTotal = 0;
    let stockValueTotal = 0;

    this.dataList.forEach(item => {
      stockQtyTotal += item.stock_available || 0;
      stockValueTotal += item.total_cost || 0;
    });

    filteredData = filteredData.map(row => ({
      ...row,
      'Date': this.formatDate(row['Date']),
      'Job Completion Date': this.formatDate(row['Job Completion Date']),
      'Stock Qty': this.formatNumber(row['Stock Qty']),
      'Unit Price': this.formatNumber(row['Unit Price']),
      'Stock Value': this.formatNumber(row['Stock Value']),
    }));

    let filename: any;
    let title: any;

    filename = 'ClosingStockReports_' + this.formatDate(this.model.startDate) + '.pdf';
    title = 'Closing Stock Reports (' + this.formatDate(this.model.startDate) + ' -  ' + this.formatDate(this.model.endDate) + ') - Reports';

    const doc = new jsPDF('p', 'mm', 'a4');
    const imageUrl = 'assets/images/haima_header.png';

    const headerImage = await this.fetchBase64(this.imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageWidth = pageWidth;
    const imageHeight = 40;

    doc.addImage(headerImage, 'PNG', 0, 0, imageWidth, imageHeight);

    let startY = imageHeight + 10;

    doc.setFontSize(14);
    doc.text(title, 10, startY);
    startY = startY + 5;

    const tableColumns = this.tableHeaders.map(header => header.display);
    let tableRows = filteredData.map(row => Object.values(row));

    const totalRow: any[] = [];

    this.tableHeaders.forEach((header, index) => {
      if (index === 0) {

        totalRow.push('TOTAL');
      } else if (header.key === 'stock_available' || header.display === 'Stock Qty') {
        totalRow.push(this.formatNumber(stockQtyTotal));
      } else if (header.key === 'total_cost' || header.display === 'Stock Value') {
        totalRow.push(this.formatNumber(stockValueTotal));
      } else {
        totalRow.push('');
      }
    });


    tableRows.push(totalRow);

    const columnStyles = {};
    for (let i = 0; i < tableColumns.length; i++) {
      columnStyles[i] = { cellWidth: 'wrap' };
    }

    (doc as any).autoTable({
      head: [tableColumns],
      body: tableRows,
      startY: startY,
      styles: { fontSize: 5, overflow: 'linebreak' },
      columnStyles: columnStyles,
      theme: 'grid',
    });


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
  //     'Stock Qty' :this.formatNumber(row['Stock Qty']),
  //     'Unit Price'  :this.formatNumber(row['Unit Price']),
  //     'Stock Value'  :this.formatNumber(row['Stock Value']),
  //   }));

  //   let filename: any;
  //   let title: any;


  //   filename = 'ClosingStockReports_' + this.formatDate(this.model.startDate) + '.pdf';
  //   title = 'Closing Stock Reports (' + this.formatDate(this.model.startDate) + ' -  ' + this.formatDate(this.model.endDate) + ') - Reports';

  //   // Initialize jsPDF
  //   const doc = new jsPDF('p', 'mm', 'a4');
  //   const imageUrl = 'assets/images/haima_header.png';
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
  //   doc.text(title, 10, startY);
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
      modalRef.componentInstance.item_listed = 3;
      //modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        let item_id = item.id;
        // this.filterForm.patchValue({
        //   item_id: item_id
        // });
        this.model.item_no = item.item_no;
        this.model.item_id = item_id;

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
  viewDocument(item: any) {

    this.modalService.viewDocument('Items', item.id);
  }
}
