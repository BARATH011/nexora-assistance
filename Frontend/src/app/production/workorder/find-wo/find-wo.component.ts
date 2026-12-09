import { ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, NgZone, Output, QueryList, ViewChild, ViewChildren, viewChildren } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal, NgbModalOptions } from '@ng-bootstrap/ng-bootstrap';
import { ApiService } from 'src/app/_services/api.service';
import { ModalService } from 'src/app/_services/modal.service';
import { SharedModule } from 'src/app/theme/shared/shared.module';

import { ToastrService } from 'ngx-toastr';

import { MasterdataService } from 'src/app/_services/masterdata.service';
import { WarehouseService } from 'src/app/_services/warehouse.service';
//  import { AddshiftComponent } from '../addshift/addshift.component';
@Component({
  selector: 'app-find-wo',
  standalone: true,
  imports: [SharedModule],
  templateUrl: './find-wo.component.html',
  styleUrl: './find-wo.component.scss'
})
export class FindWoComponent {


  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'WORNo', display: 'WO No' },
    { key: 'WODate', display: 'WO Date', format: 'dateFormat' },
    { key: 'ProductCode', display: 'Product' },
    { key: 'ProductName', display: 'Product Name' },
    // { key: 'OperID', display: 'Oper ID' },
    { key: 'OperName', display: 'Operation Name' },
    // { key: 'ItemCode', display: 'Input Item Code' },
    // { key: 'ItemName', display: 'Input Item Name' },
    { key: 'plannedQty', display: 'Workorder Qty' },
    { key: 'BalanceQty', display: 'Balance Qty' },
    { key: 'IndQty', display: 'Indent Qty' },
    // {key:'status', display:'Status'},
  ];

        tableHeaders1 = [
          { key: 'wo_no', display: 'WO No' },
          { key: 'WODate', display: 'WOR Date', format: 'dateFormat' },
        ];

           tableHeaders2 = [
          { key: 'WorkOrderID', display: 'WorkOrder ID' },
          { key: 'ItemCode', display: 'Item Code' },
          { key: 'ItemName', display: 'Item Name' },
          //{ key: 'WODate', display: 'WOR Date', format: 'dateFormat' },
        ];

           tableHeaders3 = [
          { key: 'WorkOrderID', display: 'WorkOrder ID' },
          { key: 'ItemCode', display: 'Item Code' },
          { key: 'ItemName', display: 'Item Name' },
          { key: 'uom', display: 'UOM' },
          { key: 'rejected_qty', display: 'Rejected Qty' , format:'numberFormat'},
          { key: 'rework_qty', display: 'Rework Qty' , format:'numberFormat'},
          { key: 'accepted_qty', display: 'Acceepted Qty' , format:'numberFormat'},
          { key: 'produced_qty', display: 'Produced Qty', format:'numberFormat' },
          //{ key: 'WODate', display: 'WOR Date', format: 'dateFormat' },
        ];

          tableHeaders4 = [
          { key: 'production_code', display: 'Production Code' },
          { key: 'production_name', display: 'Production Name' },
          { key: 'process_id', display: 'ProcessID' },
          { key: 'process_description', display: 'Process Description' },
          { key: 'wo_qty', display: 'WO Qty' },
          //{ key: 'WODate', display: 'WOR Date', format: 'dateFormat' },
        ];


        currentHeaders = this.tableHeaders1;  // default to tableHeaders1 or empty

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse1(item)
    }
  ];

  loading = false;
  title: any = "Find Work Order";
  returnUrl: string | undefined;
  btnName = "Add New";

  model: any = {

  };
  @Input() item_listed: any;
  @Input() opp_id: any;
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
  @Input() type: any = "wo_list";
  @Input() method: any = "multipleSelectItems";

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

  ) {
    this.filteredWarehouses = this.inputs;
  }

  ngOnInit() {

    console.log("multipleSelectItems", this.method);
    console.log("multipleSelectItemsType", this.type);

    this.masterService.getDataList().subscribe(dataList => {
      this.filteredWarehouses = dataList;
      if (this.method == "Single") {
        this.btnName = "New"
      }
      else if (this.method == "multipleSelectItems") {
        this.btnName = "Choose"

      }

            if (this.type == "released_only_wo") {
              this.currentHeaders = this.tableHeaders;  // use detailed headers
              this.getByWoReleased(this.item_listed, this.opp_id);
            }else if(this.type == "workorder_item")
              {

               this.currentHeaders = this.tableHeaders2;  // use detailed headers
              this.getByworkorder_item(this.item_listed, this.opp_id);
              }
            else if(this.type == "wororderdetails_items_routings_basedItemID")
              {

               this.currentHeaders = this.tableHeaders3;  // use detailed headers
              this.getByworkorder_items_and_routings_details_basedItemID(this.item_listed, this.opp_id);
              }
            else if(this.type == "work_orderroutings_basedsubcontract")
              {

               this.currentHeaders = this.tableHeaders4;  // use detailed headers
              this.getwork_orderroutings_basedsubcontract(0,0);
              }
            else {
              this.currentHeaders = this.tableHeaders1;  // use simpler headers
              this.getAll(this.item_listed);
            }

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
  onSubmitForm() {
    if (this.method == "Single") {
      this.openAddWhseModal();
    }
    else if (this.method == "multipleSelectItems") {
      this.chooseWhse();
    }
  }

  chooseWhse1(model: any) {
    //alert(1);
    // this.additemComponent.selectedWarehouse(model);
    console.log("model", model);
    this.selectedWarehouse.emit(model);

    this.activeModal.close();
  }

  chooseWhse() {
    console.log('selected_chk:', [...this.selectedItems]);

    if (this.selectedItems.length === 0) {
      alert('Please select at least one.');
      return;
    }

    this.selectedWarehouse.emit([...this.selectedItems]);
    console.log('Emitted Selected Items:', [...this.selectedItems]);

    this.activeModal.close();
  }




  getAll(operation_id) {
    //alert(operation_id)
    let url: any;
    this.method = "Single";  // Set to Single only in getAll
    if (operation_id == "") {
      url = 'workorder';
    }
    else {
      url = 'workorder/getByOperationId/' + operation_id;
    }
    console.log('selected_chk:', this.selectedItems);
    // if(this.selectedItems.length == 0)
    //   {
    //     alert('Please select atleast one.');
    //     return;
    //   }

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

  getByWoReleased(item_listed: any, opp_id: any) {

    this.method = "multipleSelectItems"; // Set to multipleSelect only in getByWoReleased

    this.apiService.get('workorder/getByWoReleased/' + item_listed + '/' + opp_id).subscribe(data => {
      this.locationList = data.data;
      this.inputs = data.data;
      //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
      this.filteredWarehouses = this.inputs;
      console.log('this.locationList:' + JSON.stringify(this.locationList));


          });
        }
        //getByworkorder_item
       getByworkorder_item(item_listed: any, opp_id: any) {

          this.method = "multipleSelectItems"; // Set to multipleSelect only in getByWoReleased

          this.apiService.get('workorder/getByworkorder_item/' + item_listed+ '/' + opp_id).subscribe(data => {
            this.locationList = data.data;
            this.inputs = data.data;
            //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
            this.filteredWarehouses = this.inputs;
            console.log('this.locationList:' + JSON.stringify(this.locationList));


          });
        }



        //getBywork_orderdetails_basedItemID
getByworkorder_items_and_routings_details_basedItemID(item_listed: any, opp_id: any) {
  this.method = "multipleSelectItems";

  this.apiService.post('workorder/details_and_routings', {id: item_listed, opp_id: opp_id})
    .subscribe((response: any) => {
      if (response.status === 'success') {
        // Extract main work orders
         console.log('Full Response:', response);
        this.locationList = response.data.work_orders;
        //console.log(response.data.model.items)

        // Extract modal data if needed
        //this.modalItems = response.data.model.items;
        //this.modalBomDetails = response.data.model.bom_details;

        // For filtering/search
        this.inputs = this.locationList;
        this.filteredWarehouses = this.inputs;

        console.log('Work Orders:', this.locationList);
        //console.log('Routing Items:', this.modalItems);
        //console.log('BOM Details:', this.modalBomDetails);

      } else {
        console.warn('No data received or status not success', response);
      }
    }, (error: any) => {
      console.error('Error fetching work order details & routings:', error);
    });
}


              getwork_orderroutings_basedsubcontract(item_listed: any, opp_id: any) {

          this.method = "multipleSelectItems"; // Set to multipleSelect only in getByWoReleased

          this.apiService.get('workorder/getwork_orderroutings_basedsubcontract/' + item_listed+ '/' + opp_id).subscribe(data => {
            this.locationList = data.data;
            this.inputs = data.data;
            //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
            this.filteredWarehouses = this.inputs;
            console.log('this.locationList:' + JSON.stringify(this.locationList));


          });
        }
        // chooseWhse(model: any) {
        //   this.selectedWarehouse.emit(model);
        //   console.log("model", model);
        //   this.activeModal.close();
        // }

  //   chooseWhse(){
  //     console.log('selected_chk:',this.selectedItems);
  //     if(this.selectedItems.length == 0)
  //       {
  //         alert('Please select atleast one.');
  //         return;
  //       }
  //     this.selectedWarehouse.emit(this.selectedItems);
  //     this.activeModal.close();
  // }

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
    // this.router.navigateByUrl('productions/wo/add');
    // const modalOptions: NgbModalOptions = {
    //   backdrop: 'static',
    //   keyboard: false,
    //   size: 'xl'
    // };

    // const modalRef = this.modal.open(AddshiftComponent, modalOptions);
    // modalRef.componentInstance.modalRef = modalRef;
    // // const modalRef =  this.modalService.showStaticModal('lg','Add Item', AddwarehouseComponent);
    // // modalRef.componentInstance.filteredWarehouses.subscribe((warehouse: any) => {
    // //   this.getAll();
    // // });
  }

  closeModal() {
    this.activeModal.close();
    // Remove objects with empty id and name properties
    //this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");

    //console.log(' this.locationLit----:',  this.locationList)
    // this.warehouseService.setStateList(this.locationList);
  }

}
