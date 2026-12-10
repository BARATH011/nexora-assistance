import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-find-service-completion',
  templateUrl: './find-service-completion.component.html',
  styleUrls: ['./find-service-completion.component.scss']
})
export class FindServiceCompletionComponent {
  // Table headers
  tableHeaders = [
    { key: 'completion_num', display: 'Completion No' },
    { key: 'service_call_num', display: 'Service Call No' },
    { key: 'job_card_num', display: 'Job Card No' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'completion_address', display: 'Completion Address' },
    { key: 'completion_date', display: 'Completion Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
    { key: 'engineer_name', display: 'Engineer' },
    { key: 'work_summary', display: 'Work Summary' }
  ];

  // Button config
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseServiceCompletion(item)
    }
  ];

  loading = false;
  title = "Find Service Completion";
  completions: any[] = [];
  filteredCompletions: any[] = [];
  search: string = '';

  @Input() customer_id: any; // Receive customer ID from parent
  @Input() service_call_id: any; // Receive service call ID from parent
  @Input() job_card_id: any; // Receive job card ID from parent
  @Input() service_call_num: any; // Receive service call number from parent
  @Input() job_card_num: any; // Receive job card number from parent
  @Output() selectedServiceCompletion = new EventEmitter<any>();

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.loadCompletions();
  }

  loadCompletions() {
    this.loading = true;
    
    // Check for various filter parameters in order of specificity
    if (this.customer_id) {
      this.apiService.get('service-completion/getByCustomerId/' + this.customer_id).subscribe({
        next: (data) => {
          this.completions = data.data || [];
          this.filteredCompletions = this.completions;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading completions by customer:', error);
          this.toastr.error('Failed to load service completions for this customer');
          this.loading = false;
        }
      });
    } 
    else if (this.service_call_id) {
      this.apiService.get('service-completion/getByServiceCallId/' + this.service_call_id).subscribe({
        next: (data) => {
          this.completions = data.data || [];
          this.filteredCompletions = this.completions;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading completions by service call ID:', error);
          this.toastr.error('Failed to load service completions for this service call');
          this.loading = false;
        }
      });
    }
    else if (this.job_card_id) {
      this.apiService.get('service-completion/getByJobCardId/' + this.job_card_id).subscribe({
        next: (data) => {
          this.completions = data.data || [];
          this.filteredCompletions = this.completions;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading completions by job card ID:', error);
          this.toastr.error('Failed to load service completions for this job card');
          this.loading = false;
        }
      });
    }
    else if (this.service_call_num) {
      this.apiService.get('service-completion/getByServiceCallNum/' + this.service_call_num).subscribe({
        next: (data) => {
          this.completions = data.data || [];
          this.filteredCompletions = this.completions;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading completions by service call number:', error);
          this.toastr.error('Failed to load service completions for this service call number');
          this.loading = false;
        }
      });
    }
    else if (this.job_card_num) {
      this.apiService.get('service-completion/getByJobCardNum/' + this.job_card_num).subscribe({
        next: (data) => {
          this.completions = data.data || [];
          this.filteredCompletions = this.completions;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading completions by job card number:', error);
          this.toastr.error('Failed to load service completions for this job card number');
          this.loading = false;
        }
      });
    }
    // If no filters, get all completions
    else {
      this.apiService.get('service-completion').subscribe({
        next: (data) => {
          this.completions = data.data || [];
          this.filteredCompletions = this.completions;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading completions:', error);
          this.toastr.error('Failed to load service completions');
          this.loading = false;
        }
      });
    }
  }

  filterCompletions() {
    if (!this.search) {
      this.filteredCompletions = this.completions;
      return;
    }
    
    const term = this.search.toLowerCase();
    this.filteredCompletions = this.completions.filter(comp => 
      (comp.completion_num && comp.completion_num.toLowerCase().includes(term)) ||
      (comp.service_call_num && comp.service_call_num.toLowerCase().includes(term)) ||
      (comp.job_card_num && comp.job_card_num.toLowerCase().includes(term)) ||
      (comp.customer_name && comp.customer_name.toLowerCase().includes(term)) ||
      (comp.engineer_name && comp.engineer_name.toLowerCase().includes(term)) ||
      (comp.work_summary && comp.work_summary.toLowerCase().includes(term))
    );
  }

  chooseServiceCompletion(item: any) {
    // Get full details by ID
    this.apiService.get('service-completion/' + item.id).subscribe({
      next: (data) => {
        this.selectedServiceCompletion.emit(data.data);
        this.activeModal.close();
      },
      error: (error) => {
        console.error('Error loading completion details:', error);
        this.toastr.error('Failed to load completion details');
      }
    });
  }

  clearSearch() {
    this.search = '';
    this.filterCompletions();
  }

  closeModal() {
    this.activeModal.close();
  }
}