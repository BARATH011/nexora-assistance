import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-find-install-req',
  templateUrl: './find-install-req.component.html',
  styleUrls: ['./find-install-req.component.scss']
})
export class FindInstallReqComponent {

  // Table headers configuration
  tableHeaders = [
    { key: 'request_no', display: 'Request No' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'installation_address', display: 'Installation Address' },
    { key: 'sales_order_no', display: 'SO No' },
    { key: 'priority', display: 'Priority' },
    { key: 'required_installation_date', display: 'Req. Install Date', format: 'dateFormat' },
    { key: 'request_date', display: 'Request Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' }
  ];

  // Button configuration for single selection mode
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseInstallReq(item)
    }
  ];

  loading = false;
  title: any = "Find Installation Request";
  returnUrl: string | undefined;
  btnName = "Choose";

  model: any = {};
  // selectedItems: any[] = [];

  // Input parameters
  @Input() customer_id: any; // Keep this for filtering by customer
  @Input() method: any = "InstallReq";
  @Input() selection_type: any = "multipleSelect";
  @Input() sales_order_id: any = '';
  @Input() status: string = 'Open'; // Default to Open requests
  @Input() exclude_ids: any[] = []; // Array of IDs to exclude (already selected)
  
  // Output emitter
  @Output() selectedInstallReq: EventEmitter<any> = new EventEmitter<any>();
  
  // Data arrays
  inputs: any[] = [];
  filteredInstallReqs: any[];
  locationList: any = [];
  selectedItems: any[] = [];
  
  search: any;
  footer_flg: boolean = true;

  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    public activeModal: NgbActiveModal
  ) {
    this.filteredInstallReqs = this.inputs;
  }

  ngOnInit() {
    // Determine which API to call based on method and parameters
    if (this.method === "InstallReq" && this.customer_id) {
      // Get installation requests filtered by customer
      this.getInstallReqsByCustomer();
    } else if (this.method === "InstallReq" && this.sales_order_id) {
      // Get installation requests filtered by sales order
      this.getInstallReqsBySalesOrder();
    } else {
      // Get all installation requests
      this.getAllInstallReqs();
    }

    // Subscribe to data list updates if needed
    this.masterService.getDataList().subscribe(dataList => {
      this.filteredInstallReqs = dataList;
    });
  }

  /**
   * Get all installation requests
   */
  getAllInstallReqs() {
    this.loading = true;
    this.apiService.get('install-req')
      .subscribe(
        data => {
          let requests = data.data || [];
          
          // Filter out excluded IDs if any
          if (this.exclude_ids && this.exclude_ids.length > 0) {
            requests = requests.filter((req: any) => !this.exclude_ids.includes(req.id));
          }
          
          // Filter by status if specified
          if (this.status && this.status !== 'All') {
            requests = requests.filter((req: any) => req.status === this.status);
          }
          
          this.locationList = requests;
          this.inputs = requests;
          this.filteredInstallReqs = this.inputs;
          this.loading = false;
          console.log('Installation Requests:', this.locationList);
        },
        error => {
          console.error('Error fetching installation requests:', error);
          this.toastr.error('Failed to load installation requests');
          this.loading = false;
        }
      );
  }

  /**
   * Get installation requests by customer ID - FILTERING ONLY
   * This is for filtering the list, not for getting document details
   */
  getInstallReqsByCustomer() {
    this.loading = true;
    // Use the correct endpoint for filtering by customer
    this.apiService.get('install-req/getByCustomerId/' + this.customer_id)
      .subscribe(
        data => {
          let requests = data.data || [];
          
          // Filter out excluded IDs if any
          if (this.exclude_ids && this.exclude_ids.length > 0) {
            requests = requests.filter((req: any) => !this.exclude_ids.includes(req.id));
          }
          
          // Filter by status if specified
          if (this.status && this.status !== 'All') {
            requests = requests.filter((req: any) => req.status === this.status);
          }
          
          this.locationList = requests;
          this.inputs = requests;
          this.filteredInstallReqs = this.inputs;
          this.loading = false;
          console.log('Installation Requests by customer:', this.locationList);
        },
        error => {
          console.error('Error fetching installation requests by customer:', error);
          this.toastr.error('Failed to load installation requests for this customer');
          this.loading = false;
          
          // Fallback to getAll
          this.getAllInstallReqs();
        }
      );
  }

  /**
   * Get installation requests by sales order ID - FILTERING ONLY
   */
  getInstallReqsBySalesOrder() {
    this.loading = true;
    // You need to create this endpoint if it doesn't exist
    this.apiService.get('install-req/getBySalesOrderId/' + this.sales_order_id)
      .subscribe(
        data => {
          let requests = data.data || [];
          
          // Filter out excluded IDs if any
          if (this.exclude_ids && this.exclude_ids.length > 0) {
            requests = requests.filter((req: any) => !this.exclude_ids.includes(req.id));
          }
          
          // Filter by status if specified
          if (this.status && this.status !== 'All') {
            requests = requests.filter((req: any) => req.status === this.status);
          }
          
          this.locationList = requests;
          this.inputs = requests;
          this.filteredInstallReqs = this.inputs;
          this.loading = false;
        },
        error => {
          console.error('Error fetching installation requests by sales order:', error);
          this.loading = false;
          
          // Fallback to getAll
          this.getAllInstallReqs();
        }
      );
  }

  /**
   * Get installation request by ID - FOR FETCHING COMPLETE DOCUMENT DETAILS
   * This is called when a user selects a request to get the full details
   */
  getInstallReqById(id: number) {
    this.loading = true;
    this.apiService.get('install-req/' + id)
      .subscribe(
        data => {
          this.loading = false;
          const requestDetail = data.data;
          
          if (requestDetail) {
            // Emit the full document details
            this.selectedInstallReq.emit(requestDetail);
            this.activeModal.close();
          }
        },
        error => {
          console.error('Error fetching installation request details:', error);
          this.toastr.error('Failed to load installation request details');
          this.loading = false;
        }
      );
  }

  /**
   * Get only open installation requests
   */
  getOpenInstallReqs() {
    this.loading = true;
    // You need to create this endpoint if it doesn't exist
    this.apiService.get('install-req/getOpen')
      .subscribe(
        data => {
          let requests = data.data || [];
          
          // Filter out excluded IDs if any
          if (this.exclude_ids && this.exclude_ids.length > 0) {
            requests = requests.filter((req: any) => !this.exclude_ids.includes(req.id));
          }
          
          this.locationList = requests;
          this.inputs = requests;
          this.filteredInstallReqs = this.inputs;
          this.loading = false;
        },
        error => {
          console.error('Error fetching open installation requests:', error);
          this.loading = false;
          this.getAllInstallReqs();
        }
      );
  }

  /**
   * Handle selected items from multiple select mode
   */
  handleSelectedItems(selectedItems: any[]): void {
    console.log('Selected Items in Parent Component:', selectedItems);
    this.selectedItems = selectedItems;
    const ids = this.selectedItems.map((item: any) => item.id);
  }

  /**
   * Filter installation requests based on search input
   */
  filterInstallReqs() {
    if (!this.search) {
      this.filteredInstallReqs = this.inputs;
      return;
    }

    const searchTerm = this.search.toLowerCase();
    this.filteredInstallReqs = this.inputs.filter(req =>
      (req.request_no && req.request_no.toLowerCase().includes(searchTerm)) ||
      (req.customer_name && req.customer_name.toLowerCase().includes(searchTerm)) ||
      (req.sales_order_no && req.sales_order_no.toLowerCase().includes(searchTerm)) ||
      (req.installation_address && req.installation_address.toLowerCase().includes(searchTerm)) ||
      (req.priority && req.priority.toLowerCase().includes(searchTerm)) ||
      (req.status && req.status.toLowerCase().includes(searchTerm))
    );
  }

  /**
   * Submit form - triggered by modal footer button
   */
  onSubmitForm() {
    if (this.selection_type === "Single") {
      this.closeModal();
    } else if (this.selection_type === "multipleSelect") {
      this.chooseMultipleInstallReqs();
    }
  }

  /**
   * Choose single installation request (for single select mode)
   * This now fetches the full document details by ID
   */
  chooseInstallReq(model: any) {
    console.log("Selected Installation Request ID:", model.id);
    
    if (this.selection_type === "Single") {
      // For single selection, fetch the complete document details
      this.getInstallReqById(model.id);
    } else {
      // For backward compatibility, just emit the model
      this.selectedInstallReq.emit(model);
      this.activeModal.close();
    }
  }

  /**
   * Choose multiple installation requests (for multiple select mode)
   */
chooseMultipleInstallReqs() {
  console.log('Selected Items:', this.selectedItems);

  if (this.selectedItems.length === 0) {
    this.toastr.warning('Please select at least one installation request');
    return;
  }

  // Normalize to plain IDs, whether selectedItems holds objects or raw numbers
  const ids: number[] = this.selectedItems.map((item: any) =>
    typeof item === 'object' && item !== null ? item.id : item
  );

  this.loading = true;

  const selectedDocuments: any[] = [];
  let completedRequests = 0;

  ids.forEach((id) => {
    this.apiService.get('install-req/' + id)
      .subscribe(
        data => {
          selectedDocuments.push(data.data);
          completedRequests++;

          if (completedRequests === ids.length) {
            this.loading = false;
            console.log('Selected items with details:', selectedDocuments);
            this.selectedInstallReq.emit(selectedDocuments);
            this.activeModal.close();
          }
        },
        error => {
          console.error(`Error fetching installation request ${id}:`, error);
          completedRequests++;

          if (completedRequests === ids.length) {
            this.loading = false;
            this.selectedInstallReq.emit(selectedDocuments);
            this.activeModal.close();
          }
        }
      );
  });
}

  /**
   * Handle checkbox change for multiple select mode
   */
  onCheckboxChange(event: any, itemId: number): void {
    if (event.target.checked) {
      this.selectedItems.push(itemId);
    } else {
      const index = this.selectedItems.indexOf(itemId);
      if (index > -1) {
        this.selectedItems.splice(index, 1);
      }
    }
    console.log('Selected Items:', this.selectedItems);
  }

  /**
   * Clear search input
   */
  clearSearch() {
    this.search = '';
    this.filterInstallReqs();
  }

  /**
   * Close modal
   */
  closeModal() {
    this.activeModal.close();
  }
}