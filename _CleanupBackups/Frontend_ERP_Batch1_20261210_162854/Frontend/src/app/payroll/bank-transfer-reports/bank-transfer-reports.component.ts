import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

@Component({
  selector: 'app-bank-transfer-reports',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './bank-transfer-reports.component.html',
  styleUrl: './bank-transfer-reports.component.scss'
})
export class BankTransferReportsComponent {

  imageUrl: any = "../../assets/images/cprofit_header.PNG";
  payperiod_list: any = []
  emp_type_list: any = [];
  purchaseOrders: any = [];

  filters: any = {
    // search:'',
    // startDate:'2024-01-01',
    // endDate:'2024-08-08',
    // status:'All'
  };
  rowBtnConfig = [

  ];
  @Input() state: any;
  @Input('itemId') itemId!: number | String;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  tableHeaders = [
    { key: 'emp_code', display: 'EmpId' },
    { key: 'emp_name', display: 'Employee Name' },
    { key: 'bank_account_no', display: 'Account No' },
    { key: 'net_amount', display: 'Net Amount' },
    { key: 'bank_name', display: 'Bank Name' },
    { key: 'bank_branch', display: 'Branch Name' },


  ];
  selectedStatus: string = 'All';
  current_date = new Date();
  filterForm: FormGroup;
  pay_period: any = '';
  dataList: any = [];
  fleet_details: any;
  constructor(private apiService: ApiService, private fb: FormBuilder) {
    //let startDate = this.getStartOfMonth();

    //   let endDate = this.current_date.toISOString().slice(0, 10);
    this.filterForm = this.fb.group({

      search: [''],

      fleet_no: [''],
      type_id: [3],

    });
  }
  ngOnInit(): void {
    this.getDropdownData();
    //this.applyFilters(this.filterForm)
  }

  getStartOfMonth(): string {
    let currentDate = new Date();
    let startOfMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1, currentDate.getHours()).toISOString();

    return startOfMonthDate.slice(0, 10);
  }

  getDropdownData() {
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          //  console.log(data.message);
          var dataList = data.data;

          this.payperiod_list = dataList?.payperiod_list;
          this.emp_type_list = dataList?.emp_type_list;
        });
  }


  applyFilters(filterForm: FormGroup): void {
    const filters = filterForm.value; // Extract the plain values
    console.log(filters); // Verify the values

    this.apiService.post('reports/bank-transfer-reports', filters)
      .subscribe(
        data => {
          let payperiod = this.payperiod_list
            .filter((item) => item.id == filters.search)
            .map((item) => item.name);
          this.pay_period = "Pay Period : " + payperiod;


          this.dataList = data.data?.records;

          const section = document.getElementById('reportTable');
          const imageUrl = this.imageUrl;  // Assuming imageUrl is already set in the component

          if (section) {
            // Remove the 'hide' class to show the section for printing
            section.classList.remove('hide');
          }


        });

  }



  toggleExpand(item: any) {
    item.showChildren = !item.showChildren;
  }

  toggleWchild(whse: any) {
    whse.showWchild = !whse.showWchild;
  }

  expandAll() {
    this.dataList.forEach(item => {
      item.showChildren = item.whse ? false : true;
      if (item.warehouses) {
        // item.showWchild = true;
        item.warehouses.forEach(detail => detail.showWchild = true);
      }
      if (item.warehouses.details) {
        item.details.forEach(detail => detail.expanded = true);
      }
    });
  }

  collapseAll() {
    this.dataList.forEach(item => {
      item.showChildren = false;
      if (item.warehouses) {
        // item.showWchild = false;
        item.warehouses.forEach(detail => detail.showWchild = false);
      }
      if (item.warehouses?.details) {
        item.warehouses?.details.forEach(detail => detail.expanded = false);
      }
    });
  }
  viewDocument(item: any, document_type) {
  }
  viewItemsDetails(item: any) {
    // const modalOptions: NgbModalOptions = {
    //   backdrop: 'static',
    //   keyboard: false,
    //   size:'xl'
    // };

    // const modalRef = this.mService.open(ViewItemComponent, modalOptions);
    // modalRef.componentInstance.modalRef = modalRef;
    // modalRef.componentInstance.itemId = item;
  }

  onBasedChange(event: any) {
    //this.filterChanged.emit({ status: this.selectedStatus });
  }

  exportToExcel(): void {


    // Filter the dataList to include only the selected keys in tableHeaders
    const filteredData = this.dataList.map(item => {
      const row: any = {};
      this.tableHeaders.forEach(header => {
        const keys = header.key.split('.'); // Handle nested keys
        row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
      });
      return row;
    });

    // Create a worksheet with the filtered data
    const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(filteredData);

    // Generate the workbook
    const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };

    // Write the workbook to an Excel buffer
    const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });

    // Save the Excel file
    this.saveAsExcelFile(excelBuffer, 'VehicleEquipmentReport');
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

  async exportToPDF(): Promise<void> {
    const filters = this.filterForm.value;

    const filteredData = this.dataList.map(item => {
      const row: any = {};
      this.tableHeaders.forEach(header => {
        const keys = header.key.split('.'); // Handle nested keys
        row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
      });
      return row;
    });

    // Define filename and title
    const title = 'Bank Transfer - Reports';
    const filename = 'BankTransferReports.pdf';

    // Initialize jsPDF
    const doc = new jsPDF('p', 'mm', 'a4');
    const imageUrl = 'assets/images/cprofit_header.PNG';

    // Add Header Image
    const headerImage = await this.fetchBase64(imageUrl);
    const pageWidth = doc.internal.pageSize.getWidth();
    const imageHeight = 40;

    // Add header image at the top
    doc.addImage(headerImage, 'PNG', 0, 0, pageWidth, imageHeight);

    // Add title below the header
    let startY = imageHeight + 10;
    doc.setFontSize(14);
    doc.text(title, 10, startY);
    startY += 10;


    doc.setFontSize(12);
    doc.text(this.pay_period, 70, startY);
    startY += 10;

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
      styles: { fontSize: 7, overflow: 'linebreak' },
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

  calculateSubtotal(childArray: any[], field: string): number {
    return childArray.reduce((sum, item) => sum + (item[field] || 0), 0);
  }

  calculateGrandTotal(dataList: any[], field: string): number {
    return dataList.reduce((grandSum, item) => {
      const childSum = this.calculateSubtotal(item.child || [], field);
      return grandSum + childSum;
    }, 0);
  }
}
