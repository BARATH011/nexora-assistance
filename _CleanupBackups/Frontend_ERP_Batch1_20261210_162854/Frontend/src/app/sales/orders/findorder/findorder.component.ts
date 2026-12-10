import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AddorderComponent } from '../addorder/addorder.component';

@Component({
  selector: 'app-findorder',
  // standalone:true,
  // imports:[SharedModule],
  templateUrl: './findorder.component.html',
  styleUrl: './findorder.component.scss'
})
export class FindorderComponent {


  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'order_no', display: 'Order No' },
    { key: 'name', display: 'Customer Name' },
    { key: 'customer_ref_no', display: 'Customer Ref No' },
    // { key: 'valid_until', display: 'Due Date', format: 'dateFormat' },
    { key: 'order_date', display: 'Document Date', format: 'dateFormat' },
    // { key: 'remarks', display: 'Remarks' },
    { key: 'narration', display: 'Comments' },
    //{key:'status', display:'Status'},
  ];

  title: any = "Find Sales Order";
  btnName: any = "Choose";
  @Input() method: any = "Sales"
  @Input() item_id: any;
  @Input() customer_id: any;
  @Input() sales_type: any;
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
  loading = false;
  returnUrl: string | undefined;
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[];
  selectedItems: number[] = [];
  footer_flg: boolean;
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
    console.log('customer_id:', this.customer_id);
    if (this.method == "WorkOrder") {
      this.getAllByItemId(this.item_id);
      this.footer_flg = false;
    }
    else if (this.method == "purchase_indent") {
      this.getAllSalesOrder()
      this.footer_flg = false;
    }
     else if (this.method == "purchase_order") {
      this.getAllSalesOrder_Open()
      this.footer_flg = false;
    }
    else {
      this.getAll(this.customer_id);
      this.footer_flg = true;
    }

    this.masterService.getDataList().subscribe(dataList => {
      this.filteredWarehouses = dataList;
    });
  }

  handleSelectedItems(selectedItems: any[]): void {
    console.log('Selected Items in Parent Component:', selectedItems);
    // Handle selected items as needed
     this.selectedItems = selectedItems;
   // this.selectedItems = selectedItems.filter(item => item.selected).map(item => item.id);
  }


  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.first_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
    );
  }

  getAllByItemId(item_id: any) {
    this.apiService.get('salesorder/getByItemId/' + item_id)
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

  getAllSalesOrder() {
    this.apiService.get('salesorder')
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
  getAllSalesOrder_Open() {
    this.apiService.get('salesorder_open')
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

  getAll(customer_id: any) {
    this.apiService.get('salesorder/getByCustId/' + customer_id)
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
    console.log("model", model);
    this.selectedWarehouse.emit(model);

    this.activeModal.close();
  }

  chooseWhse() {
    console.log('selected_chk:', this.selectedItems);
    if (this.selectedItems.length == 0) {
      alert('Please select atleast one.');
      return;
    }
    this.selectedWarehouse.emit(this.selectedItems);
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
    console.log('Selected Items:', this.selectedItems);
  }

  openAddWhseModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'lg'
    };

    const modalRef = this.modal.open(AddorderComponent, modalOptions);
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
