import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-find-spare-delivery',
  templateUrl: './find-spare-delivery.component.html',
  styleUrls: ['./find-spare-delivery.component.scss']
})
export class FindSpareDeliveryComponent implements OnInit {
  tableHeaders = [
    { key: 'delivery_no', display: 'Delivery No' },
    { key: 'name', display: 'Customer' },
    { key: 'service_call_no', display: 'Service Call No' },
    { key: 'delivery_mode', display: 'Mode' },
    { key: 'delivery_date', display: 'Delivery Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
  ];

  loading = false;
  title = 'Find Spare Delivery';
  btnName = 'Add Selected';
  deliveries: any[] = [];
  filteredDeliveries: any[] = [];
  selectedItems: any[] = [];
  search: string = '';

  @Input() customer_id: any;
  // Emits every chosen delivery's full detail (header + items) at once
  @Output() selectedSpareDeliveries = new EventEmitter<any[]>();

  constructor(
    public activeModal: NgbActiveModal,
    private apiService: ApiService,
    private toastr: ToastrService
  ) {}

  ngOnInit() {
    this.loadDeliveries();
  }

  loadDeliveries() {
    this.loading = true;
    const url = this.customer_id
      ? 'sparedelivery/getByCustId/' + this.customer_id
      : 'sparedelivery';

    this.apiService.get(url).subscribe({
      next: (data) => {
        this.deliveries = (data.data || []).filter((d: any) => !d.is_invoiced);
        this.filteredDeliveries = this.deliveries;
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading spare deliveries:', error);
        this.toastr.error('Failed to load spare deliveries');
        this.loading = false;
      }
    });
  }

  filterSpareDeliveries() {
    const term = (this.search || '').toLowerCase().trim();
    if (!term) {
      this.filteredDeliveries = this.deliveries;
      return;
    }
    this.filteredDeliveries = this.deliveries.filter((d: any) =>
      (d.delivery_no || '').toLowerCase().includes(term) ||
      (d.name || '').toLowerCase().includes(term) ||
      (d.service_call_no || '').toLowerCase().includes(term)
    );
  }

  clearSearch() {
    this.search = '';
    this.filteredDeliveries = this.deliveries;
  }

  // The data-table emits every currently-checked row (on checkbox toggle,
  // for either check or uncheck) — replace, don't accumulate.
  handleSelectedItems(newlyEmittedItems: any[]): void {
    this.selectedItems = [...(newlyEmittedItems || [])];
  }

  onSubmitForm() {
    if (!this.selectedItems.length) {
      this.toastr.warning('Select at least one spare delivery first', 'Warning');
      return;
    }

    this.loading = true;
    const requests = this.selectedItems.map((item: any) =>
      this.apiService.get('sparedelivery/' + item.id).toPromise().catch(() => null)
    );

    Promise.all(requests).then((responses: any[]) => {
      const details = responses.filter((r: any) => r && r.status === 'success').map((r: any) => r.data);
      this.loading = false;
      if (!details.length) {
        this.toastr.error('Failed to load the selected spare deliveries');
        return;
      }
      this.selectedSpareDeliveries.emit(details);
      this.activeModal.close();
    }).catch(() => {
      this.loading = false;
      this.toastr.error('Failed to load the selected spare deliveries');
    });
  }
}
