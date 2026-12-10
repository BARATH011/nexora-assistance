import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-find-install-assign',
  templateUrl: './find-install-assign.component.html',
  styleUrls: ['./find-install-assign.component.scss']
})
export class FindInstallAssignComponent {
  // Table headers
  tableHeaders = [
    { key: 'assignment_num', display: 'Assignment No' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'installation_address', display: 'Installation Address' },
    { key: 'priority', display: 'Priority' },
    { key: 'planned_start_date', display: 'Planned Start', format: 'dateFormat' },
    { key: 'status', display: 'Status' }
  ];

  // Button config
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseInstallAssign(item)
    }
  ];

  loading = false;
  title = "Find Installation Assignment";
  assignments: any[] = [];
  filteredAssignments: any[] = [];
  search: string = '';

  @Input() customer_id: any; // Receive customer ID from parent
  @Output() selectedInstallAssign = new EventEmitter<any>();

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.loadAssignments();
  }

  loadAssignments() {
    this.loading = true;
    
    // If customer ID is provided, get assignments for that customer
    if (this.customer_id) {
      this.apiService.get('install-assign/getByCustomerId/' + this.customer_id).subscribe({
        next: (data) => {
          this.assignments = data.data || [];
          this.filteredAssignments = this.assignments;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading assignments by customer:', error);
          this.toastr.error('Failed to load installation assignments for this customer');
          this.loading = false;
        }
      });
    } else {
      // If no customer ID, get all assignments
      this.apiService.get('install-assign').subscribe({
        next: (data) => {
          this.assignments = data.data || [];
          this.filteredAssignments = this.assignments;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading assignments:', error);
          this.toastr.error('Failed to load installation assignments');
          this.loading = false;
        }
      });
    }
  }

  filterAssignments() {
    if (!this.search) {
      this.filteredAssignments = this.assignments;
      return;
    }
    
    const term = this.search.toLowerCase();
    this.filteredAssignments = this.assignments.filter(assign => 
      (assign.assignment_num && assign.assignment_num.toLowerCase().includes(term)) ||
      (assign.customer_name && assign.customer_name.toLowerCase().includes(term))
    );
  }

  chooseInstallAssign(item: any) {
    // Get full details by ID
    this.apiService.get('install-assign/' + item.id).subscribe({
      next: (data) => {
        this.selectedInstallAssign.emit(data.data);
        this.activeModal.close();
      },
      error: (error) => {
        console.error('Error loading assignment details:', error);
        this.toastr.error('Failed to load assignment details');
      }
    });
  }

  clearSearch() {
    this.search = '';
    this.filterAssignments();
  }

  closeModal() {
    this.activeModal.close();
  }
}