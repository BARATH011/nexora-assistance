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
  selector: 'app-find-sales-order',
  // standalone: true,
  // imports: [],
  templateUrl: './find-sales-order.component.html',
  styleUrl: './find-sales-order.component.scss'
})
export class FindSalesOrderComponent {

  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'order_no', display: 'Order No' },
    //{ key: 'item_no', display: 'Item Code' },
    // { key: 'item_name', display: 'Item Name' },
    { key: 'project_code', display: 'Project Code' },
    { key: 'project_name', display: 'Project Name' },
    { key: 'name', display: 'Customer' },
    //{ key: 'qty', display: 'Base Qty' },
    { key: 'order_date', display: 'Order Date', format: 'dateFormat' },
    { key: 'revision_name', display: 'Revision' },
    // {key:'product_std_cost', display:'Product Std Cost'},
    //  {key:'product_price', display:'Product Price'},
    // {key:'status', display:'Activity Tool Cost'},
    // {key:'total', display:'Total Cost'},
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
  title: any = "Find Sales Order";
  returnUrl: string | undefined;
  btnName = "Choose";

  model: any = {

  };

    @Input() customer_id: any; 

  @Input() item_id: any;
  @Input() method: any = "Sales"
  @Input() selection_type: any = "multipleSelect";
  @Input() client_id: any;
  @Input() sales_order_id:any = '';
  @Input() project_id:any = '';
  @Input() sales_order_revision_id :any = [];
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;


  selectedItems: number[] = [];
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[];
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
      if (this.method == "WorkOrder" && this.customer_id) {
      this.getSalesOrdersByCustomer();
      this.footer_flg = true;
    }
    else if (this.method == "purchase_indent") {
      this.getAllSalesOrder()
      this.footer_flg = true;
    }
    else if (this.method == "JobTransmittal") {
      this.getSalesOrderByClientId(this.client_id, this.project_id, this.sales_order_id, this.sales_order_revision_id)
      this.footer_flg = true;
    }
    else if (this.method == "customer_receipt") {
      this.getAllSalesOrder()
      this.footer_flg = true;
    }
    else {
      // Fallback to original behavior
      this.getAll(this.item_id);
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

  }

    getSalesOrdersByCustomer() {
    this.apiService.get('salesorder/getByCustId/' + this.customer_id)
      .subscribe(
        data => {
          // Process data to show sales orders (not line items)
          this.locationList = this.processSalesOrders(data.data);
          this.inputs = this.locationList;
          this.filteredWarehouses = this.inputs;
          console.log('Sales Orders by customer:', this.locationList);
        },
        error => {
          console.error('Error fetching sales orders:', error);
          // Fallback to getAll if specific endpoint doesn't exist
          this.getAllSalesOrder();
        }
      );
  }

 
  processSalesOrders(data: any[]): any[] {
  
    if (data.length === 0) return data;
  
    const firstItem = data[0];
    
    
    if (firstItem.item_no) {
      
      const salesOrderMap = new Map();
      
      data.forEach(item => {
        const soId = item.id || item.order_id || item.sales_order_id;
        
        if (!salesOrderMap.has(soId)) {
        
          salesOrderMap.set(soId, {
            id: soId,
            order_no: item.order_no,
            customer_id: item.customer_id,
            name: item.name,
            order_date: item.order_date,
            valid_until: item.valid_until,
            project_name: item.project_name,
            project_code: item.project_code || '',
            revision_name: item.revision_name || '',
            status: item.status,
            total: item.total,
            sub_total: item.sub_total,
         
          });
        }
      });
      
      return Array.from(salesOrderMap.values());
    }
    
    // If it's already sales orders, return as is
    return data;
  }

  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.first_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
    );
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

        });
  }

  getAll(item_id: any) {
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

  getSalesOrderByClientId(client_id: any, project_id:any, sales_order_id:any, sales_order_revision_id:any) {
 //   this.apiService.get('salesorder/getBySalesTypeCustId/' + client_id)
    this.apiService.post('salesorder/getSalesOrderByClientIdRevisionId', {client_id : client_id, project_id:project_id, sales_order_id: sales_order_id, sales_order_revision_id:sales_order_revision_id })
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

  onSubmitForm() {
    if (this.selection_type == "Single") {
      //this.openAddWhseModal();
      this.closeModal()
    }
    else if (this.selection_type == "multipleSelect") {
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

  chooseWhse() {
    console.log('selected_chk:', this.selectedItems);
    if (this.selectedItems.length == 0) {
      alert('Please select atleast one.');
      return;
    }

    // const selectedFilteredItems = this.filteredWarehouses.filter((item: any) => 
    //   this.selectedItems.includes(item.id)
    // );

    // // Logging the filtered items based on selected ids
    // console.log('Filtered items:', selectedFilteredItems);
    //this.selectedWOItems = selectedFilteredItems;
    this.selectedWarehouse.emit(this.selectedItems);
    this.activeModal.close();
    // this.apiService.post('billmaterials/findItems', this.selectedItems)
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
  }




  closeModal() {
    this.activeModal.close();
    // Remove objects with empty id and name properties
    //this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");

    //console.log(' this.locationLit----:',  this.locationList)
    // this.warehouseService.setStateList(this.locationList);
  }

}
