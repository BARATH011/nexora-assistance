import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';

/**
 * Find / select a Service Invoice.
 * Mirrors FindPmsComponent's structure and conventions.
 *
 * NOTE: A Service Invoice has a header only - it carries no line items of
 * its own (see serviceInvoiceAuditConfig.itemFields = [] on the backend).
 * Its `pms_no` points back to the AMC/PMS contract it was raised against.
 * Consumers that want "the items on this invoice" should resolve the
 * linked AMC via `service-pms/getByPmsNo/:pms_no` and read its
 * `equipment_info` - see AddPmsComponent.loadServiceInvoiceDetails().
 */
@Component({
  selector: 'app-find-service-invoice',
  templateUrl: './find-service-invoice.component.html',
  styleUrls: ['./find-service-invoice.component.scss']
})
export class FindServiceInvoiceComponent {

  // Table headers configuration
  tableHeaders = [
    { key: 'service_invoice_no', display: 'Invoice No' },
    { key: 'customer_name', display: 'Customer' },
    { key: 'amc_no', display: 'AMC NO' },
    { key: 'invoice_date', display: 'Invoice Date', format: 'dateFormat' },
    { key: 'due_date', display: 'Due Date', format: 'dateFormat' },
    { key: 'total', display: 'Total' },
    { key: 'status', display: 'Status' }
  ];

  // Button configuration for single selection mode
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseServiceInvoice(item)
    }
  ];

  loading = false;
  title: any = "Find Service Invoice";
  returnUrl: string | undefined;
  btnName = "Choose";

  model: any = {};

  // Input parameters
  @Input() customer_id: any;              // filter by customer
  @Input() pms_no: any;                   // filter to invoices raised against a specific AMC
  @Input() method: any = "ServiceInvoice";
  @Input() selection_type: any = "Single"; // "Single" | "multipleSelect"
  @Input() status: string = 'All';
  @Input() exclude_ids: any[] = [];       // IDs to exclude (already selected)

  // Output emitter
  @Output() selectedServiceInvoice: EventEmitter<any> = new EventEmitter<any>();

  // Data arrays
  inputs: any[] = [];
  filteredServiceInvoice: any[];
  invoiceList: any = [];
  selectedItems: any[] = [];

  search: any;
  footer_flg: boolean = true;

  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    public activeModal: NgbActiveModal
  ) {
    this.filteredServiceInvoice = this.inputs;
  }

  ngOnInit() {
    if (this.customer_id) {
      this.getServiceInvoiceByCustomer();
    } else {
      this.getAllServiceInvoice();
    }
  }

  getAllServiceInvoice() {
    this.loading = true;
    this.apiService.get('serviceinvoice')
      .subscribe(
        data => {
          let list = data.data || [];
          list = this.applyFilters(list);

          this.invoiceList = list;
          this.inputs = list;
          this.filteredServiceInvoice = this.inputs;
          this.loading = false;
        },
        error => {
          console.error('Error fetching service invoices:', error);
          this.toastr.error('Failed to load service invoices');
          this.loading = false;
        }
      );
  }

  getServiceInvoiceByCustomer() {
    this.loading = true;
    this.apiService.get('serviceinvoice/getByCustomerId/' + this.customer_id)
      .subscribe(
        data => {
          let list = data.data || [];
          list = this.applyFilters(list);

          this.invoiceList = list;
          this.inputs = list;
          this.filteredServiceInvoice = this.inputs;
          this.loading = false;
        },
        error => {
          console.error('Error fetching service invoices by customer:', error);
          this.toastr.error('Failed to load service invoices for this customer');
          this.loading = false;
          this.getAllServiceInvoice();
        }
      );
  }

  private applyFilters(list: any[]): any[] {
    if (this.exclude_ids && this.exclude_ids.length > 0) {
      list = list.filter((c: any) => !this.exclude_ids.includes(c.id));
    }
    if (this.pms_no) {
      list = list.filter((c: any) => c.pms_no === this.pms_no);
    }
    if (this.status && this.status !== 'All') {
      list = list.filter((c: any) => c.status === this.status);
    }
    return list;
  }

  getServiceInvoiceById(id: number) {
    this.loading = true;
    this.apiService.get('serviceinvoice/' + id)
      .subscribe(
        data => {
          this.loading = false;
          const detail = data.data;

          if (detail) {
            this.selectedServiceInvoice.emit(detail);
            this.activeModal.close();
          }
        },
        error => {
          console.error('Error fetching service invoice details:', error);
          this.toastr.error('Failed to load service invoice details');
          this.loading = false;
        }
      );
  }

  handleSelectedItems(selectedItems: any[]): void {
    this.selectedItems = selectedItems;
  }

  filterServiceInvoice() {
    if (!this.search) {
      this.filteredServiceInvoice = this.inputs;
      return;
    }

    const searchTerm = this.search.toLowerCase();
    this.filteredServiceInvoice = this.inputs.filter(c =>
      (c.service_invoice_no && c.service_invoice_no.toString().toLowerCase().includes(searchTerm)) ||
      (c.customer_name && c.customer_name.toLowerCase().includes(searchTerm)) ||
      (c.pms_no && c.pms_no.toString().toLowerCase().includes(searchTerm)) ||
      (c.status && c.status.toLowerCase().includes(searchTerm))
    );
  }

  onSubmitForm() {
    if (this.selection_type === "Single") {
      this.closeModal();
    } else if (this.selection_type === "multipleSelect") {
      this.chooseMultipleServiceInvoice();
    }
  }

  chooseServiceInvoice(model: any) {
    console.log("Selected Service Invoice ID:", model.id);

    if (this.selection_type === "Single") {
      this.getServiceInvoiceById(model.id);
    } else {
      this.selectedServiceInvoice.emit(model);
      this.activeModal.close();
    }
  }

  chooseMultipleServiceInvoice() {
    if (this.selectedItems.length === 0) {
      this.toastr.warning('Please select at least one Service Invoice');
      return;
    }

    const ids: number[] = this.selectedItems.map((item: any) =>
      typeof item === 'object' && item !== null ? item.id : item
    );

    this.loading = true;

    const selectedDocuments: any[] = [];
    let completedRequests = 0;

    ids.forEach((id) => {
      this.apiService.get('serviceinvoice/' + id)
        .subscribe(
          data => {
            selectedDocuments.push(data.data);
            completedRequests++;

            if (completedRequests === ids.length) {
              this.loading = false;
              this.selectedServiceInvoice.emit(selectedDocuments);
              this.activeModal.close();
            }
          },
          error => {
            console.error(`Error fetching service invoice ${id}:`, error);
            completedRequests++;

            if (completedRequests === ids.length) {
              this.loading = false;
              this.selectedServiceInvoice.emit(selectedDocuments);
              this.activeModal.close();
            }
          }
        );
    });
  }

  onCheckboxChange(event: any, itemId: number): void {
    if (event.target.checked) {
      this.selectedItems.push(itemId);
    } else {
      const index = this.selectedItems.indexOf(itemId);
      if (index > -1) {
        this.selectedItems.splice(index, 1);
      }
    }
  }

  clearSearch() {
    this.search = '';
    this.filterServiceInvoice();
  }

  closeModal() {
    this.activeModal.close();
  }
}