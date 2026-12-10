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
import { format } from 'date-fns';
import { UsersService } from 'src/app/_services/users.service';


@Component({
  selector: 'app-finditem',
  templateUrl: './finditem.component.html',
  styleUrl: './finditem.component.scss'
})
export class FinditemComponent {
  private static cache: Map<string, any[]> = new Map();
  
  @ViewChild('dataTable') dataTableComponent: any;
  

  tableHeaders = [
    // {key:'id', display:'#' },
    // { key: 'product_image', display: 'Item Image', format: 'image' },
    { key: 'name', display: 'Item Name' },
    { key: 'item_no', display: 'Item No' },
    { key: 'group_name', display: 'Item Group' },
    // { key: 'warehouse.warehouse_name', display: 'Warehouse' },
    // { key: 'description', display: 'Description' },
    //{key:'unit_price', display:'Price' },
    { key: 'stock_available', display: 'In Stock', format: 'numberFormat' },
    //{key:'item_cost', display:'Item Cost'},

    //{key:'status', display:'Status'},
  ];

  buttonConfig = [
    {
      name: 'Choose',
      class: 'btn-primary',
      onclick: (item: any) => this.chooseWhse1(item)
    }
  ];

  modalOpenCount: number = 0;
  loading = false;
  title: any = "Find Items";
  returnUrl: string | undefined;
  btnName = "Choose";
  model: any = {};
  

  @Input() method: any = "Single";
  @Input() vendor_id: any;
  @Input() type: any = "Item_List";
  @Input() item_listed: any;
  @Input() item_group_id: any;
  @Input() alreadySelectedItems: number[] = [];
  @Input() existingLines: any[] = [];
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  @Output() selectedItemsChange: EventEmitter<number[]> = new EventEmitter<number[]>();
  inputs: { id: any, first_name: string, last_name: string, emp_no: string }[] = [];
  @ViewChildren('inputField') inputFields!: QueryList<ElementRef>;
  @ViewChildren('inputCodeField') inputCodeFields!: QueryList<ElementRef>;
  @ViewChild('datatable') dataTableRef: any;
  // selectedItems: number[] = [];
  selectedItems: any[] = [];
  locationList: any = [];
  modalRef: any;
  search: any;
  filteredWarehouses: any[];
  selectedItemIds: number[] = [];
  enable_product_image: any = 0;
  dataTableKey: boolean = true; // toggle to force re-render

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
    private additemComponent: AdditemComponent,
    private userService: UsersService,
  ) {
    this.filteredWarehouses = this.inputs;
    this.enable_product_image = this.userService.getEnableProductImage();
  
    
    // Override dismiss to clear selection
    const originalDismiss = this.activeModal.dismiss.bind(this.activeModal);
    this.activeModal.dismiss = (reason?: any) => {
      this.clearAllSelections();
      return originalDismiss(reason);
    };
  }

//   ngOnInit() {
//     // if (this.enable_product_image == 1) {
//     //   this.tableHeaders = [
//     //     { key: 'product_image', display: 'Item Image', format: 'image' },
//     //     { key: 'name', display: 'Item Name' },
//     //     { key: 'item_no', display: 'Item No' },
//     //     { key: 'group_name', display: 'Item Group' },
//     //     { key: 'stock_available', display: 'In Stock', format: 'numberFormat' },
//     //   ];
//     // }
//     // else {
//     //   this.tableHeaders = [
//     //     { key: 'name', display: 'Item Name' },
//     //     { key: 'item_no', display: 'Item No' },
//     //     { key: 'group_name', display: 'Item Group' },
//     //     { key: 'stock_available', display: 'In Stock', format: 'numberFormat' },
//     //   ];
//     // }
//     // Force data table to re-render (clears internal checkbox state)
//     // this.clearAllSelections();
//     this.modalOpenCount++;
//     // Clear selections
//   this.selectedItems = [];
//   this.selectedItemIds = [];
//     this.filteredWarehouses = [];
  

//   // Reset alreadySelectedItems from existingLines
//  this.alreadySelectedItems = this.existingLines
//   .filter((line: any) => line.item_id)
//   .map((line: any) => Number(line.item_id));

// console.log('alreadySelectedItems:', this.alreadySelectedItems); // check this in browser
// console.log('existingLines:', this.existingLines); // check what is being passed

//     if (this.method == "Single") {
//       this.btnName = "New"
//     } else if (this.method == "multipleSelect") {
//       this.btnName = "Choose"
//     }

//     // Force refresh the data - USE INSTANCE-SPECIFIC CACHE KEY
//     if (this.type == "Item_Group") {
//       this.getByItemGroupId(this.item_group_id)
//     } else if (this.type == "Item_Group_Exclude") {
//       this.getByExculdeItemGroupId()
//     } else if (this.type == "Item_Group_Exclude_Machine") {
//       this.getByMachineExculdeItemGroupId(this.item_group_id)
//     } else if (this.type == "Item_Group_Exclude_Vehicle") {
//       this.getByVehcileExculdeItemGroupId(this.item_group_id)
//     } else if (this.type == "Item_Group_Exclude_BOM") {
//       this.getByBOMExculdeItemId(this.item_listed)
//     } else if (this.type == "Item_Group_Operations_only") {
//       this.getByItemIdOperationOnly(this.item_listed)
//     } else if (this.type == "Item_Group_BOM_only") {
//       this.getByItemIdBOMOnly(this.item_listed)
//     } else if (this.type == "GetAllItemDetails") {
//       this.GetAllItemDetails(this.item_listed)
//     } else {
//       this.getAll(this.item_listed);
//     }
//     // this.masterService.getDataList().subscribe(dataList => {
//     //   this.filteredWarehouses = dataList;
//     // });
  //   }
  
  ngOnInit() {
  this.modalOpenCount++;

  this.selectedItems = [];
  this.selectedItemIds = [];
  this.filteredWarehouses = [];

  this.alreadySelectedItems = this.existingLines
    .filter((line: any) => line.item_id)
    .map((line: any) => Number(line.item_id));

  console.log('alreadySelectedItems:', this.alreadySelectedItems);
  console.log('existingLines:', this.existingLines);

  if (this.method == "Single") {
    this.btnName = "New";
  } else if (this.method == "multipleSelect") {
    this.btnName = "Choose";
  }

  if (this.type == "Item_Group") {
    this.getByItemGroupId(this.item_group_id);
  } else if (this.type == "Item_Group_Exclude") {
    this.getByExculdeItemGroupId();
  } else if (this.type == "Item_Group_Exclude_Machine") {
    this.getByMachineExculdeItemGroupId(this.item_group_id);
  } else if (this.type == "Item_Group_Exclude_Vehicle") {
    this.getByVehcileExculdeItemGroupId(this.item_group_id);
  } else if (this.type == "Item_Group_Exclude_BOM") {
    this.getByBOMExculdeItemId(this.item_listed);
  } else if (this.type == "Item_Group_Operations_only") {
    this.getByItemIdOperationOnly(this.item_listed);
  } else if (this.type == "Item_Group_BOM_only") {
    this.getByItemIdBOMOnly(this.item_listed);
  } else if (this.type == "GetAllItemDetails") {
    this.GetAllItemDetails(this.item_listed);
  }else if (this.type == "GetAllSpareItemDetails") {
    this.GetAllSpareItemDetails(this.item_listed);
  }
   else {
    this.getAll(this.item_listed);
  }

  // ✅ Reset selected/is_selected flags on ALL cached items
  // This clears the highlight and checkbox state on cached data objects
  setTimeout(() => {
    this.filteredWarehouses.forEach((item: any) => {
      item.selected = false;
      item.is_selected = false;
    });
    this.cdr.detectChanges();
  }, 50);
  }
  
ngAfterViewInit() {
  // Increase timeout to ensure data is loaded first
  setTimeout(() => {
    const checkboxes = document.querySelectorAll(
      'ngb-modal-window input[type="checkbox"]'
    );
    checkboxes.forEach((cb: any) => cb.checked = false);

    const rows = document.querySelectorAll(
      'ngb-modal-window tr.selected, ngb-modal-window tr.active, ngb-modal-window tr.highlighted, ngb-modal-window tr.table-active'
    );
    rows.forEach((row: any) => {
      row.classList.remove('selected', 'active', 'highlighted', 'table-active');
    });

    if (this.dataTableRef) {
      if (this.dataTableRef.selectedRows !== undefined) this.dataTableRef.selectedRows = [];
      if (this.dataTableRef.selectedRow !== undefined) this.dataTableRef.selectedRow = null;
      if (this.dataTableRef.selectedItems !== undefined) this.dataTableRef.selectedItems = [];
      if (this.dataTableRef.checkedItems !== undefined) this.dataTableRef.checkedItems = [];
      if (this.dataTableRef.selectedIds !== undefined) this.dataTableRef.selectedIds = [];
    }

    this.cdr.detectChanges();
  }, 300); // increased to 300ms
}
  
  private resetDataTableSelection() {
  setTimeout(() => {
    if (this.dataTableRef) {
      // Reset all possible internal selection properties
      if (this.dataTableRef.selectedRows !== undefined) {
        this.dataTableRef.selectedRows = [];
      }
      if (this.dataTableRef.selectedRow !== undefined) {
        this.dataTableRef.selectedRow = null;
      }
      if (this.dataTableRef.selectedItems !== undefined) {
        this.dataTableRef.selectedItems = [];
      }
      if (this.dataTableRef.checkedItems !== undefined) {
        this.dataTableRef.checkedItems = [];
      }
      if (this.dataTableRef.selectedIds !== undefined) {
        this.dataTableRef.selectedIds = [];
      }

      // Force uncheck all checkboxes in the DOM
      const checkboxes = document.querySelectorAll(
        'ngb-modal-window input[type="checkbox"]'
      );
      checkboxes.forEach((checkbox: any) => {
        checkbox.checked = false;
      });

      this.cdr.detectChanges();
    }
  }, 50);
}
  // new method to clear selections and reset data table
private clearAllSelections() {
  this.selectedItems = [];
  this.selectedItemIds = [];
  this.selectedItemsChange.emit([]);
  
  setTimeout(() => {
    // Uncheck checkboxes
    const checkboxes = document.querySelectorAll('app-finditem input[type="checkbox"]');
    checkboxes.forEach((checkbox: HTMLInputElement) => {
      checkbox.checked = false;
    });
    
    // Remove row highlight
    const highlightedRows = document.querySelectorAll('app-finditem .selected, app-finditem .active, app-finditem .datatable-row-selected');
    highlightedRows.forEach((row: Element) => {
      row.classList.remove('selected', 'active', 'datatable-row-selected');
    });
    
    this.cdr.detectChanges();
  }, 50);
}


   // ✅ Add this new method to refresh data
  private refreshData(methodName: string, param: any) {
    // Reset alreadySelectedItems from current existingLines
    this.alreadySelectedItems = this.existingLines
      .filter((line: any) => line.item_id)
      .map((line: any) => Number(line.item_id));
    
    // Call the appropriate method to reload data with fresh filtering
    switch(methodName) {
      case 'getAll':
        this.getAll(param);
        break;
      case 'getByItemGroupId':
        this.getByItemGroupId(param);
        break;
      case 'getByExculdeItemGroupId':
        this.getByExculdeItemGroupId();
        break;
      case 'getByMachineExculdeItemGroupId':
        this.getByMachineExculdeItemGroupId(param);
        break;
      case 'getByVehcileExculdeItemGroupId':
        this.getByVehcileExculdeItemGroupId(param);
        break;
      case 'getByBOMExculdeItemId':
        this.getByBOMExculdeItemId(param);
        break;
      case 'getByItemIdOperationOnly':
        this.getByItemIdOperationOnly(param);
        break;
      case 'getByItemIdBOMOnly':
        this.getByItemIdBOMOnly(param);
        break;
      case 'GetAllItemDetails':
        this.GetAllItemDetails(param);
        break;
        case 'GetAllSpareItemDetails':
          this.GetAllSpareItemDetails(param);
          break;
    }
  }


  // new method to handle selected items from data table
//   handleSelectedItems(newlyEmittedItems: any[]): void {
//   console.log('Selected Items received from app-data-table:', newlyEmittedItems);

//   // Ignore empty intermediate emits
//   if (newlyEmittedItems.length === 0) {
//     return;
//   }

//   // Check if this is an uncheck (an item we have was removed from emit)
//   const isUncheck = newlyEmittedItems.length < this.selectedItems.length &&
//     this.selectedItems.some(existing =>
//       !newlyEmittedItems.some(n => n.id === existing.id)
//     );

//   if (isUncheck) {
//     // Remove unchecked items
//     this.selectedItems = this.selectedItems.filter(existing =>
//       newlyEmittedItems.some(n => n.id === existing.id)
//     );
//   } else {
//     // Add new items
//     newlyEmittedItems.forEach(newItem => {
//       const alreadyExists = this.selectedItems.some(
//         (existing: any) => existing.id === newItem.id
//       );
//       if (!alreadyExists) {
//         this.selectedItems.push(newItem);
//       }
//     });
//   }

//   console.log('Accumulated selectedItems:', this.selectedItems);
//   this.cdr.detectChanges();
  // }
  
  handleSelectedItems(newlyEmittedItems: any[]): void {
  console.log('Selected Items received from app-data-table:', newlyEmittedItems);

  if (newlyEmittedItems.length === 0) {
    return;
  }

  // The data-table emits ALL currently checked items on the current page.
  // Simply replace selectedItems with the latest full list from data-table.
  // This handles both check and uncheck correctly.
  this.selectedItems = [...newlyEmittedItems];

  console.log('Accumulated selectedItems:', this.selectedItems);
  this.cdr.detectChanges();
}


  
  
  closeModal() {
    this.clearAllSelections();
    this.activeModal.close();
  }

  // closeModal() {
  //     this.clearAllSelections();
  //   // this.selectedItems = [];
  //   // this.selectedItemIds = [];
  //   this.activeModal.close();
  //   // Remove objects with empty id and name properties
  //   //this.locationList = this.locationList.filter((location: { id: any; name: string; }) => location.id !== "" && location.name !== "");

  //   //console.log(' this.locationLit----:',  this.locationList)
  //   // this.warehouseService.setStateList(this.locationList);

  //   // Force Angular to detect changes after closing the modal
  //   this.cdr.detectChanges();
  // }

  onSubmitForm() {
    if (this.method == "Single") {
      this.openAddWhseModal();
    }
    else if (this.method == "multipleSelect") {
      this.chooseWhse();
    }
  }

  filterWarehouses() {
    this.filteredWarehouses = this.inputs.filter(warehouse =>
      warehouse.first_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.last_name.toLowerCase().includes(this.search.toLowerCase()) ||
      warehouse.emp_no.toLowerCase().includes(this.search.toLowerCase())
    );
  }

  // getAll(item_listed: any) {

  //   this.apiService.get('items/getByItemlistId/' + item_listed).subscribe(data => {
  //     this.filteredWarehouses = data.data;
  //     //console.log('Filtered Warehouses:', this.filteredWarehouses);

  //     // Force Angular to detect changes after data update
  //     this.cdr.detectChanges();


  //   });
  // }

  getAll(item_listed: any) {
    // If vendor_id is provided, pass it to the API
    let url = 'items/getByItemlistId/' + item_listed;
  
    if (this.vendor_id) {
      url = 'items/getByItemlistIdWithVendor/' + item_listed + '/' + this.vendor_id;
    }
  
    // const cacheKey = url;
    // if (FinditemComponent.cache.has(cacheKey)) {
    //   this.filteredWarehouses = FinditemComponent.cache.get(cacheKey)!;
    //   this.cdr.detectChanges();
    //   return;
    //   }


    const cacheKey = url;
    // const cacheKey = `${this.instanceId}_${url}`;
    // const cacheKey = this.modalInstanceId + '_' + url;
    
  if (FinditemComponent.cache.has(cacheKey)) {
  const cached = FinditemComponent.cache.get(cacheKey)!;
  // ✅ Reset selection flags before displaying
  cached.forEach((item: any) => {
    item.selected = false;
    item.is_selected = false;
  });
  // this.filteredWarehouses = cached.filter(
  //   (item: any) => !this.alreadySelectedItems.includes(item.id)
    // );
  this.filteredWarehouses = cached;
  this.cdr.detectChanges();
  return;
}
    
    // ✅ First time only - API call
    // this.apiService.get(url).subscribe(data => {
    //   FinditemComponent.cache.set(cacheKey, data.data);
    //   this.filteredWarehouses = data.data.filter(
    //     (item: any) => !this.alreadySelectedItems.includes(item.id)
    //   );
    //   this.cdr.detectChanges();
    // });
    this.apiService.get(url).subscribe(data => {
  // ✅ Reset flags on fresh data too
  data.data.forEach((item: any) => {
    item.selected = false;
    item.is_selected = false;
  });
  
  FinditemComponent.cache.set(cacheKey, data.data);
  // this.filteredWarehouses = data.data.filter(
  //   (item: any) => !this.alreadySelectedItems.includes(item.id)
  // );
  this.filteredWarehouses = data.data;
  this.cdr.detectChanges();
});
}

  // getByItemIdOperationOnly(item_listed: any) {

  //   this.apiService.get('items/getByItemlistId_OperationOnly/' + item_listed).subscribe(data => {
  //     this.filteredWarehouses = data.data;
  //     this.cdr.detectChanges();
  //   });
  // }

  getByItemIdOperationOnly(item_listed: any) {
    const cacheKey = 'items/getByItemlistId_OperationOnly/' + item_listed;
    // const cacheKey = `${this.instanceId}_items/getByItemlistId_OperationOnly/${item_listed}`;
    if (FinditemComponent.cache.has(cacheKey)) {
    const cached = FinditemComponent.cache.get(cacheKey)!;
  cached.forEach((item: any) => {        // ✅ ADD THESE
    item.selected = false;               // ✅ TWO LINES
    item.is_selected = false;            // ✅
  });
    this.filteredWarehouses = FinditemComponent.cache.get(cacheKey)!;
    this.cdr.detectChanges();
    return;
  }

  this.apiService.get(cacheKey).subscribe(data => {
    this.filteredWarehouses = data.data;
    FinditemComponent.cache.set(cacheKey, data.data);
    this.cdr.detectChanges();
  });
}

  // getByItemIdBOMOnly(item_listed: any) {

  //   this.apiService.get('items/getByItemlistId_BOMOnly/' + item_listed).subscribe(data => {
  //     this.filteredWarehouses = data.data;
  //     this.cdr.detectChanges();
  //   });
  // }
  getByItemIdBOMOnly(item_listed: any) {
    const cacheKey = 'items/getByItemlistId_BOMOnly/' + item_listed;
    // const cacheKey = `${this.instanceId}_items/getByItemlistId_BOMOnly/${item_listed}`; 
    if (FinditemComponent.cache.has(cacheKey)) {
    const cached = FinditemComponent.cache.get(cacheKey)!;
  cached.forEach((item: any) => {        // ✅ ADD THESE
    item.selected = false;               // ✅ TWO LINES
    item.is_selected = false;            // ✅
  });
    this.filteredWarehouses = FinditemComponent.cache.get(cacheKey)!;
    this.cdr.detectChanges();
    return;
  }

  this.apiService.get(cacheKey).subscribe(data => {
    this.filteredWarehouses = data.data;
    FinditemComponent.cache.set(cacheKey, data.data);
    this.cdr.detectChanges();
  });
}

  // GetAllItemDetails(item_listed: any) {

  //   this.apiService.get('items/GetAllItemDetails/' + item_listed).subscribe(data => {
  //     this.filteredWarehouses = data.data;
  //     //console.log('Filtered Warehouses:', this.filteredWarehouses);

  //     // Force Angular to detect changes after data update
  //     this.cdr.detectChanges();


  //   });
  // }
  GetAllSpareItemDetails(item_listed: any) {
    const cacheKey = 'items/GetAllSpareItemDetails/' + item_listed;
      // const cacheKey = `${this.instanceId}_items/GetAllSpareItemDetails/${item_listed}`; 
    if (FinditemComponent.cache.has(cacheKey)) {
    const cached = FinditemComponent.cache.get(cacheKey)!;
  cached.forEach((item: any) => {        // ✅ ADD THESE
    item.selected = false;               // ✅ TWO LINES
    item.is_selected = false;            // ✅
  });
    this.filteredWarehouses = FinditemComponent.cache.get(cacheKey)!;
    this.cdr.detectChanges();
    return;
  }

  this.apiService.get(cacheKey).subscribe(data => {
    this.filteredWarehouses = data.data;
    FinditemComponent.cache.set(cacheKey, data.data);
    this.cdr.detectChanges();
  });
}

 GetAllItemDetails(item_listed: any) {
    const cacheKey = 'items/GetAllItemDetails/' + item_listed;
      // const cacheKey = `${this.instanceId}_items/GetAllItemDetails/${item_listed}`; 
    if (FinditemComponent.cache.has(cacheKey)) {
    const cached = FinditemComponent.cache.get(cacheKey)!;
  cached.forEach((item: any) => {        // ✅ ADD THESE
    item.selected = false;               // ✅ TWO LINES
    item.is_selected = false;            // ✅
  });
    this.filteredWarehouses = FinditemComponent.cache.get(cacheKey)!;
    this.cdr.detectChanges();
    return;
  }

  this.apiService.get(cacheKey).subscribe(data => {
    this.filteredWarehouses = data.data;
    FinditemComponent.cache.set(cacheKey, data.data);
    this.cdr.detectChanges();
  });
}

  // getByBOMExculdeItemId(item_listed: any) {

  //   this.apiService.get('items/getByItemlistId_BOM/' + item_listed).subscribe(data => {
  //     this.filteredWarehouses = data.data;
  //     //console.log('Filtered Warehouses:', this.filteredWarehouses);

  //     // Force Angular to detect changes after data update
  //     this.cdr.detectChanges();


  //   });
  // }
  getByBOMExculdeItemId(item_listed: any) {
    const cacheKey = 'items/getByItemlistId_BOM/' + item_listed;
    // const cacheKey = `${this.instanceId}_items/getByItemlistId_BOM/${item_listed}`; 
    if (FinditemComponent.cache.has(cacheKey)) {
    const cached = FinditemComponent.cache.get(cacheKey)!;
  cached.forEach((item: any) => {        // ✅ ADD THESE
    item.selected = false;               // ✅ TWO LINES
    item.is_selected = false;            // ✅
  });
    this.filteredWarehouses = FinditemComponent.cache.get(cacheKey)!;
    this.cdr.detectChanges();
    return;
  }

  this.apiService.get(cacheKey).subscribe(data => {
    this.filteredWarehouses = data.data;
    FinditemComponent.cache.set(cacheKey, data.data);
    this.cdr.detectChanges();
  });
}

  // getByItemGroupId(item_listed: any) {
  //   this.apiService.get('items/getByItemGroupId/' + item_listed)
  //     .subscribe(
  //       data => {
  //         //  console.log(data.message);
  //         //this.locationList = data.data;
  //         //this.inputs = data.data;
  //         //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
  //         this.filteredWarehouses = data.data;

  //       });
  // }

  getByItemGroupId(item_listed: any) {
    const cacheKey = 'items/getByItemGroupId/' + item_listed;
    // const cacheKey = `${this.instanceId}_items/getByItemGroupId/${item_listed}`;
    if (FinditemComponent.cache.has(cacheKey)) {
    const cached = FinditemComponent.cache.get(cacheKey)!;
  cached.forEach((item: any) => {        // ✅ ADD THESE
    item.selected = false;               // ✅ TWO LINES
    item.is_selected = false;            // ✅
  });
    this.filteredWarehouses = FinditemComponent.cache.get(cacheKey)!;
    this.cdr.detectChanges();
    return;
  }

  this.apiService.get(cacheKey).subscribe(data => {
    this.filteredWarehouses = data.data;
    FinditemComponent.cache.set(cacheKey, data.data);
    this.cdr.detectChanges();
  });
}

  // getByExculdeItemGroupId() {
  //   this.apiService.get('items/getByExculdeItemGroupId')
  //     .subscribe(
  //       data => {
  //         //  console.log(data.message);
  //         // this.locationList = data.data;
  //         // this.inputs = data.data;
  //         //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
  //         this.filteredWarehouses = data.data;

  //       });
  // }
  getByExculdeItemGroupId() {
    const cacheKey = 'items/getByExculdeItemGroupId';
    // const cacheKey = `${this.instanceId}_items/getByExculdeItemGroupId`;
    if (FinditemComponent.cache.has(cacheKey)) {
    const cached = FinditemComponent.cache.get(cacheKey)!;
  cached.forEach((item: any) => {        // ✅ ADD THESE
    item.selected = false;               // ✅ TWO LINES
    item.is_selected = false;            // ✅
  });
    this.filteredWarehouses = FinditemComponent.cache.get(cacheKey)!;
    this.cdr.detectChanges();
    return;
  }

  this.apiService.get(cacheKey).subscribe(data => {
    this.filteredWarehouses = data.data;
    FinditemComponent.cache.set(cacheKey, data.data);
    this.cdr.detectChanges();
  });
}

  // getByMachineExculdeItemGroupId(item_listed: any) {
  //   this.apiService.get('items/getByMachineExculdeItemGroupId/' + item_listed)
  //     .subscribe(
  //       data => {
  //         //  console.log(data.message);
  //         // this.locationList = data.data;
  //         // this.inputs = data.data;
  //         //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
  //         this.filteredWarehouses =  data.data;

  //       });
  // }


  getByMachineExculdeItemGroupId(item_listed: any) {
    const cacheKey = 'items/getByMachineExculdeItemGroupId/' + item_listed;
    //  const cacheKey = `${this.instanceId}_items/getByMachineExculdeItemGroupId/${item_listed}`;
    if (FinditemComponent.cache.has(cacheKey)) {
    const cached = FinditemComponent.cache.get(cacheKey)!;
  cached.forEach((item: any) => {
    item.selected = false;             
    item.is_selected = false;          
  });
    this.filteredWarehouses = FinditemComponent.cache.get(cacheKey)!;
    this.cdr.detectChanges();
    return;
  }

  this.apiService.get(cacheKey).subscribe(data => {
    this.filteredWarehouses = data.data.map(item => ({
      ...item,
      name: item.description || '',
      group_name: item.item_group || '',
      stock_available: item.stock_available ?? '',
    }));
    FinditemComponent.cache.set(cacheKey, this.filteredWarehouses);
    this.cdr.detectChanges();
  });
}
  // getByMachineExculdeItemGroupId(item_listed: any) {
  //   this.apiService.get('items/getByMachineExculdeItemGroupId/' + item_listed)
  //     .subscribe(
  //       data => {

  //         this.filteredWarehouses = data.data.map(item => ({
  //           ...item,
  //           name: item.description || '',
  //           group_name: item.item_group || '',
  //           // warehouse_name: item.warehouse?.name || '',
  //           stock_available: item.stock_available ?? '',

  //         }));
  //       },
  //       error => {
  //         console.error('Error fetching data:', error);
  //       }
  //     );
  // }



  getByVehcileExculdeItemGroupId(item_listed: any) {
    const cacheKey = 'items/getByVehcileExculdeItemGroupId/' + item_listed;
    //  const cacheKey = `${this.instanceId}_items/getByVehcileExculdeItemGroupId/${item_listed}`; 
    if (FinditemComponent.cache.has(cacheKey)) {
    const cached = FinditemComponent.cache.get(cacheKey)!;
  cached.forEach((item: any) => {        // ✅ ADD THESE
    item.selected = false;               // ✅ TWO LINES
    item.is_selected = false;            // ✅
  });
    this.filteredWarehouses = FinditemComponent.cache.get(cacheKey)!;
    this.cdr.detectChanges();
    return;
  }

  this.apiService.get(cacheKey).subscribe(data => {
    this.filteredWarehouses = data.data;
    FinditemComponent.cache.set(cacheKey, data.data);
    this.cdr.detectChanges();
  });
  }
  

  // getByVehcileExculdeItemGroupId(item_listed: any) {
  //   this.apiService.get('items/getByVehcileExculdeItemGroupId/' + item_listed)
  //     .subscribe(
  //       data => {
  //         //  console.log(data.message);
  //         // this.locationList = data.data;
  //         // this.inputs = data.data;
  //         //  this.inputs.push({ id: '', warehouse_name: '', warehouse_code:'' });
  //         this.filteredWarehouses = data.data;

  //       });
  // }

  // chooseWhse1(model: any) {
  //   //alert(1);
  //   // this.additemComponent.selectedWarehouse(model);
  //   this.selectedWarehouse.emit(model);
  //   console.log("model", model);
  //   this.activeModal.close();
  // }

  // new method
  chooseWhse1(model: any) {
    this.selectedWarehouse.emit(model);
    this.activeModal.close();
  }
   


  // handleSelectedItems(selectedItems: number[]): void {
  //   console.log('Selected Items received from app-data-table:', selectedItems); // Debugging
  //   this.selectedItems = selectedItems; // Update parent `selectedItems`
  // }

  /*
    chooseWhse() {
      console.log('selected_chk:', this.selectedItems);
      if (this.selectedItems.length == 0) {
        alert('Please select atleast one.');
        return;
      }

      // const selectedFilteredItems = this.filteredWarehouses.filter((item: any) =>
      //   this.selectedItems.includes(item.id)
      // );

      // Logging the filtered items based on selected ids
      console.log('Filtered items:', this.selectedItems);
      alert(this.selectedItems.length);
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
  */

  // chooseWhse() {
  //   console.log('selected_chk:', [...this.selectedItems]);

  //   if (this.selectedItems.length === 0) {
  //     alert('Please select at least one.');
  //     return;
  //   }

  //   this.selectedWarehouse.emit([...this.selectedItems]); // Emit the array of selected items
  //   console.log('Emitted Selected Items:', [...this.selectedItems]);

  //   this.activeModal.close();
  // }
  
  // new method to handle checkbox change and sync with data table
  
  
  // ✅ Choose for multipleSelect mode
  chooseWhse() {
    if (this.selectedItems.length === 0) {
      alert('Please select at least one.');
      return;
    }

    if (this.dataTableComponent) {
      if (this.dataTableComponent.selectedRow) {
        this.dataTableComponent.selectedRow = null;
      }
      if (this.dataTableComponent.selectedRows) {
        this.dataTableComponent.selectedRows = [];
      }
    }

    this.selectedWarehouse.emit([...this.selectedItems]);
    this.activeModal.close();
  }
  
  // ✅ Clear data table selection before emitting
  // if (this.dataTableComponent) {
  //   if (this.dataTableComponent.selectedRow) {
  //     this.dataTableComponent.selectedRow = null;
  //   }
  //   if (this.dataTableComponent.selectedRows) {
  //     this.dataTableComponent.selectedRows = [];
  //   }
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
    console.log('Selected Items (data-table):', [...this.selectedItems]);
    this.selectedItemsChange.emit([...this.selectedItems]); // Emit the updated list

    this.cdr.detectChanges();


  }


  /*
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
  */
// In FinditemComponent
public static clearCache() {
  FinditemComponent.cache.clear();
  console.log('Finditem cache cleared');
}

openAddItemModal() {
  const modalOptions: NgbModalOptions = {
    backdrop: 'static',
    keyboard: false,
    size: 'xl',
    windowClass: 'modal-xl-wide'  
  };

  const modalRef = this.modal.open(AdditemComponent, modalOptions);
  modalRef.componentInstance.modelType = 'Model';
  modalRef.componentInstance.modalRef = modalRef;  
  modalRef.componentInstance.menuId = 14;
  
  modalRef.result.then(
    (result) => {
      // ✅ Check if result contains success
      if (result && result.success) {
        this.refreshData(this.getCurrentMethodName(), this.getCurrentMethodParam());
        this.toastr.success('Item added successfully!', 'Success');
      }
    },
    (reason) => {
      // Modal dismissed (not closed with success)
      console.log('Modal dismissed:', reason);
    }
  );
}
   private getCurrentMethodName(): string {
    if (this.type == "Item_Group") return 'getByItemGroupId';
    else if (this.type == "Item_Group_Exclude") return 'getByExculdeItemGroupId';
    else if (this.type == "Item_Group_Exclude_Machine") return 'getByMachineExculdeItemGroupId';
    else if (this.type == "Item_Group_Exclude_Vehicle") return 'getByVehcileExculdeItemGroupId';
    else if (this.type == "Item_Group_Exclude_BOM") return 'getByBOMExculdeItemId';
    else if (this.type == "Item_Group_Operations_only") return 'getByItemIdOperationOnly';
    else if (this.type == "Item_Group_BOM_only") return 'getByItemIdBOMOnly';
    else if (this.type == "GetAllItemDetails") return 'GetAllItemDetails';
    else if (this.type == "GetAllSpareItemDetails") return 'GetAllSpareItemDetails';
    else return 'getAll';
  }

  // ✅ Helper method to get current method parameter
  private getCurrentMethodParam(): any {
    if (this.type == "Item_Group") return this.item_group_id;
    else if (this.type == "Item_Group_Exclude") return null;
    else if (this.type == "Item_Group_Exclude_Machine") return this.item_group_id;
    else if (this.type == "Item_Group_Exclude_Vehicle") return this.item_group_id;
    else if (this.type == "Item_Group_Exclude_BOM") return this.item_listed;
    else if (this.type == "Item_Group_Operations_only") return this.item_listed;
    else if (this.type == "Item_Group_BOM_only") return this.item_listed;
    else if (this.type == "GetAllItemDetails") return this.item_listed;
    else if (this.type == "GetAllSpareItemDetails") return 'GetAllSpareItemDetails';
    else return this.item_listed;
  }

// Optional: Clear specific cache entries
public static clearCacheByPrefix(prefix: string) {
  const keysToDelete: string[] = [];
  FinditemComponent.cache.forEach((value, key) => {
    if (key.startsWith(prefix)) {
      keysToDelete.push(key);
    }
  });
  keysToDelete.forEach(key => FinditemComponent.cache.delete(key));
  console.log(`Cleared ${keysToDelete.length} cache entries with prefix: ${prefix}`);
}
  openAddWhseModal() {
    const modalOptions: NgbModalOptions = {
      backdrop: 'static',
      keyboard: false,
      size: 'xl'
    };

    const modalRef = this.modal.open(AdditemComponent, modalOptions);
    modalRef.componentInstance.modelType = 'Model';
    modalRef.componentInstance.modalRef = modalRef;
    // const modalRef =  this.modalService.showStaticModal('lg','Add Item', AddwarehouseComponent);
    // modalRef.componentInstance.filteredWarehouses.subscribe((warehouse: any) => {
    //   this.getAll();
    // });
  }



}
