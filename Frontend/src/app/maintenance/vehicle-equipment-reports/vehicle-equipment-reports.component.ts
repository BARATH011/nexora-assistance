import { Component, Input, OnInit } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { LoadingService } from 'src/app/_services/loading.service';

import { IconButtonService } from 'src/app/_services/icon-button.service';


@Component({
  selector: 'app-vehicle-equipment-reports',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './vehicle-equipment-reports.component.html',
  styleUrl: './vehicle-equipment-reports.component.scss'
})
export class VehicleEquipmentReportsComponent {

  imageUrl: any = "../../assets/images/haima_header.png";
  type_list: any = []
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  purchaseOrders: any = [];

  filters: any = {
    // search:'',
    // startDate:'2024-01-01',
    // endDate:'2024-08-08',
    // status:'All'
  };
  rowBtnConfig = [

  ];

  model: any = {

    startDate: '2024-01-01',
    endDate: '2024-08-08',
  };

  tableHeaders:any = [
    { key: 'description', display: 'Machine/Equipment Name' },

    { key: 'capacity_in_wgt', display: 'Capacity' },
    { key: 'make', display: 'Made In' },
    { key: 'model', display: 'Model No' },
    { key: 'model', display: 'Serial No' },
    { key: 'fleet_no', display: 'Fleet No' },
    { key: 'machine_no', display: 'Machine No' },
    { key: 'amc_warrenty_type', display: 'AMC/Warrenty Type' },

    { key: 'life_type', display: 'Life Type' },
    { key: 'start_date', display: 'Start Date', format: 'dateFormat' },
    { key: 'end_date', display: 'End Date', format: 'dateFormat' },

    { key: 'last_calibration_date', display: 'Last Calibration Date', format: 'dateFormat' },
    { key: 'installation_date', display: 'Installation Date', format: 'dateFormat' },
    { key: 'setup_cost', display: 'Setup Cost' },
    { key: 'other_cost_per_hour', display: 'Other Cost ' },

    { key: 'last_recondition_date', display: 'Last Recondition Dt.(TL)', format: 'dateFormat' },
    { key: 'no_of_heats', display: 'No.of Heats/Day' },
    { key: 'remarks', display: 'Remarks' },
  ];
  selectedStatus: string = 'All';
  current_date = new Date();
  filterForm: FormGroup;
  dataList: any = [];

  constructor(private apiService: ApiService, private fb: FormBuilder,  private loadingService: LoadingService,     private iconButtonService: IconButtonService
  ) {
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
    this.applyFilters(this.filterForm)

    let startDate = this.apiService.getPrevMonth();
    let endDate = this.current_date.toISOString().slice(0, 10);
    this.tableHeaders = [
      { key: 'description', display: 'Machine/Equipment Name' },

      { key: 'capacity_in_wgt', display: 'Capacity' },
      { key: 'make', display: 'Made In' },
      { key: 'model', display: 'Model No' },
      { key: 'model', display: 'Serial No' },
      { key: 'fleet_no', display: 'Fleet No' },
      { key: 'machine_no', display: 'Machine No' },
      { key: 'amc_warrenty_type', display: 'AMC/Warrenty Type' },

      { key: 'life_type', display: 'Life Type' },
      { key: 'start_date', display: 'Start Date', format: 'dateFormat' },
      { key: 'end_date', display: 'End Date', format: 'dateFormat' },

      { key: 'last_calibration_date', display: 'Last Calibration Date', format: 'dateFormat' },
      { key: 'installation_date', display: 'Installation Date', format: 'dateFormat' },
      { key: 'setup_cost', display: 'Setup Cost' },
      { key: 'other_cost_per_hour', display: 'Other Cost ' },

      { key: 'last_recondition_date', display: 'Last Recondition Dt.(TL)', format: 'dateFormat' },
      { key: 'no_of_heats', display: 'No.of Heats/Day' },
      { key: 'remarks', display: 'Remarks' },

    ];

    this.model.startDate = startDate;
    this.model.endDate = endDate;
  }

  getStartOfMonth(): string {
    let currentDate = new Date();
    let startOfMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1, currentDate.getHours()).toISOString();

    return startOfMonthDate.slice(0, 10);
  }

  getDropdownData() {
    this.loadingService.show();
    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          this.type_list = data.data?.type_list;
          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.loadingService.hide();
        }
      );
  }


  applyFilters(filterForm: FormGroup): void {
    const filters = filterForm.value;
    console.log(filters);

    this.loadingService.show();

    this.apiService.post('reports/vehicle-equipment-reports', filters)
      .subscribe(
        data => {
          this.dataList = data.data?.records;

          if (filters.type_id == 3) {
            this.tableHeaders = [
              { key: 'vehicle_name', display: 'Vehicle Name' },
              { key: 'seat_capacity', display: 'Capacity' },
              { key: 'make', display: 'Make' },
              { key: 'model', display: 'Model' },
              { key: 'fleet_no', display: 'Fleet No' },
              { key: 'registration_no', display: 'Reg No' },
              { key: 'chassis_no', display: 'Chassis No' },
              { key: 'engine_no', display: 'Engine No' },
              { key: 'fuel_type', display: 'Fuel Type' },
              { key: 'purchase_date', display: 'Purchase Date', format: 'dateFormat' },
              { key: 'policy_no', display: 'Policy No' },
              { key: 'policy_name', display: 'Policy Name' },
              { key: 'remarks', display: 'Remarks' },
            ];
          } else {
            this.tableHeaders = [
              { key: 'description', display: 'Machine/Equipment Name' },
              { key: 'capacity_in_wgt', display: 'Capacity' },
              { key: 'make', display: 'Made In' },
              { key: 'model', display: 'Model No' },
              { key: 'model', display: 'Serial No' },
              { key: 'fleet_no', display: 'Fleet No' },
              { key: 'machine_no', display: 'Machine No' },
              { key: 'amc_warrenty_type', display: 'AMC/Warranty Type' },
              { key: 'life_type', display: 'Life Type' },
              { key: 'start_date', display: 'Start Date', format: 'dateFormat' },
              { key: 'end_date', display: 'End Date', format: 'dateFormat' },
              { key: 'last_calibration_date', display: 'Last Calibration Date', format: 'dateFormat' },
              { key: 'installation_date', display: 'Installation Date', format: 'dateFormat' },
              { key: 'setup_cost', display: 'Setup Cost' },
              { key: 'other_cost_per_hour', display: 'Other Cost ' },
              { key: 'last_recondition_date', display: 'Last Recondition Dt.(TL)', format: 'dateFormat' },
              { key: 'no_of_heats', display: 'No.of Heats/Day' },
              { key: 'remarks', display: 'Remarks' },
            ];
          }
          this.loadingService.hide();
        },
        error => {
          console.error('Error fetching data:', error);
          this.loadingService.hide();
        }
      );
  }

  onBasedChange(event: any) {
    //this.filterChanged.emit({ status: this.selectedStatus });
  }


  // Trigger export with dynamic report name
  exportToExcel(): void {
    const reportName = 'Vehicle EquipmentReport'; // Dynamically set the report name
    this.iconButtonService.exportToExcel(this.dataList, reportName, this.tableHeaders);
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


  onFilterChanged(filters: any): void {

    this.apiService.post('reports/getSalesOrderReport', filters)
      .subscribe(
        data => {

          this.dataList = data.data?.records;

        });

  }

  async exportToPDF(): Promise<void> {
    const filters = this.filterForm.value;

    // Filter the data to include only relevant fields based on headers
    const filteredData = this.dataList.map(item => {
      const row: any = {};
      this.tableHeaders.forEach(header => {
        const keys = header.key.split('.'); // Handle nested keys
        row[header.display] = keys.reduce((acc, key) => acc && acc[key], item);
      });
      return row;
    });
    let filename: any;
    let title: any;
    if (filters.type_id == "3") {
      filename = 'FleetVehicleReport.pdf';
      title = 'Fleet Vehicle Report';
    }
    else {
      filename = 'FleetMachineEquipmentReport.pdf';
      title = 'Fleet Machine Equipment Report';
    }
    title = 'Vehicle / Equipment Details - Reports';
    filename = 'VehicleEquipmentDetailsReports.pdf';
    // Initialize jsPDF
    const doc = new jsPDF('l', 'mm', 'a4');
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

    if (filters.type_id == "3") {
      filteredData.map(row => ({
        ...row,
        purchase_date: this.formatDate(row.purchase_date), // Format the date here
      }));
    }
    else {
      filteredData.map(row => ({
        ...row,
        last_calibration_date: this.formatDate(row.last_calibration_date), // Format the date here
        installation_date: this.formatDate(row.installation_date), // Format the date here
        last_recondition_date: this.formatDate(row.last_recondition_date), // Format the date here
      }));
    }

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
}
