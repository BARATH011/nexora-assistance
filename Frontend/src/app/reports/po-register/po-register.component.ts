import { Component, OnInit, Input } from '@angular/core';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
import { ApiService } from 'src/app/_services/api.service';
import { format } from 'date-fns';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { FindpartnerComponent } from 'src/app/masters/businesspartner/findpartner/findpartner.component';
import { FinditemComponent } from 'src/app/masters/items/finditem/finditem.component';
import { LoadingService } from 'src/app/_services/loading.service';
import { ModalService } from 'src/app/_services/modal.service';


import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

interface PurchaseOrder {
  poNumber: string;
  date: string;
  supplier: string;
  itemDescription: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  status: string;
  expectedDeliveryDate: string;
  deliveryStatus: string;
  remarks: string;
}


@Component({
  selector: 'app-po-register',

  templateUrl: './po-register.component.html',
  styleUrl: './po-register.component.scss'
})

export class PoRegisterComponent implements OnInit {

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

  monthyear: any = '';
  options = {  is_grandTotal :true  };
  isLoading: boolean = false;
  model: any = {
    search: '',
    startDate: '2024-01-01',
    endDate: '2024-08-08',
    status: 'All',
    supplier_id:'All',
    item_id:'All',
     type: 'All', 
    location_id : 'All',
    project_id :'All'
  };

  rowBtnConfig = [

  ];

  tableHeaders = [
    // {key:'id', display:'#'},
    { key: 'company', display: 'Company' },
    { key: 'lpo_no', display: 'PO Number', format: 'view', onclick: (item: any) => this.viewDocument(item) },
    { key: 'lpo_date', display: 'Date', format: 'dateFormat' },
    { key: 'supplier_code', display: 'Supplier Code' },
    { key: 'supplier_name', display: 'Supplier Name' },
    { key: 'item_no', display: 'Item No'    },
    { key: 'item_name', display: 'Item Name' },
    { key: 'quantity', display: 'Quantity', format: 'indianCurrency', decimalPlaces: 0 },
    { key: 'unit_price', display: 'Unit Price', format: 'indianCurrency' },
    { key: 'tax_rate', display: 'VAT %' },
    { key: 'tax_amount', display: 'VAT Amount', format: 'indianCurrency' },
    { key: 'total', display: 'Total Amount', format: 'indianCurrency' },

   // { key: 'expectedDeliveryDate', display: 'Expected Delivery Date', format:'dateFormat' },
   // { key: 'remarks', display: 'Remarks' },
    { key: 'payment_term_name', display: 'Payment Term' },
    { key: 'project_name', display: 'Project' },
    { key: 'narration', display: 'Comments' },
   // { key: 'location_name', display: 'Location' },
   // { key: 'warehouse_name', display: 'Warehouse' },
    { key: 'status', display: 'Status' },

  ];
  dataList: any = [];
  
  // private menuId = 54; // The ID for this menu
    @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  public userPermissions: any = {};
  enableFlg: any = 0
  // title: string;
  typeList = [
  { value: 'All', label: 'All' },
  { value: 'Trading', label: 'Trading' },
  { value: 'Service', label: 'Service' },
  { value: 'Internal Purchase', label: 'Internal Purchase' }
];
  items: any = {item_no:''};
  supplier: any = { code:''};
  location_list: any = [];
  warehouse_list: any = [];
  branch_list: any = [];
  dateError: string = '';
  current_date = new Date();
  project_list: any;
  constructor(private apiService: ApiService,
    private mService: NgbModal,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService,
    private modalService: ModalService,
  ) { }

  ngOnInit(): void {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title + "";
    console.log("this.title ", this.title );
    
    this.getDropdownData();
    //this.getSummary(this.filters)
    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();

    //let startDate = this.current_date.toISOString().slice(0, 10);
    this.model.startDate = startDate;
    this.model.endDate = endDate;



    const currentDate = new Date();
    const currentYear = currentDate.getFullYear(); // Get the current year
    const startYear = 2020; // Set the start year

    // Populate the year list from startYear to currentYear
    for (let year = startYear; year <= currentYear; year++) {
      this.yearList.push(year);
    }
    this.model.year = currentYear;
    const year = new Intl.DateTimeFormat('en-US', { year: '2-digit' }).format(new Date());

    // this.tableHeaders = [
    //   // {key:'id', display:'#'},
    //   { key: 'Location', display: 'Location' },
    //   { key: 'Total Amount', display: 'Total Amount', format:'number' },
    //   //
    // ];

    this.model.month = (new Date().getMonth()) + 1;

    const current_Month = this.monthList.find(item => item.id === currentDate.getMonth() + 1);
    console.log("current_Month:", current_Month);

    const currentMonth = current_Month ? current_Month.name : null;

    // Format as "Jan'25"
    this.monthyear = `${currentMonth}'${year}`;

  }

  clearSupplier(): void {
    this.supplier = null;
    this.model.supplier_id = 'All';
  }

  clearItems(): void {
    this.items = null;
    this.model.item_id = 'All';
  }

  resetFilters(): void {
    this.model.startDate = this.apiService.getPrevMonth();
    this.model.endDate = this.apiService.getCurrentDate();
    this.model.supplier_id = 'All';
    this.model.item_id = 'All';
    this.model.type = 'All';
    this.model.project_id = 'All';
    this.supplier = null;
    this.items = null;
    this.dateError = '';
    this.applyFilters();
  }

  applyFilters(): void {
    this.enableFlg = 1;
    this.getSummary(this.model);
  }

  changeItems(item_no) {

    this.items.item_no = ""

    this.model.item_id = "All"


  }

  changeSupplier(item_no) {

    this.supplier.code = ""

    this.model.supplier_id = "All"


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

  getDropdownData() {
    this.loadingService.show();

    this.apiService.get('common/getDropdownData')
      .subscribe(
        data => {
          var dataList = data.data;
          this.location_list = dataList?.location_list;
          this.warehouse_list = dataList?.warehouse_list;
          this.branch_list = dataList?.branch_list;
          this.project_list = dataList?.project_list;
        },
        error => {
          console.error('Error fetching dropdown data:', error);
        },
        () => {
          this.loadingService.hide();
        }
      );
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
        this.saveAsExcelFile(excelBuffer, 'PurchaseOrderRegister');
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
    grossAmountTotal += item.quantity || 0;
    vatTotal += item.tax_amount || 0;
    netAmountTotal += item.total || 0;
  });

  filteredData = filteredData.map(row => ({
    ...row,
    'Date': this.formatDate(row['Date']),
    'Job Completion Date': this.formatDate(row['Job Completion Date']),
  }));

  let filename: any;
  let title: any;

  filename = 'PORegister' + this.model.startDate + '.pdf';
  title = 'PO Register (' + this.formatDate(this.model.startDate) + ' -  ' + this.formatDate(this.model.endDate) + ') - Reports';

  const doc = new jsPDF('l', 'mm', 'a4');
  const imageUrl = 'assets/images/haima_header.png';

  const headerImage = await this.fetchBase64(imageUrl);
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
    } else if (header.key === 'quantity' || header.display === 'Quantity') {
      totalRow.push(grossAmountTotal.toFixed(3));
    } else if (header.key === 'tax_amount' || header.display === 'VAT Amount') {
      totalRow.push(vatTotal.toFixed(3));
    } else if (header.key === 'total' || header.display === 'Total Amount') {
      totalRow.push(netAmountTotal.toFixed(3));
    } else {
      totalRow.push(''); 
    }
  });

  
  tableRows.push(totalRow);

  const columnStyles = {};
  for (let i = 0; i < tableColumns.length; i++) {
    columnStyles[i] = { cellWidth: 'wrap' };
  }


  (doc as any).autoTable({
    head: [tableColumns],
    body: tableRows,
    startY: startY,
    styles: { fontSize: 5, overflow: 'linebreak' },
    columnStyles: columnStyles,
    theme: 'grid',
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


    //   filename = 'PORegister' +  this.model.startDate + '.pdf';
    //   title = 'PO Register (' +  this.formatDate(this.model.startDate) + ' -  ' +  this.formatDate(this.model.endDate) + ') - Reports';

    //   // Initialize jsPDF
    //   const doc = new jsPDF('l', 'mm', 'a4');
    //   const imageUrl = 'assets/images/haima_header.png';
    //   // Add Header Image
    //   const headerImage = await this.fetchBase64(imageUrl);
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




  // exportToExcel(): void {
  //   const worksheet: XLSX.WorkSheet = XLSX.utils.json_to_sheet(this.dataList);
  //   const workbook: XLSX.WorkBook = { Sheets: { 'data': worksheet }, SheetNames: ['data'] };
  //   const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  //   this.saveAsExcelFile(excelBuffer, 'PurchaseOrderRegister');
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

  getSummary(filters: any): void {
    this.loadingService.show();

    this.apiService.post('reports/getPurhcaseOrderReport', filters)
      .subscribe(
        data => {
          this.dataList = data.data;
        },
        error => {
          console.error('Error fetching data:', error);
        },
        () => {
          this.loadingService.hide();
        }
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
    else if (type == "items") {
      modalRef = this.mService.open(FinditemComponent, modalOptions);
      modalRef.componentInstance.item_listed = 3; //purchase item
      modalRef.componentInstance.selectedWarehouse.subscribe((item: any) => {
        let item_id = item.id;
        this.model.item_id = item_id
        this.items = item;


        modalRef.close();
      });
    }
  }

  viewDocument(item: any) {

    this.modalService.viewDocument('Purchase Orders', item.id);
  }
}
