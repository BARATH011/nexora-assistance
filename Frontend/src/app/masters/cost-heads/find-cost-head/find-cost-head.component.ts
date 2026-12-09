import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { ToastrService } from 'ngx-toastr';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AddHeadsComponent } from '../add-heads/add-heads.component';

@Component({
  selector: 'app-find-cost-head',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './find-cost-head.component.html',
  styleUrl: './find-cost-head.component.scss'
})
export class FindCostHeadComponent {


  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'name', display: 'Cost Head' },
    { key: 'cost_type', display: 'Cost Type' },
  ];
  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse1(item)
    }
  ];
  @Input() method: any = "Single";
  @Input() cost_type_id: any = 'All';
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;

  selectedItems: number[] = [];
  loading = false;
  title: any = "Find Cost Center";
  returnUrl: string | undefined;
  btnName = "New";
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[];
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
    private warehouseService: WarehouseService,

  ) {
    this.filteredWarehouses = this.inputs;
  }

  ngOnInit() {

    if (this.method == "Single") {
      this.btnName = "New"
    }
    else if (this.method == "multipleSelect") {
      this.btnName = "Choose"
    }
    this.getAll(this.cost_type_id);
    this.warehouseService.getBpprojectList().subscribe(dataList => {
      console.log("dataList:", dataList)
      this.filteredWarehouses = dataList;
    });

  }

  handleSelectedItems(selectedItems: number[]): void {
    console.log('Selected Items received from app-data-table:', selectedItems); // Debugging
    this.selectedItems = selectedItems; // Update parent `selectedItems`
  }

  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.first_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
    );
  }

  getAll(cost_type_id: any) {
    let url = "";
    if (cost_type_id == 'All') {
      url = 'costheads';
    }
    else {
      url = 'costheads/getByCostType/' + cost_type_id;
    }
    this.apiService.get(url)
      .subscribe(
        data => {
          //  console.log(data.message);
          this.locationList = data.data;
          this.inputs = data.data;
          //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
          this.filteredWarehouses = this.inputs;
          console.log('this.locationList:' + JSON.stringify(this.locationList));
        });
  }

  chooseWhse1(model: any) {
    // this.additemComponent.selectedWarehouse(model);
    this.selectedWarehouse.emit(model);
    console.log("model", model);
    this.activeModal.close();
  }

  chooseWhse() {
    console.log('selected_chk:', [...this.selectedItems]);

    if (this.selectedItems.length === 0) {
      alert('Please select at least one.');
      return;
    }

    this.selectedWarehouse.emit([...this.selectedItems]); // Emit the array of selected items
    console.log('Emitted Selected Items:', [...this.selectedItems]);

    this.activeModal.close();
  }

  onSubmitForm() {
    if (this.method == "Single") {
      this.openAddWhseModal();
    }
    else if (this.method == "multipleSelect") {
      this.chooseWhse();
    }
  }

  openAddWhseModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.modal.open(AddHeadsComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    // const modalRef =  this.modalService.showStaticModal('lg','Add Item', AddwarehouseComponent);
    // modalRef.componentInstance.filteredWarehouses.subscribe((warehouse: any) => {
    //   this.getAll();
    // });
  }

  closeModal() {
    this.activeModal.close();

  }

}
