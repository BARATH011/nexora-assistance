

//////////////WITH VALIDATION////////////////////
// import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
// import { NgForm } from '@angular/forms';
// import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
// import { ToastrService } from 'ngx-toastr';
// import { AlertService } from 'src/app/_services/alert.service';
// import { ApiService } from 'src/app/_services/api.service';

// interface DocumentRow {
//   total_selected_qty: any;
//   id: string;
//   unique_id: string;
//   doc_no: string;
//   item_id: number;
//   item_no: string;
//   item_name: string;
//   quantity: number;
//   warehouse_id: number;
//   warehouse_code: string;
//   warehouse_name: string;
//   total_needed: number;
//   total_created: number;
//   remaining_qty: number;
//   is_selected: boolean;
//   unit_price: number;
//   selectedSerialBatch: any[];
//   selectedBatchIds?: Set<number>;
// }

// @Component({
//   selector: 'app-batches-selection',
//   templateUrl: './batches-selection.component.html',
//   styleUrl: './batches-selection.component.scss'
// })
// export class BatchesSelectionComponent {
//   title: string = "Batches Number - Selection";
//   loading = false;

//   @Input() itemId: DocumentRow[] = [];
//   @Input() parent_id: any;
//   @ViewChild('f') ngForm: NgForm;
//   @Output() updateItemBatchesSerialNo = new EventEmitter<DocumentRow[]>();
//   btnName = "Ok";

//   documentRows: DocumentRow[] = [];
//   filteredSerialBatch: any[] = [];
//   selectedSerialBatchList: any[] = [];
//   selectedItems1: any = null;
//   totalNeeded: number = 0;
  
//   // ✅ Store selections per item ID
//   private itemSelectionsMap: Map<number, any[]> = new Map();

//   constructor(
//     private apiService: ApiService,
//     private toastr: ToastrService,
//     public activeModal: NgbActiveModal,
//     private alertService: AlertService,
//   ) { }

//   // ngOnInit() {
//   //   console.log("📦 Initializing BatchesSelectionComponent with:", this.itemId);
    
//   //   this.documentRows = this.itemId.map(row => ({
//   //     ...row,
//   //     selectedSerialBatch: row.selectedSerialBatch || [],
//   //     selectedBatchIds: new Set(row.selectedSerialBatch?.map(b => b.id) || [])
//   //   }));
    
//   //   this.btnName = this.itemId.length === 0 ? "Save" : "Update";
    
//   //   // ✅ Initialize selections map for each item
//   //   this.documentRows.forEach(row => {
//   //     if (!this.itemSelectionsMap.has(row.item_id)) {
//   //       this.itemSelectionsMap.set(row.item_id, row.selectedSerialBatch || []);
//   //     }
//   //   });
    
//   //   // ✅ Select first item by default
//   //   if (this.documentRows.length > 0) {
//   //     const firstItem = this.documentRows[0];
//   //     firstItem.is_selected = true;
//   //     this.selectedItems1 = firstItem;
//   //     this.totalNeeded = firstItem.total_needed || 0;
//   //     // ✅ Load existing selections for this item
//   //     this.selectedSerialBatchList = this.itemSelectionsMap.get(firstItem.item_id) || [];
//   //     this.loadBatchesForItem(firstItem);
//   //   }
//   // }
// ngOnInit() {
//   console.log("📦 Initializing BatchesSelectionComponent with:", this.itemId);
  
//   this.documentRows = this.itemId.map(row => ({
//     ...row,
//     selectedSerialBatch: row.selectedSerialBatch || [],
//     selectedBatchIds: new Set(row.selectedSerialBatch?.map(b => b.id) || [])
//   }));
  
//   this.btnName = this.itemId.length === 0 ? "Save" : "Update";
  
//   // ✅ Initialize selections map for each item
//   this.documentRows.forEach(row => {
//     if (!this.itemSelectionsMap.has(row.item_id)) {
//       this.itemSelectionsMap.set(row.item_id, row.selectedSerialBatch || []);
//     }
//   });
  
//   // ✅ Select first item by default - FIXED
//   if (this.documentRows.length > 0) {
//     const firstItem = this.documentRows[0];
//     // ✅ Make sure is_selected is set to true
//     firstItem.is_selected = true;
//     this.selectedItems1 = firstItem;
//     this.totalNeeded = firstItem.total_needed || 0;
//     // ✅ Load existing selections for this item
//     this.selectedSerialBatchList = this.itemSelectionsMap.get(firstItem.item_id) || [];
//     this.loadBatchesForItem(firstItem);
//   } else {
//     // ✅ If no items, show message
//     this.filteredSerialBatch = [];
//     this.selectedSerialBatchList = [];
//   }
// }
//   // loadBatchesForItem(item: DocumentRow) {
//   //   console.log(`📦 Loading batches for: ${item.item_name}, Warehouse: ${item.warehouse_id}`);
    
//   //   if (!item.warehouse_id) {
//   //     this.alertService.showAlert('Warning', `No warehouse for ${item.item_name}`, 'warning');
//   //     this.filteredSerialBatch = [];
//   //     return;
//   //   }
    
//   //   // ✅ Load existing selections for this item
//   //   this.selectedSerialBatchList = this.itemSelectionsMap.get(item.item_id) || [];
//   //   this.totalNeeded = item.total_needed || 0;
    
//   //   this.apiService.post('items/getItemBatchNumber', { 
//   //     item_id: item.item_id, 
//   //     warehouse_id: item.warehouse_id 
//   //   }).subscribe(
//   //     data => {
//   //       const itemsSerial = data.data || [];
//   //       const selectedIds = new Set(this.selectedSerialBatchList.map(b => b.id));
        
//   //       this.filteredSerialBatch = itemsSerial.map((batch: any) => {
//   //         const isSelected = selectedIds.has(batch.id);
//   //         const selectedQty = isSelected ? this.getSelectedQtyForBatch(batch.id) : 0;
//   //         return {
//   //           ...batch,
//   //           isChecked: isSelected,
//   //           selected_qty: selectedQty
//   //         };
//   //       });
        
//   //       console.log(`✅ Loaded ${this.filteredSerialBatch.length} batches for ${item.item_name}`);
//   //     },
//   //     error => {
//   //       console.error('Error loading batches:', error);
//   //       this.toastr.error('Failed to load batches');
//   //     }
//   //   );
//   // }
// loadBatchesForItem(item: DocumentRow) {
//   console.log(`📦 Loading batches for: ${item?.item_name}, Warehouse: ${item?.warehouse_id}`);
  
//   if (!item) {
//     console.warn('⚠️ Item is null or undefined');
//     this.filteredSerialBatch = [];
//     return;
//   }
  
//   if (!item.warehouse_id) {
//     this.alertService.showAlert('Warning', `No warehouse for ${item.item_name}`, 'warning');
//     this.filteredSerialBatch = [];
//     return;
//   }
  
//   // ✅ Load existing selections for this item
//   this.selectedSerialBatchList = this.itemSelectionsMap.get(item.item_id) || [];
//   this.totalNeeded = item.total_needed || 0;
  
//   // ✅ Update selectedItems1
//   this.selectedItems1 = item;
  
//   this.apiService.post('items/getItemBatchNumber', { 
//     item_id: item.item_id, 
//     warehouse_id: item.warehouse_id 
//   }).subscribe(
//     data => {
//       const itemsSerial = data.data || [];
//       const selectedIds = new Set(this.selectedSerialBatchList.map(b => b.id));
      
//       this.filteredSerialBatch = itemsSerial.map((batch: any) => {
//         const isSelected = selectedIds.has(batch.id);
//         const selectedQty = isSelected ? this.getSelectedQtyForBatch(batch.id) : 0;
//         return {
//           ...batch,
//           isChecked: isSelected,
//           selected_qty: selectedQty
//         };
//       });
      
//       console.log(`✅ Loaded ${this.filteredSerialBatch.length} batches for ${item.item_name}`);
//     },
//     error => {
//       console.error('Error loading batches:', error);
//       this.toastr.error('Failed to load batches');
//       this.filteredSerialBatch = [];
//     }
//   );
// }
//   getSelectedQtyForBatch(batchId: number): number {
//     const found = this.selectedSerialBatchList.find(b => b.id === batchId);
//     return found ? found.selected_qty || 0 : 0;
//   }

//   getTotalSelectedForItem(item: DocumentRow): number {
//     const selections = this.itemSelectionsMap.get(item.item_id) || [];
//     return selections.reduce((sum, b) => sum + (Number(b.selected_qty) || 0), 0);
//   }

//   getCurrentTotalSelected(): number {
//     if (!this.selectedItems1) return 0;
//     return this.getTotalSelectedForItem(this.selectedItems1);
//   }

//   getRemainingNeeded(): number {
//     if (!this.selectedItems1) return 0;
//     return (this.selectedItems1.total_needed || 0) - this.getCurrentTotalSelected();
//   }

//   // onCheckboxChange(batch: any, index: number) {
//   //   const currentItem = this.documentRows.find(row => row.is_selected);
//   //   console.log("currentItem", currentItem, "batch", batch);
    
//   //   if (!currentItem) {
//   //     this.alertService.showAlert('Warning', 'Please select a document row first.', 'warning');
//   //     batch.isChecked = false;
//   //     return;
//   //   }

//   //   if (batch.isChecked) {
//   //     const currentTotal = this.getTotalSelectedForItem(currentItem);
//   //     const remainingNeeded = this.totalNeeded - currentTotal;
      
//   //     if (remainingNeeded <= 0) {
//   //       this.alertService.showAlert('Warning', `Already selected ${currentTotal} of ${this.totalNeeded}`, 'warning');
//   //       batch.isChecked = false;
//   //       return;
//   //     }

//   //     this.addBatchToSelected(batch, Math.min(1, remainingNeeded), currentItem);
//   //   } else {
//   //     this.removeBatchFromSelected(batch, currentItem);
//   //   }
//   // }
// onCheckboxChange(batch: any, index: number) {
//   // ✅ Find the selected item
//   let currentItem = this.documentRows.find(row => row.is_selected === true);
  
//   // ✅ If no item is selected, select the first one
//   if (!currentItem && this.documentRows.length > 0) {
//     currentItem = this.documentRows[0];
//     currentItem.is_selected = true;
//     this.selectedItems1 = currentItem;
//     this.totalNeeded = currentItem.total_needed || 0;
//     this.selectedSerialBatchList = this.itemSelectionsMap.get(currentItem.item_id) || [];
//     this.loadBatchesForItem(currentItem);
//   }
  
//   console.log("currentItem", currentItem, "batch", batch);
  
//   if (!currentItem) {
//     this.alertService.showAlert('Warning', 'Please select a document row first.', 'warning');
//     batch.isChecked = false;
//     return;
//   }

//   // ✅ Ensure selectedItems1 is set
//   if (!this.selectedItems1 || this.selectedItems1.item_id !== currentItem.item_id) {
//     this.selectedItems1 = currentItem;
//     this.totalNeeded = currentItem.total_needed || 0;
//     this.selectedSerialBatchList = this.itemSelectionsMap.get(currentItem.item_id) || [];
//   }

//   if (batch.isChecked) {
//     const currentTotal = this.getTotalSelectedForItem(currentItem);
//     const remainingNeeded = this.totalNeeded - currentTotal;
    
//     if (remainingNeeded <= 0) {
//       this.alertService.showAlert('Warning', `Already selected ${currentTotal} of ${this.totalNeeded}`, 'warning');
//       batch.isChecked = false;
//       return;
//     }

//     this.addBatchToSelected(batch, Math.min(1, remainingNeeded), currentItem);
//   } else {
//     this.removeBatchFromSelected(batch, currentItem);
//   }
// }
//   addBatchToSelected(batch: any, defaultQty: number, item: DocumentRow) {
//     const selections = this.itemSelectionsMap.get(item.item_id) || [];
//     const exists = selections.some(b => b.id === batch.id);
    
//     if (!exists) {
//       const currentTotal = this.getTotalSelectedForItem(item);
//       const remainingNeeded = this.totalNeeded - currentTotal;
      
//       if (remainingNeeded <= 0) return;
      
//       const qtyToAdd = Math.min(defaultQty, remainingNeeded);
//       batch.selected_qty = qtyToAdd;
      
//       const newBatch = { ...batch, selected_qty: qtyToAdd };
//       selections.push(newBatch);
//       this.itemSelectionsMap.set(item.item_id, selections);
      
//       // ✅ Update the document row
//       item.selectedSerialBatch = [...selections];
//       item.total_selected_qty = this.getTotalSelectedForItem(item);
//       item.remaining_qty = (item.total_needed || 0) - item.total_selected_qty;
      
//       // ✅ Update current display
//       if (this.selectedItems1 && this.selectedItems1.item_id === item.item_id) {
//         this.selectedSerialBatchList = [...selections];
//       }
      
//       this.updateFilteredList(item);
//       this.toastr.success(`Added batch ${batch.batch}`);
//     }
//   }

//   removeBatchFromSelected(batch: any, item: DocumentRow) {
//     const selections = this.itemSelectionsMap.get(item.item_id) || [];
//     const index = selections.findIndex(b => b.id === batch.id);
    
//     if (index !== -1) {
//       selections.splice(index, 1);
//       this.itemSelectionsMap.set(item.item_id, selections);
      
//       // ✅ Update the document row
//       item.selectedSerialBatch = [...selections];
//       item.total_selected_qty = this.getTotalSelectedForItem(item);
//       item.remaining_qty = (item.total_needed || 0) - item.total_selected_qty;
      
//       // ✅ Update current display
//       if (this.selectedItems1 && this.selectedItems1.item_id === item.item_id) {
//         this.selectedSerialBatchList = [...selections];
//       }
      
//       batch.isChecked = false;
//       batch.selected_qty = 0;
//       this.updateFilteredList(item);
//       this.toastr.info(`Removed batch ${batch.batch}`);
//     }
//   }

//   onQuantityChange(batch: any, index: number) {
//     const currentItem = this.documentRows.find(row => row.is_selected);
//     if (!currentItem) return;
    
//     if (!batch.isChecked) {
//       batch.selected_qty = 0;
//       return;
//     }

//     const maxAvailableQty = batch.remaining_qty || batch.qty || 0;
//     const currentTotalExcludingThis = this.getTotalSelectedForItem(currentItem) - (batch.selected_qty || 0);
//     const remainingNeeded = this.totalNeeded - currentTotalExcludingThis;
//     const maxAllowed = Math.min(maxAvailableQty, remainingNeeded);
    
//     if (batch.selected_qty > maxAllowed) {
//       this.alertService.showAlert('Warning', `Maximum ${maxAllowed} allowed`, 'warning');
//       batch.selected_qty = maxAllowed;
//       return;
//     }
    
//     if (batch.selected_qty <= 0) {
//       this.removeBatchFromSelected(batch, currentItem);
//       return;
//     }
    
//     // ✅ Update the selection
//     const selections = this.itemSelectionsMap.get(currentItem.item_id) || [];
//     const existing = selections.find(b => b.id === batch.id);
//     if (existing) {
//       existing.selected_qty = batch.selected_qty;
//     } else if (batch.isChecked) {
//       selections.push({ ...batch, selected_qty: batch.selected_qty });
//     }
    
//     this.itemSelectionsMap.set(currentItem.item_id, selections);
//     currentItem.selectedSerialBatch = [...selections];
//     currentItem.total_selected_qty = this.getTotalSelectedForItem(currentItem);
//     currentItem.remaining_qty = (currentItem.total_needed || 0) - currentItem.total_selected_qty;
    
//     if (this.selectedItems1 && this.selectedItems1.item_id === currentItem.item_id) {
//       this.selectedSerialBatchList = [...selections];
//     }
    
//     this.updateFilteredList(currentItem);
//   }

//   updateFilteredList(item: DocumentRow) {
//     const selections = this.itemSelectionsMap.get(item.item_id) || [];
//     const selectedIds = new Set(selections.map(b => b.id));
    
//     this.filteredSerialBatch = this.filteredSerialBatch.map(batch => ({
//       ...batch,
//       isChecked: selectedIds.has(batch.id),
//       selected_qty: this.getSelectedQtyForBatch(batch.id)
//     }));
//   }

//   // toggleSelected(event: any, item: DocumentRow, index: any) {
//   //   console.log(`🔄 Switching to: ${item.item_name}`);
    
//   //   // ✅ Save current selections before switching
//   //   if (this.selectedItems1) {
//   //     const currentSelections = this.itemSelectionsMap.get(this.selectedItems1.item_id) || [];
//   //     this.selectedItems1.selectedSerialBatch = [...currentSelections];
//   //     this.selectedItems1.total_selected_qty = this.getTotalSelectedForItem(this.selectedItems1);
//   //     this.selectedItems1.remaining_qty = (this.selectedItems1.total_needed || 0) - this.selectedItems1.total_selected_qty;
      
//   //     const idx = this.documentRows.findIndex(r => r.item_id === this.selectedItems1.item_id);
//   //     if (idx !== -1) {
//   //       this.documentRows[idx] = { ...this.selectedItems1 };
//   //     }
//   //   }
    
//   //   // ✅ Switch to new item
//   //   this.documentRows.forEach(row => row.is_selected = false);
//   //   item.is_selected = true;
//   //   this.selectedItems1 = item;
//   //   this.totalNeeded = item.total_needed || 0;
    
//   //   // ✅ Load selections for this item
//   //   this.selectedSerialBatchList = this.itemSelectionsMap.get(item.item_id) || [];
//   //   this.loadBatchesForItem(item);
//   // }
// toggleSelected(event: any, item: DocumentRow, index: any) {
//   console.log(`🔄 Switching to: ${item?.item_name}`);
  
//   if (!item) {
//     console.warn('⚠️ Item is null or undefined');
//     return;
//   }
  
//   // ✅ Save current selections before switching
//   if (this.selectedItems1) {
//     const currentSelections = this.itemSelectionsMap.get(this.selectedItems1.item_id) || [];
//     this.selectedItems1.selectedSerialBatch = [...currentSelections];
//     this.selectedItems1.total_selected_qty = this.getTotalSelectedForItem(this.selectedItems1);
//     this.selectedItems1.remaining_qty = (this.selectedItems1.total_needed || 0) - this.selectedItems1.total_selected_qty;
    
//     const idx = this.documentRows.findIndex(r => r.item_id === this.selectedItems1.item_id);
//     if (idx !== -1) {
//       this.documentRows[idx] = { ...this.selectedItems1 };
//     }
//   }
  
//   // ✅ Switch to new item
//   this.documentRows.forEach(row => row.is_selected = false);
//   item.is_selected = true;
//   this.selectedItems1 = item;
//   this.totalNeeded = item.total_needed || 0;
  
//   // ✅ Load selections for this item
//   this.selectedSerialBatchList = this.itemSelectionsMap.get(item.item_id) || [];
//   this.loadBatchesForItem(item);
// }

// /**
//  * Ensures an item is selected, selects the first one if none selected
//  */
// private ensureItemSelected(): DocumentRow | null {
//   // Find selected item
//   let selectedItem = this.documentRows.find(row => row.is_selected === true);
  
//   // If no item selected and there are items, select the first one
//   if (!selectedItem && this.documentRows.length > 0) {
//     selectedItem = this.documentRows[0];
//     selectedItem.is_selected = true;
//     this.selectedItems1 = selectedItem;
//     this.totalNeeded = selectedItem.total_needed || 0;
//     this.selectedSerialBatchList = this.itemSelectionsMap.get(selectedItem.item_id) || [];
//     this.loadBatchesForItem(selectedItem);
//   }
  
//   return selectedItem;
// }
//   removeSelectedBatch(batch: any, index: number) {
//     const currentItem = this.documentRows.find(row => row.is_selected);
//     if (!currentItem) return;
    
//     this.alertService.showConfirm('Remove Batch', `Remove "${batch.batch}"?`).then((result: any) => {
//       if (result.isConfirmed) {
//         this.removeBatchFromSelected(batch, currentItem);
//       }
//     });
//   }

//   removeAllSelectedBatches() {
//     const currentItem = this.documentRows.find(row => row.is_selected);
//     if (!currentItem) return;
    
//     const selections = this.itemSelectionsMap.get(currentItem.item_id) || [];
//     if (selections.length === 0) {
//       this.alertService.showAlert('Info', 'No batches to remove', 'info');
//       return;
//     }
    
//     this.alertService.showConfirm('Remove All', `Remove all ${selections.length} batches?`).then((result: any) => {
//       if (result.isConfirmed) {
//         this.itemSelectionsMap.set(currentItem.item_id, []);
//         currentItem.selectedSerialBatch = [];
//         currentItem.total_selected_qty = 0;
//         currentItem.remaining_qty = currentItem.total_needed || 0;
        
//         if (this.selectedItems1 && this.selectedItems1.item_id === currentItem.item_id) {
//           this.selectedSerialBatchList = [];
//         }
        
//         this.filteredSerialBatch = this.filteredSerialBatch.map(batch => ({
//           ...batch,
//           isChecked: false,
//           selected_qty: 0
//         }));
        
//         this.toastr.success('All batches removed');
//       }
//     });
//   }

//   send() {
//     console.log("📦 Sending data from modal...");
    
//     // ✅ Save current selections before sending
//     if (this.selectedItems1) {
//       const currentSelections = this.itemSelectionsMap.get(this.selectedItems1.item_id) || [];
//       this.selectedItems1.selectedSerialBatch = [...currentSelections];
//       this.selectedItems1.total_selected_qty = this.getTotalSelectedForItem(this.selectedItems1);
//       this.selectedItems1.remaining_qty = (this.selectedItems1.total_needed || 0) - this.selectedItems1.total_selected_qty;
      
//       const idx = this.documentRows.findIndex(r => r.item_id === this.selectedItems1.item_id);
//       if (idx !== -1) {
//         this.documentRows[idx] = { ...this.selectedItems1 };
//       }
//     }
    
//     // ✅ Update all document rows with their selections
//     this.documentRows.forEach(row => {
//       const selections = this.itemSelectionsMap.get(row.item_id) || [];
//       row.selectedSerialBatch = [...selections];
//       row.total_selected_qty = this.getTotalSelectedForItem(row);
//       row.remaining_qty = (row.total_needed || 0) - row.total_selected_qty;
//     });
    
//     // ✅ Log what we're sending
//     this.documentRows.forEach(row => {
//       console.log(`📤 ${row.item_name}: ${row.selectedSerialBatch.length} batches selected`);
//     });
    
//     // ✅ Check if all filled
//     const allFilled = this.documentRows.every(row => {
//       const total = this.getTotalSelectedForItem(row);
//       return total >= (row.total_needed || 0);
//     });
    
//     if (!allFilled) {
//       this.alertService.showAlert('Warning', 'Please fill all required quantities', 'warning');
//       return;
//     }
    
//     this.updateItemBatchesSerialNo.emit(this.documentRows);
//     this.activeModal.close();
//   }


//   /**
//  * Automatically allocate batches based on needed quantity
//  * Uses FIFO (First In First Out) strategy - allocates from oldest batches first
//  */
// autoAllocateBatches() {
//   const currentItem = this.documentRows.find(row => row.is_selected === true);
  
//   if (!currentItem) {
//     this.alertService.showAlert('Warning', 'Please select a document row first.', 'warning');
//     return;
//   }

//   // Check if we already have selections
//   const currentTotal = this.getTotalSelectedForItem(currentItem);
//   const needed = this.totalNeeded || 0;
//   const remainingNeeded = needed - currentTotal;

//   if (remainingNeeded <= 0) {
//     this.alertService.showAlert('Info', `Already fully allocated (${currentTotal}/${needed})`, 'info');
//     return;
//   }

//   // Get available batches (not yet selected)
//   const availableBatches = this.filteredSerialBatch.filter(batch => !batch.isChecked);
  
//   if (availableBatches.length === 0) {
//     this.alertService.showAlert('Warning', 'No available batches to allocate.', 'warning');
//     return;
//   }

//   // Sort batches by date (FIFO - oldest first)
//   // Assuming mfr_date is the manufacturing date
//   const sortedBatches = [...availableBatches].sort((a, b) => {
//     const dateA = a.mfr_date ? new Date(a.mfr_date).getTime() : 0;
//     const dateB = b.mfr_date ? new Date(b.mfr_date).getTime() : 0;
//     return dateA - dateB; // Oldest first
//   });

//   let remaining = remainingNeeded;
//   let allocatedCount = 0;

//   // Allocate from available batches
//   for (const batch of sortedBatches) {
//     if (remaining <= 0) break;

//     const availableQty = batch.remaining_qty || batch.qty || batch.available_qty || 0;
    
//     if (availableQty <= 0) continue;

//     // Calculate how much to allocate from this batch
//     const allocateQty = Math.min(remaining, availableQty);
    
//     // Find the batch in filteredSerialBatch to update
//     const batchToUpdate = this.filteredSerialBatch.find(b => b.id === batch.id);
//     if (batchToUpdate) {
//       // Mark as checked
//       batchToUpdate.isChecked = true;
//       batchToUpdate.selected_qty = allocateQty;
      
//       // Add to selected list
//       this.addBatchToSelected(batchToUpdate, allocateQty, currentItem);
      
//       remaining -= allocateQty;
//       allocatedCount++;
//     }
//   }

//   // Show results
//   if (remaining > 0) {
//     this.alertService.showAlert(
//       'Warning',
//       `Allocated ${needed - remaining} of ${needed} needed. ${remaining} still remaining. No more batches available.`,
//       'warning'
//     );
//   } else {
//     this.toastr.success(`Successfully allocated all ${needed} units from ${allocatedCount} batch(es)`);
//   }

//   // Update the document row
//   this.updateDocumentRow();
// }

// /**
//  * Auto allocate using LIFO strategy (newest first)
//  */
// autoAllocateBatchesLIFO() {
//   const currentItem = this.documentRows.find(row => row.is_selected === true);
  
//   if (!currentItem) {
//     this.alertService.showAlert('Warning', 'Please select a document row first.', 'warning');
//     return;
//   }

//   const currentTotal = this.getTotalSelectedForItem(currentItem);
//   const needed = this.totalNeeded || 0;
//   const remainingNeeded = needed - currentTotal;

//   if (remainingNeeded <= 0) {
//     this.alertService.showAlert('Info', `Already fully allocated (${currentTotal}/${needed})`, 'info');
//     return;
//   }

//   const availableBatches = this.filteredSerialBatch.filter(batch => !batch.isChecked);
  
//   if (availableBatches.length === 0) {
//     this.alertService.showAlert('Warning', 'No available batches to allocate.', 'warning');
//     return;
//   }

//   // Sort by date descending (newest first - LIFO)
//   const sortedBatches = [...availableBatches].sort((a, b) => {
//     const dateA = a.mfr_date ? new Date(a.mfr_date).getTime() : 0;
//     const dateB = b.mfr_date ? new Date(b.mfr_date).getTime() : 0;
//     return dateB - dateA; // Newest first
//   });

//   let remaining = remainingNeeded;
//   let allocatedCount = 0;

//   for (const batch of sortedBatches) {
//     if (remaining <= 0) break;

//     const availableQty = batch.remaining_qty || batch.qty || batch.available_qty || 0;
    
//     if (availableQty <= 0) continue;

//     const allocateQty = Math.min(remaining, availableQty);
    
//     const batchToUpdate = this.filteredSerialBatch.find(b => b.id === batch.id);
//     if (batchToUpdate) {
//       batchToUpdate.isChecked = true;
//       batchToUpdate.selected_qty = allocateQty;
      
//       this.addBatchToSelected(batchToUpdate, allocateQty, currentItem);
      
//       remaining -= allocateQty;
//       allocatedCount++;
//     }
//   }

//   if (remaining > 0) {
//     this.alertService.showAlert(
//       'Warning',
//       `Allocated ${needed - remaining} of ${needed} needed. ${remaining} still remaining.`,
//       'warning'
//     );
//   } else {
//     this.toastr.success(`Successfully allocated all ${needed} units`);
//   }

//   this.updateDocumentRow();
// }

// /**
//  * Auto allocate using FEFO strategy (First Expiry First Out)
//  * Allocates from batches that expire soonest
//  */
// autoAllocateBatchesFEFO() {
//   const currentItem = this.documentRows.find(row => row.is_selected === true);
  
//   if (!currentItem) {
//     this.alertService.showAlert('Warning', 'Please select a document row first.', 'warning');
//     return;
//   }

//   const currentTotal = this.getTotalSelectedForItem(currentItem);
//   const needed = this.totalNeeded || 0;
//   const remainingNeeded = needed - currentTotal;

//   if (remainingNeeded <= 0) {
//     this.alertService.showAlert('Info', `Already fully allocated (${currentTotal}/${needed})`, 'info');
//     return;
//   }

//   const availableBatches = this.filteredSerialBatch.filter(batch => !batch.isChecked);
  
//   if (availableBatches.length === 0) {
//     this.alertService.showAlert('Warning', 'No available batches to allocate.', 'warning');
//     return;
//   }

//   // Sort by expiration date (soonest first - FEFO)
//   const sortedBatches = [...availableBatches].sort((a, b) => {
//     const dateA = a.expiration_date ? new Date(a.expiration_date).getTime() : Number.MAX_SAFE_INTEGER;
//     const dateB = b.expiration_date ? new Date(b.expiration_date).getTime() : Number.MAX_SAFE_INTEGER;
//     return dateA - dateB; // Soonest expiry first
//   });

//   let remaining = remainingNeeded;
//   let allocatedCount = 0;

//   for (const batch of sortedBatches) {
//     if (remaining <= 0) break;

//     const availableQty = batch.remaining_qty || batch.qty || batch.available_qty || 0;
    
//     if (availableQty <= 0) continue;

//     const allocateQty = Math.min(remaining, availableQty);
    
//     const batchToUpdate = this.filteredSerialBatch.find(b => b.id === batch.id);
//     if (batchToUpdate) {
//       batchToUpdate.isChecked = true;
//       batchToUpdate.selected_qty = allocateQty;
      
//       this.addBatchToSelected(batchToUpdate, allocateQty, currentItem);
      
//       remaining -= allocateQty;
//       allocatedCount++;
//     }
//   }

//   if (remaining > 0) {
//     this.alertService.showAlert(
//       'Warning',
//       `Allocated ${needed - remaining} of ${needed} needed. ${remaining} still remaining.`,
//       'warning'
//     );
//   } else {
//     this.toastr.success(`Successfully allocated all ${needed} units`);
//   }

//   this.updateDocumentRow();
// }

// /**
//  * Helper method to update document row after allocation
//  */
// private updateDocumentRow() {
//   if (!this.selectedItems1) return;

//   // Update the selected document row
//   this.selectedItems1.selectedSerialBatch = [...this.selectedSerialBatchList];
//   this.selectedItems1.total_selected_qty = this.getTotalSelectedForItem(this.selectedItems1);
//   this.selectedItems1.remaining_qty = (this.selectedItems1.total_needed || 0) - this.selectedItems1.total_selected_qty;

//   // Update in documentRows array
//   const index = this.documentRows.findIndex(row => row.is_selected);
//   if (index !== -1) {
//     this.documentRows[index] = { ...this.selectedItems1 };
//   }
// }
// }


import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
import { NgForm } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastrService } from 'ngx-toastr';
import { AlertService } from 'src/app/_services/alert.service';
import { ApiService } from 'src/app/_services/api.service';

interface DocumentRow {
  total_selected_qty: any;
  id: string;
  unique_id: string;
  doc_no: string;
  item_id: number;
  item_no: string;
  item_name: string;
  quantity: number;
  warehouse_id: number;
  warehouse_code: string;
  warehouse_name: string;
  total_needed: number;
  total_created: number;
  remaining_qty: number;
  is_selected: boolean;
  unit_price: number;
  selectedSerialBatch: any[];
  selectedBatchIds?: Set<number>;
  batchesLoaded?: boolean;
  batchData?: any[];
}

@Component({
  selector: 'app-batches-selection',
  templateUrl: './batches-selection.component.html',
  styleUrl: './batches-selection.component.scss'
})
export class BatchesSelectionComponent {
  title: string = "Batches Number - Selection";
  loading = false;

  @Input() itemId: DocumentRow[] = [];
  @Input() parent_id: any;
  @ViewChild('f') ngForm: NgForm;
  @Output() updateItemBatchesSerialNo = new EventEmitter<DocumentRow[]>();
  btnName = "Ok";

  documentRows: DocumentRow[] = [];
  filteredSerialBatch: any[] = [];
  selectedSerialBatchList: any[] = [];
  selectedItems1: any = null;
  totalNeeded: number = 0;
  isAllocatingAll: boolean = false;
  
  // Store selections per item ID
  private itemSelectionsMap: Map<number, any[]> = new Map();
  // Store batch data per item
  private itemBatchesMap: Map<number, any[]> = new Map();

  constructor(
    private apiService: ApiService,
    private toastr: ToastrService,
    public activeModal: NgbActiveModal,
    private alertService: AlertService,
  ) { }

  ngOnInit() {
    console.log("📦 Initializing BatchesSelectionComponent with:", this.itemId);
    
    this.documentRows = this.itemId.map(row => ({
      ...row,
      selectedSerialBatch: row.selectedSerialBatch || [],
      selectedBatchIds: new Set(row.selectedSerialBatch?.map(b => b.id) || []),
      batchesLoaded: false
    }));
    
    this.btnName = this.itemId.length === 0 ? "Save" : "Update";
    
    // Initialize selections map for each item
    this.documentRows.forEach(row => {
      if (!this.itemSelectionsMap.has(row.item_id)) {
        this.itemSelectionsMap.set(row.item_id, row.selectedSerialBatch || []);
      }
    });
    
    // Select first item by default
    if (this.documentRows.length > 0) {
      const firstItem = this.documentRows[0];
      firstItem.is_selected = true;
      this.selectedItems1 = firstItem;
      this.totalNeeded = firstItem.total_needed || 0;
      this.selectedSerialBatchList = this.itemSelectionsMap.get(firstItem.item_id) || [];
      this.loadBatchesForItem(firstItem);
    }
  }

  loadBatchesForItem(item: DocumentRow) {
    console.log(`📦 Loading batches for: ${item?.item_name}, Warehouse: ${item?.warehouse_id}`);
    
    if (!item) {
      console.warn('⚠️ Item is null or undefined');
      this.filteredSerialBatch = [];
      return;
    }
    
    if (!item.warehouse_id) {
      this.alertService.showAlert('Warning', `No warehouse for ${item.item_name}`, 'warning');
      this.filteredSerialBatch = [];
      return;
    }
    
    // Load existing selections for this item
    this.selectedSerialBatchList = this.itemSelectionsMap.get(item.item_id) || [];
    this.totalNeeded = item.total_needed || 0;
    this.selectedItems1 = item;
    
    // Check if batches are already loaded
    if (this.itemBatchesMap.has(item.item_id)) {
      const cachedBatches = this.itemBatchesMap.get(item.item_id) || [];
      this.updateFilteredListFromCache(cachedBatches, item);
      return;
    }
    
    this.apiService.post('items/getItemBatchNumber', { 
      item_id: item.item_id, 
      warehouse_id: item.warehouse_id 
    }).subscribe(
      data => {
        const itemsSerial = data.data || [];
        // Cache the batches
        this.itemBatchesMap.set(item.item_id, itemsSerial);
        item.batchesLoaded = true;
        this.updateFilteredListFromCache(itemsSerial, item);
        console.log(`✅ Loaded ${itemsSerial.length} batches for ${item.item_name}`);
      },
      error => {
        console.error('Error loading batches:', error);
        this.toastr.error('Failed to load batches');
        this.filteredSerialBatch = [];
      }
    );
  }

  updateFilteredListFromCache(batches: any[], item: DocumentRow) {
    const selections = this.itemSelectionsMap.get(item.item_id) || [];
    const selectedIds = new Set(selections.map(b => b.id));
    
    this.filteredSerialBatch = batches.map((batch: any) => {
      const isSelected = selectedIds.has(batch.id);
      const selectedQty = isSelected ? this.getSelectedQtyForBatch(batch.id) : 0;
      return {
        ...batch,
        isChecked: isSelected,
        selected_qty: selectedQty
      };
    });
  }

  getSelectedQtyForBatch(batchId: number): number {
    const found = this.selectedSerialBatchList.find(b => b.id === batchId);
    return found ? found.selected_qty || 0 : 0;
  }

  getTotalSelectedForItem(item: DocumentRow): number {
    const selections = this.itemSelectionsMap.get(item.item_id) || [];
    return selections.reduce((sum, b) => sum + (Number(b.selected_qty) || 0), 0);
  }

  getCurrentTotalSelected(): number {
    if (!this.selectedItems1) return 0;
    return this.getTotalSelectedForItem(this.selectedItems1);
  }

  getRemainingNeeded(): number {
    if (!this.selectedItems1) return 0;
    return (this.selectedItems1.total_needed || 0) - this.getCurrentTotalSelected();
  }

  /**
   * AUTO ALLOCATE ALL ITEMS AT ONCE
   * This will allocate batches for all items in the document rows
   */
  autoAllocateAllItems() {
    this.isAllocatingAll = true;
    
    // First, load all batches for all items
    this.loadAllBatches().then(() => {
      // Then allocate for all items
      this.allocateAllItems();
    });
  }

  /**
   * Load batches for all items that haven't been loaded yet
   */
  private loadAllBatches(): Promise<void> {
    const itemsToLoad = this.documentRows.filter(row => !row.batchesLoaded);
    
    if (itemsToLoad.length === 0) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      let loadedCount = 0;
      const totalToLoad = itemsToLoad.length;

      itemsToLoad.forEach((item, index) => {
        this.apiService.post('items/getItemBatchNumber', { 
          item_id: item.item_id, 
          warehouse_id: item.warehouse_id 
        }).subscribe(
          data => {
            const itemsSerial = data.data || [];
            this.itemBatchesMap.set(item.item_id, itemsSerial);
            item.batchesLoaded = true;
            loadedCount++;
            
            // Update progress
            this.toastr.info(`Loading batches... ${loadedCount}/${totalToLoad}`);
            
            if (loadedCount === totalToLoad) {
              resolve();
            }
          },
          error => {
            console.error('Error loading batches for item:', item.item_name, error);
            loadedCount++;
            if (loadedCount === totalToLoad) {
              resolve();
            }
          }
        );
      });

      // If no items to load, resolve immediately
      if (totalToLoad === 0) {
        resolve();
      }
    });
  }

  /**
   * Allocate all items with their needed quantities
   */
  private allocateAllItems() {
    let totalAllocated = 0;
    let totalNeeded = 0;
    let itemsWithShortage = 0;
    let itemsAllocated = 0;

    this.documentRows.forEach(item => {
      const needed = item.total_needed || 0;
      totalNeeded += needed;

      if (needed <= 0) return;

      // Get available batches for this item
      const batches = this.itemBatchesMap.get(item.item_id) || [];
      const selections = this.itemSelectionsMap.get(item.item_id) || [];
      const selectedIds = new Set(selections.map(b => b.id));
      
      // Get available batches (not selected)
      const availableBatches = batches.filter(batch => !selectedIds.has(batch.id));
      
      // Sort by date (FIFO - oldest first)
      const sortedBatches = [...availableBatches].sort((a, b) => {
        const dateA = a.mfr_date ? new Date(a.mfr_date).getTime() : 0;
        const dateB = b.mfr_date ? new Date(b.mfr_date).getTime() : 0;
        return dateA - dateB;
      });

      let remaining = needed;
      let allocated = 0;

      // Allocate from available batches
      for (const batch of sortedBatches) {
        if (remaining <= 0) break;

        const availableQty = batch.remaining_qty || batch.qty || batch.available_qty || 0;
        if (availableQty <= 0) continue;

        const allocateQty = Math.min(remaining, availableQty);
        
        // Add to selections
        const newBatch = { 
          ...batch, 
          selected_qty: allocateQty,
          isChecked: true
        };
        
        selections.push(newBatch);
        remaining -= allocateQty;
        allocated += allocateQty;
      }

      // Update item selections
      this.itemSelectionsMap.set(item.item_id, selections);
      item.selectedSerialBatch = [...selections];
      item.total_selected_qty = this.getTotalSelectedForItem(item);
      item.remaining_qty = item.total_needed - item.total_selected_qty;

      if (remaining > 0) {
        itemsWithShortage++;
      }

      if (allocated > 0) {
        itemsAllocated++;
        totalAllocated += allocated;
      }
    });

    // Update current view
    if (this.selectedItems1) {
      this.selectedSerialBatchList = this.itemSelectionsMap.get(this.selectedItems1.item_id) || [];
      this.updateFilteredListFromCache(
        this.itemBatchesMap.get(this.selectedItems1.item_id) || [],
        this.selectedItems1
      );
    }

    this.isAllocatingAll = false;

    // Show result summary
    const message = `
      Allocated ${totalAllocated} units from ${itemsAllocated} items. 
      ${itemsWithShortage > 0 ? `${itemsWithShortage} item(s) have shortages.` : 'All items fully allocated!'}
    `;

    if (itemsWithShortage > 0) {
      this.alertService.showAlert('Warning', message, 'warning');
    } else {
      this.toastr.success('All items allocated successfully!');
    }

    // Update the document rows
    this.updateAllDocumentRows();
  }

  /**
   * Auto allocate using FEFO (First Expiry First Out) for all items
   */
  autoAllocateAllItemsFEFO() {
    this.isAllocatingAll = true;
    
    this.loadAllBatches().then(() => {
      let totalAllocated = 0;
      let totalNeeded = 0;
      let itemsWithShortage = 0;

      this.documentRows.forEach(item => {
        const needed = item.total_needed || 0;
        totalNeeded += needed;

        if (needed <= 0) return;

        const batches = this.itemBatchesMap.get(item.item_id) || [];
        const selections = this.itemSelectionsMap.get(item.item_id) || [];
        const selectedIds = new Set(selections.map(b => b.id));
        
        // Get available batches
        const availableBatches = batches.filter(batch => !selectedIds.has(batch.id));
        
        // Sort by expiration date (soonest first - FEFO)
        const sortedBatches = [...availableBatches].sort((a, b) => {
          const dateA = a.expiration_date ? new Date(a.expiration_date).getTime() : Number.MAX_SAFE_INTEGER;
          const dateB = b.expiration_date ? new Date(b.expiration_date).getTime() : Number.MAX_SAFE_INTEGER;
          return dateA - dateB;
        });

        let remaining = needed;

        for (const batch of sortedBatches) {
          if (remaining <= 0) break;

          const availableQty = batch.remaining_qty || batch.qty || batch.available_qty || 0;
          if (availableQty <= 0) continue;

          const allocateQty = Math.min(remaining, availableQty);
          
          const newBatch = { 
            ...batch, 
            selected_qty: allocateQty,
            isChecked: true
          };
          
          selections.push(newBatch);
          remaining -= allocateQty;
          totalAllocated += allocateQty;
        }

        this.itemSelectionsMap.set(item.item_id, selections);
        item.selectedSerialBatch = [...selections];
        item.total_selected_qty = this.getTotalSelectedForItem(item);
        item.remaining_qty = item.total_needed - item.total_selected_qty;

        if (remaining > 0) {
          itemsWithShortage++;
        }
      });

      // Update current view
      if (this.selectedItems1) {
        this.selectedSerialBatchList = this.itemSelectionsMap.get(this.selectedItems1.item_id) || [];
        this.updateFilteredListFromCache(
          this.itemBatchesMap.get(this.selectedItems1.item_id) || [],
          this.selectedItems1
        );
      }

      this.isAllocatingAll = false;

      const message = itemsWithShortage > 0 
        ? `${itemsWithShortage} item(s) have shortages.` 
        : 'All items fully allocated using FEFO!';
      
      if (itemsWithShortage > 0) {
        this.alertService.showAlert('Warning', message, 'warning');
      } else {
        this.toastr.success('All items allocated successfully using FEFO!');
      }

      this.updateAllDocumentRows();
    });
  }

  /**
   * Update all document rows with current selections
   */
  private updateAllDocumentRows() {
    this.documentRows.forEach(row => {
      const selections = this.itemSelectionsMap.get(row.item_id) || [];
      row.selectedSerialBatch = [...selections];
      row.total_selected_qty = this.getTotalSelectedForItem(row);
      row.remaining_qty = (row.total_needed || 0) - row.total_selected_qty;
    });
  }

  /**
   * Check if all items are fully allocated
   */
  areAllItemsAllocated(): boolean {
    return this.documentRows.every(row => {
      const total = this.getTotalSelectedForItem(row);
      return total >= (row.total_needed || 0);
    });
  }

  /**
   * Get allocation progress for all items
   */
  getAllocationProgress(): { total: number; allocated: number; percentage: number } {
    let total = 0;
    let allocated = 0;
    
    this.documentRows.forEach(row => {
      total += row.total_needed || 0;
      allocated += this.getTotalSelectedForItem(row);
    });
    
    return {
      total,
      allocated,
      percentage: total > 0 ? Math.round((allocated / total) * 100) : 0
    };
  }

  // Auto allocate single item (FIFO)
  autoAllocateBatches() {
    const currentItem = this.documentRows.find(row => row.is_selected === true);
    
    if (!currentItem) {
      this.alertService.showAlert('Warning', 'Please select a document row first.', 'warning');
      return;
    }

    const currentTotal = this.getTotalSelectedForItem(currentItem);
    const needed = this.totalNeeded || 0;
    const remainingNeeded = needed - currentTotal;

    if (remainingNeeded <= 0) {
      this.alertService.showAlert('Info', `Already fully allocated (${currentTotal}/${needed})`, 'info');
      return;
    }

    const availableBatches = this.filteredSerialBatch.filter(batch => !batch.isChecked);
    
    if (availableBatches.length === 0) {
      this.alertService.showAlert('Warning', 'No available batches to allocate.', 'warning');
      return;
    }

    const sortedBatches = [...availableBatches].sort((a, b) => {
      const dateA = a.mfr_date ? new Date(a.mfr_date).getTime() : 0;
      const dateB = b.mfr_date ? new Date(b.mfr_date).getTime() : 0;
      return dateA - dateB;
    });

    let remaining = remainingNeeded;
    let allocatedCount = 0;

    for (const batch of sortedBatches) {
      if (remaining <= 0) break;

      const availableQty = batch.remaining_qty || batch.qty || batch.available_qty || 0;
      if (availableQty <= 0) continue;

      const allocateQty = Math.min(remaining, availableQty);
      
      const batchToUpdate = this.filteredSerialBatch.find(b => b.id === batch.id);
      if (batchToUpdate) {
        batchToUpdate.isChecked = true;
        batchToUpdate.selected_qty = allocateQty;
        this.addBatchToSelected(batchToUpdate, allocateQty, currentItem);
        remaining -= allocateQty;
        allocatedCount++;
      }
    }

    if (remaining > 0) {
      this.alertService.showAlert(
        'Warning',
        `Allocated ${needed - remaining} of ${needed} needed. ${remaining} still remaining.`,
        'warning'
      );
    } else {
      this.toastr.success(`Successfully allocated all ${needed} units`);
    }

    this.updateDocumentRow();
  }

  // Auto allocate single item (FEFO)
  autoAllocateBatchesFEFO() {
    const currentItem = this.documentRows.find(row => row.is_selected === true);
    
    if (!currentItem) {
      this.alertService.showAlert('Warning', 'Please select a document row first.', 'warning');
      return;
    }

    const currentTotal = this.getTotalSelectedForItem(currentItem);
    const needed = this.totalNeeded || 0;
    const remainingNeeded = needed - currentTotal;

    if (remainingNeeded <= 0) {
      this.alertService.showAlert('Info', `Already fully allocated (${currentTotal}/${needed})`, 'info');
      return;
    }

    const availableBatches = this.filteredSerialBatch.filter(batch => !batch.isChecked);
    
    if (availableBatches.length === 0) {
      this.alertService.showAlert('Warning', 'No available batches to allocate.', 'warning');
      return;
    }

    const sortedBatches = [...availableBatches].sort((a, b) => {
      const dateA = a.expiration_date ? new Date(a.expiration_date).getTime() : Number.MAX_SAFE_INTEGER;
      const dateB = b.expiration_date ? new Date(b.expiration_date).getTime() : Number.MAX_SAFE_INTEGER;
      return dateA - dateB;
    });

    let remaining = remainingNeeded;
    let allocatedCount = 0;

    for (const batch of sortedBatches) {
      if (remaining <= 0) break;

      const availableQty = batch.remaining_qty || batch.qty || batch.available_qty || 0;
      if (availableQty <= 0) continue;

      const allocateQty = Math.min(remaining, availableQty);
      
      const batchToUpdate = this.filteredSerialBatch.find(b => b.id === batch.id);
      if (batchToUpdate) {
        batchToUpdate.isChecked = true;
        batchToUpdate.selected_qty = allocateQty;
        this.addBatchToSelected(batchToUpdate, allocateQty, currentItem);
        remaining -= allocateQty;
        allocatedCount++;
      }
    }

    if (remaining > 0) {
      this.alertService.showAlert(
        'Warning',
        `Allocated ${needed - remaining} of ${needed} needed. ${remaining} still remaining.`,
        'warning'
      );
    } else {
      this.toastr.success(`Successfully allocated all ${needed} units`);
    }

    this.updateDocumentRow();
  }

  onCheckboxChange(batch: any, index: number) {
    let currentItem = this.documentRows.find(row => row.is_selected === true);
    
    if (!currentItem && this.documentRows.length > 0) {
      currentItem = this.documentRows[0];
      currentItem.is_selected = true;
      this.selectedItems1 = currentItem;
      this.totalNeeded = currentItem.total_needed || 0;
      this.selectedSerialBatchList = this.itemSelectionsMap.get(currentItem.item_id) || [];
      this.loadBatchesForItem(currentItem);
    }
    
    console.log("currentItem", currentItem, "batch", batch);
    
    if (!currentItem) {
      this.alertService.showAlert('Warning', 'Please select a document row first.', 'warning');
      batch.isChecked = false;
      return;
    }

    if (!this.selectedItems1 || this.selectedItems1.item_id !== currentItem.item_id) {
      this.selectedItems1 = currentItem;
      this.totalNeeded = currentItem.total_needed || 0;
      this.selectedSerialBatchList = this.itemSelectionsMap.get(currentItem.item_id) || [];
    }

    if (batch.isChecked) {
      const currentTotal = this.getTotalSelectedForItem(currentItem);
      const remainingNeeded = this.totalNeeded - currentTotal;
      
      if (remainingNeeded <= 0) {
        this.alertService.showAlert('Warning', `Already selected ${currentTotal} of ${this.totalNeeded}`, 'warning');
        batch.isChecked = false;
        return;
      }

      this.addBatchToSelected(batch, Math.min(1, remainingNeeded), currentItem);
    } else {
      this.removeBatchFromSelected(batch, currentItem);
    }
  }

  addBatchToSelected(batch: any, defaultQty: number, item: DocumentRow) {
    const selections = this.itemSelectionsMap.get(item.item_id) || [];
    const exists = selections.some(b => b.id === batch.id);
    
    if (!exists) {
      const currentTotal = this.getTotalSelectedForItem(item);
      const remainingNeeded = this.totalNeeded - currentTotal;
      
      if (remainingNeeded <= 0) return;
      
      const qtyToAdd = Math.min(defaultQty, remainingNeeded);
      batch.selected_qty = qtyToAdd;
      
      const newBatch = { ...batch, selected_qty: qtyToAdd };
      selections.push(newBatch);
      this.itemSelectionsMap.set(item.item_id, selections);
      
      item.selectedSerialBatch = [...selections];
      item.total_selected_qty = this.getTotalSelectedForItem(item);
      item.remaining_qty = (item.total_needed || 0) - item.total_selected_qty;
      
      if (this.selectedItems1 && this.selectedItems1.item_id === item.item_id) {
        this.selectedSerialBatchList = [...selections];
      }
      
      this.updateFilteredList(item);
      this.toastr.success(`Added batch ${batch.batch}`);
    }
  }

  removeBatchFromSelected(batch: any, item: DocumentRow) {
    const selections = this.itemSelectionsMap.get(item.item_id) || [];
    const index = selections.findIndex(b => b.id === batch.id);
    
    if (index !== -1) {
      selections.splice(index, 1);
      this.itemSelectionsMap.set(item.item_id, selections);
      
      item.selectedSerialBatch = [...selections];
      item.total_selected_qty = this.getTotalSelectedForItem(item);
      item.remaining_qty = (item.total_needed || 0) - item.total_selected_qty;
      
      if (this.selectedItems1 && this.selectedItems1.item_id === item.item_id) {
        this.selectedSerialBatchList = [...selections];
      }
      
      batch.isChecked = false;
      batch.selected_qty = 0;
      this.updateFilteredList(item);
      this.toastr.info(`Removed batch ${batch.batch}`);
    }
  }

  onQuantityChange(batch: any, index: number) {
    const currentItem = this.documentRows.find(row => row.is_selected === true);
    if (!currentItem) return;
    
    if (!batch.isChecked) {
      batch.selected_qty = 0;
      return;
    }

    const maxAvailableQty = batch.remaining_qty || batch.qty || 0;
    const currentTotalExcludingThis = this.getTotalSelectedForItem(currentItem) - (batch.selected_qty || 0);
    const remainingNeeded = this.totalNeeded - currentTotalExcludingThis;
    const maxAllowed = Math.min(maxAvailableQty, remainingNeeded);
    
    if (batch.selected_qty > maxAllowed) {
      this.alertService.showAlert('Warning', `Maximum ${maxAllowed} allowed`, 'warning');
      batch.selected_qty = maxAllowed;
      return;
    }
    
    if (batch.selected_qty <= 0) {
      this.removeBatchFromSelected(batch, currentItem);
      return;
    }
    
    const selections = this.itemSelectionsMap.get(currentItem.item_id) || [];
    const existing = selections.find(b => b.id === batch.id);
    if (existing) {
      existing.selected_qty = batch.selected_qty;
    } else if (batch.isChecked) {
      selections.push({ ...batch, selected_qty: batch.selected_qty });
    }
    
    this.itemSelectionsMap.set(currentItem.item_id, selections);
    currentItem.selectedSerialBatch = [...selections];
    currentItem.total_selected_qty = this.getTotalSelectedForItem(currentItem);
    currentItem.remaining_qty = (currentItem.total_needed || 0) - currentItem.total_selected_qty;
    
    if (this.selectedItems1 && this.selectedItems1.item_id === currentItem.item_id) {
      this.selectedSerialBatchList = [...selections];
    }
    
    this.updateFilteredList(currentItem);
  }

  updateFilteredList(item: DocumentRow) {
    const selections = this.itemSelectionsMap.get(item.item_id) || [];
    const selectedIds = new Set(selections.map(b => b.id));
    
    this.filteredSerialBatch = this.filteredSerialBatch.map(batch => ({
      ...batch,
      isChecked: selectedIds.has(batch.id),
      selected_qty: this.getSelectedQtyForBatch(batch.id)
    }));
  }

  toggleSelected(event: any, item: DocumentRow, index: any) {
    console.log(`🔄 Switching to: ${item?.item_name}`);
    
    if (!item) {
      console.warn('⚠️ Item is null or undefined');
      return;
    }
    
    if (this.selectedItems1) {
      const currentSelections = this.itemSelectionsMap.get(this.selectedItems1.item_id) || [];
      this.selectedItems1.selectedSerialBatch = [...currentSelections];
      this.selectedItems1.total_selected_qty = this.getTotalSelectedForItem(this.selectedItems1);
      this.selectedItems1.remaining_qty = (this.selectedItems1.total_needed || 0) - this.selectedItems1.total_selected_qty;
      
      const idx = this.documentRows.findIndex(r => r.item_id === this.selectedItems1.item_id);
      if (idx !== -1) {
        this.documentRows[idx] = { ...this.selectedItems1 };
      }
    }
    
    this.documentRows.forEach(row => row.is_selected = false);
    item.is_selected = true;
    this.selectedItems1 = item;
    this.totalNeeded = item.total_needed || 0;
    
    this.selectedSerialBatchList = this.itemSelectionsMap.get(item.item_id) || [];
    this.loadBatchesForItem(item);
  }

  private updateDocumentRow() {
    if (!this.selectedItems1) return;

    this.selectedItems1.selectedSerialBatch = [...this.selectedSerialBatchList];
    this.selectedItems1.total_selected_qty = this.getTotalSelectedForItem(this.selectedItems1);
    this.selectedItems1.remaining_qty = (this.selectedItems1.total_needed || 0) - this.selectedItems1.total_selected_qty;

    const index = this.documentRows.findIndex(row => row.is_selected);
    if (index !== -1) {
      this.documentRows[index] = { ...this.selectedItems1 };
    }
  }

  removeSelectedBatch(batch: any, index: number) {
    const currentItem = this.documentRows.find(row => row.is_selected === true);
    if (!currentItem) return;
    
    this.alertService.showConfirm('Remove Batch', `Remove "${batch.batch}"?`).then((result: any) => {
      if (result.isConfirmed) {
        this.removeBatchFromSelected(batch, currentItem);
      }
    });
  }

  removeAllSelectedBatches() {
    const currentItem = this.documentRows.find(row => row.is_selected === true);
    if (!currentItem) return;
    
    const selections = this.itemSelectionsMap.get(currentItem.item_id) || [];
    if (selections.length === 0) {
      this.alertService.showAlert('Info', 'No batches to remove', 'info');
      return;
    }
    
    this.alertService.showConfirm('Remove All', `Remove all ${selections.length} batches?`).then((result: any) => {
      if (result.isConfirmed) {
        this.itemSelectionsMap.set(currentItem.item_id, []);
        currentItem.selectedSerialBatch = [];
        currentItem.total_selected_qty = 0;
        currentItem.remaining_qty = currentItem.total_needed || 0;
        
        if (this.selectedItems1 && this.selectedItems1.item_id === currentItem.item_id) {
          this.selectedSerialBatchList = [];
        }
        
        this.filteredSerialBatch = this.filteredSerialBatch.map(batch => ({
          ...batch,
          isChecked: false,
          selected_qty: 0
        }));
        
        this.toastr.success('All batches removed');
      }
    });
  }

  send() {
    console.log("📦 Sending data from modal...");
    
    if (this.selectedItems1) {
      const currentSelections = this.itemSelectionsMap.get(this.selectedItems1.item_id) || [];
      this.selectedItems1.selectedSerialBatch = [...currentSelections];
      this.selectedItems1.total_selected_qty = this.getTotalSelectedForItem(this.selectedItems1);
      this.selectedItems1.remaining_qty = (this.selectedItems1.total_needed || 0) - this.selectedItems1.total_selected_qty;
      
      const idx = this.documentRows.findIndex(r => r.item_id === this.selectedItems1.item_id);
      if (idx !== -1) {
        this.documentRows[idx] = { ...this.selectedItems1 };
      }
    }
    
    this.documentRows.forEach(row => {
      const selections = this.itemSelectionsMap.get(row.item_id) || [];
      row.selectedSerialBatch = [...selections];
      row.total_selected_qty = this.getTotalSelectedForItem(row);
      row.remaining_qty = (row.total_needed || 0) - row.total_selected_qty;
    });
    
    this.documentRows.forEach(row => {
      console.log(`📤 ${row.item_name}: ${row.selectedSerialBatch.length} batches selected`);
    });
    
    const allFilled = this.documentRows.every(row => {
      const total = this.getTotalSelectedForItem(row);
      return total >= (row.total_needed || 0);
    });
    
    if (!allFilled) {
      const progress = this.getAllocationProgress();
      this.alertService.showAlert(
        'Warning', 
        `Please fill all required quantities. Progress: ${progress.percentage}% (${progress.allocated}/${progress.total})`, 
        'warning'
      );
      return;
    }
    
    this.updateItemBatchesSerialNo.emit(this.documentRows);
    this.activeModal.close();
  }
}