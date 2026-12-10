import { Component, EventEmitter, Input, Output, QueryList, ViewChildren, ElementRef } from '@angular/core';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-findsalesorder',
  templateUrl: './findsalesorder.component.html',
  styleUrls: ['./findsalesorder.component.scss']
})
export class FindsalesorderComponent {
  loading = false;
  title = "Find Sales Order";
  btnName = "Choose";
  search: string = '';

  @Input() method: 'Single' | 'multipleSelect' = 'Single';
  @Output() selectedSalesOrder = new EventEmitter<any>();

  salesOrders: any[] = [];
  filteredSalesOrders: any[] = [];
  selectedItems: number[] = [];

  tableHeaders = [
    { key: 'order_no', display: 'SO Number' },
    { key: 'name', display: 'Customer' },
      {
    key: 'order_date',
    display: 'Date',
    formatter: (value: string) => new Date(value).toLocaleDateString('en-GB')
  },
    { key: 'status', display: 'Status' },
  ];

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseSalesOrder(item)
    }
  ];

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService
  ) {}

  ngOnInit(): void {
    if (this.method === 'multipleSelect') this.btnName = "Choose";
    else this.btnName = "New";

    this.getSalesOrders();
  }

  getSalesOrders(): void {
    this.apiService.get('items/getSalesOrders').subscribe({
      next: (res: any) => {
        this.salesOrders = res.data;
        this.filteredSalesOrders = [...this.salesOrders];
      },
      error: (err) => {
        this.toastr.error("Failed to load sales orders.");
      }
    });
  }

  filterSalesOrders() {
    const search = this.search.toLowerCase();
    this.filteredSalesOrders = this.salesOrders.filter(order =>
      order.so_number?.toLowerCase().includes(search) ||
      order.customer_name?.toLowerCase().includes(search)
    );
  }

  chooseSalesOrder(item: any): void {
    this.selectedSalesOrder.emit(item);
    this.activeModal.close();
  }

  handleSelectedItems(selectedItems: number[]): void {
    this.selectedItems = selectedItems;
  }

  chooseMultiple(): void {
    if (this.selectedItems.length === 0) {
      alert("Please select at least one sales order.");
      return;
    }

    const selected = this.salesOrders.filter(o => this.selectedItems.includes(o.id));
    this.selectedSalesOrder.emit(selected);
    this.activeModal.close();
  }

  onSubmitForm(): void {
    if (this.method === 'Single') {
      // For future use if "New" sales order modal is needed
    } else {
      this.chooseMultiple();
    }
  }

  closeModal(): void {
    this.activeModal.close();
  }
}
