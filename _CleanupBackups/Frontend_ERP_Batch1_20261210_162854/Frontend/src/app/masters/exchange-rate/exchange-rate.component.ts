
import { ChangeDetectorRef, Component, Input, NgZone } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { UserAccessService } from 'src/app/_services/user-access.service';
import { LoadingService } from 'src/app/_services/loading.service';
import { AddexchangeRateComponent } from './addexchange-rate/addexchange-rate/addexchange-rate.component';
import { format, parse } from 'date-fns';

@Component({
  selector: 'app-exchange-rate',
  templateUrl: './exchange-rate.component.html',
  styleUrl: './exchange-rate.component.scss'
})

export class ExchangeRateComponent {
  rowBtnConfig = [];
  
  // Main data list for display (used in template)
  dataList: any = [];
  
  // Original data list (unfiltered)
  originalDataList: any = [];
  
  // Filtered data list
  filteredDataList: any = [];
  
  // Paginated data list
  paginatedDataList: any = [];
  
  // Filter object with pagination
  filter: any = {
    startDate: '',
    endDate: '',
    currentPage: 1,
    totalPage: 1,
    itemsPerPage: 10,
    totalItems: 0
  };

  // Temporary filter values
  tempFilter: any = {
    startDate: '',
    endDate: ''
  };

  tableHeaders = [
    { key: 'sno', display: 'S.NO' },
    { key: 'month', display: 'Date', format: 'dateFormat' },
    { key: 'action', display: 'Action' }
  ];

  loading = false;
  returnUrl: string | undefined;
  modalRef: any;
  public userPermissions: any = {};
  public buttonConfig: any = {};
  
  // Store original raw data with created_at
  rawDataWithDates: any[] = [];

  itemsPerPageOptions = [10, 25, 50, 100];
  
  @Input() state: any;
  @Input('itemId') itemId!: number;
  @Input('tabId') tabId!: number;
  @Input('tabFlg') tabFlg!: number;
  @Input('title') title!: string;
  @Input('menuId') menuId!: number;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    private userAccessService: UserAccessService,
    private loadingService: LoadingService
  ) { }

  ngOnInit() {
    console.log(this.menuId);
    
    // Set default dates - current month range
    this.setDefaultDateRange();

    // Configure button visibility based on user permissions
    this.configureButtons();

    this.getAll();

    this.masterService.getExchangerateDataList().subscribe(dataList => {
      this.dataList = dataList;
    });
  }

  // Set default date range (current month)
  setDefaultDateRange() {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    
    this.filter.startDate = this.formatDateForInput(firstDay);
    this.filter.endDate = this.formatDateForInput(today);
    
    // Initialize temp filter with same values
    this.tempFilter.startDate = this.filter.startDate;
    this.tempFilter.endDate = this.filter.endDate;
  }

  // Format date for input type="date"
  formatDateForInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  configureButtons() {
    this.userPermissions = this.userAccessService.getPermissionForMenu(this.menuId);
    this.title = this.userPermissions.title;
    
    if (this.userPermissions?.is_addnew) {
      this.buttonConfig = {
        name: 'Add New',
        onclickevent: () => this.addNew(),
      };
    }

    if (this.userPermissions?.is_edit) {
      this.rowBtnConfig = [
        {
          name: 'Edit',
          class: 'btn-primary',
          onclick: (item: any) => this.editItem(item),
        }
      ];
    }
  }

  // Apply filter method
  applyFilter(): void {
    this.loadingService.show();
    
    // Copy temp filter values to actual filter
    this.filter.startDate = this.tempFilter.startDate;
    this.filter.endDate = this.tempFilter.endDate;
    
    // Reset to first page when applying filter
    this.filter.currentPage = 1;
    
    // Validate dates
    if (this.filter.startDate && this.filter.endDate) {
      const start = new Date(this.filter.startDate);
      const end = new Date(this.filter.endDate);
      
      if (start > end) {
        this.toastr.error('Start date cannot be greater than end date');
        this.loadingService.hide();
        return;
      }
    }
    
    // If both dates are empty, show all data
    if (!this.filter.startDate && !this.filter.endDate) {
      this.filteredDataList = [...this.originalDataList];
      this.updatePagination();
      this.loadingService.hide();
      this.toastr.info('Showing all records');
      return;
    }

    // Apply date filtering
    this.applyDateFilter();
    this.loadingService.hide();
  }

  // Apply date filter on raw data
  applyDateFilter(): void {
    let filteredRaw = [...this.rawDataWithDates];
    
    // Filter by date range
    if (this.filter.startDate) {
      const start = new Date(this.filter.startDate);
      start.setHours(0, 0, 0, 0);
      
      filteredRaw = filteredRaw.filter(item => {
        if (item.created_at) {
          const itemDate = new Date(item.created_at);
          return itemDate >= start;
        }
        return false;
      });
    }
    
    if (this.filter.endDate) {
      const end = new Date(this.filter.endDate);
      end.setHours(23, 59, 59, 999);
      
      filteredRaw = filteredRaw.filter(item => {
        if (item.created_at) {
          const itemDate = new Date(item.created_at);
          return itemDate <= end;
        }
        return false;
      });
    }
    
    // Process the filtered raw data to grouped format
    this.filteredDataList = this.processRawData(filteredRaw);
    this.dataList = this.filteredDataList;
    
    // Update pagination
    this.updatePagination();
    
    // Show message based on results
    if (this.filteredDataList.length === 0) {
      this.toastr.warning('No records found for the selected date range');
    } else {
      this.toastr.success(`Found ${this.filteredDataList.length} records`);
    }
  }

  // Clear filter method
  clearFilter(): void {
    // Reset date filters
    this.filter.startDate = '';
    this.filter.endDate = '';
    this.tempFilter.startDate = '';
    this.tempFilter.endDate = '';
    this.filter.currentPage = 1;
    
    // Reset to original data
    this.filteredDataList = [...this.originalDataList];
    this.dataList = this.filteredDataList;
    
    // Update pagination
    this.updatePagination();
    
    // Show toast message
    this.toastr.info('Filter cleared');
  }

  // Update pagination
  updatePagination(): void {
    this.filter.totalItems = this.filteredDataList.length;
    this.filter.totalPage = Math.ceil(this.filter.totalItems / this.filter.itemsPerPage);
    
    // Ensure current page is within bounds
    if (this.filter.currentPage > this.filter.totalPage && this.filter.totalPage > 0) {
      this.filter.currentPage = this.filter.totalPage;
    }
    
    if (this.filter.totalPage === 0) {
      this.filter.currentPage = 1;
    }
    
    this.paginateData();
  }

  // Paginate data
  paginateData(): void {
    const startIndex = (this.filter.currentPage - 1) * this.filter.itemsPerPage;
    const endIndex = Math.min(startIndex + this.filter.itemsPerPage, this.filteredDataList.length);
    
    this.paginatedDataList = this.filteredDataList.slice(startIndex, endIndex);
  }

  // Handle page change
  onPageChange(page: number): void {
    if (page < 1 || page > this.filter.totalPage) {
      return;
    }
    
    this.filter.currentPage = page;
    this.paginateData();
    this.cdr.detectChanges();
  }

  nextPage(): void {
  this.onPageChange(this.filter.currentPage + 1);
}

prevPage(): void {
  this.onPageChange(this.filter.currentPage - 1);
}

firstPage(): void {
  this.onPageChange(1);
}

lastPage(): void {
  this.onPageChange(this.filter.totalPage);
}

changePageSize(event: any): void {
  this.filter.itemsPerPage = parseInt(event.target.value, 10);
  this.filter.currentPage = 1;
  this.updatePagination();
}

  // Get page numbers for pagination
  getPageNumbers(): number[] {
    const totalPages = this.filter.totalPage;
    const currentPage = this.filter.currentPage;
    const pageNumbers: number[] = [];
    
    if (totalPages <= 7) {
      // Show all pages
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
      }
    } else {
      // Show pages with ellipsis
      if (currentPage <= 4) {
        for (let i = 1; i <= 5; i++) {
          pageNumbers.push(i);
        }
        pageNumbers.push(-1); // Ellipsis
        pageNumbers.push(totalPages);
      } else if (currentPage >= totalPages - 3) {
        pageNumbers.push(1);
        pageNumbers.push(-1); // Ellipsis
        for (let i = totalPages - 4; i <= totalPages; i++) {
          pageNumbers.push(i);
        }
      } else {
        pageNumbers.push(1);
        pageNumbers.push(-1); // Ellipsis
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pageNumbers.push(i);
        }
        pageNumbers.push(-1); // Ellipsis
        pageNumbers.push(totalPages);
      }
    }
    
    return pageNumbers;
  }

  getAll() {
    this.loading = true;
    this.loadingService.show();

    this.apiService.get('exchangerate').subscribe(
      res => {
        const rawData = res.data || [];
        
        // Store raw data with dates for filtering
        this.rawDataWithDates = rawData;
        
        // Process data for display
        this.originalDataList = this.processRawData(rawData);
        this.filteredDataList = [...this.originalDataList];
        this.dataList = this.filteredDataList;
        
        // Initialize pagination
        this.updatePagination();
        
        // Apply default date filter if dates are set
        if (this.filter.startDate && this.filter.endDate) {
          this.applyDateFilter();
        }
        
        this.loading = false;
        this.loadingService.hide();
        this.cdr.detectChanges();
      },
      error => {
        this.loading = false;
        this.loadingService.hide();
        console.error('Error fetching Exchange Rate:', error);
        this.toastr.error('Failed to load exchange rate data');
      }
    );
  }

  processRawData(rawData: any[]): any[] {
    // Filter out records where name is null (no currency name)
    const validData = rawData.filter(item => item.name !== null && item.name !== undefined && item.name !== '');
    
    const grouped: any = {};

    validData.forEach((row: any) => {
      let dateKey;
      try {
        const date = new Date(row.created_at);
        dateKey = format(date, 'd-MMM-yy');
      } catch (e) {
        dateKey = format(new Date(), 'd-MMM-yy');
      }
      
      if (!grouped[dateKey]) {
        grouped[dateKey] = { 
          month: dateKey, 
          id: row.id,
          created_at: row.created_at
        };
      }
      
      // Use the currency name as the key (now guaranteed to have a name)
      grouped[dateKey][row.name] = row.exchange_rate;
    });

    // Build dynamic headers from actual currency names
    const allKeys = new Set<string>();
    Object.values(grouped).forEach((group: any) => {
      Object.keys(group).forEach(key => {
        if (key !== 'month' && key !== 'id' && key !== 'created_at') {
          allKeys.add(key);
        }
      });
    });

    const headers = [
      { key: 'sno', display: 'S.NO' },
      { key: 'month', display: 'Date', format: 'dateFormat' }
    ];
    
    // Add currency headers (now only valid currency names)
    allKeys.forEach(key => {
      headers.push({ key: key, display: key, format: 'numberFormat' });
    });
    
    headers.push({ key: 'action', display: 'Action' });
    
    this.tableHeaders = headers;

    return Object.values(grouped);
  }

  formatDate(dateString: string): string {
    try {
      return format(new Date(dateString), 'd-MMM-yy');
    } catch (e) {
      return dateString;
    }
  }

  addNew() {
    this.modalRef = this.modalService.showStaticModal('lg', 'Add Item', AddexchangeRateComponent);
    this.modalRef.result?.then((res: any) => {
      if (res) {
        console.log('Modal closed with success, reloading...');
        this.getAll();
      }
    }).catch(() => {});
  }

  editItem(row: any) {
    const parsedDate = this.formatMonthToDate(row.month);
    this.modalRef = this.modalService.showStaticModal('md', 'Edit Item', AddexchangeRateComponent);
    this.modalRef.componentInstance.itemId = { ...row, created_at: parsedDate };

    this.modalRef.result?.then((res: any) => {
      if (res) {
        console.log('Modal closed after edit, reloading...');
        this.getAll();
      }
    }).catch(() => {});
  }

  formatMonthToDate(monthStr: string): string {
    if (!monthStr) return '';
    const parts = monthStr.split('-');
    if (parts.length !== 3) return '';
    const day = parts[0].padStart(2, '0');
    const mon = parts[1];
    const year = "20" + parts[2];
    const months: any = {
      Jan: '01', Feb: '02', Mar: '03', Apr: '04',
      May: '05', Jun: '06', Jul: '07', Aug: '08',
      Sep: '09', Oct: '10', Nov: '11', Dec: '12'
    };
    const month = months[mon] || '01';
    return `${year}-${month}-${day}`;
  }

  ngOnDestroy(): void {
    // Cleanup if needed
  }
}