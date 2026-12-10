import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-find-customer-complaint',
  templateUrl: './find-customer-complaint.component.html',
  styleUrls: ['./find-customer-complaint.component.scss']
})
export class FindCustomerComplaintComponent {
  // Table headers
  tableHeaders = [
    { key: 'complaint_num', display: 'Complaint No' },
    { key: 'complaint_date', display: 'Complaint Date', format: 'dateFormat' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'complaint_type', display: 'Complaint Type' },
    { key: 'priority', display: 'Priority' },
    { key: 'status', display: 'Status' },
    { key: 'service_call_num', display: 'Service Call No' },
    { key: 'service_completion_num', display: 'Completion No' },
    { key: 'contract_reference', display: 'Contract Ref' },
    { key: 'description', display: 'Description' }
  ];

  // Button config
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseCustomerComplaint(item)
    }
  ];

  loading = false;
  title = "Find Customer Complaint";
  complaints: any[] = [];
  filteredComplaints: any[] = [];
  search: string = '';

  @Input() customer_id: any; // Receive customer ID from parent
  @Input() service_call_num: any; // Receive service call number from parent
  @Input() service_completion_num: any; // Receive service completion number from parent
  @Input() contract_reference: any; // Receive contract reference from parent
  @Output() selectedCustomerComplaint = new EventEmitter<any>();

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.loadComplaints();
  }

  loadComplaints() {
    this.loading = true;
    
    // Check for various filter parameters in order of specificity
    if (this.customer_id) {
      this.apiService.get('customer-complaint/getByCustomerId/' + this.customer_id).subscribe({
        next: (data) => {
          this.complaints = data.data || [];
          this.filteredComplaints = this.complaints;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading complaints by customer:', error);
          this.toastr.error('Failed to load complaints for this customer');
          this.loading = false;
        }
      });
    } 
    else if (this.service_call_num) {
      this.apiService.get('customer-complaint/getByServiceCallNum/' + this.service_call_num).subscribe({
        next: (data) => {
          this.complaints = data.data || [];
          this.filteredComplaints = this.complaints;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading complaints by service call number:', error);
          this.toastr.error('Failed to load complaints for this service call');
          this.loading = false;
        }
      });
    }
    else if (this.service_completion_num) {
      this.apiService.get('customer-complaint/getByServiceCompletionNum/' + this.service_completion_num).subscribe({
        next: (data) => {
          this.complaints = data.data || [];
          this.filteredComplaints = this.complaints;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading complaints by service completion number:', error);
          this.toastr.error('Failed to load complaints for this service completion');
          this.loading = false;
        }
      });
    }
    else if (this.contract_reference) {
      this.apiService.get('customer-complaint/getByContractRef/' + this.contract_reference).subscribe({
        next: (data) => {
          this.complaints = data.data || [];
          this.filteredComplaints = this.complaints;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading complaints by contract reference:', error);
          this.toastr.error('Failed to load complaints for this contract');
          this.loading = false;
        }
      });
    }
    // If no filters, get all complaints
    else {
      this.apiService.get('customer-complaint').subscribe({
        next: (data) => {
          this.complaints = data.data || [];
          this.filteredComplaints = this.complaints;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading complaints:', error);
          this.toastr.error('Failed to load customer complaints');
          this.loading = false;
        }
      });
    }
  }

  filterComplaints() {
    if (!this.search) {
      this.filteredComplaints = this.complaints;
      return;
    }
    
    const term = this.search.toLowerCase();
    this.filteredComplaints = this.complaints.filter(comp => 
      (comp.complaint_num && comp.complaint_num.toLowerCase().includes(term)) ||
      (comp.customer_name && comp.customer_name.toLowerCase().includes(term)) ||
      (comp.complaint_type && comp.complaint_type.toLowerCase().includes(term)) ||
      (comp.service_call_num && comp.service_call_num.toLowerCase().includes(term)) ||
      (comp.service_completion_num && comp.service_completion_num.toLowerCase().includes(term)) ||
      (comp.contract_reference && comp.contract_reference.toLowerCase().includes(term)) ||
      (comp.description && comp.description.toLowerCase().includes(term))
    );
  }

  chooseCustomerComplaint(item: any) {
    // Get full details by ID
    this.apiService.get('customer-complaint/' + item.id).subscribe({
      next: (data) => {
        this.selectedCustomerComplaint.emit(data.data);
        this.activeModal.close();
      },
      error: (error) => {
        console.error('Error loading complaint details:', error);
        this.toastr.error('Failed to load complaint details');
      }
    });
  }

  clearSearch() {
    this.search = '';
    this.filterComplaints();
  }

  closeModal() {
    this.activeModal.close();
  }
}