

// import { Component, EventEmitter, Input, Output, ViewChild } from '@angular/core';
// import { NgForm } from '@angular/forms';
// import { ActivatedRoute, Router } from '@angular/router';
// import { NgbActiveModal, NgbModal } from '@ng-bootstrap/ng-bootstrap';
// import { ToastrService } from 'ngx-toastr';
// import { AlertService } from 'src/app/_services/alert.service';
// import { ApiService } from 'src/app/_services/api.service';
// import { MasterdataService } from 'src/app/_services/masterdata.service';
// import { ModalService } from 'src/app/_services/modal.service';
// import { ItemsComponent } from '../items.component';

// interface DocumentRow {
//   id: string;
//   unique_id: string;
//   doc_no: string;
//   item_no: string;
//   item_name: string;
//   warehouse_code: string;
//   warehouse_name: string;
//   total_needed: number;
//   total_created: number;
//   remaining_created: number;
//   is_selected: boolean;
//   unit_price: number;
//    quantity?: number; 
//   createdBatches: CreatedBatch[];
// }

// interface CreatedBatch {
//   batch: string;
//   qty: number;
//   attribute1: string;
//   attribute2: string;
//   expiration_date: string;
//   mfr_date: string;
//   admission_date: string;
//   location: string;
//   details: string;
//   unit_cost: number;
// }

// @Component({
//   selector: 'app-batches-setup',
//   templateUrl: './batches-setup.component.html',
//   styleUrls: ['./batches-setup.component.scss']
// })
// export class BatchesSetupComponent {
//   title: string = "Batches - Setup";
//   model: any = {};
//   loading = false;
//   returnUrl: string | undefined;

//   @Input() itemId: DocumentRow[] = [];
//   @Input() parent_id: any;
//   @ViewChild('f') ngForm: NgForm;
//   @Output() updateItemBatchesSerialNo = new EventEmitter<DocumentRow[]>();
//   btnName = "Ok";

//   documentRows: DocumentRow[] = [];
//   selectedItems: DocumentRow = {
//     id: '', unique_id: '', doc_no: '', item_no: '', item_name: '',
//     warehouse_code: '', warehouse_name: '', total_needed: 0,
//     total_created: 0, remaining_created: 0, is_selected: false, unit_price: 0,
//     createdBatches: []
//   };
//   unit_price: number;

//   constructor(
//     private route: ActivatedRoute,
//     private router: Router,
//     private modalService: ModalService,
//     private apiService: ApiService,
//     private parentComponent: ItemsComponent,
//     private toastr: ToastrService,
//     private mService: NgbModal,
//     public activeModal: NgbActiveModal,
//     private masterService: MasterdataService,
//     private alertService: AlertService,
//   ) { }

// ngOnInit() {
//     console.log("BatchesSetupComponent - Received itemId:", this.itemId);
    
//     // Ensure itemId is an array
//     if (Array.isArray(this.itemId)) {
//         this.documentRows = this.itemId;
//     } else if (this.itemId) {
//         this.documentRows = [this.itemId];
//     } else {
//         this.documentRows = [];
//     }
    
//     this.title = "Batches - Setup";
//     this.btnName = this.documentRows.length === 0 ? "Save" : "Update";
    
//     if (this.documentRows.length > 0) {
//         // ========== CREATE BATCHES IF EMPTY OR FIX DATA ==========
//         this.documentRows.forEach((item, index) => {
//             // Ensure total_needed is the quantity, not unit price
//             if (item.total_needed > 1000 && item.total_needed !== item.quantity) {
//                 // If total_needed is huge (like 45000), it's actually unit price
//                 // Use quantity from the original item
//                 console.warn(`Fixing total_needed for ${item.item_no}: ${item.total_needed} -> ${item.quantity || 1}`);
//                 item.total_needed = item.quantity || 1;
//                 item.remaining_created = item.total_needed - (item.total_created || 0);
//             }
            
//             // If no batches exist, create one
//             if (!item.createdBatches || item.createdBatches.length === 0) {
//                 console.log(`Creating batch for item: ${item.item_no}`);
                
//                 const totalNeeded = item.total_needed || 1;
                
//                 item.createdBatches = [{
//                     batch: '',
//                     qty: totalNeeded,
//                     attribute1: '',
//                     attribute2: '',
//                     expiration_date: '',
//                     mfr_date: '',
//                     admission_date: '',
//                     location: '',
//                     details: '',
//                     unit_cost: item.unit_price || 0
//                 }];
                
//                 item.total_created = 0;
//                 item.remaining_created = totalNeeded;
//             } else {
//                 // Fix existing batch data
//                 item.createdBatches.forEach((batch) => {
//                     // If qty is huge (like 45000), it's actually unit price
//                     if (batch.qty > 1000 && batch.qty !== item.total_needed) {
//                         batch.qty = item.total_needed || 1;
//                     }
//                     // Set unit_cost from unit_price
//                     if (!batch.unit_cost || batch.unit_cost === 0) {
//                         batch.unit_cost = item.unit_price || 0;
//                     }
//                 });
//             }
//         });
        
//         // ========== AUTO-GENERATE BATCH NUMBERS ==========
//         this.autoGenerateBatchNumbers();
        
//         // Select first item by default
//         this.documentRows.forEach(row => row.is_selected = false);
//         this.documentRows[0].is_selected = true;
//         this.selectedItems = { ...this.documentRows[0] };
        
//         console.log("Selected first item:", this.selectedItems);
//     }
// }

// // ========== AUTO-GENERATE BATCH NUMBERS ==========
// autoGenerateBatchNumbers() {
//     const batchPrefix = this.generateBatchPrefix();
//     const currentDate = new Date();
//     const expiryDate = new Date();
//     expiryDate.setFullYear(expiryDate.getFullYear() + 1);
    
//     console.log("Batch Prefix:", batchPrefix);
    
//     this.documentRows.forEach((item, index) => {
//         console.log(`Processing item ${index + 1}:`, item.item_no);
        
//         if (item.createdBatches && item.createdBatches.length > 0) {
//             item.createdBatches.forEach((batch, batchIndex) => {
//                 // Generate batch number if empty
//                 if (!batch.batch || batch.batch === '' || batch.batch === 'Batch') {
//                     batch.batch = `${batchPrefix}${String(index + 1).padStart(3, '0')}${String(batchIndex + 1).padStart(2, '0')}`;
//                     console.log(`Generated batch: ${batch.batch}`);
//                 }
                
//                 // Set default dates if empty
//                 if (!batch.expiration_date || batch.expiration_date === '') {
//                     batch.expiration_date = this.formatDate(expiryDate);
//                 }
//                 if (!batch.mfr_date || batch.mfr_date === '') {
//                     batch.mfr_date = this.formatDate(currentDate);
//                 }
//                 if (!batch.admission_date || batch.admission_date === '') {
//                     batch.admission_date = this.formatDate(currentDate);
//                 }
                
//                 // Set unit cost if empty
//                 if (!batch.unit_cost || batch.unit_cost === 0) {
//                     batch.unit_cost = item.unit_price || 0;
//                 }
//             });
            
//             // Update totals
//             const totalCreated = item.createdBatches.reduce((sum, b) => sum + b.qty, 0);
//             item.total_created = totalCreated;
//             item.remaining_created = item.total_needed - totalCreated;
            
//             console.log(`Item ${item.item_no} has ${item.createdBatches.length} batches, total created: ${totalCreated}`);
//         }
//     });
// }

//   // ========== CREATE BATCHES IF EMPTY ==========
//   createBatchesIfEmpty() {
//     this.documentRows.forEach((item, index) => {
//       // If no batches exist, create one
//       if (!item.createdBatches || item.createdBatches.length === 0) {
//         console.log(`Creating batch for item: ${item.item_no}`);
        
//         const totalNeeded = item.total_needed || 1;
        
//         // Create a single batch with the full quantity
//         item.createdBatches = [{
//           batch: '', // Will be filled by autoGenerateBatchNumbers
//           qty: totalNeeded,
//           attribute1: '',
//           attribute2: '',
//           expiration_date: '',
//           mfr_date: '',
//           admission_date: '',
//           location: '',
//           details: '',
//           unit_cost: item.unit_price || 0
//         }];
        
//         // Update totals
//         item.total_created = 0;
//         item.remaining_created = totalNeeded;
        
//         console.log(`Created batch for ${item.item_no} with qty: ${totalNeeded}`);
//       }
//     });
//   }

 

//   // ========== HELPER METHODS ==========
//   generateBatchPrefix(): string {
//     const date = new Date();
//     const year = date.getFullYear().toString().slice(-2);
//     const month = String(date.getMonth() + 1).padStart(2, '0');
//     const day = String(date.getDate()).padStart(2, '0');
//     return `B${year}${month}${day}`;
//   }

//   formatDate(date: Date): string {
//     return date.toISOString().slice(0, 10);
//   }

//   initializeSelectedItem() {
//     const item = this.documentRows.find(row => row.is_selected == true);
//     if (item) {
//       this.selectedItems = { ...item };
//     }
//   }

//   updateCreatedBatches() {
//     let total_needed = this.selectedItems.total_needed;
//     let createdBatches_length = this.selectedItems.createdBatches.length;

//     if (!this.selectedItems.createdBatches || this.selectedItems.createdBatches.length === 0) {
//       this.selectedItems.createdBatches = [{ 
//         batch: '', 
//         qty: total_needed, 
//         attribute1: '', 
//         attribute2: '', 
//         expiration_date: '', 
//         mfr_date: '', 
//         admission_date: '', 
//         location: '', 
//         details: '', 
//         unit_cost: this.unit_price 
//       }];
//     }
//   }

//   createEmptyBatch(): CreatedBatch {
//     return {
//       batch: '', qty: 0, attribute1: '', attribute2: '', expiration_date: '',
//       mfr_date: '', admission_date: '', location: '', details: '', unit_cost: 0
//     };
//   }

//   send() {
//     console.log("dataModel:", this.documentRows);
//     const allRowsFilled = this.documentRows.every(item => item.remaining_created === 0);

//     if (!allRowsFilled) {
//       this.alertService.showAlert('Warning', 'Please fill all required quantities', 'warning');
//       return;
//     }
//     this.updateItemBatchesSerialNo.emit(this.documentRows);
//     this.activeModal.close();
//   }

//   saveFormsubmit(f: NgForm) {
//     console.log("dataModel:", this.documentRows);
//     this.updateItemBatchesSerialNo.emit(this.documentRows);
//     this.activeModal.close();
//   }

//   getTotalCreatedQty(): number {
//     let total_created = this.selectedItems.createdBatches.reduce((sum, batch) => sum + (parseInt(batch.qty.toString()) || 0), 0);
//     this.selectedItems.total_created = total_created;
//     this.selectedItems.remaining_created = this.selectedItems.total_needed - total_created;
//     return total_created;
//   }

//   updateTotalCreated() {
//     this.getTotalCreatedQty();
//     this.updateDocumentRows();
//   }

//   onOk() {
//     console.log('OK clicked');
//   }

//   onCancel() {
//     console.log('Cancel clicked');
//   }

//   toggleSelected(event: any, item: DocumentRow, index: any) {
//     this.documentRows.forEach(rowitem => rowitem.is_selected = false);
//     item.is_selected = true;
//     this.selectedItems = { ...item };
//     console.log(`Selected item:`, item);
//   }

//   get activeItems() {
//     const active = this.documentRows.filter(rowitem => rowitem.is_selected == true);
//     return active;
//   }

//   addInput(batch: CreatedBatch) {
//     const allItemsHaveIds = this.selectedItems.createdBatches.every(batch => batch.batch !== '');
//     console.log("allItemsHaveIds:", allItemsHaveIds);
//     let total_needed = this.selectedItems.total_needed;
//     let total_created = this.selectedItems.total_created;
//     let remaining_created = total_needed - total_created;

//     if (allItemsHaveIds && remaining_created > 0) {
//       const emptybatch = this.createEmptyBatch();
//       emptybatch.qty = remaining_created;
//       this.selectedItems.createdBatches.push(emptybatch);
//       this.selectedItems.remaining_created = remaining_created;
//     } else {
//       if (total_needed < total_created) {
//         this.alertService.showAlert('Warning', `You've created ${total_created} items but only ${total_needed} are needed.`, 'warning');
//         return;
//       }
//     }
//   }

//   updateBatch(sserial: any, index: number, field: string, value: any) {
//     sserial[field] = value;
    
//     const total_created = this.selectedItems.createdBatches.filter(
//       batch => batch.batch != null && batch.batch !== ''
//     ).reduce((total, item) => {
//       return total + (Number(item.qty) || 0);
//     }, 0);

//     this.selectedItems.total_created = Number(total_created);
//     this.selectedItems.remaining_created = Number(this.selectedItems.total_needed) - Number(total_created);
//     this.updateDocumentRows();
//   }

//   updateDocumentRows() {
//     const index = this.documentRows.findIndex(row => row.is_selected === true);
//     if (index !== -1) {
//       this.documentRows[index] = { ...this.selectedItems };
//     }
//     console.log("documentRows:", this.documentRows);
//   }
// }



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

interface DocumentRow {
  id: string;
  unique_id: string;
  doc_no: string;
  item_no: string;
  item_name: string;
  warehouse_code: string;
  warehouse_name: string;
  total_needed: number;
  total_created: number;
  remaining_created: number;
  is_selected: boolean;
  unit_price: number;
  quantity?: number;
  createdBatches: CreatedBatch[];
}

interface CreatedBatch {
  batch: string;
  qty: number;
  attribute1: string;
  attribute2: string;
  expiration_date: string;
  mfr_date: string;
  admission_date: string;
  location: string;
  details: string;
  unit_cost: number;
}

@Component({
  selector: 'app-batches-setup',
  templateUrl: './batches-setup.component.html',
  styleUrls: ['./batches-setup.component.scss']
})
export class BatchesSetupComponent {
  title: string = "Batches - Setup";
  model: any = {};
  loading = false;
  returnUrl: string | undefined;

  @Input() itemId: DocumentRow[] = [];
  @Input() parent_id: any;
  @ViewChild('f') ngForm: NgForm;
  @Output() updateItemBatchesSerialNo = new EventEmitter<DocumentRow[]>();
  btnName = "Ok";

  documentRows: DocumentRow[] = [];
  selectedItems: DocumentRow = {
    id: '', unique_id: '', doc_no: '', item_no: '', item_name: '',
    warehouse_code: '', warehouse_name: '', total_needed: 0,
    total_created: 0, remaining_created: 0, is_selected: false, unit_price: 0,
    createdBatches: []
  };
  unit_price: number;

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
    console.log("BatchesSetupComponent - Received itemId:", this.itemId);
    
    // Ensure itemId is an array
    if (Array.isArray(this.itemId)) {
        this.documentRows = this.itemId;
    } else if (this.itemId) {
        this.documentRows = [this.itemId];
    } else {
        this.documentRows = [];
    }
    
    this.title = "Batches - Setup";
    this.btnName = this.documentRows.length === 0 ? "Save" : "Update";
    
    if (this.documentRows.length > 0) {
        // ========== CREATE BATCHES IF EMPTY OR FIX DATA ==========
        this.documentRows.forEach((item, index) => {
            // Ensure total_needed is the quantity, not unit price
            const isPriceInsteadOfQty = item.total_needed > 1000 && item.unit_price > 0 && item.total_needed === item.unit_price;
            
            if (isPriceInsteadOfQty) {
                console.warn(`Fixing total_needed for ${item.item_no}: ${item.total_needed} -> 1`);
                item.total_needed = 1;
                item.remaining_created = item.total_needed - (item.total_created || 0);
            }
            
            // If no batches exist, create one with meaningful defaults
            if (!item.createdBatches || item.createdBatches.length === 0) {
                console.log(`Creating batch for item: ${item.item_no}`);
                
                const totalNeeded = item.total_needed || 1;
                
                item.createdBatches = [{
                    batch: '',
                    qty: totalNeeded,
                    attribute1: 'Standard',  // Meaningful default
                    attribute2: 'Good Quality',  // Meaningful default
                    expiration_date: '',
                    mfr_date: '',
                    admission_date: '',
                    location: item.warehouse_name || 'Main Warehouse',  // Use warehouse name
                    details: `Batch for ${item.item_name}`,
                    unit_cost: item.unit_price || 0
                }];
                
                item.total_created = 0;
                item.remaining_created = totalNeeded;
            } else {
                // Fix existing batch data with meaningful defaults
                item.createdBatches.forEach((batch) => {
                    // If qty is huge (like 45000), it's actually unit price
                    if (batch.qty > 1000 && batch.qty === item.unit_price) {
                        batch.qty = item.total_needed || 1;
                    }
                    // Set unit_cost from unit_price
                    if (!batch.unit_cost || batch.unit_cost === 0) {
                        batch.unit_cost = item.unit_price || 0;
                    }
                    // Set location from warehouse name if empty
                    if (!batch.location || batch.location === '' || batch.location === 'Location') {
                        batch.location = item.warehouse_name || 'Main Warehouse';
                    }
                    // Set meaningful attribute defaults if empty
                    if (!batch.attribute1 || batch.attribute1 === '' || batch.attribute1 === 'Attribute 1') {
                        batch.attribute1 = 'Standard';
                    }
                    if (!batch.attribute2 || batch.attribute2 === '' || batch.attribute2 === 'Attribute 2') {
                        batch.attribute2 = 'Good Quality';
                    }
                    // Set details if empty
                    if (!batch.details || batch.details === '' || batch.details === 'Details') {
                        batch.details = `Batch for ${item.item_name}`;
                    }
                });
            }
        });
        
        // ========== AUTO-GENERATE BATCH NUMBERS ==========
        this.autoGenerateBatchNumbers();
        
        // Select first item by default
        this.documentRows.forEach(row => row.is_selected = false);
        if (this.documentRows.length > 0) {
            this.documentRows[0].is_selected = true;
            this.selectedItems = { ...this.documentRows[0] };
        }
        
        console.log("Selected first item:", this.selectedItems);
    }
  }

  // ========== AUTO-GENERATE BATCH NUMBERS ==========
  autoGenerateBatchNumbers() {
    const batchPrefix = this.generateBatchPrefix();
    const currentDate = new Date();
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() + 1);
    
    console.log("Batch Prefix:", batchPrefix);
    
    this.documentRows.forEach((item, index) => {
        console.log(`Processing item ${index + 1}:`, item.item_no);
        
        if (item.createdBatches && item.createdBatches.length > 0) {
            item.createdBatches.forEach((batch, batchIndex) => {
                // Generate batch number if empty
                if (!batch.batch || batch.batch === '' || batch.batch === 'Batch') {
                    batch.batch = `${batchPrefix}${String(index + 1).padStart(3, '0')}${String(batchIndex + 1).padStart(2, '0')}`;
                    console.log(`Generated batch: ${batch.batch}`);
                }
                
                // Set default dates if empty
                if (!batch.expiration_date || batch.expiration_date === '') {
                    batch.expiration_date = this.formatDate(expiryDate);
                }
                if (!batch.mfr_date || batch.mfr_date === '') {
                    batch.mfr_date = this.formatDate(currentDate);
                }
                if (!batch.admission_date || batch.admission_date === '') {
                    batch.admission_date = this.formatDate(currentDate);
                }
                
                // Set location from warehouse name if empty
                if (!batch.location || batch.location === '' || batch.location === 'Location') {
                    batch.location = item.warehouse_name || 'Main Warehouse';
                }
                
                // Set meaningful attribute defaults if empty
                if (!batch.attribute1 || batch.attribute1 === '' || batch.attribute1 === 'Attribute 1') {
                    batch.attribute1 = 'Standard';
                }
                if (!batch.attribute2 || batch.attribute2 === '' || batch.attribute2 === 'Attribute 2') {
                    batch.attribute2 = 'Good Quality';
                }
                
                // Set details if empty
                if (!batch.details || batch.details === '' || batch.details === 'Details') {
                    batch.details = `Batch for ${item.item_name}`;
                }
                
                // Set unit cost if empty
                if (!batch.unit_cost || batch.unit_cost === 0) {
                    batch.unit_cost = item.unit_price || 0;
                }
            });
            
            // Update totals
            const totalCreated = item.createdBatches.reduce((sum, b) => sum + (b.qty || 0), 0);
            item.total_created = totalCreated;
            item.remaining_created = item.total_needed - totalCreated;
            
            console.log(`Item ${item.item_no} has ${item.createdBatches.length} batches, total created: ${totalCreated}`);
        }
    });
  }

  // ========== HELPER METHODS ==========
  generateBatchPrefix(): string {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `B${year}${month}${day}`;
  }

  formatDate(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  initializeSelectedItem() {
    const item = this.documentRows.find(row => row.is_selected == true);
    if (item) {
      this.selectedItems = { ...item };
    }
  }

  updateCreatedBatches() {
    let total_needed = this.selectedItems.total_needed;
    let createdBatches_length = this.selectedItems.createdBatches.length;

    if (!this.selectedItems.createdBatches || this.selectedItems.createdBatches.length === 0) {
      this.selectedItems.createdBatches = [{ 
        batch: '', 
        qty: total_needed, 
        attribute1: 'Standard',
        attribute2: 'Good Quality',
        expiration_date: '', 
        mfr_date: '', 
        admission_date: '', 
        location: this.selectedItems.warehouse_name || 'Main Warehouse',
        details: `Batch for ${this.selectedItems.item_name}`,
        unit_cost: this.unit_price 
      }];
    }
  }

  createEmptyBatch(): CreatedBatch {
    return {
      batch: '',
      qty: 0,
      attribute1: 'Standard',
      attribute2: 'Good Quality',
      expiration_date: '',
      mfr_date: '',
      admission_date: '',
      location: this.selectedItems.warehouse_name || 'Main Warehouse',
      details: `Batch for ${this.selectedItems.item_name}`,
      unit_cost: 0
    };
  }

  send() {
    console.log("dataModel:", this.documentRows);
    const allRowsFilled = this.documentRows.every(item => item.remaining_created === 0);

    if (!allRowsFilled) {
      this.alertService.showAlert('Warning', 'Please fill all required quantities', 'warning');
      return;
    }
    this.updateItemBatchesSerialNo.emit(this.documentRows);
    this.activeModal.close();
  }

  saveFormsubmit(f: NgForm) {
    console.log("dataModel:", this.documentRows);
    this.updateItemBatchesSerialNo.emit(this.documentRows);
    this.activeModal.close();
  }

  getTotalCreatedQty(): number {
    let total_created = this.selectedItems.createdBatches.reduce((sum, batch) => sum + (parseInt(batch.qty.toString()) || 0), 0);
    this.selectedItems.total_created = total_created;
    this.selectedItems.remaining_created = this.selectedItems.total_needed - total_created;
    return total_created;
  }

  updateTotalCreated() {
    this.getTotalCreatedQty();
    this.updateDocumentRows();
  }

  onOk() {
    console.log('OK clicked');
  }

  onCancel() {
    console.log('Cancel clicked');
  }

  toggleSelected(event: any, item: DocumentRow, index: any) {
    this.documentRows.forEach(rowitem => rowitem.is_selected = false);
    item.is_selected = true;
    this.selectedItems = { ...item };
    console.log(`Selected item:`, item);
  }

  get activeItems() {
    const active = this.documentRows.filter(rowitem => rowitem.is_selected == true);
    return active;
  }

  // Totals for the "Rows from Documents" table footer (read-only, no side effects)
  get totalNeededSum(): number {
    return this.documentRows.reduce((sum, r) => sum + (Number(r.total_needed) || 0), 0);
  }

  get totalCreatedSum(): number {
    return this.documentRows.reduce((sum, r) => sum + (Number(r.total_created) || 0), 0);
  }

  get openQtySum(): number {
    return this.documentRows.reduce((sum, r) => sum + (Number(r.remaining_created) || 0), 0);
  }

  addInput(batch: CreatedBatch) {
    const allItemsHaveIds = this.selectedItems.createdBatches.every(batch => batch.batch !== '');
    console.log("allItemsHaveIds:", allItemsHaveIds);
    let total_needed = this.selectedItems.total_needed;
    let total_created = this.selectedItems.total_created;
    let remaining_created = total_needed - total_created;

    if (allItemsHaveIds && remaining_created > 0) {
      const emptybatch = this.createEmptyBatch();
      emptybatch.qty = remaining_created;
      this.selectedItems.createdBatches.push(emptybatch);
      this.selectedItems.remaining_created = remaining_created;
    } else {
      if (total_needed < total_created) {
        this.alertService.showAlert('Warning', `You've created ${total_created} items but only ${total_needed} are needed.`, 'warning');
        return;
      }
    }
  }

  updateBatch(sserial: any, index: number, field: string, value: any) {
    sserial[field] = value;
    
    const total_created = this.selectedItems.createdBatches.filter(
      batch => batch.batch != null && batch.batch !== ''
    ).reduce((total, item) => {
      return total + (Number(item.qty) || 0);
    }, 0);

    this.selectedItems.total_created = Number(total_created);
    this.selectedItems.remaining_created = Number(this.selectedItems.total_needed) - Number(total_created);
    this.updateDocumentRows();
  }

  updateDocumentRows() {
    const index = this.documentRows.findIndex(row => row.is_selected === true);
    if (index !== -1) {
      this.documentRows[index] = { ...this.selectedItems };
    }
    console.log("documentRows:", this.documentRows);
  }
}