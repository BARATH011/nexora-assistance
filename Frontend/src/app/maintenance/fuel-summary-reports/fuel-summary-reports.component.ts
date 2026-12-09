import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindVehicleComponent } from '../vehicle/find-vehicle/find-vehicle.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';

import { IconButtonService } from 'src/app/_services/icon-button.service';



@Component({
  selector: 'app-fuel-summary-reports',
  // standalone: true,
  // imports: [],
  templateUrl: './fuel-summary-reports.component.html',
  styleUrl: './fuel-summary-reports.component.scss'
})
export class FuelSummaryReportsComponent {

  imageUrl: any = "../../assets/images/haima_header.png";
  type_list: any = ['Maintenance', 'Jobcard']
  vehicles: any;
  // model: any = {

  //   startDate: '2024-01-01',
  //   endDate: '2024-08-08',
  //   project_id: [''],
  //     vehicle_id: [null],
  //     status: ['All'],
  //     fuel_type: [''],
  //     vehicle_type: ['Tanker'],
  //     item_id: [null]
  // };
  enableFlg: number = 0;
  dateError: string = '';


  rowBtnConfig = [

  ];

  tableHeaders: any = [
    { key: 'document_date', display: 'Date', format: 'dateFormat' },
    { key: 'vehicle_name', display: 'Vehicle' },
    { key: 'item_no', display: 'Com.Vehicle' },
    { key: 'registration_no', display: 'Number' },
    { key: 'in_qty', display: 'IN' },
    { key: 'out_qty', display: 'OUT' },
    { key: 'remaining_qty', display: 'BALANCE', },
    { key: 'kilometer', display: 'KM' },
    { key: 'meter_red', display: 'Meter Red' },
    { key: 'location_name', display: 'Site Name' },
    { key: 'supervisor', display: 'Supervisor' },
  ];

  fuel_type_list: any = ["Petrol", "Diesel"];
  selectedStatus: string = 'All';
  current_date = new Date();
  filterForm: FormGroup;
  dataList: any = [];
  startDate: any;
  endDate: any;
  private menuId = 2162; // The ID for this menu
  public userPermissions: any = {};
  title: any;
  monthyear: any;
  fleet_details: any;
  fleet_name: any;

  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  tankerFlg: boolean = true;
  constructor(private apiService: ApiService,
    private fb: FormBuilder,
    private mService: NgbModal,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private iconButtonService: IconButtonService

  ) {
    this.startDate = this.apiService.getPrevMonth();

    this.endDate = this.current_date.toISOString().slice(0, 10);
    // Create or update the filterForm
    this.filterForm = this.filterForm || this.fb.group({
      search: [''],
      startDate: [this.startDate],
      endDate: [this.endDate],
      project_id: [''],
      vehicle_id: [null],
      status: ['All'],
      fuel_type: [''],
      vehicle_type: ['Tanker'],
      item_id: [null]  // Initialize item_id with a default value (null or empty)
    });
  }
  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title + " - Reports";
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.current_date.toISOString().slice(0, 10);
    //this.applyFilters(this.filterForm)
    this.tableHeaders = [
      { key: 'document_date', display: 'Date', format: 'dateFormat' },
      { key: 'vehicle_name', display: 'Vehicle' },
      { key: 'item_no', display: 'Com.Vehicle' },
      { key: 'registration_no', display: 'Number' },
      { key: 'in_qty', display: 'IN' },
      { key: 'out_qty', display: 'OUT' },
      { key: 'remaining_qty', display: 'BALANCE', },
      { key: 'kilometer', display: 'KM' },
      { key: 'meter_red', display: 'Meter Red' },
      { key: 'location_name', display: 'Site Name' },
      { key: 'supervisor', display: 'Supervisor' },

    ];

    // this.model.startDate = startDate;
    // this.model.endDate = endDate;
     let current_date = new Date();

    const currentMonth = current_date.getMonth()
    const year = current_date.getFullYear();

    this.monthyear = `${this.startDate} - ${this.endDate}`;
  }

  getStartOfMonth(): string {
    let currentDate = new Date();
    let startOfMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1, currentDate.getHours()).toISOString();

    return startOfMonthDate.slice(0, 10);
  }



  validateDates() {

    //this.modalService.validateDates(this);
    const startDate = new Date(this.startDate);
    const endDate = new Date(this.endDate);
    const today = new Date();
    //alert(this.model.endDate);
    // Clear previous error
    this.dateError = '';

    // Check if the enquiry_date is in the future
    if (endDate < startDate) {
      this.dateError = 'To Date must be in the From Date.';
      return;
    }

    // Check if the enquiry_date >= valid_until
    if (this.endDate && endDate < startDate) {
      this.dateError =
        'To Date must be greater than or equal to the From date.';
    }
  }


  applyFilters(filterForm: FormGroup): void {
    const filters = filterForm.value;
    console.log(filters);


    this.loadingService.show();

    this.apiService.post('reports/fuel-summary-reports', filters)
      .subscribe(
        data => {
          this.enableFlg = 1;
          this.dataList = data.data;
          this.fleet_details = data.vehicle;
          this.fleet_name = this.fleet_details?.fleet_no + '/' + this.fleet_details?.registration_no + '/' + this.fleet_details?.vehicle_name;
        },
        error => {
          console.error("Error fetching fuel summary reports", error);
        },
        () => {
          this.loadingService.hide();
        }
      );
  }

  onChangeVechicleType(vtype: any) {
    this.tankerFlg = vtype.value === 'Tanker';

    this.filterForm.patchValue({
      vehicle_id: ''
    });
    this.vehicles = {};
  }


    // Trigger export with dynamic report name
exportToExcel(): void {
  const reportName = 'Fuel Summary'; // Dynamically set the report name
  this.iconButtonService.exportToExcel(this.dataList, reportName, this.tableHeaders, 'date', this.startDate, this.endDate);
}

  // exportToExcel(): void {


  //   // Filter the dataList to include only the selected keys in tableHeaders
  //   const filteredData = this.dataList.map(item => {
  //     const row: any = {};
  //     this.tableHeaders.forEach(header => {
  //       const keys = header.key.split('.'); // Handle nested keys
  //       row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
  //     });
  //     return row;
  //   });

  //   // Create a worksheet with the filtered data
  //   const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(filteredData);

  //   // Generate the workbook
  //   const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };

  //   // Write the workbook to an Excel buffer
  //   const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });

  //   // Save the Excel file
  //   this.saveAsExcelFile(excelBuffer, 'FleetMaintenanceReport');
  // }


  private saveAsExcelFile(buffer: any, fileName: string): void {
    const data: Blob = new Blob([buffer], { type: 'application/octet-stream' });
    FileSaver.saveAs(data, `${fileName}_${new Date().getTime()}.xlsx`);
  }

  print(): void {
    const printContents = document.getElementById('poTable')?.outerHTML;

    if (!printContents) {
      console.error('Element with id "poTable" not found.');
      return;
    }

    const originalContents = document.body.innerHTML;

    // Temporarily replace the body content
    document.body.innerHTML = printContents;

    // Trigger print
    window.print();

    // Restore the original content
    document.body.innerHTML = originalContents;

    // Angular's automatic change detection should handle reinitialization of bindings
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


  onFilterChanged(filters: any): void {
    this.loadingService.show();

    this.apiService.post('reports/getSalesOrderReport', filters)
      .subscribe(
        data => {
          this.dataList = data.data?.records;
        },
        error => {
          console.error("Error fetching sales order report", error);
        },
        () => {
          this.loadingService.hide();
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
    }));

    let filename: any;
    let title: any;


    filename = 'FuelSummary' + this.monthyear + '.pdf';
    title = 'Fuel Summary (' + this.fleet_name + ') - Reports';

    // Initialize jsPDF
    const doc = new jsPDF('p', 'mm', 'a4');
    const imageUrl = 'assets/images/haima_header.png';
    // Add Header Image
    const headerImage = await this.fetchBase64(imageUrl);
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
  };


  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "tanker") {
      modalRef = this.mService.open(FindVehicleComponent, modalOptions);
      // modalRef.componentInstance.overall_amount = this.model.total;
      modalRef.componentInstance.status_id = 'All';
      modalRef.componentInstance.type = 'fueltanker_vehicle';
      //modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        let vehicle_id = item.id;
        this.filterForm.patchValue({
          vehicle_id: vehicle_id
        });
        this.vehicles = item;


        modalRef.close();
      });
    }
    else if (type == "vehicles") {
      modalRef = this.mService.open(FindVehicleComponent, modalOptions);
      // modalRef.componentInstance.overall_amount = this.model.total;
      modalRef.componentInstance.status_id = 'All';

      //modalRef.componentInstance.payment_means = this.model.payment_means || {};
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        let vehicle_id = item.id;
        this.filterForm.patchValue({
          vehicle_id: vehicle_id
        });
        this.vehicles = item;


        modalRef.close();
      });
    }
  }

  changeFuelType(event) {
    const selectElement = event.target as HTMLSelectElement;
    const fuel_type = selectElement.value;

    this.apiService.post('items/getStockByFuelType', { fuel_type }).subscribe(
      data => {
        const response = data.data;
        const item_id = response.id;
        this.filterForm.patchValue({
          item_id: item_id
        });
      },
      error => {
        console.error('Error fetching stock by fuel type:', error);
        // Optionally show an error message to the user
        // this.toastr.error('Failed to fetch stock by fuel type');
      }
    );
  }
}
