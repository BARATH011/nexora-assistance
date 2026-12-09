import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { LoadingService } from 'src/app/_services/loading.service';

import { IconButtonService } from 'src/app/_services/icon-button.service';
import { TabService } from 'src/app/_services/tab.service';
import { SharedModule } from "src/app/theme/shared/shared.module";
import { AlertService } from 'src/app/_services/alert.service';


@Component({
  selector: 'app-sale-enquiry-monthly-yearly-report',
  // standalone: true,
  // imports: [],
  templateUrl: './sale-enquiry-monthly-yearly-report.component.html',
  styleUrl: './sale-enquiry-monthly-yearly-report.component.scss',

})


export class SaleEnquiryMonthlyYearlyReportComponent {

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
  filters: any = {
    search: '',
    startDate: '2024-01-01',
    endDate: '2024-08-08',
    status: 'All'
  };

  // ── Report Guide ────────────────────────────────────────────────────────
  showHelp = false;
  reportNotes: string[] = [
    'Provides monthly and yearly consolidated trend analysis of sales enquiry flow and conversion ratios.',
    'Tracks volume of enquiries received, proposals submitted (participated), regretted, awarded orders, and lost deals.',
    'Calculates overall winning probability / conversion efficiency percentage across time periods.',
    'Filters by year range (From Year to To Year), specific month, and aggregation grouping (Monthly or Yearly).'
  ];
  columnGuide = [
    { column: 'MONTH/YEAR', source: 'Time Dimension', explanation: 'Monthly or yearly reporting time period grouping.' },
    { column: 'TOTAL RECEIVED', source: 'Sales Enquiries', explanation: 'Total count of customer enquiries registered in the period.' },
    { column: 'TOTAL PARTICIPATED', source: 'Sales Quotations / Enquiries', explanation: 'Count of enquiries where the company actively submitted a quotation.' },
    { column: 'TOTAL REGRET', source: 'Sales Enquiries', explanation: 'Count of enquiries declined or regretted due to lack of product fit or capacity.' },
    { column: 'TOTAL AWARDED', source: 'Sales Orders', explanation: 'Count of enquiries successfully converted into confirmed customer orders.' },
    { column: 'TOTAL LOST', source: 'Sales Enquiries', explanation: 'Count of quoted enquiries lost to competitors or abandoned by customer.' },
    { column: 'WINNING PROBABILITY', source: 'Calculated Metric', explanation: 'Success / win rate ratio of awarded deals compared to total participated enquiries.' },
    { column: 'REMARKS', source: 'Period Summary', explanation: 'General notes, strategic observations, or market condition comments.' }
  ];

  rowBtnConfig = [

  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'MONTH_YEAR', display: 'MONTH/YEAR' },
    { key: 'TOTAL RECEIVED', display: 'TOTAL RECEIVED' },
    { key: 'TOTAL PARTICIPATED', display: 'TOTAL PARTICIPATED' },
    { key: '0', display: 'TOTAL REGRET' },
    { key: 'TOTAL AWARDED', display: 'TOTAL AWARDED' },
    { key: 'TOTAL LOST', display: 'TOTAL LOST' },
    { key: 'WINNING PROBABILITY', display: 'WINNING PROBABILITY' },
    { key: '', display: 'REMARKS' },


    //
  ];
  dataList: any = [];
  //private menuId = 2185; // The ID for this menu

  public userPermissions: any = {};
  //title: any;
  enableFlg: number = 0;
  level_list: any = [1, 2, 3, 4, 5];
  filterForm: FormGroup;
model: any = {
  fromYear: '',
  toYear: '',
  month: '',
  year: '',
  groupBy: 'yearly'
};
  selectedYear: number;
  monthyear: any = '';
  item_details: any;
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
    private iconButtonService: IconButtonService,
    private tabService: TabService,
        private alertService: AlertService,

  ) {
    let companyPDF = this.tabService.getCompanyPDFheaderfooter();
    if (companyPDF) {
      this.imageUrl = companyPDF.pdf_header;
    }
  }

ngOnInit(): void {
  this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);

  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const startYear = 2020;

  // Fill yearList
  for (let year = startYear; year <= currentYear; year++) {
    this.yearList.push(year);
  }

  // Default selections
  this.model.fromYear = startYear;
  this.model.toYear = currentYear;
  this.model.year = currentYear;
  this.model.month = currentDate.getMonth() + 1;

  const shortYear = new Intl.DateTimeFormat('en-US', { year: '2-digit' }).format(currentDate);
  const currentMonthObj = this.monthList.find(m => m.id === this.model.month);
  const currentMonthName = currentMonthObj ? currentMonthObj.name : '';
  this.monthyear = `${currentMonthName}'${shortYear}`;

  console.log("Current selected month-year:", this.monthyear);
}


  // Trigger export with dynamic report name
  exportToExcel(): void {
    const reportName = 'SalesEnquiry Monthly-Yearly Reports'; // Dynamically set the report name
    this.iconButtonService.exportToExcel(this.dataList, reportName, this.tableHeaders, 'year', undefined, undefined, this.model.year);
  }

  // exportToExcel(): void {
  //   const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.dataList);
  //   const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
  //   const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  //   this.saveAsExcelFile(excelBuffer, 'LPOYearlySummary');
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

     if (this.model.fromYear > this.model.toYear) {
    this.alertService.showAlert("Warning!", "From Year cannot be greater than To Year", "warning");
        return; // prevent API call
  }


    this.enableFlg = 1;
    this.getSaleEnquiryMonthlyYearlySummary(this.model);
  }


  getSaleEnquiryMonthlyYearlySummary(filters: any) {
    this.loadingService.show();
    this.apiService.post('reports/getSaleEnquiryMonthlyYearlySummary', filters)
      .subscribe(
        data => {
          this.enableFlg = 1;
          this.dataList = data.data;
          this.item_details = data.items;
          this.loadingService.hide();
          console.log("✅ Summary Response:", this.dataList);

        },
        error => {
          console.error('Error fetching data', error);
          this.loadingService.hide();
        }
      );
  }

  // get tableHeaders(): string[] {
  //   if (this.dataList.length > 0) {
  //     const headers = Object.keys(this.dataList[0]);
  //     // Optional: reorder if you want specific order
  //     const priority = ['TotalReceived', 'TotalParticipated', 'TotalRegret', 'TotalAwarded', 'TotalLost', 'WinningProbability'];
  //     return priority.filter(h => headers.includes(h));
  //   }
  //   return [];
  // }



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
    // filteredData = filteredData.map(row => ({
    //   ...row,
    //   'Date': this.formatDate(row['Date']),
    //   'Job Completion Date': this.formatDate(row['Job Completion Date']),
    // }));

    let filename: any;
    let title: any;


    filename = 'SEMonthlyReports' + this.monthyear + '.pdf';
    title = 'Sales Enquiry Monthly (' + this.monthyear + ') - Reports';

    // Initialize jsPDF
    const doc = new jsPDF('p', 'mm', 'a4');
    // const imageUrl = 'assets/images/haima_header.png';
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
    const tableColumns = this.tableHeaders.map(header => header.display);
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
    Object.keys(grandTotal).forEach(key => {
      if (typeof grandTotal[key] === "number") {
        grandTotal[key] = parseFloat(grandTotal[key].toFixed(3));
      }
    });

    grandTotal.Location = "Grand Total";
    this.dataList.push(grandTotal);

  }
}
