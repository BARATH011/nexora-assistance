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
import { AddwarehouseComponent } from '../addwarehouse/addwarehouse.component';
@Component({
  selector: 'app-findwhse',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './findwhse.component.html',
  styleUrl: './findwhse.component.scss'
})
export class FindwhseComponent {
  rowBtnConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse(item)
    }
  ];
  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'warehouse_code', display: 'Code' },
    { key: 'warehouse_name', display: 'Name' },

    //{key:'status', display:'Status'},
  ];

  @Input() country_id: any;
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, warehouse_name: string, warehouse_code: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;

  loading = false;
  title: any = "Find WareHouse";
  returnUrl: string | undefined;
  btnName = "New";
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[];
  dataList: any;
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
    this.getAll();
    this.masterService.getDataList().subscribe(dataList => {
      this.filteredWarehouses = dataList;
    });
  }

  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.warehouse_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.warehouse_code.toLowerCase().includes(this.search.toLowerCase())
    );
  }

  getAll() {
    this.apiService.get('warehouses')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.locationList = data.data;
          this.inputs = data.data;
          this.dataList = data.data;
          //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
          this.filteredWarehouses = this.inputs;
          console.log('this.locationList:' + JSON.stringify(this.locationList));
        });
  }

  chooseWhse(model: any) {
    // this.additemComponent.selectedWarehouse(model);
    this.selectedWarehouse.emit(model);
    console.log("model", model);
    this.activeModal.close();
  }

  // addInput(model:any) {
  //   console.log("model:",model);
  //   if (model && model.warehouse_code === "") 
  //     {
  //       this.toastr.error("Please enter the code", 'Error');
  //       return;
  //     }
  //     if (model && model.warehouse_name === "") 
  //       {
  //         this.toastr.error("Please enter the name", 'Error');
  //         return;
  //       }
  //   if (!this.inputs) {
  //     this.inputs = []; // Initialize inputs array if it's not already initialized
  //   }
  //  // this.inputs.push({ id: '', name: '' });
  //   setTimeout(() => { // Use setTimeout to wait for the input field to be rendered
  //     const inputElements = this.inputFields.toArray();
  //     const lastInputElement = inputElements[inputElements.length - 1];
  //     if (lastInputElement) {
  //       lastInputElement.nativeElement.focus(); // Focus the last input field
  //     }
  //   });
  //    console.log("model:", model);
  //   if (model && model.id === "") 
  //   {
  //     this.saveItem(model);
  //   }
  //   else{
  //     this.updateItem(model);
  //   }
  // }

  // onInputChange(event: any, index: number) {
  //   this.inputs[index].warehouse_name = event.target.value;
  // }

  // saveItem(model: any){

  //   this.apiService.post('states/add', model)
  //   .subscribe(
  //       data => {
  //         if(data.status == "success")
  //         {    
  //           this.toastr.success(data.message, 'Success');
  //          // this.getAll();
  //          this.locationList = data.data;
  //          this.inputs = data.data;
  //          this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
  //         //this.modalService.close();
  //         console.log(' this.locationLit-insert---:',  this.locationList)

  //         }
  //         else{
  //           this.toastr.success(data.message, 'Error');
  //         }
  //       });

  //  }

  //  updateItem(model: any){

  //   let itemId = model.id;
  //   this.apiService.post('states/update/'+itemId, model)
  //   .subscribe(
  //       data => {
  //         if(data.status == "success")
  //         {    
  //           this.toastr.success(data.message, 'Success');
  //           this.locationList = data.data;
  //          this.inputs = data.data;
  //          this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
  //          console.log(' this.locationLit-update---:',  this.locationList)
  //          //this.getAll();
  //          this.cdr.detectChanges();
  //         // console.log('this.branchList:'+JSON.stringify(this.branchList));

  //          //this.modalService.close();

  //         }else{
  //           this.toastr.success(data.message, 'Error');
  //         }
  //       });
  //  }

  openAddWhseModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.modal.open(AddwarehouseComponent, modalOptions);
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
