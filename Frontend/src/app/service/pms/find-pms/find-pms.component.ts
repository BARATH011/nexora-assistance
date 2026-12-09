import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-find-pms',
  templateUrl: './find-pms.component.html',
  styleUrls: ['./find-pms.component.scss']
})
export class FindPmsComponent {

  // Table headers configuration
  tableHeaders = [
    { key: 'pms_no', display: 'PMS No' },
    { key: 'customer_name', display: 'Customer' },
    // { key: 'branch_location', display: 'Branch Location' },
    // { key: 'contact_person', display: 'Contact Person' },
    { key: 'pms_date', display: 'PMS Date', format: 'dateFormat' },
    { key: 'start_date', display: 'Start Date', format: 'dateFormat' },
    { key: 'end_date', display: 'End Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' }
  ];

  // Button configuration for single selection mode
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.choosePMS(item)
    }
  ];

  loading = false;
  title: any = "Find PMS";
  returnUrl: string | undefined;
  btnName = "Choose";

  model: any = {};

  // Input parameters
  @Input() customer_id: any;              // filter by customer
  @Input() method: any = "PMS";
  @Input() selection_type: any = "multipleSelect";
  @Input() status: string = 'Open';       // Default to Open
  @Input() exclude_ids: any[] = [];       // IDs to exclude (already selected)

  // Output emitter
  @Output() selectedPMS: EventEmitter<any> = new EventEmitter<any>();

  // Data arrays
  inputs: any[] = [];
  filteredPMS: any[];
  pmsList: any = [];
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
    this.filteredPMS = this.inputs;
  }

  ngOnInit() {
    if (this.method === "PMS" && this.customer_id) {
      this.getPMSByCustomer();
    } else {
      this.getAllPMS();
    }

    this.masterService.getDataList().subscribe(dataList => {
      this.filteredPMS = dataList;
    });
  }

  getAllPMS() {
    this.loading = true;
    this.apiService.get('service-pms')
      .subscribe(
        data => {
          let pmsList = data.data || [];

          if (this.exclude_ids && this.exclude_ids.length > 0) {
            pmsList = pmsList.filter((c: any) => !this.exclude_ids.includes(c.id));
          }

          if (this.status && this.status !== 'All') {
            pmsList = pmsList.filter((c: any) => c.status === this.status);
          }

          this.pmsList = pmsList;
          this.inputs = pmsList;
          this.filteredPMS = this.inputs;
          this.loading = false;
          console.log('PMS list:', this.pmsList);
        },
        error => {
          console.error('Error fetching PMS:', error);
          this.toastr.error('Failed to load PMS records');
          this.loading = false;
        }
      );
  }

  getPMSByCustomer() {
    this.loading = true;
    this.apiService.get('service-pms/getByCustomerId/' + this.customer_id)
      .subscribe(
        data => {
          let pmsList = data.data || [];

          if (this.exclude_ids && this.exclude_ids.length > 0) {
            pmsList = pmsList.filter((c: any) => !this.exclude_ids.includes(c.id));
          }

          if (this.status && this.status !== 'All') {
            pmsList = pmsList.filter((c: any) => c.status === this.status);
          }

          this.pmsList = pmsList;
          this.inputs = pmsList;
          this.filteredPMS = this.inputs;
          this.loading = false;
          console.log('PMS by customer:', this.pmsList);
        },
        error => {
          console.error('Error fetching PMS by customer:', error);
          this.toastr.error('Failed to load PMS records for this customer');
          this.loading = false;
          this.getAllPMS();
        }
      );
  }

  getPMSById(id: number) {
    this.loading = true;
    this.apiService.get('service-pms/' + id)
      .subscribe(
        data => {
          this.loading = false;
          const pmsDetail = data.data;

          if (pmsDetail) {
            this.selectedPMS.emit(pmsDetail);
            this.activeModal.close();
          }
        },
        error => {
          console.error('Error fetching PMS details:', error);
          this.toastr.error('Failed to load PMS details');
          this.loading = false;
        }
      );
  }

  getPMSByPmsNo(pms_no: string) {
    this.loading = true;
    this.apiService.get('service-pms/getByPmsNo/' + pms_no)
      .subscribe(
        data => {
          this.loading = false;
          const pmsDetail = data.data;

          if (pmsDetail) {
            this.selectedPMS.emit(pmsDetail);
            this.activeModal.close();
          }
        },
        error => {
          console.error('Error fetching PMS by pms_no:', error);
          this.toastr.error('Failed to load PMS');
          this.loading = false;
        }
      );
  }

  handleSelectedItems(selectedItems: any[]): void {
    console.log('Selected Items in Parent Component:', selectedItems);
    this.selectedItems = selectedItems;
    const ids = this.selectedItems.map((item: any) => item.id);
  }

  filterPMS() {
    if (!this.search) {
      this.filteredPMS = this.inputs;
      return;
    }

    const searchTerm = this.search.toLowerCase();
    this.filteredPMS = this.inputs.filter(c =>
      (c.pms_no && c.pms_no.toLowerCase().includes(searchTerm)) ||
      (c.customer_name && c.customer_name.toLowerCase().includes(searchTerm)) ||
      (c.branch_location && c.branch_location.toLowerCase().includes(searchTerm)) ||
      (c.contact_person && c.contact_person.toLowerCase().includes(searchTerm)) ||
      (c.status && c.status.toLowerCase().includes(searchTerm))
    );
  }

  onSubmitForm() {
    if (this.selection_type === "Single") {
      this.closeModal();
    } else if (this.selection_type === "multipleSelect") {
      this.chooseMultiplePMS();
    }
  }

  choosePMS(model: any) {
    console.log("Selected PMS ID:", model.id);

    if (this.selection_type === "Single") {
      this.getPMSById(model.id);
    } else {
      this.selectedPMS.emit(model);
      this.activeModal.close();
    }
  }

  chooseMultiplePMS() {
    console.log('Selected Items:', this.selectedItems);

    if (this.selectedItems.length === 0) {
      this.toastr.warning('Please select at least one PMS record');
      return;
    }

    const ids: number[] = this.selectedItems.map((item: any) =>
      typeof item === 'object' && item !== null ? item.id : item
    );

    this.loading = true;

    const selectedDocuments: any[] = [];
    let completedRequests = 0;

    ids.forEach((id) => {
      this.apiService.get('service-pms/' + id)
        .subscribe(
          data => {
            selectedDocuments.push(data.data);
            completedRequests++;

            if (completedRequests === ids.length) {
              this.loading = false;
              console.log('Selected items with details:', selectedDocuments);
              this.selectedPMS.emit(selectedDocuments);
              this.activeModal.close();
            }
          },
          error => {
            console.error(`Error fetching PMS ${id}:`, error);
            completedRequests++;

            if (completedRequests === ids.length) {
              this.loading = false;
              this.selectedPMS.emit(selectedDocuments);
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
    console.log('Selected Items:', this.selectedItems);
  }

  clearSearch() {
    this.search = '';
    this.filterPMS();
  }

  closeModal() {
    this.activeModal.close();
  }
}