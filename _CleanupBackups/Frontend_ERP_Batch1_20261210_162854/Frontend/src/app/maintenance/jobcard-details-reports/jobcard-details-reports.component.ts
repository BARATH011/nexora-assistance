import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { FormBuilder, FormGroup } from '@angular/forms';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { FindVehicleComponent } from '../vehicle/find-vehicle/find-vehicle.component';
import { FindequipmentComponent } from 'src/app/masters/machines/findequipment/findequipment.component';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { ModalService } from 'src/app/_services/modal.service';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-jobcard-details-reports',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './jobcard-details-reports.component.html',
  styleUrl: './jobcard-details-reports.component.scss'
})
export class JobcardDetailsReportsComponent {

  imageUrl: any = "../../assets/images/haima_header.png";
  type_list: any = []
  formtype_list = ['Maintenance', 'Jobcard']
  purchaseOrders: any = [];
  // purchaseOrders: PurchaseOrder[] = [
  //   {
  //     poNumber: 'PO001',
  //     date: '2024-06-27',
  //     supplier: 'Supplier A',
  //     itemDescription: 'Item X',
  //     quantity: 100,
  //     unitPrice: 10.00,
  //     totalAmount: 1000.00,
  //     status: 'Approved',
  //     expectedDeliveryDate: '2024-07-01',
  //     deliveryStatus: 'Pending',
  //     remarks: 'Urgent delivery'
  //   },
  //   {
  //     poNumber: 'PO002',
  //     date: '2024-06-28',
  //     supplier: 'Supplier B',
  //     itemDescription: 'Item Y',
  //     quantity: 50,
  //     unitPrice: 20.00,
  //     totalAmount: 1000.00,
  //     status: 'Shipped',
  //     expectedDeliveryDate: '2024-07-05',
  //     deliveryStatus: 'In Transit',
  //     remarks: 'Special discount'
  //   }
  // ];
  filters: any = {
    // search:'',
    // startDate:'2024-01-01',
    // endDate:'2024-08-08',
    // status:'All'
    type: 'Maintenance',
  };
  rowBtnConfig = [

  ];

  tableHeaders: any = [
    { key: 'jobcard_no', display: 'Job No' , format: 'view', onclick: (item: any) => this.viewDocument(item) },
    { key: 'document_date', display: 'Date', format: 'dateFormat' },
    { key: 'fleet_no', display: 'Fleet No' },
    { key: 'registration_no', display: 'Reg No' },
    { key: 'category_name', display: 'Category Name' },
    { key: 'service_checklist_name', display: 'Service Checklist Name' },
    { key: 'complaint_name', display: 'Complaint Name' },
    { key: 'activity_names', display: 'Activity Name' },
    { key: 'work_descriptions', display: 'Work Description' },
    { key: 'current_hrs', display: 'Current KM' },


    { key: 'item_name', display: 'Parts' },
    { key: 'quantity', display: 'Qty' },
    { key: 'unit_price', display: 'Rate' },
    { key: 'total', display: 'Gross' },
    { key: 'activity_status', display: 'Work Status' },
    { key: 'technician_name', display: 'Technician Name' },
    { key: 'remarks', display: 'Remarks' },
    // { key: 'expected_date', display: 'Job Completion Date', format: 'dateFormat' },
    { key: 'jobcard_status', display: 'Job Card Status' },


  ];
  selectedStatus: string = 'All';
  current_date = new Date();
  filterForm: FormGroup;
  dataList: any = [];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  vehicle: any;
  private menuId = 2167; // The ID for this menu
  public userPermissions: any = {};
  title: string;
  constructor(  private loadingService: LoadingService, private apiService: ApiService,
    private mService: NgbModal,
    private userAccessService: UserAccessService,
    private modalService: ModalService,
    private fb: FormBuilder) {
    let startDate = this.getStartOfMonth();

    let endDate = this.current_date.toISOString().slice(0, 10);
    this.filterForm = this.fb.group({

      search: [''],
      startDate: [startDate],
      endDate: [endDate],
      vehicle_id: ['All'],
      type: ['Maintenance'],
      type_id: [3],
      status: ['All']
    });
  }
  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title + "";

    this.getDropdownData();
    this.applyFilters(this.filterForm)
  }

  getStartOfMonth(): string {
    let currentDate = new Date();
    let startOfMonthDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1, currentDate.getHours()).toISOString();

    return startOfMonthDate.slice(0, 10);
  }

  changeItems(item_no) {

    this.vehicle.item_no = ""
    this.filterForm.patchValue({
      vehicle_id: "All",

    });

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
    
    this.loadingService.show(); 
    this.apiService.post('reports/jobcard-details-reports', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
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
    this.saveAsExcelFile(excelBuffer, this.title);
  }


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
     
    filename = this.title + '.pdf';
    title = this.title ;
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

  
  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short', // Abbreviated month name (e.g., "Dec")
      day: '2-digit',
    };
    return date.toLocaleDateString('en-US', options); // Customize the locale and options as needed
  }

  viewDocument(item: any) {

    this.modalService.viewDocument('Job Card', item.id);
  }
}
