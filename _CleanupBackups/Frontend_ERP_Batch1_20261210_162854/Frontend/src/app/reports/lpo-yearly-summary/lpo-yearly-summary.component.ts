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



@Component({
  selector: 'app-lpo-yearly-summary',
  // standalone: true,
  // imports: [],
  templateUrl: './lpo-yearly-summary.component.html',
  styleUrl: './lpo-yearly-summary.component.scss'
})
export class LpoYearlySummaryComponent implements OnInit {
  imageUrl: any = "../../assets/images/haima_header.png";
  yearList: number[] = [];

  filters: any = {
    search: '',
    startDate: '2024-01-01',
    endDate: '2024-08-08',
    status: 'All'
  };

  rowBtnConfig = [

  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'Location', display: 'Location' },
    { key: 'warehouse_name', display: 'Warehouse' },
    { key: 'project_name', display: 'Project' },
    { key: 'Jan', display: 'Jan', format: 'number' },
    { key: 'Feb', display: 'Feb', format: 'number' },
    { key: 'Mar', display: 'Mar', format: 'number' },
    { key: 'Apr', display: 'Apr', format: 'number' },
    { key: 'May', display: 'May', format: 'number' },
    { key: 'Jun', display: 'Jun', format: 'number' },
    { key: 'Jul', display: 'Jul', format: 'number' },
    { key: 'Aug', display: 'Aug', format: 'number' },
    { key: 'Sep', display: 'Sep', format: 'number' },
    { key: 'Oct', display: 'Oct', format: 'number' },
    { key: 'Nov', display: 'Nov', format: 'number' },
    { key: 'Dec', display: 'Dec', format: 'number' },
    { key: 'Total Amount', display: 'Total Amount', format: 'number' },
    //
  ];
  dataList: any = [];
  //private menuId = 2158; // The ID for this menu
  public userPermissions: any = {};
  //title: any;
  enableFlg: number = 0;
  level_list: any = [1, 2, 3, 4, 5];
  filterForm: FormGroup;
  model: any = {
    year: '',
    location_id: 'All',
    warehouse_id: 'All',
    project_id: "All",
  };
  selectedYear: number;
  grandTotal: any = {
    "Jan": 0,
    "Feb": 0,
    "Mar": 0,
    "Apr": 0,
    "May": 0,
    "Jun": 0,
    "Jul": 0,
    "Aug": 0,
    "Sep": 0,
    "Oct": 0,
    "Nov": 0,
    "Dec": 0
  };
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  location_list: any = [];
  warehouse_list: any = [];
  project_list: any;
  constructor(
    private apiService: ApiService,
    private userAccessService: UserAccessService,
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
    this.getDropdownData();
    const currentYear = new Date().getFullYear(); // Get the current year
    const startYear = 2020; // Set the start year

    // Populate the year list from startYear to currentYear
    for (let year = startYear; year <= currentYear; year++) {
      this.yearList.push(year);
    }
    this.model.year = currentYear;
    const year = new Intl.DateTimeFormat('en-US', { year: '2-digit' }).format(new Date());
    this.model.location_id = 'All',
      this.model.warehouse_id = 'All'
    this.tableHeaders = [
      // {key:'id', display:'#'},
      //  { key: 'Location', display: 'Location' },
      //  { key: 'warehouse_name', display: 'Warehouse' },
      { key: 'project_name', display: 'Project' },
      { key: 'Jan', display: "Jan'" + year, format: 'number' },
      { key: 'Feb', display: "Feb'" + year, format: 'number' },
      { key: 'Mar', display: "Mar'" + year, format: 'number' },
      { key: 'Apr', display: "Apr'" + year, format: 'number' },
      { key: 'May', display: "May'" + year, format: 'number' },
      { key: 'Jun', display: "Jun'" + year, format: 'number' },
      { key: 'Jul', display: "Jul'" + year, format: 'number' },
      { key: 'Aug', display: "Aug'" + year, format: 'number' },
      { key: 'Sep', display: "Sep'" + year, format: 'number' },
      { key: 'Oct', display: "Oct'" + year, format: 'number' },
      { key: 'Nov', display: "Nov'" + year, format: 'number' },
      { key: 'Dec', display: "Dec'" + year, format: 'number' },
      { key: 'Total Amount', display: 'Total Amount', format: 'number' },
      //
    ];
  }


  // getDropdownData() {
  //   this.apiService.get('common/getDropdownData')
  //     .subscribe(
  //       data => {
  //         //  console.log(data.message);
  //         var dataList = data.data;
  //         this.location_list = dataList?.location_list;
  //         this.warehouse_list = dataList?.warehouse_list;
  //         this.project_list = dataList?.project_list;
  //       });
  // }



  // Trigger export with dynamic report name
  exportToExcel(): void {
    const reportName = 'LPO Yearly Summary'; // Dynamically set the report name
    this.iconButtonService.exportToExcel(this.dataList, reportName, this.tableHeaders, 'year', undefined, undefined, this.model.year);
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
  //     this.saveAsExcelFile(excelBuffer, 'LPOYearlySummary');
  // }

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


  onFilterChanged(filters: any): void {

    // this.enableFlg = 1;
    // filters.level = 5;
    // this.filters = filters;
    // this.getBalanceSheet(this.filters);

  }


  applyFilters(): void {
    this.enableFlg = 1;
    this.getLPOYearlySummary(this.model);
  }

  // changeLevel(event: any) {
  //   this.filters.level = event.target.value;
  //   this.getBalanceSheet(this.filters);
  // }
  getLPOYearlySummary(filters: any) {
    this.loadingService.show();
    this.apiService.post('reports/getLPOYearlySummary', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.getGrandTotal();
          this.enableFlg = 1;
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          console.error('Error fetching LPO Yearly Summary:', error);
        }
      );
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
          this.loadingService.hide();
        },
        error => {
          this.loadingService.hide();
          console.error('Error fetching dropdown data:', error);
        }
      );
  }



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
      'Job Completion Date': this.formatDate(row['Job Completion Date']),
    }));

    let filename: any;
    let title: any;


    filename = 'LPOYearlySummary_' + this.model.year + '.pdf';
    title = 'LPO Yearly Summary (' + this.model.year + ') - Reports';

    // Initialize jsPDF
    const doc = new jsPDF('l', 'mm', 'a4');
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

      "Jan": 0,
      "Feb": 0,
      "Mar": 0,
      "Apr": 0,
      "May": 0,
      "Jun": 0,
      "Jul": 0,
      "Aug": 0,
      "Sep": 0,
      "Oct": 0,
      "Nov": 0,
      "Dec": 0,
      "Total Amount": 0
    });

    // let grandTotal =  {
    //   "Location":"Grand Total",
    //   "Jan": 0,
    //   "Feb": 0,
    //   "Mar": 0,
    //   "Apr": 0,
    //   "May": 0,
    //   "Jun": 0,
    //   "Jul": 0,
    //   "Aug": 0,
    //   "Sep": 0,
    //   "Oct": 0,
    //   "Nov": 0,
    //   "Dec": 0,
    //   "Total Amount":0
    // };
    grandTotal.Location = "Grand Total";
    this.dataList.push(grandTotal);

  }

}
