import { ChangeDetectorRef, Component, EventEmitter, Input, Output } from '@angular/core';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ToastrService } from 'ngx-toastr';
import { LoadingService } from 'src/app/_services/loading.service';

@Component({
  selector: 'app-find-component-routing',
  templateUrl: './find-component-routing.component.html',
  styleUrls: ['./find-component-routing.component.scss']
})
export class FindComponentRoutingComponent {

  tableHeaders = [
    { key: 'id', display: 'ID' },
    { key: 'item_no', display: 'Name' },
    { key: 'item_description', display: 'Description' },

  ];

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseComponentRouting(item)
    }
  ];

  loading = false;
  title = "Find Component Routing";
  btnName = "New";

  @Input() method = "Single";
  @Output() selectedComponentRouting: EventEmitter<any> = new EventEmitter<any>();
  
  dataList: any[] = [];
  filteredData: any[] = [];
  search: string = '';
  selectedItems: number[] = [];

  constructor(
    private apiService: ApiService,
    public activeModal: NgbActiveModal,
    private modal: NgbModal,
    private toastr: ToastrService,
    private loadingService: LoadingService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    this.getAll();
  }

  getAll() {
    this.loadingService.show(); 
    this.apiService.get('componentrouting')
      .subscribe(
        data => {
          this.dataList = data.data;
          this.filteredData = [...this.dataList];
          this.loadingService.hide(); 
          console.log('Component Routing Data:', this.dataList);
          this.cdr.detectChanges();
        },
        error => {
          this.loadingService.hide(); 
          console.error(error);
          this.toastr.error('Failed to fetch component routing data.', 'Error');
        }
      );
  }

  filterData() {
    if (!this.search) {
      this.filteredData = [...this.dataList];
      return;
    }
    
    const searchTerm = this.search.toLowerCase();
    this.filteredData = this.dataList.filter(item => 
      (item.item_no && item.item_no.toLowerCase().includes(searchTerm)) ||
      (item.item_description && item.item_description.toLowerCase().includes(searchTerm)) ||
      (item.id && item.id.toString().includes(searchTerm))
    );
  }

  chooseComponentRouting(item: any) {
    this.selectedComponentRouting.emit(item);
    this.activeModal.close();
  }

  onSubmitForm() {
    if (this.method === "Single") {
      // Open add new modal if needed
    } else if (this.method === "multipleSelect") {
      this.chooseMultipleComponentRoutings();
    }
  }

  chooseMultipleComponentRoutings() {
    if (this.selectedItems.length === 0) {
      this.toastr.warning('Please select at least one item.', 'Warning');
      return;
    }

    const selectedItems = this.dataList.filter(item => 
      this.selectedItems.includes(item.id)
    );
    
    this.selectedComponentRouting.emit(selectedItems);
    this.activeModal.close();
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

  closeModal() {
    this.activeModal.close();
  }
}