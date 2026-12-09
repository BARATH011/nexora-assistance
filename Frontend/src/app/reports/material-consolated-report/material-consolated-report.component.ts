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
import { TabService } from 'src/app/_services/tab.service';
import { ModalService } from 'src/app/_services/modal.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';


@Component({
  selector: 'app-material-consolated-report',
  templateUrl: './material-consolated-report.component.html',
  styleUrls: ['./material-consolated-report.component.scss']
})
export class MaterialConsolatedReportComponent implements OnInit {

  imageUrl: any = "../../assets/images/haima_header.png";
  item_list: any = [];
  model: any = {

    startDate: '',
    endDate: '',

  };

  rowBtnConfig = [

  ];

  tableHeaders = [
  
   
    { key: 'PI NUMBER', display: 'PI Number', format: 'view', onclick: (item: any) => this.viewDocument2(item) },
    { key: 'PI QTY', display: 'PI Qty', format: 'numberFormat'},
    { key: 'PI DATE', display: 'PI Date', format: 'dateFormat' },
 
    { key: 'PO NUMBER', display: 'PO Number', format: 'view', onclick: (item: any) => this.viewDocument1(item) },
    { key: 'PO QTY', display: 'PO Qty', format: 'numberFormat' },
    { key: 'PO DATE', display: 'PO Date', format: 'dateFormat' },
    { key: 'SUPPLIER NAME', display: 'Supplier Name' },
    
    
    { key: 'GRN NUMBER', display: 'GRN Number', format: 'view', onclick: (item: any) => this.viewDocument4(item) },
    { key: 'GRN DATE', display: 'GRN Date', format: 'dateFormat' },
    { key: 'SUPPLIER DO REF', display: 'Supplier DO Ref' },
    { key: 'ACTUAL DO DATE', display: 'Actual DO Date', format: 'dateFormat' },
    { key: 'GRN QTY', display: 'GRN Qty', format: 'numberFormat' },
    { key: 'GRN AMOUNT', display: 'GRN Amount', format: 'numberFormat' },

    { key: 'SITE MR NUMBER', display: 'Site MR Number' },
    { key: 'SITE MR DATE', display: 'Site MR Date', format: 'dateFormat' },
    
  
    { key: 'GROUP CODE', display: 'Group Code' },
    { key: 'COST CODE', display: 'Cost Code' },
    { key: 'ITEM CODE', display: 'Item Code' },
    { key: 'ITEM DESCRIPTION', display: 'Item Description' },
    { key: 'UNIT', display: 'Unit' },
    { key: 'JOB CODE', display: 'Project Code' },
    
    
    { key: ' ', display: 'Remarks' }
];
  dataList: any = [];
  //private menuId = 2184; // The ID for this menu
  //@Input('itemId') menuId!: number;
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
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
   @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  constructor(
    private apiService: ApiService,
    private fb: FormBuilder,
    private mService: NgbModal,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private tabService: TabService,
     private iconButtonService: IconButtonService,
        private modalService: ModalService,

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
      //project_id: [''],
      //status: ['All'],
      //item_id: [null]  // Initialize item_id with a default value (null or empty)
    });
  }

  ngOnInit(): void {
     this.menuId = this.itemId;
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title + " - Reports";
    //this.onFilterChanged(this.filters)

  }



  getDropdownData() {
    this.loadingService.show();
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          this.item_list = data.data?.item_list;
          this.loadingService.hide();
        },
        error => {
          console.error("Error fetching dropdown data", error);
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
    const reportName = 'Material Consolated Report'; 
    this.iconButtonService.exportToExcel(this.dataList, reportName, this.tableHeaders, 'date', this.model.startDate, this.model.endDate);
  }

private saveAsExcelFile(buffer: any, fileName: string): void {
  const data: Blob = new Blob([buffer], { 
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
  });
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
    this.loadingService.show();

    this.apiService.post('reports/material-consolidated-reports', filters)
      .subscribe(
        data => {
          this.enableFlg = 1;
          this.dataList = data.data;
          this.item_details = data.items;
          this.loadingService.hide();
        },
        error => {
          console.error("Error fetching reports", error);
          this.loadingService.hide();
        }
      );
  }


  async exportToPDF(): Promise<void> {

  // Map and format the data
  let filteredData = this.dataList.map(item => {
    const row: any = {};
    this.tableHeaders.forEach(header => {
      const keys = header.key.split('.');
      row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
    });
    return row;
  });

  // Format dates
  filteredData = filteredData.map(row => ({
    ...row,
    'PI Date': this.formatDate(row['PI Date']),
    'PO Date': this.formatDate(row['PO Date']),
    'GRN Date': this.formatDate(row['GRN Date']),
    'Actual DO Date': this.formatDate(row['Actual DO Date']),
    'Site MR Date': this.formatDate(row['Site MR Date']),
  }));

  const filename = 'materialconsolated_reports_' + this.startDate + '.pdf';
  const title = 'Material Consolated (' + this.formatDate(this.startDate) + ' -  ' + this.formatDate(this.endDate) + ') - Reports';

  const doc = new jsPDF('l', 'mm', 'a4');

  
  const headerImage = await this.fetchBase64(this.imageUrl);
  const pageWidth = doc.internal.pageSize.getWidth();
  const imageHeight = 40;
  doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

  let startY = imageHeight + 10;

  // Title
  doc.setFontSize(14);
  doc.text(title, 10, startY);
  startY += 5;

  const tableColumns = this.tableHeaders.map(header => header.display);
  const tableRows = filteredData.map(row => Object.values(row));

  const columnStyles = {};
  for (let i = 0; i < tableColumns.length; i++) {
    columnStyles[i] = { cellWidth: 'wrap' };
  }

  
  const totals: any[] = [];
  this.tableHeaders.forEach((header, index) => {
    if (['PI Qty', 'PO Qty', 'GRN Qty', 'GRN Amount'].includes(header.key)) {
      const sum = this.dataList.reduce((acc, item) => acc + (Number(item[header.key]) || 0), 0);
      totals[index] = this.formatNumber(sum);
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


  //   filename = 'materialconsolated_reports_' + this.startDate + '.pdf';
  //   title = 'Material Consolated (' + this.formatDate(this.startDate) + ' -  ' + this.formatDate(this.endDate) + ') - Reports';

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



formatNumber(value: any): string {
    if (value === null || value === undefined) return '';
    return new Intl.NumberFormat('en-US').format(value);
}
formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short', 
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
        this.filterForm.patchValue({
          item_id: item_id
        });
        this.items = item;


        modalRef.close();
      });
    }
  }
 viewDocument1(item: any) {

    this.modalService.viewDocument('Purchase Orders', item.PO_ID);
  }
   viewDocument2(item: any) {

    this.modalService.viewDocument('Purchase Indent', item.PI_ID);
  }
    viewDocument3(item: any) {

    this.modalService.viewDocument('Purchase Enquiry', item.PE_ID);
  }
  viewDocument4(item: any) {

    this.modalService.viewDocument('Purchase Receipt', item.PR_ID);
  }
}
