import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-find-install-completion',
  templateUrl: './find-install-completion.component.html',
  styleUrls: ['./find-install-completion.component.scss']
})
export class FindInstallCompletionComponent {

  // Table headers configuration
  tableHeaders = [
    { key: 'completion_num', display: 'Completion No' },
    // { key: 'installation_assignment_num', display: 'Assignment No' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'installation_address', display: 'Installation Address' },
    { key: 'sales_employee_name', display: 'Sales Employee' },
    { key: 'completion_date', display: 'Completion Date', format: 'dateFormat' },
    // { key: 'pre_installation_status', display: 'Pre-Install Status' },
    // { key: 'status', display: 'Status' }
  ];

  // Button configuration for single selection mode
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseInstallCompletion(item)
    }
  ];

  loading = false;
  title: any = "Find Installation Completion";
  returnUrl: string | undefined;
  btnName = "Choose";

  model: any = {};

  // Input parameters
  @Input() customer_id: any; // Keep this for filtering by customer
  @Input() method: any = "InstallCompletion";
  @Input() selection_type: any = "multipleSelect";
  @Input() installation_assignment_id: any = ''; // filter by assignment instead of sales order
  @Input() status: string = 'Open'; // Default to Open completions
  @Input() exclude_ids: any[] = []; // Array of IDs to exclude (already selected)
  // Output emitter
  @Output() selectedInstallCompletion: EventEmitter<any> = new EventEmitter<any>();

  // Data arrays
  inputs: any[] = [];
  filteredInstallCompletions: any[];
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
    this.filteredInstallCompletions = this.inputs;
  }

  ngOnInit() {

    if (this.method === "InstallCompletion" && this.customer_id) {

      this.getInstallCompletionsByCustomer();
    } else if (this.method === "InstallCompletion" && this.installation_assignment_id) {

      this.getInstallCompletionsByAssignment();
    } else if (this.method === "InstallCompletion-for-AMC" && this.customer_id) {

      this.getInstallCompletionsByCustomerForAMC();
    } else if (this.method === "InstallCompletion-for-PMS" && this.customer_id) {

      this.getInstallCompletionsByCustomerForPMS();
    }
    else {

      this.getAllInstallCompletions();
    }

    // Subscribe to data list updates if needed
    this.masterService.getDataList().subscribe(dataList => {
      this.filteredInstallCompletions = dataList;
    });
  }

  getAllInstallCompletions() {
    this.loading = true;
    this.apiService.get('installation-completion')
      .subscribe(
        data => {
          let completions = data.data || [];

  
          if (this.exclude_ids && this.exclude_ids.length > 0) {
            completions = completions.filter((c: any) => !this.exclude_ids.includes(c.id));
          }


          if (this.status && this.status !== 'All') {
            completions = completions.filter((c: any) => c.status === this.status);
          }

          this.locationList = completions;
          this.inputs = completions;
          this.filteredInstallCompletions = this.inputs;
          this.loading = false;
          console.log('Installation Completions:', this.locationList);
        },
        error => {
          console.error('Error fetching installation completions:', error);
          this.toastr.error('Failed to load installation completions');
          this.loading = false;
        }
      );
  }

   getInstallCompletionsByCustomerForAMC() {
    this.loading = true;
    this.apiService.get('installation-completion/getByCustomerIdforAMC/' + this.customer_id)
      .subscribe(
        data => {
          let completions = data.data || [];

          if (this.exclude_ids && this.exclude_ids.length > 0) {
            completions = completions.filter((c: any) => !this.exclude_ids.includes(c.id));
          }

          if (this.status && this.status !== 'All') {
            completions = completions.filter((c: any) => c.status === this.status);
          }

          this.locationList = completions;
          this.inputs = completions;
          this.filteredInstallCompletions = this.inputs;
          this.loading = false;
          console.log('Installation Completions by customer:', this.locationList);
        },
        error => {
          console.error('Error fetching installation completions by customer:', error);
          this.toastr.error('Failed to load installation completions for this customer');
          this.loading = false;

          // Fallback to getAll
          this.getAllInstallCompletions();
        }
      );
  }

   getInstallCompletionsByCustomerForPMS() {
    this.loading = true;
    this.apiService.get('installation-completion/getByCustomerIdforPMS/' + this.customer_id)
      .subscribe(
        data => {
          let completions = data.data || [];

          if (this.exclude_ids && this.exclude_ids.length > 0) {
            completions = completions.filter((c: any) => !this.exclude_ids.includes(c.id));
          }

          if (this.status && this.status !== 'All') {
            completions = completions.filter((c: any) => c.status === this.status);
          }

          this.locationList = completions;
          this.inputs = completions;
          this.filteredInstallCompletions = this.inputs;
          this.loading = false;
          console.log('Installation Completions by customer:', this.locationList);
        },
        error => {
          console.error('Error fetching installation completions by customer:', error);
          this.toastr.error('Failed to load installation completions for this customer');
          this.loading = false;

          // Fallback to getAll
          this.getAllInstallCompletions();
        }
      );
  }

  getInstallCompletionsByCustomer() {
    this.loading = true;
    this.apiService.get('installation-completion/getByCustomerId/' + this.customer_id)
      .subscribe(
        data => {
          let completions = data.data || [];

          if (this.exclude_ids && this.exclude_ids.length > 0) {
            completions = completions.filter((c: any) => !this.exclude_ids.includes(c.id));
          }

          if (this.status && this.status !== 'All') {
            completions = completions.filter((c: any) => c.status === this.status);
          }

          this.locationList = completions;
          this.inputs = completions;
          this.filteredInstallCompletions = this.inputs;
          this.loading = false;
          console.log('Installation Completions by customer:', this.locationList);
        },
        error => {
          console.error('Error fetching installation completions by customer:', error);
          this.toastr.error('Failed to load installation completions for this customer');
          this.loading = false;

          // Fallback to getAll
          this.getAllInstallCompletions();
        }
      );
  }


  getInstallCompletionsByAssignment() {
    this.loading = true;
    this.apiService.get('installation-completion/getByAssignmentId/' + this.installation_assignment_id)
      .subscribe(
        data => {
          let completions = data.data || [];

          if (this.exclude_ids && this.exclude_ids.length > 0) {
            completions = completions.filter((c: any) => !this.exclude_ids.includes(c.id));
          }

          if (this.status && this.status !== 'All') {
            completions = completions.filter((c: any) => c.status === this.status);
          }

          this.locationList = completions;
          this.inputs = completions;
          this.filteredInstallCompletions = this.inputs;
          this.loading = false;
        },
        error => {
          console.error('Error fetching installation completions by assignment:', error);
          this.loading = false;

          // Fallback to getAll
          this.getAllInstallCompletions();
        }
      );
  }


  getInstallCompletionById(id: number) {
    this.loading = true;
    this.apiService.get('installation-completion/' + id)
      .subscribe(
        data => {
          this.loading = false;
          const completionDetail = data.data;

          if (completionDetail) {
            // Emit the full document details
            this.selectedInstallCompletion.emit(completionDetail);
            this.activeModal.close();
          }
        },
        error => {
          console.error('Error fetching installation completion details:', error);
          this.toastr.error('Failed to load installation completion details');
          this.loading = false;
        }
      );
  }

  getOpenInstallCompletions() {
    this.loading = true;
    this.apiService.get('installation-completion/getOpen')
      .subscribe(
        data => {
          let completions = data.data || [];

          if (this.exclude_ids && this.exclude_ids.length > 0) {
            completions = completions.filter((c: any) => !this.exclude_ids.includes(c.id));
          }

          this.locationList = completions;
          this.inputs = completions;
          this.filteredInstallCompletions = this.inputs;
          this.loading = false;
        },
        error => {
          console.error('Error fetching open installation completions:', error);
          this.loading = false;
          this.getAllInstallCompletions();
        }
      );
  }

  handleSelectedItems(selectedItems: any[]): void {
    console.log('Selected Items in Parent Component:', selectedItems);
    this.selectedItems = selectedItems;
    const ids = this.selectedItems.map((item: any) => item.id);
  }

 
  filterInstallCompletions() {
    if (!this.search) {
      this.filteredInstallCompletions = this.inputs;
      return;
    }

    const searchTerm = this.search.toLowerCase();
    this.filteredInstallCompletions = this.inputs.filter(c =>
      (c.completion_num && c.completion_num.toLowerCase().includes(searchTerm)) ||
      (c.installation_assignment_num && c.installation_assignment_num.toLowerCase().includes(searchTerm)) ||
      (c.customer_name && c.customer_name.toLowerCase().includes(searchTerm)) ||
      (c.installation_address && c.installation_address.toLowerCase().includes(searchTerm)) ||
      (c.sales_employee_name && c.sales_employee_name.toLowerCase().includes(searchTerm)) ||
      (c.status && c.status.toLowerCase().includes(searchTerm))
    );
  }

 
  onSubmitForm() {
    if (this.selection_type === "Single") {
      this.closeModal();
    } else if (this.selection_type === "multipleSelect") {
      this.chooseMultipleInstallCompletions();
    }
  }

 
  chooseInstallCompletion(model: any) {
    console.log("Selected Installation Completion ID:", model.id);

    if (this.selection_type === "Single") {

      this.getInstallCompletionById(model.id);
    } else {
    
      this.selectedInstallCompletion.emit(model);
      this.activeModal.close();
    }
  }

 
  chooseMultipleInstallCompletions() {
    console.log('Selected Items:', this.selectedItems);

    if (this.selectedItems.length === 0) {
      this.toastr.warning('Please select at least one installation completion');
      return;
    }

    
    const ids: number[] = this.selectedItems.map((item: any) =>
      typeof item === 'object' && item !== null ? item.id : item
    );

    this.loading = true;

    const selectedDocuments: any[] = [];
    let completedRequests = 0;

    ids.forEach((id) => {
      this.apiService.get('installation-completion/' + id)
        .subscribe(
          data => {
            selectedDocuments.push(data.data);
            completedRequests++;

            if (completedRequests === ids.length) {
              this.loading = false;
              console.log('Selected items with details:', selectedDocuments);
              this.selectedInstallCompletion.emit(selectedDocuments);
              this.activeModal.close();
            }
          },
          error => {
            console.error(`Error fetching installation completion ${id}:`, error);
            completedRequests++;

            if (completedRequests === ids.length) {
              this.loading = false;
              this.selectedInstallCompletion.emit(selectedDocuments);
              this.activeModal.close();
            }
          }
        );
    });
  }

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


  clearSearch() {
    this.search = '';
    this.filterInstallCompletions();
  }


  closeModal() {
    this.activeModal.close();
  }
}