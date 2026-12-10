import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';

@Component({
  selector: 'app-find-pindent',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './find-pindent.component.html',
  styleUrl: './find-pindent.component.scss'
})
export class FindPindentComponent {

  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'IndentID', display: 'Ind No' },
    { key: 'IndentDate', display: 'IndentDate' },
    { key: 'ProductCode', display: 'Product' },
    { key: 'ProductName', display: 'ProductName' },
    { key: 'OperationID', display: 'OppID' },
    { key: 'OperationName', display: 'OppName' },
    { key: 'ItemCode', display: 'ItemCode' },
    { key: 'ItemName', display: 'ItemName' },
    { key: 'BaseQty', display: 'BaseQty' },
    { key: 'IndentQty', display: 'IndentQty' },
    { key: 'IssueQty', display: 'IssueQty' },
    { key: 'BalanceQty', display: 'BalanceQty' },
    // {key:'total', display:'Total Cost'},
    // {key:'status', display:'Status'},
  ];

  buttonConfig = [
    // {
    //   name: 'Choose',
    //   class: 'btn-primary',
    //   onclick: (item: any) => this.chooseWhse(item)
    // }
  ];

  loading = false;
  title: any = "Find Indent Details";
  returnUrl: string | undefined;
  btnName = "Choose";

  model: any = {

  };
  @Input() item_listed: any;
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
  @Input() type: any = "PIndent_list";
  @Input() wo_id: any;
  @Input() method: any = "multipleSelectItems";


  selectedItems: number[] = [];
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[];
  selectedWOItems: any[];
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

    //this.getAll(this.item_listed);
    this.masterService.getDataList().subscribe(dataList => {
      this.filteredWarehouses = dataList;
    });


    if (this.type == "getPIndent_details") {

      this.getPIndentDetails(this.item_listed, this.wo_id);
    }
    else {

      this.getAll(this.item_listed);
    }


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


  getAll(item_listed: any) {
    this.apiService.get('productionindent/findAll')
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
  //getPIndentDetails

  getPIndentDetails(item_listed: any, wo_id: any) {
   // alert(1)
    this.apiService.get('productionindent/getPIndentDetails/' + item_listed+ '/' + wo_id)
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

  // chooseWhse(model: any) {
  //   // this.additemComponent.selectedWarehouse(model);
  //   this.selectedWarehouse.emit(model);
  //   console.log("model", model);
  //   this.activeModal.close();
  // }

    chooseWhse(){
      console.log('selected_chk:',this.selectedItems);
      if(this.selectedItems.length == 0)
        {
          alert('Please select atleast one.');
          return;
        }

         // Use .filter() correctly and update selected items
         const selectedFilteredItems = this.filteredWarehouses.filter((item: any) =>
          this.selectedItems.includes(item.id)
        );
      console.log("selectedFilteredItems", selectedFilteredItems);

        // Logging the filtered items based on selected ids
       // console.log('Filtered items:', selectedFilteredItems);
       // this.selectedWOItems = selectedFilteredItems;
        this.selectedWarehouse.emit(this.selectedItems);
      // this.activeModal.close();

      // this.apiService.post('productionindent/findItems', this.selectedItems)
      // .subscribe(
      //   data => {
      //     //  console.log(data.message);

      //     const items = data.data;

      //     this.selectedWarehouse.emit(items);
      //     //this.activeModal.close();
      //   });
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
     this.selectedWarehouse.emit(this.selectedItems);
  }


  openAddWhseModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.modal.open('AddmachineComponent', modalOptions);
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
