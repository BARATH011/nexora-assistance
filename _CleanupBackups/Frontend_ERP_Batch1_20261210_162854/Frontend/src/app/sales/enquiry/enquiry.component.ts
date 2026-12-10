import { ChangeDetectorRef, Component, NgZone, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddenquiryComponent } from './addenquiry/addenquiry.component';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { TabService } from 'src/app/_services/tab.service';
import { ViewenquiryComponent } from './viewenquiry/viewenquiry.component';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { IconButtonService } from 'src/app/_services/icon-button.service';
import { ExportChoiceService } from 'src/app/_services/export-choice.service';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';

@Component({
  selector: 'sales-enquiry',

  templateUrl: './enquiry.component.html',
  styleUrl: './enquiry.component.scss'
})
export class EnquiryComponent {

  rowBtnConfig = [
    // {
    //   name: 'Edit',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.editItem(item)
    // }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'enquiry_no', display: 'Enquiry No' },
    { key: 'enquiry_date', display: 'Document Date', format: 'dateFormat' },
    { key: 'customer_code', display: 'Customer Code', format: 'iconView', onclick: (item: any) => this.viewCustomer(item) },
    { key: 'name', display: 'Name' },
    { key: 'customer_mobile', display: 'Customer Mobile No' },
    { key: 'source_name', display: 'Source' },
    { key: 'city_name', display: 'City' },
    { key: 'tele_caller_name', display: 'Tele Caller Name' },
    // { key: 'created_at', display: 'Enquiry Date', format: 'dateFormat' },
    { key: 'tele_caller_status', display: 'Tele Caller Status' },

    { key: 'tele_caller_remarks', display: 'Tele Caller Remarks' },


    { key: 'executive_name', display: 'Executive Name' },




    { key: 'status', display: 'Status' },
  ];
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;
  loading = false;
  returnUrl: string | undefined;
  dataList: any = [];
  source_list: any = [];
  loggedEmployeeId: number | null = null;
  modalRef: any;
  filter: any = {
    search_based_on: '',
    search: '',
    startDate: '',
    endDate: '',
    status: 'All',
    source: '',
    currentPage: 1,
    totalPage: 1,
    employee_id: null
  };
  current_date: any;
  //private menuId = 35; // The ID for this menu
  public userPermissions: any = {};
  public buttonConfig: any = {};
  //title: any;
  currentUser: any = {};
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private mService: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private userAccessService: UserAccessService,
    private tabService: TabService,
    private masterService: MasterdataService,
    private loadingService: LoadingService,
    private iconButtonService: IconButtonService,
    private exportChoiceService: ExportChoiceService,


  ) {
    this.currentUser = this.tabService.getUserDetails();


    if (this.currentUser && this.currentUser.emp_id) {
      this.loggedEmployeeId = this.currentUser.emp_id;
    }
    console.log("Logged Employee ID:", this.loggedEmployeeId);




  }

  ngOnInit() {
    this.configureButtons();

    let startDate = this.apiService.getPrevMonth();
    let endDate = this.apiService.getCurrentDate();

    this.filter.startDate = startDate;
    this.filter.endDate = endDate;
    this.filter.employee_id = this.loggedEmployeeId;
    //this.getAll();
    this.onFilterChanged(this.filter);

    this.masterService.getSenquiryDataList().subscribe(dataList => {
      console.log("dataList:", dataList)
      this.onFilterChanged(this.filter);

      // this.dataList = dataList;
    });
    this.apiService.get('common/getDropdownData').subscribe((data) => {
      this.source_list = data.data?.source_list;
    });
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);

    // this.title = this.userPermissions.title;
    // Configure the Add New button
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),

      };
    }
    // Configure row actions like Edit and Delete
    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig.push(
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
          disabled: (item: any) => item.status !== 'Open'
        })

    }
    if (this.userPermissions?.is_view) {
      this.rowBtnConfig.push(
        {
          name: 'View',
          class: 'btn-primary',
          onclick: (item: any) => this.viewItem(item),
        })

      this.rowBtnConfig.push({
        name: 'Download',
        class: 'btn-primary',
        onclick: (item: any) => this.downloadItem(item),
      })

    }
  }


  getAll() {
    this.loadingService.show();
    this.apiService.get('salesenquiry')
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
  addNew() {
    //this.router.navigateByUrl('sales/enquiry/add');
    this.tabService.changeMenuType("Add " + this.title, AddenquiryComponent, 'sales/enquiry/add', 0, this.menuId)
  }
  editItem(item: any) {
    //this.router.navigateByUrl('sales/enquiry/edit/' + item.id);
    this.tabService.changeMenuType("Edit " + this.title, AddenquiryComponent, 'sales/enquiry/edit/' + item.id, item.id, this.menuId)
  }

  viewItem(item: any) {

    this.modalService.viewDocument('Sales Enquiry', item.id);
  }

  viewCustomer(item: any) {

    this.modalService.viewDocument('Customer', item.customer_id);
  }

  downloadItem(item: any) {
    this.exportChoiceService.showChoice(item, 'sales_enquiry', this.tableHeaders, 'Sales Enquiry');
  }

  fixDates(data: any[]): any[] {
    return data.map(item => ({
      ...item,
      enquiry_date: item.enquiry_date ? item.enquiry_date.substring(0, 10) : ''
    }));
  }

  // onFilterChanged(filters: any): void {
  //   this.loadingService.show();
  //     const payload = {
  //   ...filters,
  //   employee_id: this.loggedEmployeeId 
  // };
  //   this.apiService.post('salesenquiry/search', payload)
  //     .subscribe(
  //       data => {
  //         this.dataList = data.data;
  //         // this.dataList = data.data.records;
  //         console.log('API Response', data);
  //         console.log('Records', data.data.records);
  //         // this.loadingService.hide();

  //       //             this.dataList = this.fixDates(this.dataList.records);
  //       //          console.log("Fixed Dates:", this.dataList);


  //       // this.loadingService.hide();



  //       },
  //       error => {
  //         console.error(error);
  //         this.loadingService.hide();
  //       }
  //     );
  // }
  onFilterChanged(filters: any): void {
    this.filter = { ...filters };
    this.loadingService.show();

    const payload = {
      ...filters,
      employee_id: this.loggedEmployeeId
    };

    console.log('FILTER PAYLOAD', payload);

    this.apiService.post('salesenquiry/search', payload)
      .subscribe({
        next: (res: any) => {

          console.log('API RESPONSE', res);
          console.log('DATA', res.data);
          console.log('RECORDS', res.data?.records);
          console.log('TOTAL PAGES', res.data?.totalPages);

          this.dataList = res.data;

          console.log('TABLE DATA', this.dataList);

          this.cdr.detectChanges();

          this.loadingService.hide();
        },
        error: (err) => {
          console.error(err);
          this.loadingService.hide();
        }
      });
  }

  downloadTemplate() {
    try {
      // Define headers exactly as per the requirement
      const headers = [
        'S.NO',
        'DATE',
        'SOURCE',
        'TELE CALLER',
        'CUSTOMER NAME',
        'CONTACT NO',
        'AREA',
        'CITY',
        'STATE',
        'STATUS',
        'TYPE OF CALL',
        'PRODUCT',
        'FORWARD',
        'BRANCH',
        'EXECUTIVE',
        'Budget',
        'NEXT FOLLOWUP DATE',
        'REMARKS',
        'RESPONSE',
        'Sales Exe Status',
        'SR VISIT',
        'VALUE',
        'ORDER NO',
        'MODEL',
        'Reason For Cancel/After Price',
        'Cold Before price / After Price',
        'Lost Compet / Online / Used Machine'
      ];

      // Create worksheet data with only headers (no sample data)
      const worksheetData: any[][] = [headers];

      // Create worksheet
      const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet(worksheetData);

      // Set column widths for better readability
      ws['!cols'] = [
        { wch: 8 },   // S.NO
        { wch: 12 },  // DATE
        { wch: 15 },  // SOURCE
        { wch: 15 },  // TELE CALLER
        { wch: 20 },  // CUSTOMER NAME
        { wch: 18 },  // CONTACT NO
        { wch: 15 },  // AREA
        { wch: 15 },  // CITY
        { wch: 15 },  // STATE
        { wch: 12 },  // STATUS
        { wch: 15 },  // TYPE OF CALL
        { wch: 20 },  // PRODUCT
        { wch: 12 },  // FORWARD
        { wch: 15 },  // BRANCH
        { wch: 15 },  // EXECUTIVE
        { wch: 12 },  // Budget
        { wch: 18 },  // NEXT FOLLOWUP DATE
        { wch: 40 },  // REMARKS
        { wch: 12 },  // RESPONSE
        { wch: 20 },  // Sales Exe Status
        { wch: 12 },  // SR VISIT
        { wch: 12 },  // VALUE
        { wch: 15 },  // ORDER NO
        { wch: 15 },  // MODEL
        { wch: 25 },  // Reason For Cancel/After Price
        { wch: 25 },  // Cold Before price / After Price
        { wch: 25 }   // Lost Compet / Online / Used Machine
      ];

      // Create workbook
      const wb: XLSX.WorkBook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sales_Enquiry_Template');

      // Download the file
      const fileName = `sales_enquiry_template_${format(new Date(), 'yyyyMMdd_HHmmss')}.xlsx`;
      XLSX.writeFile(wb, fileName);

      this.toastr.success('Template downloaded successfully', 'Success');

    } catch (error) {
      console.error('Error downloading template:', error);
      this.toastr.error('Failed to download template', 'Error');
    }
  }

  /**
   * Upload Excel File
   */
  uploadExcel() {
    // Create file input element
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.xlsx, .xls, .csv';

    fileInput.onchange = (event: any) => {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e: any) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet);

        // Process the Excel data
        this.processExcelData(jsonData);
      };
      reader.readAsArrayBuffer(file);
    };

    fileInput.click();
  }

  /**
 * Process uploaded Excel data
 */
  processExcelData(excelData: any[]) {
    if (!excelData || excelData.length === 0) {
      this.toastr.warning('No data found in Excel file', 'Warning');
      return;
    }

    this.loadingService.show();

    try {
      // First, log the actual keys from Excel to debug
      if (excelData.length > 0) {
        console.log('Excel Headers:', Object.keys(excelData[0]));
        console.log('First row sample:', excelData[0]);
      }

      // Transform Excel data to match API format
      const processedData = excelData.map((row, index) => {
        // Helper function to get value by matching key (case insensitive, trim spaces)
        const getValue = (possibleKeys: string[]) => {
          for (const key of possibleKeys) {
            // Try exact match
            if (row[key] !== undefined && row[key] !== null && row[key] !== '') {
              return row[key];
            }
            // Try case insensitive match
            for (const actualKey of Object.keys(row)) {
              if (actualKey.toLowerCase().trim() === key.toLowerCase().trim()) {
                return row[actualKey];
              }
            }
          }
          return '';
        };

        // Parse S.NO if needed (not used in your model)
        const sno = getValue(['S.NO', 'S NO', 'SNO', 'S_NO']);

        // Parse DATE
        let dateValue = getValue(['DATE', 'Date', 'date']);
        let enquiryDate = '';
        if (dateValue) {
          enquiryDate = this.parseExcelDate(dateValue);
        }

        // Parse NEXT FOLLOWUP DATE
        let nextFollowupValue = getValue(['NEXT FOLLOWUP DATE', 'NEXT_FOLLOWUP_DATE', 'Next Followup Date']);
        let nextFollowupDate = '';
        if (nextFollowupValue) {
          nextFollowupDate = this.parseExcelDate(nextFollowupValue);
        }

        return {
          source: getValue(['SOURCE', 'Source', 'source']),
          tele_caller: getValue(['TELE CALLER', 'TELE_CALLER', 'Tele Caller', 'tele_caller']),
          customer_name: getValue(['CUSTOMER NAME', 'CUSTOMER_NAME', 'Customer Name', 'name']),
          contact_no: getValue(['CONTACT NO', 'CONTACT_NO', 'Contact No', 'contact_no']),
          area: getValue(['AREA', 'Area', 'area']),
          city: getValue(['CITY', 'City', 'city']),
          state: getValue(['STATE', 'State', 'state']),
          status: getValue(['STATUS', 'Status', 'status']) || 'Open',
          type_of_call: getValue(['TYPE OF CALL', 'TYPE_OF_CALL', 'Type of Call', 'type_of_call']),
          product: getValue(['PRODUCT', 'Product', 'product']),
          forward: getValue(['FORWARD', 'Forward', 'forward']),
          branch: getValue(['BRANCH', 'Branch', 'branch']),
          executive: getValue(['EXECUTIVE', 'Executive', 'executive']),
          budget: parseFloat(getValue(['Budget', 'BUDGET', 'budget'])?.toString().replace('K', '000').replace('k', '000') || '0') || 0,
          next_followup_date: nextFollowupDate,
          remarks: getValue(['REMARKS', 'Remarks', 'remarks']),
          response: getValue(['RESPONSE', 'Response', 'response']),
          sales_exe_status: getValue(['Sales Exe Status', 'SALES_EXE_STATUS', 'sales_exe_status']),
          sr_visit: getValue(['SR VISIT', 'SR_VISIT', 'Sr Visit', 'sr_visit']),
          value: parseFloat(getValue(['VALUE', 'Value', 'value'])?.toString().replace(/[^0-9.-]/g, '') || '0') || 0,
          order_no: getValue(['ORDER NO', 'ORDER_NO', 'Order No', 'order_no']),
          model_no: getValue(['MODEL', 'Model', 'model']),
          reason_for_cancel: getValue(['Reason For Cancel/After Price', 'REASON_FOR_CANCEL', 'reason_for_cancel']),
          cold_before_price: getValue(['Cold Before price / After Price', 'COLD_BEFORE_PRICE', 'cold_before_price']),
          lost_compet_price: getValue(['Lost Compet / Online / Used Machine', 'LOST_COMPET_PRICE', 'lost_compet_price']),
          enquiry_date: enquiryDate,
          sales_type: 'Trading',
          currency_type: 'BP Currency',
        };
      });

      console.log('Processed data sample:', processedData);

      // Validate required fields
      const invalidRows = processedData.filter(item => !item.customer_name && !item.contact_no);
      if (invalidRows.length > 0) {
        this.toastr.warning(`${invalidRows.length} rows missing required fields (Customer Name or Contact No)`, 'Warning');
      }

      // Send to API for bulk import
      this.apiService.post('salesenquiry/excelupload', { data: processedData })
        .subscribe({
          next: (response: any) => {
            this.loadingService.hide();
            if (response.status === 'success') {
              this.toastr.success(response.message || `${processedData.length} records uploaded successfully`, 'Success');
              // Refresh the list
              this.onFilterChanged(this.filter);
            } else {
              this.toastr.error(response.message || 'Failed to upload data', 'Error');
            }
          },
          error: (error) => {
            this.loadingService.hide();
            console.error('Upload error:', error);
            this.toastr.error(error.error?.message || 'Error uploading data', 'Error');
          }
        });

    } catch (error: any) {
      this.loadingService.hide();
      console.error('Error processing Excel:', error);
      this.toastr.error(error.message || 'Error processing Excel file', 'Error');
    }
  }

  /**
   * Parse Excel date to YYYY-MM-DD format
   */
  // parseExcelDate(dateValue: any): string {
  //   if (!dateValue) return '';

  //   try {
  //     // If it's a number (Excel serial date)
  //     if (typeof dateValue === 'number') {
  //       const date = new Date((dateValue - 25569) * 86400 * 1000);
  //       if (!isNaN(date.getTime())) {
  //         return format(date, 'yyyy-MM-dd');
  //       }
  //     }

  //     // If it's a string
  //     if (typeof dateValue === 'string') {
  //       // Try to parse as date string
  //       let date = new Date(dateValue);
  //       if (!isNaN(date.getTime())) {
  //         return format(date, 'yyyy-MM-dd');
  //       }

  //       // Handle dd.mm.yyyy format
  //       const parts = dateValue.split('.');
  //       if (parts.length === 3) {
  //         const day = parseInt(parts[0]);
  //         const month = parseInt(parts[1]);
  //         const year = parseInt(parts[2]);
  //         if (!isNaN(day) && !isNaN(month) && !isNaN(year) && year > 1900) {
  //           return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
  //         }
  //       }

  //       // Handle dd/mm/yyyy format
  //       const slashParts = dateValue.split('/');
  //       if (slashParts.length === 3) {
  //         const day = parseInt(slashParts[0]);
  //         const month = parseInt(slashParts[1]);
  //         const year = parseInt(slashParts[2]);
  //         if (!isNaN(day) && !isNaN(month) && !isNaN(year) && year > 1900) {
  //           return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
  //         }
  //       }

  //       // Handle dd-mm-yyyy format
  //       const dashParts = dateValue.split('-');
  //       if (dashParts.length === 3) {
  //         const day = parseInt(dashParts[0]);
  //         const month = parseInt(dashParts[1]);
  //         const year = parseInt(dashParts[2]);
  //         if (!isNaN(day) && !isNaN(month) && !isNaN(year) && year > 1900) {
  //           return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
  //         }
  //       }
  //     }
  //   } catch (e) {
  //     console.error('Date parsing error:', e);
  //   }

  //   return '';
  // }

  parseExcelDate(dateValue: any): string {
    if (!dateValue) return '';

    try {
      // Excel serial number
      if (typeof dateValue === 'number') {
        const date = new Date((dateValue - 25569) * 86400 * 1000);
        if (!isNaN(date.getTime())) return format(date, 'yyyy-MM-dd');
      }

      const str = String(dateValue).trim();
      if (!str) return '';


      if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);

      const dotMatch = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
      if (dotMatch) {
        const [, d, m, y] = dotMatch;
        return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
      }

      // DD/MM/YYYY
      const slashMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      if (slashMatch) {
        const [, d, m, y] = slashMatch;
        return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
      }

      // DD-MM-YYYY
      const dashMatch = str.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
      if (dashMatch) {
        const [, d, m, y] = dashMatch;
        return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
      }

    } catch (e) {
      console.error('Date parsing error:', dateValue, e);
    }

    return '';
  }
}
