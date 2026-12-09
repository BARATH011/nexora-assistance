import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-find-service-call',
  templateUrl: './find-service-call.component.html',
  styleUrls: ['./find-service-call.component.scss']
})
export class FindServiceCallComponent {
  // Table headers
  tableHeaders = [
    { key: 'service_call_num', display: 'Service Call No' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'branch_location', display: 'Service Address' },
    { key: 'priority', display: 'Priority' },
    { key: 'service_call_date', display: 'Scheduled Date', format: 'dateFormat' },
    { key: 'assigned_engineer_name', display: 'Engineer' },
  ];

  // Button config
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseServiceCall(item)
    }
  ];

  loading = false;
  title = "Find Service Call";
  serviceCalls: any[] = [];
  filteredServiceCalls: any[] = [];
  search: string = '';

  @Input() customer_id: any; // Receive customer ID from parent
  @Input() engineer_id: any; // Receive engineer ID from parent
  @Output() selectedServiceCall = new EventEmitter<any>();
  @Input() type: any;
  // Spare Delivery's "Copy From Service Call" picker shouldn't offer a call
  // that's already fully delivered — nothing left to copy.
  @Input() hideFullyDelivered = false;

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.loadServiceCalls();
  }

  loadServiceCalls() {
    this.loading = true;

    // If customer ID is provided, get service calls for that customer
    if (this.customer_id && this.type==='Invoice') {
      this.apiService.get('service-call/getByCustomerIdforInvoice/' + this.customer_id).subscribe({
        next: (data) => {
          this.setServiceCalls(data.data);
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading service calls by customer:', error);
          this.toastr.error('Failed to load service calls for this customer');
          this.loading = false;
        }
      });
    }

    // If customer ID is provided, get service calls for that customer
    else if (this.customer_id) {
      this.apiService.get('service-call/getByCustomerId/' + this.customer_id).subscribe({
        next: (data) => {
          this.setServiceCalls(data.data);
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading service calls by customer:', error);
          this.toastr.error('Failed to load service calls for this customer');
          this.loading = false;
        }
      });
    }


    // If engineer ID is provided, get service calls for that engineer
    else if (this.engineer_id) {
      this.apiService.get('service-call/getByEngineerId/' + this.engineer_id).subscribe({
        next: (data) => {
          this.setServiceCalls(data.data);
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading service calls by engineer:', error);
          this.toastr.error('Failed to load service calls for this engineer');
          this.loading = false;
        }
      });
    }
    // If no filters, get all service calls
    else {
      this.apiService.get('service-call').subscribe({
        next: (data) => {
          this.setServiceCalls(data.data);
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading service calls:', error);
          this.toastr.error('Failed to load service calls');
          this.loading = false;
        }
      });
    }
  }

  private setServiceCalls(rows: any[]) {
    const all = rows || [];
    this.serviceCalls = this.hideFullyDelivered
      ? all.filter(call => call.spare_delivery_status !== 'Spares Delivered')
      : all;
    this.filteredServiceCalls = this.serviceCalls;
  }

  filterServiceCalls() {
    if (!this.search) {
      this.filteredServiceCalls = this.serviceCalls;
      return;
    }

    const term = this.search.toLowerCase();
    this.filteredServiceCalls = this.serviceCalls.filter(call =>
      (call.service_call_num && call.service_call_num.toLowerCase().includes(term)) ||
      (call.customer_name && call.customer_name.toLowerCase().includes(term)) ||
      (call.engineer_name && call.engineer_name.toLowerCase().includes(term)) ||
      (call.issue_type && call.issue_type.toLowerCase().includes(term))
    );
  }

  chooseServiceCall(item: any) {
    // Get full details by ID
    this.apiService.get('service-call/' + item.id).subscribe({
      next: (data) => {
        this.selectedServiceCall.emit(data.data);
        this.activeModal.close();
      },
      error: (error) => {
        console.error('Error loading service call details:', error);
        this.toastr.error('Failed to load service call details');
      }
    });
  }

  clearSearch() {
    this.search = '';
    this.filterServiceCalls();
  }

  closeModal() {
    this.activeModal.close();
  }
}