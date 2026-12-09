import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { ApiService } from 'src/app/_services/api.service';
import { MasterdataService } from 'src/app/_services/masterdata.service';
import { ModalService } from 'src/app/_services/modal.service';
import { ItemsComponent } from '../items.component';
import { SharedModule } from 'src/app/theme/shared/shared.module';
import { DataTableComponent } from 'src/app/theme/shared/components/data-table/data-table.component';

interface DocumentRow {
  id: string;
  unique_id: string;
  doc_no: string;
  item_id: number,
  item_no: string;
  item_name: string;
  warehouse_id: number;
  warehouse_code: string;
  warehouse_name: string;
  quantity: number;
  total_selected_qty: number;
  remaining_qty: number;
  is_selected: boolean;
  selectedSerialBatch: any[],
  createdBatches: CreatedBatch[];
}

interface CreatedBatch {
  mfr_serial_no: string;
  serial_no: string;
  lot_no: string;
  expiration_date: string;
  mfr_date: string;
  admission_date: string;
  mfr_warranty_start: string;
  mfr_warranty_end: string;
  location: string;
  details: string;
}

@Component({
  selector: 'app-serialno-selection',
  // standalone: true,
  // imports: [SharedModule],
  templateUrl: './serialno-selection.component.html',
  styleUrl: './serialno-selection.component.scss'
})
export class SerialnoSelectionComponent {
  @ViewChild('dataTable') dataTable!: DataTableComponent;
  title: string = "Serial Numbers - Selection";
  model: any = {};
  loading = false;
  returnUrl: string | undefined;

  @Input() itemId: DocumentRow[] = [];
  @Input() parent_id: any;
  @ViewChild('f') ngForm: NgForm;
  @Output() updateItemBatchesSerialNo = new EventEmitter<DocumentRow[]>();
  btnName = "Ok";

  documentRows: DocumentRow[] = [];
  //  selectedItems: DocumentRow = { 
  //    id: '', unique_id: '', doc_no: '', item_no: '', item_name: '', 
  //    warehouse_code: '', warehouse_name: '', total_needed: 0, 
  //    total_created: 0, remaining_created: 0, is_selected: false, 
  //    createdBatches: [] 
  //  };

  tableHeaders = [
    // {key:'id', display:'#' },
    { key: 'mfr_serial_no', display: 'Mfr Serial No' },
    { key: 'serial_no', display: 'Serial No' },
    { key: 'lot_no', display: 'Lot No' },
    { key: 'mfr_date', display: 'Mfr Date' },

    // {key:'status', display:'Status'},
  ];

  rowBtnConfig = [
    {
      name: 'Remove',
      class: 'btn-primary',
      onclick: (item: any) => this.removeSelectedItemsFromTarget(item)
    }
  ];
  filteredSerialBatch: any = [];
  selectedSerialBatch: any = [];
  @Output() selectedWarehouse: EventEmitter<any> = new EventEmitter<any>();
  selectedItems: any = [];
  total_available_qty: any;
  total_selected_qty: any;
  selectedItems1: any = [];
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private modalService: ModalService,
    private apiService: ApiService,
    private parentComponent: ItemsComponent,
    private toastr: ToastrService,
    private mService: NgbModal,
    public activeModal: NgbActiveModal,
    private masterService: MasterdataService,
    private alertService: AlertService,
  ) { }

  ngOnInit() {
    console.log("itemId:", this.itemId);
    this.documentRows = this.itemId;
    //  this.title = "Serial Numbers - Setup";
    this.btnName = this.itemId.length === 0 ? "Save" : "Update";

    if (this.itemId.length > 0) {
      const selectedItem = this.documentRows.find(row => row.is_selected);
      console.log(selectedItem.item_id);
      this.selectedItems1 = selectedItem;
      this.getItemSerialNumber(selectedItem.item_id, selectedItem.warehouse_id);
    }
  }
  getItemSerialNumber(item_id:any, warehouse_id:any) {

    this.apiService.post('items/getItemSerialNumber', { item_id: item_id, warehouse_id : warehouse_id })
      .subscribe(
        data => {
          //  console.log(data.message);
          this.selectedItems = [];
          const itemsSerial = data.data;
          this.filteredSerialBatch = itemsSerial;
          this.total_available_qty = this.filteredSerialBatch.length;
          console.log('this.dataTable:', this.dataTable)
          if (this.dataTable) {
            console.log('this.dataTable:', this.dataTable)
            this.dataTable.resetSelections();
          }
          //this.activeModal.close();
        });
  }
  //  initializeSelectedItem() {
  //    const selected = this.documentRows.find(row => row.is_selected);
  //    if (selected) {
  //      this.selectedItems = { ...selected };
  //      this.updateCreatedBatches();
  //      this.updateTotalCreated();
  //    }
  //  }

  handleSelectedItems(selectedItems: any): void {
    // this.selectedItems = [];
    console.log('Selected Items in Parent Component:', selectedItems);
    let documentSelectedRow = this.documentRows.find(item => item.is_selected == true);

    // Handle selected items as needed
    if (this.selectedItems.length > documentSelectedRow.remaining_qty) {
      this.alertService.showAlert('Warning', `You've selected ${this.selectedItems.length} items but only ${documentSelectedRow.remaining_qty} are available.`, 'warning');
      this.removeLastSelectedItem();
      return;
    }



    this.selectedItems = selectedItems;

  }
  // handleSelectedItems1(selectedItems1: any): void {
  //   // this.selectedItems1 = [];
  //   console.log('Selected Items in Parent Component:', selectedItems1);
  //   // Handle selected items as needed
  //   this.selectedItems1 = selectedItems1;

  // }

  chooseWhse() {
    console.log('selected_chk:', this.selectedItems);
    if (this.selectedItems.length == 0) {
      alert('Please select atleast one.');
      return;
    }
    this.selectedWarehouse.emit(this.selectedItems);
    // this.activeModal.close();
    // this.apiService.post('workorder/findItems', this.selectedItems)
    // .subscribe(
    //   data => {
    //     //  console.log(data.message);

    //     const items = data.data;

    //     this.selectedWarehouse.emit(items);
    //     //this.activeModal.close();
    //   });
  }

  // onCheckboxChange(event: any, itemId: number): void {
  //   if (event.target.checked) {
  //     this.selectedItems.push(itemId);
  //   } else {
  //     const index = this.selectedItems.indexOf(itemId);
  //     if (index > -1) {
  //       this.selectedItems.splice(index, 1);
  //     }
  //   }
  //   console.log('Selected Items:', this.selectedItems);
  // }

  //  updateCreatedBatches() {
  //    let total_needed = this.selectedItems.total_needed;
  //    let createdBatches_length = this.selectedItems.createdBatches.length;

  //    if (createdBatches_length < total_needed) {
  //      for (let index = 0; index < total_needed - createdBatches_length; index++) {
  //        this.selectedItems.createdBatches.push(this.createEmptyBatch());
  //      }
  //    } else if (createdBatches_length > total_needed) {
  //      this.selectedItems.createdBatches.splice(total_needed);
  //    }
  //  }

  //  createEmptyBatch(): CreatedBatch {
  //    return { 
  //      mfr_serial_no: '', serial_no: '', lot_no: '', expiration_date: '', 
  //      mfr_date: '', admission_date: '', mfr_warranty_start: '', 
  //      mfr_warranty_end: '', location: '', details: '' 
  //    };
  //  }

  send() {
    console.log("serialdataModel:", this.documentRows);
     const allRowsFilled = this.documentRows.every(item => item.remaining_qty === 0);

    if (!allRowsFilled) {
      this.alertService.showAlert('Warning', 'Please fill all required quantities', 'warning');
      return;
    }
    this.updateItemBatchesSerialNo.emit(this.documentRows);
    this.activeModal.close();
  }

  saveFormsubmit(f: NgForm) {
    console.log("serialdataModel:", this.documentRows);
    this.updateItemBatchesSerialNo.emit(this.documentRows);
    this.activeModal.close();
  }

  //  getTotalCreatedQty(): number {
  //    let total_created = this.selectedItems.createdBatches.filter(batch => batch.mfr_serial_no).length;
  //    this.selectedItems.total_created = total_created;
  //    this.selectedItems.remaining_created = this.selectedItems.total_needed - total_created;
  //    return total_created;
  //  }

  //  updateTotalCreated() {
  //    this.getTotalCreatedQty();
  //    this.updateDocumentRows();
  //  }



  toggleSelected(event: any, item: DocumentRow, index: any) {
    this.selectedItems = [];
    this.documentRows.forEach(rowitem => rowitem.is_selected = false);
    item.is_selected = true;
    this.getItemSerialNumber(item.item_id, item.warehouse_id);
    //  this.selectedItems = { ...item };
    //  this.updateTotalCreated();
    //  this.updateCreatedBatches();
    // item.selectedSerialBatch = [];
    // this.selectedItems1 = {};
    //  if (this.filteredSerialBatch && Array.isArray(this.filteredSerialBatch)) {
    //   this.filteredSerialBatch = this.filteredSerialBatch.filter(
    //     item => !this.selectedItems1.includes(item)
    //   );
    // }
    this.selectedItems1 = item;
  }


  moveSelectedItems() {
    console.log('selected_chk:', this.selectedItems);

    if (this.selectedItems.length === 0) {
      alert('Please select at least one item.');
      return;
    }


    let documentSelectedRow = this.documentRows.find(item => item.is_selected == true);

    if (!documentSelectedRow) {
      alert('No document row selected.');
      return;
    }
    if (this.selectedItems.length > documentSelectedRow.remaining_qty) {
      this.alertService.showAlert('Warning', `You've selected ${this.selectedItems.length} items but only ${documentSelectedRow.remaining_qty} are available.`, 'warning');
      this.removeLastSelectedItem();
      return;
    }

    // if (this.selectedItems.length < documentSelectedRow.remaining_qty) {
    //   // This might be a warning, not an error - depends on your requirements
    //   alert(`You've only selected ${this.selectedItems.length} of ${documentSelectedRow.remaining_qty} available items. Continue anyway?`)
    //   return;

    // }
    // Initialize selectedSerialBatch if it doesn't exist
    if (!documentSelectedRow.selectedSerialBatch) {
      documentSelectedRow.selectedSerialBatch = [];
    }
    let selectedItems = this.selectedItems.map(item => ({
      serial_id: item.id,  // Copy id to serial_id
      id: '',              // Set id to empty string
      selected: false,
      ...item,             // Optionally include other properties

    }));
    // Add selected items to the document row
    documentSelectedRow.selectedSerialBatch = [
      ...documentSelectedRow.selectedSerialBatch,
      ...selectedItems
    ];

    // Remove selected items from filteredSerialBatch
    if (this.filteredSerialBatch && Array.isArray(this.filteredSerialBatch)) {
      // For object comparison, you might need to compare by ID or unique property
      this.filteredSerialBatch = this.filteredSerialBatch.filter(
        item => !this.selectedItems.some(selected =>
          selected.id === item.id // Or whatever unique identifier you have
        )
      );
    }
    // documentSelectedRow.selectedSerialBatch.forEach(rowitem => rowitem.selected = false);
    // Update quantities
    this.total_selected_qty = documentSelectedRow.selectedSerialBatch.length;
    this.total_available_qty = this.filteredSerialBatch?.length || 0;

    documentSelectedRow.total_selected_qty = this.total_selected_qty;
    documentSelectedRow.remaining_qty = (documentSelectedRow.quantity || 0) - this.total_selected_qty;

    // Clear selected items
    this.selectedItems = [];

    // Optionally uncheck all items
    if (this.filteredSerialBatch) {
      this.filteredSerialBatch.forEach(item => item.selected = false);
    }
    if (this.dataTable) {
      console.log('this.dataTable:', this.dataTable)
      this.dataTable.resetSelections();
    }

  }

  removeSelectedItemsFromTarget(removedItem) {
    console.log('selectedItems1:', removedItem);

    // Find the selected document row
    let documentSelectedRow = this.documentRows.find(row => row.is_selected === true);

    if (!documentSelectedRow) return; // Exit if no row selected

    // Find and remove the item from selectedSerialBatch
    let rowindex = documentSelectedRow.selectedSerialBatch.findIndex(
      rowitem => rowitem.id === removedItem.id
    );

    if (rowindex !== -1) {
      // Remove the item
      const [removedFromTarget] = documentSelectedRow.selectedSerialBatch.splice(rowindex, 1);
      removedFromTarget.selected = false;
      // Add the item back to filteredSerialBatch (if it exists)
      if (this.filteredSerialBatch && Array.isArray(this.filteredSerialBatch)) {
        this.filteredSerialBatch = [
          ...this.filteredSerialBatch,
          removedFromTarget  // Add the actual item, not the parameter
        ];

        // Optional: Sort if needed to maintain order
        // this.filteredSerialBatch.sort((a, b) => a.id - b.id);
      }
    }
    documentSelectedRow.selectedSerialBatch = [...documentSelectedRow.selectedSerialBatch];
    // Uncomment and fix these as needed
    // this.filteredSerialBatch.forEach(rowitem => rowitem.selected = false);
    // this.selectedItems1 = [];
    this.total_available_qty = this.filteredSerialBatch?.length || 0;
    this.total_selected_qty = documentSelectedRow.selectedSerialBatch?.length || 0;
    documentSelectedRow.total_selected_qty = this.total_selected_qty;
    documentSelectedRow.remaining_qty = documentSelectedRow.quantity - this.total_selected_qty;

  }

  removeLastSelectedItem() {
    // Check if there are items to remove
    if (!this.dataTable || !this.dataTable.selectedItems || this.dataTable.selectedItems.length === 0) {
      console.log('No items to remove');
      return;
    }

    // Store the last item for reference
    const lastItem = this.dataTable.selectedItems[this.dataTable.selectedItems.length - 1];

    // Remove from selectedItems
    this.dataTable.selectedItems.pop();

    // Update UI checkboxes if needed
    if (this.dataTable.tableData) {
      const itemToUpdate = this.dataTable.tableData.find(item => item.id === lastItem.id);
      if (itemToUpdate) {
        itemToUpdate.selected = false;
        itemToUpdate.is_selected = false;
      }
    }

    // Emit the change
    this.dataTable.selectedItemsChange.emit(this.dataTable.selectedItems);

    console.log('Removed last item:', lastItem);
    console.log('Remaining items:', this.dataTable.selectedItems);
  }

}
