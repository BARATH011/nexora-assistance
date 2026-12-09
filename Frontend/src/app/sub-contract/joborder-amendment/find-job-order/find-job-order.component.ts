import { ChangeDetectorRef, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-find-job-order',
  templateUrl: './find-job-order.component.html',
  styleUrls: ['./find-job-order.component.scss']
})
export class FindJobOrderComponent {
  tableHeaders = [
    { key: 'job_order_no', display: 'Job Order No' },
    { key: 'order_date', display: 'Order Date', format: 'dateFormat' },
    { key: 'status', display: 'Status' },
    { key: 'priority', display: 'Priority' }
  ];

  //  tableHeaders = [
  //   { key: 'job_order_no', display: 'Job Order No' },
  //   { 
  //     key: 'order_date', 
  //     display: 'Order Date',
  //     format: (value: string) => this.formatDate(value)
  //   },
  //   { key: 'status', display: 'Status' },
  //   { key: 'priority', display: 'Priority' }
  // ];

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseJobOrder(item)
    }
  ];

  loading = false;
  title = "Find Job Order";
  btnName = "New";

  @Input() method = "Single";
  @Output() selectedJobOrder: EventEmitter<any> = new EventEmitter<any>();

  dataList: any[] = [];
  filteredData: any[] = [];
  search: string = '';
  selectedItems: number[] = [];
  @Input() type: any = "jo_list";

  constructor(
    private apiService: ApiService,
    public activeModal: NgbActiveModal,
    private toastr: ToastrService,
    private loadingService: LoadingService,
    private cdr: ChangeDetectorRef
  ) {}
//getPendingList
  ngOnInit() {
    this.getAll();

     if(this.type == "getPendingList")
              {
               this.getPendingList();
              }
            else {           
              this.getAll();
            }
  }

  getAll() {
    this.loadingService.show();
    this.apiService.get('joborder/list')
      .subscribe(
        data => {
          this.dataList = data.data;
          console.log("dataList", this.dataList);
          
          this.filteredData = [...this.dataList];
          this.loadingService.hide();
          this.cdr.detectChanges();
        },
        error => {
          this.loadingService.hide();
          console.error(error);
          this.toastr.error('Failed to fetch job orders.', 'Error');
        }
      );
  }
  getPendingList() {
    this.loadingService.show();
    this.apiService.get('joborder/get_pendinglist')
      .subscribe(
        data => {
          this.dataList = data.data;
          console.log("dataList", this.dataList);
          
          this.filteredData = [...this.dataList];
          this.loadingService.hide();
          this.cdr.detectChanges();
        },
        error => {
          this.loadingService.hide();
          console.error(error);
          this.toastr.error('Failed to fetch job orders.', 'Error');
        }
      );
  }

  formatDate(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  }

  filterData() {
    if (!this.search) {
      this.filteredData = [...this.dataList];
      return;
    }

    const searchTerm = this.search.toLowerCase();
    this.filteredData = this.dataList.filter(item =>
      (item.job_order_no && item.job_order_no.toLowerCase().includes(searchTerm)) ||
      (item.description && item.description.toLowerCase().includes(searchTerm)) ||
      (item.id && item.id.toString().includes(searchTerm))
    );
  }

  chooseJobOrder(item: any) {
    this.selectedJobOrder.emit(item);
    this.activeModal.close();
  }

  onSubmitForm() {
    if (this.method === "Single") {
      // Optionally add new job order logic
    } else if (this.method === "multipleSelect") {
      this.chooseMultipleJobOrders();
    }
  }

  chooseMultipleJobOrders() {
    if (this.selectedItems.length === 0) {
      this.toastr.warning('Please select at least one job order.', 'Warning');
      return;
    }

    const selected = this.dataList.filter(item =>
      this.selectedItems.includes(item.id)
    );

    this.selectedJobOrder.emit(selected);
    this.activeModal.close();
  }

  closeModal() {
    this.activeModal.close();
  }
}
