import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AdditemComponent } from '../../items/additem/additem.component';
import { AddmachineComponent } from '../addmachine/addmachine.component';

@Component({
  selector: 'app-findmachine',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './findmachine.component.html',
  styleUrl: './findmachine.component.scss'
})
export class FindmachineComponent {



  tableHeaders = [
    // {key:'id', display:'#' },
    // { key: 'name', display: 'Usage' },
    { key: 'machine_no', display: 'Machine/Tool No' },
    { key: 'description', display: 'Machine/Tool Name' },
    { key: 'qty', display: 'Minimum Qty.' },
    { key: 'setup_time', display: 'Setup Time For Min Qty' },
    { key: 'setup_time', display: 'Setup Time Measr.' },
    { key: 'setup_time', display: '	Setup Time' },
    { key: 'setup_time', display: 'Setup Time Measr.' },
    { key: 'setup_time', display: 'Alt Setup Time' },
    { key: 'setup_time', display: 'Setup Time Measr.' },
    { key: 'setup_time', display: 'Setup Time 2' },
    { key: 'setup_time', display: 'Setup Time Measr.' },
    { key: 'setup_time', display: 'Setup Time 3' },
    { key: 'setup_time', display: 'Setup Time Measr.' },
    { key: 'setup_time', display: 'Cycle Time' },
    { key: 'setup_time', display: 'Cycle Time Measr.' },
    { key: 'setup_time', display: 'Handling Time' },
    { key: 'setup_time', display: 'Handling Time Measr.' },
    { key: 'setup_time', display: 'Qty Per Hr.' },
    { key: 'mc_hr_rate', display: 'M/c Hr Rate' },
    { key: 'activity_cost', display: 'Activity Cost' },
    { key: 'labour_qty', display: 'Labour Min./Qty' },
    { key: 'labour_type', display: 'Labour Type' },
    { key: 'labour_rate_per_hour', display: 'Labour Hr.Rate' },
    { key: 'activity_labour_cost', display: 'Activity Labour Cost' },
    { key: 'consumable_cost', display: 'Consumable Cost' },
    { key: 'total', display: 'Total' },

    // {key:'status', display:'Status'},
  ];


  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse1(item)
    }
  ];

  loading = false;
  title: any = "Find Machine";
  returnUrl: string | undefined;
  btnName = "Choose";

  model: any = {

  };
  @Input() item_listed: any;
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
  @Input() method: any = "Single";

  selectedItems: number[] = [];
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
    private additemComponent: AdditemComponent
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


    this.getAll();
    this.masterService.getDataList().subscribe(dataList => {
      this.filteredWarehouses = dataList;
    });
  }

  onSubmitForm() {
    if (this.method == "Single") {
      this.openAddWhseModal();
    }
    else if (this.method == "multipleSelect") {
      this.chooseWhse();
    }
  }
  chooseWhse1(model: any) {
    //alert(1);
    // this.additemComponent.selectedWarehouse(model);
    this.selectedWarehouse.emit(model);
    console.log("model", model);
    this.activeModal.close();
  }
  handleSelectedItems(selectedItems: any[]): void {
    console.log('Selected Items in Parent Component:', selectedItems);
    // Handle selected items as needed
    this.selectedItems = selectedItems;

  }

  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.first_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
    );
  }


  getAll() {
    this.apiService.get('machine')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.locationList = data.data;
          this.inputs = data.data;
          //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
          this.filteredWarehouses = data.data;
          console.log('this.locationList:' + JSON.stringify(this.locationList));
        });
  }

  getById(id) {
    this.apiService.get('machine/' + id)
      .subscribe(
        data => {
          //  console.log(data.message);
          return data.data;

        });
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
  /*
  async chooseWhse() {
    console.log('selected_chk:', this.selectedItems);
    if (this.selectedItems.length == 0) {
      alert('Please select atleast one.');
      return;
    }

    this.apiService.get('machine/' + this.selectedItems)
      .subscribe(
        data => {
          //  console.log(data.message);

          const items = data.data;

          this.selectedWarehouse.emit(items);
          this.activeModal.close();
        });

  }
*/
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


  openAddWhseModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.modal.open(AddmachineComponent, modalOptions);
    modalRef.componentInstance.modalRef = modalRef;
    // const modalRef =  this.modalService.showStaticModal('lg','Add Item', AddwarehouseComponent);
    // modalRef.componentInstance.filteredWarehouses.subscribe((warehouse: any) => {
    //   this.getAll();
    // });
  }

  closeModal() {
    this.activeModal.close();
    // Remove objects with empty id and name properties
    //this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");

    //console.log(' this.locationLit----:',  this.locationList)
    // this.warehouseService.setStateList(this.locationList);
  }

}
