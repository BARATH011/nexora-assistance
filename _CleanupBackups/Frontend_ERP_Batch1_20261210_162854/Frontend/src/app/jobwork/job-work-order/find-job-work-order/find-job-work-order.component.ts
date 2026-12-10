import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-find-job-work-order',
  templateUrl: './find-job-work-order.component.html',
  styleUrls: ['./find-job-work-order.component.scss']
})
export class FindJobWorkOrderComponent {
  options = { buttonAlign: 'left' };
  tableHeaders = [
    { key: 'job_work_order_no', display: 'Order No' },
    { key: 'order_date', display: 'Order Date', format: 'dateFormat' },
    { key: 'delivery_date', display: 'Delivery Date', format: 'dateFormat' },
    { key: 'name', display: 'Customer Name' },
    { key: 'status', display: 'Status' }
  ];
  
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseJobWorkOrder(item)
    }
  ];

  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  
  loading = false;
  title = "Find Job Work Order";
  btnName = "OK";
  filteredJobWorkOrders: any[] = [];
  search: string = '';

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.getAllJobWorkOrders();
  }

  getAllJobWorkOrders() {
    this.loading = true;
    this.apiService.get('job-work-order/list').subscribe({
      next: (response) => {
        this.filteredJobWorkOrders = response.data || [];
        this.loading = false;
      },
      error: (error) => {
        this.toastr.error('Failed to load job work orders');
        this.loading = false;
      }
    });
  }

  filterJobWorkOrders() {
    if (!this.search) {
      this.filteredJobWorkOrders = [...this.filteredJobWorkOrders];
      return;
    }
    
    const searchTerm = this.search.toLowerCase();
    this.filteredJobWorkOrders = this.filteredJobWorkOrders.filter(order =>
      (order.job_work_order_no?.toLowerCase().includes(searchTerm)) ||
      (order.name?.toLowerCase().includes(searchTerm)) ||
      (order.status?.toLowerCase().includes(searchTerm))
    );
  }

  chooseJobWorkOrder(order: any) {
    console.log("selectedWarehouse", this.selectedWarehouse);
    
    this.selectedWarehouse.emit(order);
    this.activeModal.close();
  }

  closeModal() {
    this.activeModal.close();
  }
}