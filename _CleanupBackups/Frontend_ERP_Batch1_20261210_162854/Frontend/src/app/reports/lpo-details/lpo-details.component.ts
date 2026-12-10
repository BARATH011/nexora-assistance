import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { ModalService } from 'src/app/_services/modal.service';


import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';




//import * as XLSX from 'xlsx-style'; // Use xlsx-style instead of xlsx

@Component({
  selector: 'app-lpo-details',
  // standalone: true,
  // imports: [],
  templateUrl: './lpo-details.component.html',
  styleUrl: './lpo-details.component.scss'
})
export class LpoDetailsComponent implements OnInit {

  imageUrl: any = "../../assets/images/haima_header.png";

  model: any = {

    startDate: '2024-01-01',
    endDate: '2024-08-08',
    supplier_id: 'All',
    location_id: "All",
    project_id: "All",
  };

  rowBtnConfig = [

  ];

  tableHeaders: any = [
    // {key:'id', display:'#'},
    { key: 'company', display: 'Company' },
    { key: 'lpo_no', display: 'LPO No', format: 'view', onclick: (item: any) => this.viewDocument(item) },
    { key: 'lpo_month', display: 'Month' },
    { key: 'lpo_date', display: 'LPO Date' },
    { key: 'supplier_name', display: 'Supplier' },
    { key: 'amount', display: 'Amount', format: 'numberFormat' },
    { key: 'payment_term_name', display: 'Payment Terms' },
    { key: 'location_name', display: 'Location' },
    { key: 'narration', display: 'Comments' },
    { key: 'remarks', display: 'Remarks' },


    //
  ];
  dataList: any = [];
  //private menuId = 2156; // The ID for this menu
  public userPermissions: any = {};
  //title: any;
  enableFlg: number = 0;

  filterForm: FormGroup;
  current_date = new Date();
  selectedYear: number;
  monthyear: any = '';
  dateError: string = '';
  supplier: any = { code: '' };
  groupedLPOData: any[] = [];
  location_list: any = [];
  warehouse_list: any = [];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  project_list: any;
  constructor(
    private apiService: ApiService,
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
    //this.title = this.userPermissions.title + " - Reports";
    //this.onFilterChanged(this.filters)
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.current_date.toISOString().slice(0, 10);
    // let endDate = this.current_date.toISOString().slice(0, 10);
    this.tableHeaders = [
      // {key:'id', display:'#'},
      { key: 'company', display: 'Company' },
      { key: 'lpo_no', display: 'LPO No', format: 'view', onclick: (item: any) => this.viewDocument(item) },
      { key: 'lpo_month', display: 'Month' },
      { key: 'lpo_date', display: 'LPO Date' },
      { key: 'supplier_code', display: 'Supplier Code' },
      { key: 'supplier_name', display: 'Supplier Name' },
      { key: 'gross_amount', display: 'Gross Amount', format: 'numberFormat' },
      { key: 'tax', display: 'VAT 5%', format: 'numberFormat' },
      { key: 'amount', display: 'Net Amount', format: 'numberFormat' },
      { key: 'payment_term_name', display: 'Payment Terms' },
      { key: 'project_name', display: 'Project' },
      // { key: 'location_name', display: 'Location' },
      { key: 'narration', display: 'Comments' },
      // { key: 'remarks', display: 'Remarks' },



    ];
    this.model.startDate = startDate;
    this.model.endDate = endDate;
    this.getDropdownData();
  }

  changeItems(item_no) {

    this.supplier.code = ""

    this.model.supplier_id = "All"


  }


  getDropdownData() {
    this.loadingService.show();
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.location_list = dataList?.location_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.project_list = dataList?.project_list;
        },
        error => {
          console.error("Error fetching dropdown data", error);
        },
        () => {
          this.loadingService.hide();
        }
      );
  }

  validateDates() {
    //this.modalService.validateDates(this);
    const startDate = new Date(this.model.startDate);
    const endDate = new Date(this.model.endDate);
    const today = new Date();
    alert(this.model.endDate);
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
    const reportName = 'LPO Register'; // Dynamically set the report name
    this.iconButtonService.exportToExcel(this.dataList, reportName, this.tableHeaders, 'date', this.model.startDate, this.model.endDate);
  }

  // exportToExcel(): void {
  //   const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.dataList);
  //   const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
  //   const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  //   this.saveAsExcelFile(excelBuffer, 'LPODetails');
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
    this.loadingService.show();
    this.apiService.post('reports/getLPODetails', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.enableFlg = 1;
          this.getGrandTotal();
        },
        error => {
          console.error("Error fetching LPO details", error);
        },
        () => {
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

  let grossAmountTotal = 0;
  let vatTotal = 0;
  let netAmountTotal = 0;

  this.dataList.forEach(item => {
    grossAmountTotal += item.gross_amount || 0;
    vatTotal += item.tax || 0;
    netAmountTotal += item.amount || 0;
  });

  filteredData = filteredData.map(row => ({
    ...row,
    'Date': this.formatDate(row['Date']),
    'Job Completion Date': this.formatDate(row['Job Completion Date']),
  }));

  let filename: any;
  let title: any;

  filename = 'LPODetails_' + this.model.startDate + '.pdf';
  title = 'LPO Details (' + this.formatDate(this.model.startDate) + ' -  ' + this.formatDate(this.model.endDate) + ') - Reports';

 
  const doc = new jsPDF('l', 'mm', 'a4');

  const headerImage = await this.fetchBase64(this.imageUrl);
  const pageWidth = doc.internal.pageSize.getWidth();
  const imageWidth = pageWidth; 
  const imageHeight = 40; 

  doc.addImage(headerImage, 'PNG', 0, 0, imageWidth, imageHeight);

  let startY = imageHeight + 10;

  
  doc.setFontSize(14);
  const titleWidth = doc.getTextWidth(title);
  const titleX = (pageWidth - titleWidth) / 2; 
  doc.text(title, titleX, startY);
  startY = startY + 5;

  const tableColumns = this.tableHeaders.map(header => header.display);
  let tableRows = filteredData.map(row => Object.values(row));

 
  const totalRow: any[] = [];
  

  this.tableHeaders.forEach((header, index) => {
    if (index === 0) {
      
      totalRow.push('TOTAL');
    } else if (index === 6) {
      totalRow.push(grossAmountTotal.toFixed(3));
    } else if (index === 7) { 
      totalRow.push(vatTotal.toFixed(3));
    } else if (index === 8) { 
      totalRow.push(netAmountTotal.toFixed(3));
    } else {
      totalRow.push(''); 
    }
  });

 
  tableRows.push(totalRow);


  const columnStyles = {};

  this.tableHeaders.forEach((header, index) => {
    if (header.type === 'varchar') {
      columnStyles[index] = { cellWidth: 50 }; 
    } else {
      columnStyles[index] = { cellWidth: 'auto' }; 
    }
  });


  (doc as any).autoTable({
    head: [tableColumns],
    body: tableRows,
    startY: startY,
    styles: { fontSize: 5, overflow: 'linebreak' },
    columnStyles: columnStyles,
    theme: 'grid',

    willDrawCell: (data: any) => {
      if (data.section === 'body' && data.row.index === tableRows.length - 1) {

        doc.setFont(undefined, 'bold');
      }
    },
    didDrawCell: (data: any) => {
    
      doc.setFont(undefined, 'normal');
    }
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
  //   }));

  //   let filename: any;
  //   let title: any;


  //   filename = 'LPODetails_' + this.model.startDate + '.pdf';
  //   title = 'LPO Details (' + this.formatDate(this.model.startDate) + ' -  ' + this.formatDate(this.model.endDate) + ') - Reports';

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



  //   // Dynamically set column widths for varchar datatype
  //   const columnStyles = {};

  //   this.tableHeaders.forEach((header, index) => {
  //     if (header.type === 'varchar') {
  //       columnStyles[index] = { cellWidth: 50 }; // Fixed width for varchar columns
  //     } else {
  //       columnStyles[index] = { cellWidth: 'auto' }; // Auto width for other data types
  //     }
  //   });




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
  }
  viewDocument(item: any) {

    this.modalService.viewDocument('Purchase Orders', item.id);
  }
}
