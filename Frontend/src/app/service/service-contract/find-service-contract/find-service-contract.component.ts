import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-find-service-contract',
  templateUrl: './find-service-contract.component.html',
  styleUrls: ['./find-service-contract.component.scss']
})
export class FindServiceContractComponent {
  // Table headers
  tableHeaders = [
    { key: 'contract_no', display: 'Contract No' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'contract_name', display: 'Contract Type' },
    { key: 'start_date', display: 'Start Date', format: 'dateFormat' },
    { key: 'end_date', display: 'End Date', format: 'dateFormat' },
    // { key: 'value', display: 'Contract Value', format: 'currency' },
    // { key: 'status', display: 'Status' },
    // { key: 'payment_terms', display: 'Payment Terms' }
  ];

  // Button config
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseServiceContract(item)
    }
  ];

  loading = false;
  title = "Find Service Contract";
  contracts: any[] = [];
  filteredContracts: any[] = [];
  search: string = '';

  @Input() customer_id: any; // Receive customer ID from parent
  @Output() selectedServiceContract = new EventEmitter<any>();

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.loadContracts();
  }

  loadContracts() {
    this.loading = true;
    
    // If customer ID is provided, get contracts for that customer
    if (this.customer_id) {
      this.apiService.get('service-contract/getByCustomerId/' + this.customer_id).subscribe({
        next: (data) => {
          this.contracts = data.data || [];
          this.filteredContracts = this.contracts;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading contracts by customer:', error);
          this.toastr.error('Failed to load service contracts for this customer');
          this.loading = false;
        }
      });
    } else {
      // If no customer ID, get all contracts
      this.apiService.get('service-contract').subscribe({
        next: (data) => {
          this.contracts = data.data || [];
          this.filteredContracts = this.contracts;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading contracts:', error);
          this.toastr.error('Failed to load service contracts');
          this.loading = false;
        }
      });
    }
  }

  filterContracts() {
    if (!this.search) {
      this.filteredContracts = this.contracts;
      return;
    }
    
    const term = this.search.toLowerCase();
    this.filteredContracts = this.contracts.filter(contract => 
      (contract.contract_num && contract.contract_num.toLowerCase().includes(term)) ||
      (contract.customer_name && contract.customer_name.toLowerCase().includes(term)) ||
      (contract.contract_type && contract.contract_type.toLowerCase().includes(term)) ||
      (contract.status && contract.status.toLowerCase().includes(term))
    );
  }

  chooseServiceContract(item: any) {
    // Get full details by ID
    this.apiService.get('service-contract/' + item.id).subscribe({
      next: (data) => {
        this.selectedServiceContract.emit(data.data);
        this.activeModal.close();
      },
      error: (error) => {
        console.error('Error loading contract details:', error);
        this.toastr.error('Failed to load contract details');
      }
    });
  }

  clearSearch() {
    this.search = '';
    this.filterContracts();
  }

  closeModal() {
    this.activeModal.close();
  }
}