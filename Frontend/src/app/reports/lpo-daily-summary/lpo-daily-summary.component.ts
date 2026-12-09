import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { LoadingService } from 'src/app/_services/loading.service';
import { TabService } from 'src/app/_services/tab.service';

@Component({
  selector: 'app-lpo-daily-summary',
  // standalone: true,
  // imports: [],
  templateUrl: './lpo-daily-summary.component.html',
  styleUrl: './lpo-daily-summary.component.scss'
})
export class LpoDailySummaryComponent implements OnInit {


  imageUrl: any = "../../assets/images/haima_header.png";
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
  model: any = {

    startDate: '2024-01-01',
    endDate: '2024-08-08',

  };

  rowBtnConfig = [

  ];

  // tableHeaders = [
  //   // {key:'id', display:'#'},
  //   { key: 'Location', display: 'Location' },

  //   { key: 'Total Amount', display: 'Total Amount', format:'number' },
  //   // 
  // ];
  dataList: any = [];
  //private menuId = 2159; // The ID for this menu
  public userPermissions: any = {};
  //title: any;
  enableFlg: number = 0;
  level_list: any = [1, 2, 3, 4, 5];
  filterForm: FormGroup;
  current_date = new Date();
  selectedYear: number;
  monthyear: any = '';
  dateError: string = '';
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  constructor(
    private apiService: ApiService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private tabService: TabService,
  ) {
    let companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
    }
  }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title + " - Reports";
    //this.onFilterChanged(this.filters)

    let startDate = this.current_date.toISOString().slice(0, 10);
    // let endDate = this.current_date.toISOString().slice(0, 10);
    // this.tableHeaders = [
    //   // {key:'id', display:'#'},
    //   { key: 'Location', display: 'Location' },
    //   { key: 'Total Amount', display: 'Total Amount', format:'number' },
    //   // 
    // ];
    this.model.startDate = startDate;
    this.model.endDate = startDate;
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
    this.saveAsExcelFile(excelBuffer, 'LPOYearlySummary');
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



  applyFilters(): void {
    this.enableFlg = 1;
    this.getSummary(this.model);
  }


  getSummary(filters: any) {
    this.loadingService.show();
    this.apiService.post('reports/getLPODailySummary', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.enableFlg = 1;
          this.loadingService.hide();
        },
        error => {
          console.error('Error fetching data:', error);
          this.loadingService.hide();
        }
      );
  }

  // get tableHeaders(): string[] {
  //   return this.dataList.length > 0 ? Object.keys(this.dataList[0]) : [];
  // }

  get tableHeaders(): string[] {
    if (this.dataList.length > 0) {
      let headers = Object.keys(this.dataList[0]).filter(h => h !== 'null'); // Remove "null" column
      // Ensure "Total" comes after "Location" and "Branch"
      headers.sort((a, b) => {
        if (a === 'Location') return -1;
        if (a === 'Branch') return b === 'Location' ? 1 : -1;
        if (a === 'Total') return 1;
        return 0;
      });
      return headers;
    }
    return [];
  }


  async exportToPDF(): Promise<void> {

    // Filter the data to include only relevant fields based on headers
    // let filteredData = this.dataList.map(item => {
    //   const row: any = {};
    //   this.tableHeaders.forEach(header => {
    //     const keys = header.key.split('.'); // Handle nested keys
    //     row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
    //   });


    //   return row;
    // });
    let filteredData = this.dataList;
    // Format specific date fields after the initial mapping
    filteredData = filteredData.map(row => ({
      ...row,
      'Date': this.formatDate(row['Date']),
      'Job Completion Date': this.formatDate(row['Job Completion Date']),
    }));

    let filename: any;
    let title: any;


    filename = 'LPODailySummary_' + this.model.startDate + '.pdf';
    title = 'LPO Daily Summary (' + this.formatDate(this.model.startDate) + ') - Reports';

    // Initialize jsPDF
    const doc = new jsPDF('p', 'mm', 'a4');
    //const imageUrl = 'assets/images/haima_header.png';
    // Add Header Image
    const headerImage = await this.fetchBase64(this.imageUrl);
    //const headerImage = 'data:image/png;base64,...'; // Replace with your Base64 image string
    // doc.addImage(headerImage, 'PNG', 10, 5, 190, 20); // Position: x=10, y=5; Width: 190mm, Height: 20mm
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageWidth = pageWidth; // Full width
    const imageHeight = 40; // Set a fixed height, adjust as needed

    // Add the header image at the top
    doc.addImage(headerImage, 'PNG', 0, 0, imageWidth, imageHeight);

    // Add a margin below the header image for the table
    let startY = imageHeight + 10;

    // Title
    doc.setFontSize(14);
    doc.text(title, 10, startY);
    startY = startY + 5;


    // Step 5: Add Custom HTML Table Data (Fleet Details Table)


    // if (filters.type_id == "3") {
    //   filteredData = filteredData.map(row => ({
    //     ...row,
    //     document_date: this.formatDate(row.document_date), // Format the date here
    //     expected_date: this.formatDate(row.expected_date), // Format the date here
    //   }));
    // } else {
    //   filteredData = filteredData.map(row => ({
    //     ...row,
    //     document_date: this.formatDate(row.document_date), // Format the date here
    //     expected_date: this.formatDate(row.expected_date), // Format the date here
    //     //last_recondition_date: this.formatDate(row.last_recondition_date), // Uncomment if needed
    //   }));
    // }
    //console.log("filteredData:", filteredData);return;
    // Define table content for jsPDF autoTable
    const tableColumns = this.tableHeaders.map(header => header);
    const tableRows = filteredData.map(row => Object.values(row));

    const columnStyles = {};
    for (let i = 0; i < tableColumns.length; i++) {
      columnStyles[i] = { cellWidth: 'wrap' };
    }




    // Add table to PDF using autoTable plugin
    (doc as any).autoTable({
      head: [tableColumns],
      body: tableRows,
      startY: startY,
      styles: { fontSize: 5, overflow: 'linebreak' },
      columnStyles: columnStyles,
      theme: 'grid',
    });



    // Save the PDF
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
    let total = 0;
    const grandTotal = this.dataList.reduce((acc, location) => {
      // Iterate over each month (from Jan to Dec)
      Object.keys(acc).forEach(month => {
        // If the value for the current month is not null, add it to the accumulator
        const value = location[month];
        if (value !== null) {
          acc[month] += value;
          //   total += value;
        }
      });
      return acc;
    }, {


      "Total Amount": 0
    });


    grandTotal.Location = "Grand Total";
    this.dataList.push(grandTotal);

  }
}
