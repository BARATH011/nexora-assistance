import { Component, OnInit, Input } from '@angular/core';

import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindVehicleComponent } from '../vehicle/find-vehicle/find-vehicle.component';
import { FindequipmentComponent } from 'src/app/masters/machines/findequipment/findequipment.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-fleet-historydetails-reports',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './fleet-historydetails-reports.component.html',
  styleUrl: './fleet-historydetails-reports.component.scss'
})
export class FleetHistorydetailsReportsComponent {


  imageUrl: any = "../../assets/images/haima_header.png";
  type_list: any = []

  purchaseOrders: any = [];

  filters: any = {
    // search:'',
    // startDate:'2024-01-01',
    // endDate:'2024-08-08',
    // status:'All'
  };
  rowBtnConfig = [

  ];

  tableHeaders: any = [
    { key: 'jobcard_no', display: 'Job No' },
    { key: 'document_date', display: 'Date', format: 'dateFormat' },
    { key: 'fleet_no', display: 'Fleet No' },
    { key: 'category_name', display: 'Category Name' },
    { key: 'current_hrs', display: 'Current KM' },
    { key: 'complaint_name', display: 'Complaint Name' },
    { key: 'activity_names', display: 'Activity Name' },
    { key: 'work_descriptions', display: 'Work Description' },
    { key: 'item_name', display: 'Parts' },
    { key: 'quantity', display: 'Qty' },
    { key: 'technician_name', display: 'Technician ' },
    { key: 'expected_date', display: 'Job Completion Date', format: 'dateFormat' },
    //{ key: 'service_checklist_name', display: 'Service Checklist Name' },
    { key: 'remarks', display: 'Remarks' },
    // { key: 'location.name', display: 'Location' },
    // { key: 'service_type', display: 'Service Type' },
    // { key: 'driver_name', display: 'Driver Name' },



    // { key: 'total_item_cost', display: 'Total Item Cost(OMR)' },
    // { key: 'total_cashpo_cost', display: 'Total CashPO Cost(OMR)' },
    // { key: 'total_manpower_cost', display: 'Total Manpower Cost(OMR)' },
    // { key: 'total_accesories_cost', display: 'Total Accesories Cost(OMR)' },
    // { key: 'total_lubricant_cost', display: 'Total Lubricant Cost(OMR)' },
    // { key: 'total_jobcard_cost', display: 'Total JobCard  Cost(OMR)' },

  ];
  selectedStatus: string = 'All';
  current_date = new Date();
  filterForm: FormGroup;
  dataList: any = [];
  fleet_details: any;
  vehicle: any = {};
  private menuId = 2142; // The ID for this menu
  public userPermissions: any = {};
  title: string;
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;

  showFleetNo = false; // Variable to control visibility of Fleet No

  constructor(private apiService: ApiService,
    private mService: NgbModal,
    private userAccessService: UserAccessService,
    private fb: FormBuilder, private loadingService: LoadingService ) {
    let startDate = this.getStartOfMonth();

    let endDate = this.current_date.toISOString().slice(0, 10);
    this.filterForm = this.fb.group({

      search: [''],
      startDate: [startDate],
      endDate: [endDate],
      vehicle_id: [''],
      fleet_no: [''],
      type_id: ['All'],

    });
  }
  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title + "";

    this.getDropdownData();
    this.applyFilters(this.filterForm)
  }

  changeItems(item_no) {

    this.vehicle.item_no = ""
    this.filterForm.patchValue({
       type_id: "All",
      vehicle_id: "All",
      item_group_id: 'All',
      vehicle_category_id: 'All',
    });

     // Listen to type_id changes
     this.filterForm.get('type_id')?.valueChanges.subscribe(value => {
      this.showFleetNo = value !== ''; // Show Fleet No if type_id is not empty
    });


  }

  onTypeChange(): void {
    const typeIdValue = this.filterForm.get('type_id')?.value;
    this.showFleetNo = typeIdValue !== ''; // Dynamically update visibility
    console.log('Type ID changed to:', typeIdValue);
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

          this.type_list = dataList?.type_list;

        });
  }



  applyFilters(filterForm: FormGroup): void {
    const filters = filterForm.value;
    console.log(filters);

    this.loadingService.show();

    this.apiService.post('reports/vehicle-history-reports_new', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
          this.fleet_details = data.data?.fleet_details;
          console.log(this.fleet_details);

          const section = document.getElementById('reportTable');
          if (section) section.classList.remove('hide');

          this.loadingService.hide();
        },
        error => {
          console.error(error);
          this.loadingService.hide();
        }
      );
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

    this.apiService.post('reports/getSalesOrderReport', filters)
      .subscribe(
        data => {

          this.dataList = data.data?.records;

        });

  }

  async exportToPDF(): Promise<void> {
    const filters = this.filterForm.value;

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
    if (filters.type_id == "3") {
      filename = 'FleetVehicleReport.pdf';
      title = 'Fleet Vehicle Report';
    }
    else {
      filename = 'FleetMachineEquipmentReport.pdf';
      title = 'Fleet Machine Equipment Report';
    }

    filename = 'FleetJobcardDetailsReport.pdf';
    title = 'Fleet Jobcard Details - Reports';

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


    // Step 5: Add Custom HTML Table Data (Fleet Details Table)
    const fleetDetailsTable = [
      ['NAME', this.fleet_details?.vehicle_name || 'N/A'],
      ['REG NO', this.fleet_details?.registration_no || 'N/A'],
      ['FLEET NO', this.fleet_details?.fleet_no || 'N/A'],
      ['CHASSIS NO', this.fleet_details?.chassis_no || 'N/A'],
      ['MODEL', this.fleet_details?.model_no || 'N/A'],
    ];

    // Add the Fleet Details Table
    (doc as any).autoTable({
      startY: startY,
      head: [],
      body: fleetDetailsTable,
      theme: 'grid',
      styles: { fontSize: 6, overflow: 'linebreak' },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 40 },
        1: { cellWidth: 80 },
      },
    });

    // Step 6: Move StartY to below the Fleet Details Table
    const fleetDetailsEndY = (doc as any).lastAutoTable.finalY;
    startY = fleetDetailsEndY + 10;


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



  openAddModal(type: string, index: any = ''): void {
    let modalOptions: NgbModalOptions = {
      // backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };
    let modalRef: any;
    if (type == "vehicles") {
      var selectedItem = this.filterForm.get('type_id')?.value;

      // if (selectedItem.type == "" || selectedItem.type == undefined) {
      //   this.alertService.showAlert("Warning!", "Please select the Type.", "warning");
      //   return;
      // }
      if (selectedItem == 3) {
        modalRef = this.mService.open(FindVehicleComponent, modalOptions);
        modalRef.componentInstance.status_id = 'All'; //Only Active vechicles
      }
      else if (selectedItem != 3) {
        modalRef = this.mService.open(FindequipmentComponent, modalOptions);
      }
      modalRef.componentInstance.modalRef = modalRef;
      // modalRef.componentInstance.overall_amount = this.model.total;
      //modalRef.componentInstance.status_id = 'All';
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        let vehicle_id = item?.items?.id;
        this.filterForm.patchValue({
          vehicle_id: vehicle_id,
          // item_group_id: item?.item_group_id,
          //  vehicle_category_id: item?.category_id,
        });
        this.vehicle = item;


        modalRef.close();
      });
    }
  }
}
