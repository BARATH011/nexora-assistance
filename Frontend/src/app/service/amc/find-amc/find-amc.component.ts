import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, Output, QueryList, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';

@Component({
  selector: 'app-find-amc',
  templateUrl: './find-amc.component.html',
  styleUrls: ['./find-amc.component.scss']
})
export class FindAmcComponent {

  // Table headers configuration
  tableHeaders = [
    { key: 'amc_no', display: 'AMC No' },
    { key: 'customer_name', display: 'Customer' },
    // { key: 'branch_location', display: 'Branch Location' },
    // { key: 'contact_person', display: 'Contact Person' },
    { key: 'amc_date', display: 'AMC Date', format: 'dateFormat' },
    { key: 'start_date', display: 'Start Date', format: 'dateFormat' },
    { key: 'end_date', display: 'End Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' }
  ];

  // Button configuration for single selection mode
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseAMC(item)
    }
  ];

  loading = false;
  title: any = "Find AMC";
  returnUrl: string | undefined;
  btnName = "Choose";

  model: any = {};

  // Input parameters
  @Input() customer_id: any;              // filter by customer
  @Input() method: any = "AMC";
  @Input() selection_type: any = "multipleSelect";
  @Input() status: string = 'Open';       // Default to Open
  @Input() exclude_ids: any[] = [];       // IDs to exclude (already selected)

  // Output emitter
  @Output() selectedAMC: EventEmitter<any> = new EventEmitter<any>();

  // Data arrays
  inputs: any[] = [];
  filteredAMC: any[];
  amcList: any = [];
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
    this.filteredAMC = this.inputs;
  }

  ngOnInit() {
    if (this.method === "AMC" && this.customer_id) {
      this.getAMCByCustomer();
    } else {
      this.getAllAMC();
    }

    this.masterService.getDataList().subscribe(dataList => {
      this.filteredAMC = dataList;
    });
  }

  getAllAMC() {
    this.loading = true;
    this.apiService.get('service-amc')
      .subscribe(
        data => {
          let amcList = data.data || [];

          if (this.exclude_ids && this.exclude_ids.length > 0) {
            amcList = amcList.filter((c: any) => !this.exclude_ids.includes(c.id));
          }

          if (this.status && this.status !== 'All') {
            amcList = amcList.filter((c: any) => c.status === this.status);
          }

          this.amcList = amcList;
          this.inputs = amcList;
          this.filteredAMC = this.inputs;
          this.loading = false;
          console.log('AMC list:', this.amcList);
        },
        error => {
          console.error('Error fetching AMC:', error);
          this.toastr.error('Failed to load AMC records');
          this.loading = false;
        }
      );
  }

  getAMCByCustomer() {
    this.loading = true;
    this.apiService.get('service-amc/getByCustomerId/' + this.customer_id)
      .subscribe(
        data => {
          let amcList = data.data || [];

          if (this.exclude_ids && this.exclude_ids.length > 0) {
            amcList = amcList.filter((c: any) => !this.exclude_ids.includes(c.id));
          }

          if (this.status && this.status !== 'All') {
            amcList = amcList.filter((c: any) => c.status === this.status);
          }

          this.amcList = amcList;
          this.inputs = amcList;
          this.filteredAMC = this.inputs;
          this.loading = false;
          console.log('AMC by customer:', this.amcList);
        },
        error => {
          console.error('Error fetching AMC by customer:', error);
          this.toastr.error('Failed to load AMC records for this customer');
          this.loading = false;
          this.getAllAMC();
        }
      );
  }

  getAMCById(id: number) {
    this.loading = true;
    this.apiService.get('service-amc/' + id)
      .subscribe(
        data => {
          this.loading = false;
          const amcDetail = data.data;

          if (amcDetail) {
            this.selectedAMC.emit(amcDetail);
            this.activeModal.close();
          }
        },
        error => {
          console.error('Error fetching AMC details:', error);
          this.toastr.error('Failed to load AMC details');
          this.loading = false;
        }
      );
  }

  getAMCByAmcNo(amc_no: string) {
    this.loading = true;
    this.apiService.get('service-amc/getByAmcNo/' + amc_no)
      .subscribe(
        data => {
          this.loading = false;
          const amcDetail = data.data;

          if (amcDetail) {
            this.selectedAMC.emit(amcDetail);
            this.activeModal.close();
          }
        },
        error => {
          console.error('Error fetching AMC by amc_no:', error);
          this.toastr.error('Failed to load AMC');
          this.loading = false;
        }
      );
  }

  handleSelectedItems(selectedItems: any[]): void {
    console.log('Selected Items in Parent Component:', selectedItems);
    this.selectedItems = selectedItems;
    const ids = this.selectedItems.map((item: any) => item.id);
  }

  filterAMC() {
    if (!this.search) {
      this.filteredAMC = this.inputs;
      return;
    }

    const searchTerm = this.search.toLowerCase();
    this.filteredAMC = this.inputs.filter(c =>
      (c.amc_no && c.amc_no.toLowerCase().includes(searchTerm)) ||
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
      this.chooseMultipleAMC();
    }
  }

  chooseAMC(model: any) {
    console.log("Selected AMC ID:", model.id);

    if (this.selection_type === "Single") {
      this.getAMCById(model.id);
    } else {
      this.selectedAMC.emit(model);
      this.activeModal.close();
    }
  }

  chooseMultipleAMC() {
    console.log('Selected Items:', this.selectedItems);

    if (this.selectedItems.length === 0) {
      this.toastr.warning('Please select at least one AMC record');
      return;
    }

    const ids: number[] = this.selectedItems.map((item: any) =>
      typeof item === 'object' && item !== null ? item.id : item
    );

    this.loading = true;

    const selectedDocuments: any[] = [];
    let completedRequests = 0;

    ids.forEach((id) => {
      this.apiService.get('service-amc/' + id)
        .subscribe(
          data => {
            selectedDocuments.push(data.data);
            completedRequests++;

            if (completedRequests === ids.length) {
              this.loading = false;
              console.log('Selected items with details:', selectedDocuments);
              this.selectedAMC.emit(selectedDocuments);
              this.activeModal.close();
            }
          },
          error => {
            console.error(`Error fetching AMC ${id}:`, error);
            completedRequests++;

            if (completedRequests === ids.length) {
              this.loading = false;
              this.selectedAMC.emit(selectedDocuments);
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
    this.filterAMC();
  }

  closeModal() {
    this.activeModal.close();
  }
}