import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AdditemComponent } from '../../items/additem/additem.component';
import { AdduserComponent } from '../adduser/adduser.component';

@Component({
  selector: 'app-finduser',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './finduser.component.html',
  styleUrl: './finduser.component.scss'
})
export class FinduserComponent {
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'code', display: 'User Code' },
    { key: 'name', display: 'User Name' },
    { key: 'email', display: 'Email' },
    { key: 'department.name', display: 'Department' },
    { key: 'branch', display: 'Branch' },
    //{key:'status', display:'Status'},
  ];

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse1(item)
    }
  ];

  loading = false;
  title: any = "Find Users";
  returnUrl: string | undefined;

  @Input() method: any = "multipleSelect";
  @Input() item_listed: any;
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;

  selectedItems: any[] = [];
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[];

  get btnName(): string {
    if (this.selectedItems && this.selectedItems.length > 0) {
      return `Choose (${this.selectedItems.length})`;
    }
    return this.method === 'Single' ? 'New' : 'Choose';
  }

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modal: NgbModal,
    private modalService: ModalService,
    private apiService: ApiService,
    private cdr: ChangeDetectorRef,
    private zone: NgZone,
    private toastr: ToastrService,
    private masterService: MasterdataService,
    public activeModal: NgbActiveModal,
    private warehouseService: WarehouseService
  ) {
    this.filteredWarehouses = this.inputs;
  }

  ngOnInit() {
    this.getAll();
    this.masterService.getDataList().subscribe(dataList => {
      this.filteredWarehouses = dataList;
    });
  }

  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.first_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
    );
  }

  getAll() {
    this.apiService.get('users')
      .subscribe(
        data => {
          this.locationList = data.data;
          this.inputs = data.data;
          this.filteredWarehouses = this.inputs;
          console.log('this.locationList:' + JSON.stringify(this.locationList));
        });
  }

  onSubmitForm() {
    if (this.selectedItems && this.selectedItems.length > 0) {
      this.chooseWhse();
    } else if (this.method === 'Single') {
      this.openAddWhseModal();
    } else {
      this.chooseWhse();
    }
  }

  handleSelectedItems(selectedItems: any[]): void {
    console.log('Selected Users in FinduserComponent:', selectedItems);
    this.selectedItems = selectedItems;
  }

  chooseWhse() {
    if (!this.selectedItems || this.selectedItems.length === 0) {
      this.toastr.warning('Please select at least one user.', 'Warning');
      return;
    }
    this.selectedWarehouse.emit(this.selectedItems);
    this.activeModal.close();
  }

  chooseWhse1(model: any) {
    this.selectedWarehouse.emit(model);
    console.log("model", model);
    this.activeModal.close();
  }

  openAddWhseModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.modal.open(AdduserComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
  }

  closeModal() {
    this.activeModal.close();
  }
}