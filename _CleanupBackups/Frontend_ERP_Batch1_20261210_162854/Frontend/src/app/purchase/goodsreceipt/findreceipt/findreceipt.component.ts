import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone,OnInit, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
import { AddreceiptComponent } from '../addreceipt/addreceipt.component';

@Component({
  selector: 'app-findreceipt',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './findreceipt.component.html',
  styleUrl: './findreceipt.component.scss'
})
export class FindreceiptComponent {

  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'receipt_no', display: 'Receipt No' },
    { key: 'name', display: 'Supplier Name' },
    { key: 'receipt_date', display: 'Document Date', format: 'dateFormat' },
    // { key: 'status', display: 'Status' },
    { key: 'narration', display: 'Comments' },
  ];

  buttonConfig = [
    // {
    //   name: 'Choose',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.chooseWhse(item)
    // }
  ];
  // multiSelectConfig = [
  //     {
  //       name: 'Choose',
  //       class: 'btn-primary',
  //       onclick: () => this.chooseWhse()
  //     }
  //   ];
  // @Input() indent_type:any;
  @Input() vendor_id: any;
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
  loading = false;
  title: any = "Find Purchase Receipt";
  returnUrl: string | undefined;
  btnName = "Choose";

  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[];
  selectedItems: number[] = [];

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
    console.log('vendor_id:', this.vendor_id);
    this.getAll(this.vendor_id);
    this.masterService.getDataList().subscribe(dataList => {
      this.filteredWarehouses = dataList;
    });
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

  getAll(vendor_id: any) {
    this.apiService.get('purchasereceipt/getByCustId/' + vendor_id)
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

  // chooseWhse(model:any){
  //  // this.additemComponent.selectedWarehouse(model);
  //  this.selectedWarehouse.emit(model);
  //   console.log("model",model);
  //   this.activeModal.close();
  // }

  chooseWhse() {
    console.log('selected_chk:', this.selectedItems);
    if (this.selectedItems.length === 0) {
      alert('Please select at least one.');
      return;
    }

    // selectedItems contains row IDs from the data-table (e.g. [1005])
    // We need to find the full receipt object from the already-loaded list
    // so we do NOT need an extra API call — just match by id
    const receiptId = this.selectedItems[0];
    const fullReceipt = this.locationList.find((r: any) => r.id == receiptId);

    if (!fullReceipt) {
      // Fallback: fetch from API if not found in local list
      this.loading = true;
      this.apiService.get('purchasereceipt/' + receiptId).subscribe({
        next: (res: any) => {
          this.loading = false;
          if (res?.data) {
            this.selectedWarehouse.emit(res.data);  // emit full receipt object
          }
          this.activeModal.close();
        },
        error: () => {
          this.loading = false;
          this.toastr.error('Failed to load receipt details.', 'Error');
        }
      });
      return;
    }

    // Emit the full receipt object (already loaded from getAll)
    this.selectedWarehouse.emit(fullReceipt);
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

    const modalRef = this.modal.open(AddreceiptComponent, modalOptions);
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
