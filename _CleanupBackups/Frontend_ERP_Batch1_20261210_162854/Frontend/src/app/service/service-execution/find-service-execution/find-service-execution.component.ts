import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-find-service-execution',
  templateUrl: './find-service-execution.component.html',
  styleUrls: ['./find-service-execution.component.scss']
})
export class FindServiceExecutionComponent {
  // Table headers
  tableHeaders = [
    { key: 'execution_num', display: 'Execution No' },
    { key: 'service_call_num', display: 'Service Call No' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'execution_address', display: 'Execution Address' },
    { key: 'execution_date', display: 'Execution Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
    { key: 'engineer_name', display: 'Engineer' },
    { key: 'service_type', display: 'Contract Type' }
  ];

  // Button config
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseServiceExecution(item)
    }
  ];

  loading = false;
  title = "Find Service Execution";
  executions: any[] = [];
  filteredExecutions: any[] = [];
  search: string = '';

  @Input() customer_id: any; // Receive customer ID from parent
  @Input() service_call_num: any; // Receive service call number from parent
  @Output() selectedServiceExecution = new EventEmitter<any>();

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.loadExecutions();
  }

  loadExecutions() {
    this.loading = true;
    
    // If customer ID is provided, get executions for that customer
    if (this.customer_id) {
      this.apiService.get('service-execution/getByCustomerId/' + this.customer_id).subscribe({
        next: (data) => {
          this.executions = data.data || [];
          this.filteredExecutions = this.executions;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading executions by customer:', error);
          this.toastr.error('Failed to load service executions for this customer');
          this.loading = false;
        }
      });
    } 
    // If service call number is provided, get executions for that service call
    else if (this.service_call_num) {
      this.apiService.get('service-execution/getByServiceCallNum/' + this.service_call_num).subscribe({
        next: (data) => {
          this.executions = data.data || [];
          this.filteredExecutions = this.executions;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading executions by service call number:', error);
          this.toastr.error('Failed to load service executions for this service call');
          this.loading = false;
        }
      });
    } 
    // If no filters, get all executions
    else {
      this.apiService.get('service-execution').subscribe({
        next: (data) => {
          this.executions = data.data || [];
          this.filteredExecutions = this.executions;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading executions:', error);
          this.toastr.error('Failed to load service executions');
          this.loading = false;
        }
      });
    }
  }

  filterExecutions() {
    if (!this.search) {
      this.filteredExecutions = this.executions;
      return;
    }
    
    const term = this.search.toLowerCase();
    this.filteredExecutions = this.executions.filter(exec => 
      (exec.execution_num && exec.execution_num.toLowerCase().includes(term)) ||
      (exec.service_call_num && exec.service_call_num.toLowerCase().includes(term)) ||
      (exec.customer_name && exec.customer_name.toLowerCase().includes(term)) ||
      (exec.engineer_name && exec.engineer_name.toLowerCase().includes(term)) ||
      (exec.service_type && exec.service_type.toLowerCase().includes(term))
    );
  }

  chooseServiceExecution(item: any) {
    // Get full details by ID
    this.apiService.get('service-execution/' + item.id).subscribe({
      next: (data) => {
        this.selectedServiceExecution.emit(data.data);
        this.activeModal.close();
      },
      error: (error) => {
        console.error('Error loading execution details:', error);
        this.toastr.error('Failed to load execution details');
      }
    });
  }

  clearSearch() {
    this.search = '';
    this.filterExecutions();
  }

  closeModal() {
    this.activeModal.close();
  }
}