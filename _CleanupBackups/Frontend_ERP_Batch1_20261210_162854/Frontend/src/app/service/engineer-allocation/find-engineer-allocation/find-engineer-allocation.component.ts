import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-find-engineer-allocation',
  templateUrl: './find-engineer-allocation.component.html',
  styleUrls: ['./find-engineer-allocation.component.scss']
})
export class FindEngineerAllocationComponent {
  // Table headers
  tableHeaders = [
    { key: 'allocation_num', display: 'Allocation No' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'installation_address', display: 'Installation Address' },
    { key: 'priority', display: 'Priority' },
    { key: 'planned_start_date', display: 'Planned Start', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
    { key: 'engineer_name', display: 'Engineer' }
  ];

  // Button config
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseEngineerAllocation(item)
    }
  ];

  loading = false;
  title = "Find Engineer Allocation";
  allocations: any[] = [];
  filteredAllocations: any[] = [];
  search: string = '';

  @Input() customer_id: any; // Receive customer ID from parent
  @Output() selectedEngineerAllocation = new EventEmitter<any>();

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.loadAllocations();
  }

  loadAllocations() {
    this.loading = true;
    
    // If customer ID is provided, get allocations for that customer
    if (this.customer_id) {
      this.apiService.get('engineer-allocation/getByCustomerId/' + this.customer_id).subscribe({
        next: (data) => {
          this.allocations = data.data || [];
          this.filteredAllocations = this.allocations;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading allocations by customer:', error);
          this.toastr.error('Failed to load engineer allocations for this customer');
          this.loading = false;
        }
      });
    } else {
      // If no customer ID, get all allocations
      this.apiService.get('engineer-allocation').subscribe({
        next: (data) => {
          this.allocations = data.data || [];
          this.filteredAllocations = this.allocations;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading allocations:', error);
          this.toastr.error('Failed to load engineer allocations');
          this.loading = false;
        }
      });
    }
  }

  filterAllocations() {
    if (!this.search) {
      this.filteredAllocations = this.allocations;
      return;
    }
    
    const term = this.search.toLowerCase();
    this.filteredAllocations = this.allocations.filter(alloc => 
      (alloc.allocation_num && alloc.allocation_num.toLowerCase().includes(term)) ||
      (alloc.customer_name && alloc.customer_name.toLowerCase().includes(term)) ||
      (alloc.engineer_name && alloc.engineer_name.toLowerCase().includes(term))
    );
  }

  chooseEngineerAllocation(item: any) {
    // Get full details by ID
    this.apiService.get('engineer-allocation/' + item.id).subscribe({
      next: (data) => {
        this.selectedEngineerAllocation.emit(data.data);
        this.activeModal.close();
      },
      error: (error) => {
        console.error('Error loading allocation details:', error);
        this.toastr.error('Failed to load allocation details');
      }
    });
  }

  clearSearch() {
    this.search = '';
    this.filterAllocations();
  }

  closeModal() {
    this.activeModal.close();
  }
}