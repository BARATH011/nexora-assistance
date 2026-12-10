import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AddstageComponent } from '../addstage/addstage.component';

@Component({
  selector: 'app-findstage',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './findstage.component.html',
  styleUrl: './findstage.component.scss'
})
export class FindstageComponent {
  tableHeaders = [

    { key: 'stage_name', display: 'Stage Name' },
    { key: 'stage_description', display: 'Stage Description' },
    { key: 'no_of_approval', display: 'Athorizer Required' },
    { key: 'no_of_rejection', display: 'Rejection' },

  ];

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse(item)
    },
    // {
    //   name: 'Delete',
    //   class: 'btn-danger',
    //   onclick: (item: any) => this.chooseWhse(item)
    // },
    // {
    //   name: 'Activate',
    //   class: 'btn-success',
    //   onclick: (item: any) => this.chooseWhse(item)
    // }
  ];


  loading = false;
  title: any = "Find Approval Stage";
  returnUrl: string | undefined;
  btnName = "New";

  @Input() item_listed: any;
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, stage_name: string, stage_description: string, no_of_approval: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;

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
    this.getAll();
    this.masterService.getDataList().subscribe(dataList => {
      this.filteredWarehouses = dataList;
    });
  }

  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.stage_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.stage_description.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.no_of_approval.toLowerCase().includes(this.search.toLowerCase())
    );
  }

  getAll() {
    this.apiService.get('approvalstage')
      .subscribe(
        data => {
          //  console.log(data.message);
          this.inputs = data.data;
          this.filteredWarehouses = this.inputs;
        });
  }

  chooseWhse(item: any) {
    // this.additemComponent.selectedWarehouse(model);
    this.selectedWarehouse.emit(item);
    //console.log("model", item);
    this.activeModal.close();
  }



  openAddWhseModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.modal.open(AddstageComponent, modalOptions);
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
